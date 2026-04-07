import { Router, type IRouter } from "express";
import { eq, count, desc, ilike, and, gte, sql } from "drizzle-orm";
import { db, usersTable, messagesTable, activityTable, domainsTable, loginLogsTable } from "@workspace/db";
import {
  ListAllMessagesQueryParams,
  AdminDeleteMessageParams,
  GetRecentActivityQueryParams,
  ListMailboxesQueryParams,
  UpdateMailboxParams,
  UpdateMailboxBody,
  GetAnalyticsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();
const CURRENT_USER_ID = 1;

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [totalUsers] = await db.select({ c: count() }).from(usersTable);
  const [activeUsers] = await db.select({ c: count() }).from(usersTable).where(eq(usersTable.status, "active"));
  const [suspendedUsers] = await db.select({ c: count() }).from(usersTable).where(eq(usersTable.status, "suspended"));
  const [totalMessages] = await db.select({ c: count() }).from(messagesTable);
  const [totalDomains] = await db.select({ c: count() }).from(domainsTable);
  const [verifiedDomains] = await db.select({ c: count() }).from(domainsTable).where(eq(domainsTable.verified, true));
  const [spamMessages] = await db.select({ c: count() }).from(messagesTable).where(eq(messagesTable.folder, "spam"));

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);

  const [messagesToday] = await db.select({ c: count() }).from(messagesTable).where(gte(messagesTable.createdAt, todayStart));
  const [messagesThisWeek] = await db.select({ c: count() }).from(messagesTable).where(gte(messagesTable.createdAt, weekStart));

  const totalU = Number(totalUsers?.c ?? 0);
  const totalM = Number(totalMessages?.c ?? 0);

  const topSenders = await db
    .select({ userId: messagesTable.senderId, cnt: count() })
    .from(messagesTable)
    .groupBy(messagesTable.senderId)
    .orderBy(desc(count()))
    .limit(5);

  const topSendersWithNames = await Promise.all(
    topSenders.map(async (row) => {
      const [user] = await db.select({ displayName: usersTable.displayName }).from(usersTable).where(eq(usersTable.id, row.userId)).limit(1);
      return { userId: row.userId, displayName: user?.displayName ?? "Unknown", count: Number(row.cnt) };
    })
  );

  const users = await db.select({ storageUsedMb: usersTable.storageUsedMb }).from(usersTable);
  const totalStorageMb = users.reduce((sum, u) => sum + (u.storageUsedMb ?? 0), 0);

  res.json({
    totalUsers: totalU,
    activeUsers: Number(activeUsers?.c ?? 0),
    suspendedUsers: Number(suspendedUsers?.c ?? 0),
    totalMessages: totalM,
    messagesToday: Number(messagesToday?.c ?? 0),
    messagesThisWeek: Number(messagesThisWeek?.c ?? 0),
    spamBlocked: Number(spamMessages?.c ?? 0),
    totalDomains: Number(totalDomains?.c ?? 0),
    verifiedDomains: Number(verifiedDomains?.c ?? 0),
    avgMessagesPerUser: totalU > 0 ? Math.round((totalM / totalU) * 10) / 10 : 0,
    storageUsedGb: Math.round((totalStorageMb / 1024) * 100) / 100,
    topSenders: topSendersWithNames,
  });
});

router.get("/admin/messages", async (req, res): Promise<void> => {
  const parsed = ListAllMessagesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, search, limit = 50, offset = 0 } = parsed.data;

  const conditions = [];
  if (userId) conditions.push(eq(messagesTable.senderId, userId));
  if (search) conditions.push(ilike(messagesTable.subject, `%${search}%`));

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(messagesTable).where(whereClause);

  const messages = await db
    .select()
    .from(messagesTable)
    .where(whereClause)
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const result = await Promise.all(
    messages.map(async (msg) => {
      const [sender] = await db.select({ displayName: usersTable.displayName, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, msg.senderId)).limit(1);
      let recipientName: string | null = null;
      let recipientEmail: string | null = null;
      if (msg.recipientId) {
        const [recipient] = await db.select({ displayName: usersTable.displayName, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, msg.recipientId)).limit(1);
        if (recipient) { recipientName = recipient.displayName; recipientEmail = recipient.email; }
      }
      const bodyText = msg.body.replace(/<[^>]+>/g, "");
      return {
        id: msg.id,
        subject: msg.subject,
        body: msg.body,
        preview: msg.preview || bodyText.slice(0, 120),
        senderId: msg.senderId,
        senderName: sender?.displayName ?? "Unknown",
        senderEmail: sender?.email ?? "",
        recipientId: msg.recipientId ?? null,
        recipientName,
        recipientEmail,
        folder: msg.folder,
        isRead: msg.isRead,
        isStarred: msg.isStarred,
        hasAttachment: msg.hasAttachment ?? false,
        parentId: msg.parentId ?? null,
        threadId: msg.threadId ?? null,
        labelId: msg.labelId ?? null,
        labelName: null,
        labelColor: null,
        createdAt: msg.createdAt.toISOString(),
        attachments: [],
      };
    })
  );

  res.json({ messages: result, total: Number(total ?? 0) });
});

