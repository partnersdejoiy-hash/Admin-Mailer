import { Router, type IRouter } from "express";
import { eq, count, desc, ilike, and, gte, sql } from "drizzle-orm";
import { db, usersTable, messagesTable, activityTable } from "@workspace/db";
import {
  ListAllMessagesQueryParams,
  AdminDeleteMessageParams,
  GetRecentActivityQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [totalUsers] = await db.select({ c: count() }).from(usersTable);
  const [activeUsers] = await db
    .select({ c: count() })
    .from(usersTable)
    .where(eq(usersTable.status, "active"));
  const [suspendedUsers] = await db
    .select({ c: count() })
    .from(usersTable)
    .where(eq(usersTable.status, "suspended"));
  const [totalMessages] = await db.select({ c: count() }).from(messagesTable);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  const [messagesToday] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(gte(messagesTable.createdAt, todayStart));

  const [messagesThisWeek] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(gte(messagesTable.createdAt, weekStart));

  const totalU = Number(totalUsers?.c ?? 0);
  const totalM = Number(totalMessages?.c ?? 0);

  const topSenders = await db
    .select({
      userId: messagesTable.senderId,
      cnt: count(),
    })
    .from(messagesTable)
    .groupBy(messagesTable.senderId)
    .orderBy(desc(count()))
    .limit(5);

  const topSendersWithNames = await Promise.all(
    topSenders.map(async (row) => {
      const [user] = await db
        .select({ displayName: usersTable.displayName })
        .from(usersTable)
        .where(eq(usersTable.id, row.userId))
        .limit(1);
      return {
        userId: row.userId,
        displayName: user?.displayName ?? "Unknown",
        count: Number(row.cnt),
      };
    })
  );

  res.json({
    totalUsers: totalU,
    activeUsers: Number(activeUsers?.c ?? 0),
    suspendedUsers: Number(suspendedUsers?.c ?? 0),
    totalMessages: totalM,
    messagesToday: Number(messagesToday?.c ?? 0),
    messagesThisWeek: Number(messagesThisWeek?.c ?? 0),
    avgMessagesPerUser: totalU > 0 ? Math.round((totalM / totalU) * 10) / 10 : 0,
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
  if (search)
    conditions.push(
      ilike(messagesTable.subject, `%${search}%`)
    );

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(messagesTable)
    .where(whereClause);

  const messages = await db
    .select()
    .from(messagesTable)
    .where(whereClause)
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const result = await Promise.all(
    messages.map(async (msg) => {
      const [sender] = await db
        .select({ displayName: usersTable.displayName, email: usersTable.email })
        .from(usersTable)
        .where(eq(usersTable.id, msg.senderId))
        .limit(1);

      let recipientName: string | null = null;
      let recipientEmail: string | null = null;
      if (msg.recipientId) {
        const [recipient] = await db
          .select({ displayName: usersTable.displayName, email: usersTable.email })
          .from(usersTable)
          .where(eq(usersTable.id, msg.recipientId))
          .limit(1);
        if (recipient) {
          recipientName = recipient.displayName;
          recipientEmail = recipient.email;
        }
      }

      return {
        id: msg.id,
        subject: msg.subject,
        body: msg.body,
        senderId: msg.senderId,
        senderName: sender?.displayName ?? "Unknown",
        senderEmail: sender?.email ?? "",
        recipientId: msg.recipientId ?? null,
        recipientName,
        recipientEmail,
        folder: msg.folder,
        isRead: msg.isRead,
        isStarred: msg.isStarred,
        parentId: msg.parentId ?? null,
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

router.get("/admin/activity", async (req, res): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit = 20 } = parsed.data;

  const events = await db
    .select()
    .from(activityTable)
    .orderBy(desc(activityTable.createdAt))
    .limit(limit);

  const result = await Promise.all(
    events.map(async (ev) => {
      const [user] = await db
        .select({ displayName: usersTable.displayName })
        .from(usersTable)
        .where(eq(usersTable.id, ev.userId))
        .limit(1);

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

export default router;
