import { Router, type IRouter } from "express";
import { eq, count, and } from "drizzle-orm";
import { db, labelsTable, messagesTable } from "@workspace/db";
import { CreateLabelBody, DeleteLabelParams } from "@workspace/api-zod";

const router: IRouter = Router();
const CURRENT_USER_ID = 1;

router.get("/labels", async (_req, res): Promise<void> => {
  const labels = await db
    .select()
    .from(labelsTable)
    .where(eq(labelsTable.userId, CURRENT_USER_ID));

  const result = await Promise.all(
    labels.map(async (label) => {
      const [{ c }] = await db
        .select({ c: count() })
        .from(messagesTable)
        .where(eq(messagesTable.labelId, label.id));
      return { id: label.id, name: label.name, color: label.color, messageCount: Number(c ?? 0) };
    })
  );

  res.json({ labels: result });
});

router.post("/labels", async (req, res): Promise<void> => {
  const body = CreateLabelBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [label] = await db
    .insert(labelsTable)
    .values({ userId: CURRENT_USER_ID, name: body.data.name, color: body.data.color })
    .returning();

  res.status(201).json({ id: label.id, name: label.name, color: label.color, messageCount: 0 });
});

router.delete("/labels/:labelId", async (req, res): Promise<void> => {
  const params = DeleteLabelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(labelsTable).where(and(eq(labelsTable.id, params.data.labelId), eq(labelsTable.userId, CURRENT_USER_ID)));

  res.sendStatus(204);
});

export default router;