router.delete("/admin/messages/:messageId", async (req, res): Promise<void> => {
  const params = AdminDeleteMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(messagesTable).where(eq(messagesTable.id, params.data.messageId));
  res.sendStatus(204);
});

router.get("/admin/mailboxes", async (req, res): Promise<void> => {
  const parsed = ListMailboxesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, limit = 50, offset = 0 } = parsed.data;

  const conditions = search ? [ilike(usersTable.displayName, `%${search}%`)] : [];
  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(usersTable).where(whereClause);

  const users = await db.select().from(usersTable).where(whereClause).orderBy(usersTable.displayName).limit(limit).offset(offset);

  const mailboxes = await Promise.all(
    users.map(async (user) => {
      const [{ mc }] = await db.select({ mc: count() }).from(messagesTable).where(eq(messagesTable.senderId, user.id));
      return {
        userId: user.id,
        displayName: user.displayName,
        email: user.email,
        status: user.status === "suspended" ? "suspended" : "active",
        storageQuotaMb: user.storageQuotaMb ?? 5120,
        storageUsedMb: user.storageUsedMb ?? 0,
        messageCount: Number(mc ?? 0),
        lastActiveAt: user.lastActiveAt?.toISOString() ?? null,
      };
    })
  );

  res.json({ mailboxes, total: Number(total ?? 0) });
});

router.patch("/admin/mailboxes/:userId", async (req, res): Promise<void> => {
  const params = UpdateMailboxParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateMailboxBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (body.data.storageQuotaMb !== undefined) updates.storageQuotaMb = body.data.storageQuotaMb;
  if (body.data.status !== undefined) updates.status = body.data.status === "disabled" ? "suspended" : body.data.status;

  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, params.data.userId)).returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [{ mc }] = await db.select({ mc: count() }).from(messagesTable).where(eq(messagesTable.senderId, user.id));

  res.json({
    userId: user.id,
    displayName: user.displayName,
    email: user.email,
    status: user.status === "suspended" ? "suspended" : "active",
    storageQuotaMb: user.storageQuotaMb ?? 5120,
    storageUsedMb: user.storageUsedMb ?? 0,
    messageCount: Number(mc ?? 0),
    lastActiveAt: user.lastActiveAt?.toISOString() ?? null,
  });
});

router.get("/admin/activity", async (req, res): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit = 20 } = parsed.data;

  const events = await db.select().from(activityTable).orderBy(desc(activityTable.createdAt)).limit(limit);

  const result = await Promise.all(
    events.map(async (ev) => {
      const [user] = await db.select({ displayName: usersTable.displayName }).from(usersTable).where(eq(usersTable.id, ev.userId)).limit(1);
      return {
        id: ev.id,
        type: ev.type,
        userId: ev.userId,
        userDisplayName: user?.displayName ?? "Unknown",
        description: ev.description,
        createdAt: ev.createdAt.toISOString(),
      };
    })
  );

  res.json({ events: result });
});

router.get("/admin/analytics", async (req, res): Promise<void> => {
  const parsed = GetAnalyticsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { period = "7d" } = parsed.data;
  const days = period === "90d" ? 90 : period === "30d" ? 30 : 7;

  const dailyStats = [];
  let totalSent = 0;
  let totalReceived = 0;
  let totalSpam = 0;

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const [{ sent }] = await db
      .select({ sent: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.folder, "sent"), gte(messagesTable.createdAt, date)));

    const [{ received }] = await db
      .select({ received: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.folder, "inbox"), gte(messagesTable.createdAt, date)));

    const [{ spam }] = await db
      .select({ spam: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.folder, "spam"), gte(messagesTable.createdAt, date)));

    const s = Number(sent ?? 0);
    const r = Number(received ?? 0);
    const sp = Number(spam ?? 0);

    totalSent += s;
    totalReceived += r;
    totalSpam += sp;

    dailyStats.push({
      date: date.toISOString().split("T")[0],
      sent: s,
      received: r,
      spam: sp,
    });
  }

  const [{ activeCount }] = await db
    .select({ activeCount: count() })
    .from(usersTable)
    .where(eq(usersTable.status, "active"));

  res.json({
    period,
    dailyStats,
    totalSent,
    totalReceived,
    totalSpam,
    activeUsersCount: Number(activeCount ?? 0),
  });
});

export default router;
