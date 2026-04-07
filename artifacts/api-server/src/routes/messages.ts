import { Router, type IRouter } from "express";
import { eq, and, or, ilike, count, desc, ne } from "drizzle-orm";
import { db, messagesTable, usersTable, activityTable, labelsTable } from "@workspace/db";
import {
  ListMessagesQueryParams,
  SendMessageBody,
  SaveDraftBody,
  GetMessageParams,
  DeleteMessageParams,
  MarkMessageReadParams,
  MarkMessageUnreadParams,
  StarMessageParams,
  UnstarMessageParams,
  ArchiveMessageParams,
  MarkSpamParams,
  MoveMessageParams,
  MoveMessageBody,
  ApplyLabelParams,
  ApplyLabelBody,
  ReplyToMessageParams,
  ReplyToMessageBody,
  GetThreadParams,
  SearchMessagesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const CURRENT_USER_ID = 1;

async function buildMessageResponse(msg: typeof messagesTable.$inferSelect) {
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

  let labelName: string | null = null;
  let labelColor: string | null = null;
  if (msg.labelId) {
    const [label] = await db
      .select({ name: labelsTable.name, color: labelsTable.color })
      .from(labelsTable)
      .where(eq(labelsTable.id, msg.labelId))
      .limit(1);
    if (label) {
      labelName = label.name;
      labelColor = label.color;
    }
  }

  const bodyText = msg.body.replace(/<[^>]+>/g, "");
  const preview = bodyText.length > 120 ? bodyText.slice(0, 120) + "..." : bodyText;

  return {
    id: msg.id,
    subject: msg.subject,
    body: msg.body,
    preview: msg.preview || preview,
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
    labelName,
    labelColor,
    createdAt: msg.createdAt.toISOString(),
    attachments: [],
  };
}

router.get("/messages", async (req, res): Promise<void> => {
  const parsed = ListMessagesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { folder, labelId, search, isRead, isStarred, limit = 50, offset = 0 } = parsed.data;

  const userCondition = or(
    eq(messagesTable.senderId, CURRENT_USER_ID),
    eq(messagesTable.recipientId, CURRENT_USER_ID)
  )!;

  const conditions = [userCondition];

  if (folder === "inbox") {
    conditions.push(and(eq(messagesTable.recipientId, CURRENT_USER_ID), eq(messagesTable.folder, "inbox"))!);
  } else if (folder === "sent") {
    conditions.push(and(eq(messagesTable.senderId, CURRENT_USER_ID), eq(messagesTable.folder, "sent"))!);
  } else if (folder) {
    conditions.push(eq(messagesTable.folder, folder as "drafts" | "trash" | "starred" | "spam" | "archive"));
  }

  if (labelId !== undefined) conditions.push(eq(messagesTable.labelId, labelId));

  if (search) {
    conditions.push(
      or(
        ilike(messagesTable.subject, `%${search}%`),
        ilike(messagesTable.body, `%${search}%`)
      )!
    );
  }

  if (isRead !== undefined) conditions.push(eq(messagesTable.isRead, isRead));
  if (isStarred !== undefined) conditions.push(eq(messagesTable.isStarred, isStarred));

  const whereClause = and(...conditions);

  const [{ total }] = await db.select({ total: count() }).from(messagesTable).where(whereClause);

  const [{ unread }] = await db
    .select({ unread: count() })
    .from(messagesTable)
    .where(and(eq(messagesTable.recipientId, CURRENT_USER_ID), eq(messagesTable.folder, "inbox"), eq(messagesTable.isRead, false)));

  const messages = await db
    .select()
    .from(messagesTable)
    .where(whereClause)
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const result = await Promise.all(messages.map(buildMessageResponse));

  res.json({ messages: result, total: Number(total ?? 0), unreadCount: Number(unread ?? 0) });
});

router.post("/messages", async (req, res): Promise<void> => {
  const body = SendMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const preview = body.data.body.replace(/<[^>]+>/g, "").slice(0, 120);

  const [sent] = await db
    .insert(messagesTable)
    .values({
      senderId: CURRENT_USER_ID,
      recipientId: body.data.recipientId,
      subject: body.data.subject,
      body: body.data.body,
      preview,
      folder: "sent",
      isRead: true,
      isStarred: false,
      labelId: body.data.labelId ?? null,
    })
    .returning();

  await db.insert(messagesTable).values({
    senderId: CURRENT_USER_ID,
    recipientId: body.data.recipientId,
    subject: body.data.subject,
    body: body.data.body,
    preview,
    folder: "inbox",
    isRead: false,
    isStarred: false,
    labelId: body.data.labelId ?? null,
  });

  await db.insert(activityTable).values({
    type: "message_sent",
    userId: CURRENT_USER_ID,
    description: `Message "${body.data.subject}" sent`,
  });

  res.status(201).json(await buildMessageResponse(sent));
});

router.post("/messages/drafts", async (req, res): Promise<void> => {
  const body = SaveDraftBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const preview = body.data.body.replace(/<[^>]+>/g, "").slice(0, 120);

  const [draft] = await db
    .insert(messagesTable)
    .values({
      senderId: CURRENT_USER_ID,
      recipientId: body.data.recipientId,
      subject: body.data.subject,
      body: body.data.body,
      preview,
      folder: "drafts",
      isRead: true,
      isStarred: false,
    })
    .returning();

  res.status(201).json(await buildMessageResponse(draft));
});

router.get("/messages/stats", async (_req, res): Promise<void> => {
  const uid = CURRENT_USER_ID;

  const folderCount = async (folder: string, isSender = false) => {
    const [{ c }] = await db
      .select({ c: count() })
      .from(messagesTable)
      .where(
        and(
          isSender ? eq(messagesTable.senderId, uid) : eq(messagesTable.recipientId, uid),
          eq(messagesTable.folder, folder as "inbox" | "sent" | "drafts" | "trash" | "starred" | "spam" | "archive")
        )
      );
    return Number(c ?? 0);
  };

  const bothCount = async (folder: string) => {
    const [{ c }] = await db
      .select({ c: count() })
      .from(messagesTable)
      .where(
        and(
          or(eq(messagesTable.senderId, uid), eq(messagesTable.recipientId, uid))!,
          eq(messagesTable.folder, folder as "inbox" | "sent" | "drafts" | "trash" | "starred" | "spam" | "archive")
        )
      );
    return Number(c ?? 0);
  };

  const [{ unread }] = await db
    .select({ unread: count() })
    .from(messagesTable)
    .where(and(eq(messagesTable.recipientId, uid), eq(messagesTable.folder, "inbox"), eq(messagesTable.isRead, false)));

  const [user] = await db.select({ storageUsedMb: usersTable.storageUsedMb, storageQuotaMb: usersTable.storageQuotaMb }).from(usersTable).where(eq(usersTable.id, uid)).limit(1);

  res.json({
    inboxCount: await folderCount("inbox"),
    unreadCount: Number(unread ?? 0),
    sentCount: await folderCount("sent", true),
    draftCount: await folderCount("drafts", true),
    starredCount: await bothCount("starred"),
    trashCount: await bothCount("trash"),
    spamCount: await bothCount("spam"),
    archiveCount: await bothCount("archive"),
    storageUsedMb: user?.storageUsedMb ?? 0,
    storageQuotaMb: user?.storageQuotaMb ?? 5120,
  });
});

router.get("/messages/search", async (req, res): Promise<void> => {
  const parsed = SearchMessagesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { q, from, subject, hasAttachment, limit = 20 } = parsed.data;

  const conditions = [
    or(eq(messagesTable.senderId, CURRENT_USER_ID), eq(messagesTable.recipientId, CURRENT_USER_ID))!,
  ];

  if (q) {
    conditions.push(
      or(
        ilike(messagesTable.subject, `%${q}%`),
        ilike(messagesTable.body, `%${q}%`)
      )!
    );
  }

  if (subject) conditions.push(ilike(messagesTable.subject, `%${subject}%`));
  if (hasAttachment !== undefined) conditions.push(eq(messagesTable.hasAttachment, hasAttachment));

  if (from) {
    const users = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(or(ilike(usersTable.displayName, `%${from}%`), ilike(usersTable.email, `%${from}%`))!);
    if (users.length > 0) {
      const senderIds = users.map((u) => u.id);
      conditions.push(or(...senderIds.map((id) => eq(messagesTable.senderId, id)))!);
    }
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(and(...conditions))
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit);

  const result = await Promise.all(messages.map(buildMessageResponse));

  res.json({ messages: result, total: result.length });
});

router.get("/messages/:messageId", async (req, res): Promise<void> => {
  const params = GetMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db.select().from(messagesTable).where(eq(messagesTable.id, params.data.messageId)).limit(1);

  if (!msg) {
    res.status(404).json({ error: "Message not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.delete("/messages/:messageId", async (req, res): Promise<void> => {
  const params = DeleteMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ folder: "trash" })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Message not found" });
    return;
  }

  await db.insert(activityTable).values({
    type: "message_deleted",
    userId: CURRENT_USER_ID,
    description: `Message "${msg.subject}" deleted`,
  });

  res.sendStatus(204);
});

router.post("/messages/:messageId/read", async (req, res): Promise<void> => {
  const params = MarkMessageReadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ isRead: true })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/unread", async (req, res): Promise<void> => {
  const params = MarkMessageUnreadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ isRead: false })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/star", async (req, res): Promise<void> => {
  const params = StarMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ isStarred: true })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/unstar", async (req, res): Promise<void> => {
  const params = UnstarMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ isStarred: false })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/archive", async (req, res): Promise<void> => {
  const params = ArchiveMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ folder: "archive" })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/spam", async (req, res): Promise<void> => {
  const params = MarkSpamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ folder: "spam" })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/move", async (req, res): Promise<void> => {
  const params = MoveMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = MoveMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (body.data.folder) updates.folder = body.data.folder;

  const [msg] = await db
    .update(messagesTable)
    .set(updates)
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/label", async (req, res): Promise<void> => {
  const params = ApplyLabelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = ApplyLabelBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [msg] = await db
    .update(messagesTable)
    .set({ labelId: body.data.labelId })
    .where(eq(messagesTable.id, params.data.messageId))
    .returning();

  if (!msg) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(await buildMessageResponse(msg));
});

