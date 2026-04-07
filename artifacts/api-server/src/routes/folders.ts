import { Router, type IRouter } from "express";
import { eq, and, count, or } from "drizzle-orm";
import { db, foldersTable, messagesTable } from "@workspace/db";

const router: IRouter = Router();

const CURRENT_USER_ID = 1;

async function buildFolderResponse(folder: typeof foldersTable.$inferSelect) {
  const [{ total }] = await db
    .select({ total: count() })
    .from(messagesTable)
    .where(
      and(
        or(eq(messagesTable.recipientId, folder.userId), eq(messagesTable.senderId, folder.userId))!
      )
    );

  const [{ unread }] = await db
    .select({ unread: count() })
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.recipientId, folder.userId),
        eq(messagesTable.isRead, false)
      )
    );

  return {
    id: folder.id,
    name: folder.name,
    color: folder.color ?? null,
    messageCount: Number(total ?? 0),
    unreadCount: Number(unread ?? 0),
    isSystem: folder.isSystem,
  };
}

router.get("/folders", async (_req, res): Promise<void> => {
  const folders = await db
    .select()
    .from(foldersTable)
    .where(eq(foldersTable.userId, CURRENT_USER_ID));

  const result = await Promise.all(folders.map(buildFolderResponse));
  res.json({ folders: result });
});

export default router;
