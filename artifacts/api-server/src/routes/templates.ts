import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, templatesTable, activityTable } from "@workspace/db";
import { CreateTemplateBody, UpdateTemplateParams, DeleteTemplateParams } from "@workspace/api-zod";

const router: IRouter = Router();
const CURRENT_USER_ID = 1;

function buildTemplateResponse(t: typeof templatesTable.$inferSelect) {
  return {
    id: t.id,
    name: t.name,
    subject: t.subject,
    body: t.body,
    category: t.category,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

router.get("/templates", async (_req, res): Promise<void> => {
  const templates = await db.select().from(templatesTable);
  res.json({ templates: templates.map(buildTemplateResponse) });
});

router.post("/templates", async (req, res): Promise<void> => {
  const body = CreateTemplateBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [template] = await db
    .insert(templatesTable)
    .values(body.data)
    .returning();

  await db.insert(activityTable).values({
    type: "template_created",
    userId: CURRENT_USER_ID,
    description: `Template "${body.data.name}" created`,
  });

  res.status(201).json(buildTemplateResponse(template));
});

router.patch("/templates/:templateId", async (req, res): Promise<void> => {
  const params = UpdateTemplateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CreateTemplateBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [template] = await db
    .update(templatesTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(templatesTable.id, params.data.templateId))
    .returning();

  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  res.json(buildTemplateResponse(template));
});

router.delete("/templates/:templateId", async (req, res): Promise<void> => {
  const params = DeleteTemplateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(templatesTable).where(eq(templatesTable.id, params.data.templateId));
  res.sendStatus(204);
});

export default router;