router.post("/messages/:messageId/reply", async (req, res): Promise<void> => {
  const params = ReplyToMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = ReplyToMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [parent] = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.id, params.data.messageId))
    .limit(1);

  if (!parent) {
    res.status(404).json({ error: "Message not found" });
    return;
  }

  const recipientId = parent.senderId === CURRENT_USER_ID ? (parent.recipientId ?? parent.senderId) : parent.senderId;
  const threadId = parent.threadId ?? parent.id;
  const preview = body.data.body.replace(/<[^>]+>/g, "").slice(0, 120);

  const [reply] = await db
    .insert(messagesTable)
    .values({
      senderId: CURRENT_USER_ID,
      recipientId,
      subject: parent.subject.startsWith("Re:") ? parent.subject : `Re: ${parent.subject}`,
      body: body.data.body,
      preview,
      folder: "sent",
      isRead: true,
      isStarred: false,
      parentId: parent.id,
      threadId,
    })
    .returning();

  await db.insert(messagesTable).values({
    senderId: CURRENT_USER_ID,
    recipientId,
    subject: parent.subject.startsWith("Re:") ? parent.subject : `Re: ${parent.subject}`,
    body: body.data.body,
    preview,
    folder: "inbox",
    isRead: false,
    isStarred: false,
    parentId: parent.id,
    threadId,
  });

  await db.insert(activityTable).values({
    type: "message_sent",
    userId: CURRENT_USER_ID,
    description: `Reply to "${parent.subject}" sent`,
  });

  res.status(201).json(await buildMessageResponse(reply));
});

router.get("/messages/:messageId/thread", async (req, res): Promise<void> => {
  const params = GetThreadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [root] = await db.select().from(messagesTable).where(eq(messagesTable.id, params.data.messageId)).limit(1);

  if (!root) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const threadId = root.threadId ?? root.id;

  const thread = await db
    .select()
    .from(messagesTable)
    .where(
      or(
        eq(messagesTable.id, root.id),
        eq(messagesTable.threadId, threadId),
        eq(messagesTable.parentId, root.id)
      )!
    )
    .orderBy(messagesTable.createdAt);

  const result = await Promise.all(thread.map(buildMessageResponse));

  res.json({ messages: result });
});

export default router;
