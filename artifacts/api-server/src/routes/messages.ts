import { Router, type IRouter } from "express";
import { eq, and, or, ilike, count, desc } from "drizzle-orm";
import { db, messagesTable, usersTable, activityTable } from "@workspace/db";
import {
  ListMessagesQueryParams,
  SendMessageBody,
  GetMessageParams,
  DeleteMessageParams,
  MarkMessageReadParams,
  StarMessageParams,
  UnstarMessageParams,
  MoveMessageParams,
  MoveMessageBody,
  ReplyToMessageParams,
  ReplyToMessageBody,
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
}

router.get("/messages", async (req, res): Promise<void> => {
  const parsed = ListMessagesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { folder, search, isRead, isStarred, limit = 50, offset = 0 } = parsed.data;

  const conditions = [
    or(
      eq(messagesTable.senderId, CURRENT_USER_ID),
      eq(messagesTable.recipientId, CURRENT_USER_ID)
    )!,
  ];

  if (folder === "inbox") {
    conditions.push(
      and(
        eq(messagesTable.recipientId, CURRENT_USER_ID),
        eq(messagesTable.folder, "inbox")
      )!
    );
  } else if (folder === "sent") {
    conditions.push(
      and(
        eq(messagesTable.senderId, CURRENT_USER_ID),
        eq(messagesTable.folder, "sent")
      )!
    );
  } else if (folder) {
    conditions.push(eq(messagesTable.folder, folder as "drafts" | "trash" | "starred"));
  }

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

  const [{ total }] = await db
    .select({ total: count() })
    .from(messagesTable)
    .where(whereClause);

  const [{ unread }] = await db
    .select({ unread: count() })
    .from(messagesTable)
    .where(
      and(
        or(
          eq(messagesTable.recipientId, CURRENT_USER_ID),
          eq(messagesTable.senderId, CURRENT_USER_ID)
        )!,
        eq(messagesTable.isRead, false),
        eq(messagesTable.folder, "inbox")
      )
    );

  const messages = await db
    .select()
    .from(messagesTable)
    .where(whereClause)
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const result = await Promise.all(messages.map(buildMessageResponse));

  res.json({
    messages: result,
    total: Number(total ?? 0),
    unreadCount: Number(unread ?? 0),
  });
});

router.post("/messages", async (req, res): Promise<void> => {
  const body = SendMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [sent] = await db
    .insert(messagesTable)
    .values({
      senderId: CURRENT_USER_ID,
      recipientId: body.data.recipientId,
      subject: body.data.subject,
      body: body.data.body,
      folder: "sent",
      isRead: true,
      isStarred: false,
    })
    .returning();

  await db.insert(messagesTable).values({
    senderId: CURRENT_USER_ID,
    recipientId: body.data.recipientId,
    subject: body.data.subject,
    body: body.data.body,
    folder: "inbox",
    isRead: false,
    isStarred: false,
  });

  await db.insert(activityTable).values({
    type: "message_sent",
    userId: CURRENT_USER_ID,
    description: `Message "${body.data.subject}" sent`,
  });

  res.status(201).json(await buildMessageResponse(sent));
});

router.post("/messages/drafts", async (req, res): Promise<void> => {
  const body = SendMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [draft] = await db
    .insert(messagesTable)
    .values({
      senderId: CURRENT_USER_ID,
      recipientId: body.data.recipientId,
      subject: body.data.subject,
      body: body.data.body,
      folder: "drafts",
      isRead: true,
      isStarred: false,
    })
    .returning();

  res.status(201).json(await buildMessageResponse(draft));
});

router.get("/messages/stats", async (_req, res): Promise<void> => {
  const [inboxCount] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.recipientId, CURRENT_USER_ID),
        eq(messagesTable.folder, "inbox")
      )
    );

  const [unreadCount] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.recipientId, CURRENT_USER_ID),
        eq(messagesTable.folder, "inbox"),
        eq(messagesTable.isRead, false)
      )
    );

  const [sentCount] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.senderId, CURRENT_USER_ID),
        eq(messagesTable.folder, "sent")
      )
    );

  const [draftCount] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.senderId, CURRENT_USER_ID),
        eq(messagesTable.folder, "drafts")
      )
    );

  const [starredCount] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(
      and(
        or(
          eq(messagesTable.recipientId, CURRENT_USER_ID),
          eq(messagesTable.senderId, CURRENT_USER_ID)
        )!,
        eq(messagesTable.isStarred, true)
      )
    );

  const [trashCount] = await db
    .select({ c: count() })
    .from(messagesTable)
    .where(
      and(
        or(
          eq(messagesTable.recipientId, CURRENT_USER_ID),
          eq(messagesTable.senderId, CURRENT_USER_ID)
        )!,
        eq(messagesTable.folder, "trash")
      )
    );

  res.json({
    inboxCount: Number(inboxCount?.c ?? 0),
    unreadCount: Number(unreadCount?.c ?? 0),
    sentCount: Number(sentCount?.c ?? 0),
    draftCount: Number(draftCount?.c ?? 0),
    starredCount: Number(starredCount?.c ?? 0),
    trashCount: Number(trashCount?.c ?? 0),
  });
});

router.get("/messages/:messageId", async (req, res): Promise<void> => {
  const params = GetMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [msg] = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.id, params.data.messageId))
    .limit(1);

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
    res.status(404).json({ error: "Message not found" });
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
    res.status(404).json({ error: "Message not found" });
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
    res.status(404).json({ error: "Message not found" });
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
    res.status(404).json({ error: "Message not found" });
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

  const [reply] = await db
    .insert(messagesTable)
    .values({
      senderId: CURRENT_USER_ID,
      recipientId,
      subject: `Re: ${parent.subject}`,
      body: body.data.body,
      folder: "sent",
      isRead: true,
      isStarred: false,
      parentId: parent.id,
    })
    .returning();

  await db.insert(messagesTable).values({
    senderId: CURRENT_USER_ID,
    recipientId,
    subject: `Re: ${parent.subject}`,
    body: body.data.body,
    folder: "inbox",
    isRead: false,
    isStarred: false,
    parentId: parent.id,
  });

  await db.insert(activityTable).values({
    type: "message_sent",
    userId: CURRENT_USER_ID,
    description: `Reply to "${parent.subject}" sent`,
  });

  res.status(201).json(await buildMessageResponse(reply));
});

export default router;
