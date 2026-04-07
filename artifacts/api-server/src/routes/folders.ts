import { Router, type IRouter } from "express";
import { eq, and, count } from "drizzle-orm";
import { db, foldersTable, messagesTable } from "@workspace/db";
import { CreateFolderBody, DeleteFolderParams } from "@workspace/api-zod";

const router: IRouter = Router();

const CURRENT_USER_ID = 1;

async function buildFolderResponse(folder: typeof foldersTable.$inferSelect) {
  const [{ total }] = await db
    .select({ total: count() })
    .from(messagesTable)
    .where(and(eq(messagesTable.recipientId, folder.userId)));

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

router.post("/folders", async (req, res): Promise<void> => {
  const body = CreateFolderBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [folder] = await db
    .insert(foldersTable)
    .values({
      userId: CURRENT_USER_ID,
      name: body.data.name,
      color: body.data.color ?? null,
      isSystem: false,
    })
    .returning();

  res.status(201).json(await buildFolderResponse(folder));
});

router.delete("/folders/:folderId", async (req, res): Promise<void> => {
  const params = DeleteFolderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .delete(foldersTable)
    .where(
      and(
        eq(foldersTable.id, params.data.folderId),
        eq(foldersTable.userId, CURRENT_USER_ID),
        eq(foldersTable.isSystem, false)
      )
    );

  res.sendStatus(204);
});

export default router;
