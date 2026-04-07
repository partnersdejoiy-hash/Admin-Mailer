import { Router, type IRouter } from "express";
import { eq, count, ilike } from "drizzle-orm";
import { db, domainsTable, usersTable, activityTable } from "@workspace/db";
import { CreateDomainBody, UpdateDomainParams, UpdateDomainBody, DeleteDomainParams, VerifyDomainParams } from "@workspace/api-zod";

const router: IRouter = Router();
const CURRENT_USER_ID = 1;

async function buildDomainResponse(domain: typeof domainsTable.$inferSelect) {
  const [{ c }] = await db
    .select({ c: count() })
    .from(usersTable)
    .where(ilike(usersTable.email, `%@${domain.domainName}`));

  return {
    id: domain.id,
    domainName: domain.domainName,
    verified: domain.verified,
    status: domain.status,
    mxRecord: domain.mxRecord ?? null,
    spfRecord: domain.spfRecord ?? null,
    dkimRecord: domain.dkimRecord ?? null,
    createdAt: domain.createdAt.toISOString(),
    userCount: Number(c ?? 0),
  };
}

router.get("/domains", async (_req, res): Promise<void> => {
  const domains = await db.select().from(domainsTable);
  const result = await Promise.all(domains.map(buildDomainResponse));
  res.json({ domains: result });
});

router.post("/domains", async (req, res): Promise<void> => {
  const body = CreateDomainBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [domain] = await db
    .insert(domainsTable)
    .values({
      domainName: body.data.domainName,
      verified: false,
      status: "pending",
      mxRecord: `mail.${body.data.domainName}`,
      spfRecord: `v=spf1 include:mail.${body.data.domainName} ~all`,
      dkimRecord: `v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4...`,
    })
    .returning();

  await db.insert(activityTable).values({
    type: "domain_added",
    userId: CURRENT_USER_ID,
    description: `Domain "${body.data.domainName}" added`,
  });

  res.status(201).json(await buildDomainResponse(domain));
});

router.patch("/domains/:domainId", async (req, res): Promise<void> => {
  const params = UpdateDomainParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateDomainBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [domain] = await db
    .update(domainsTable)
    .set({ status: body.data.status })
    .where(eq(domainsTable.id, params.data.domainId))
    .returning();

  if (!domain) {
    res.status(404).json({ error: "Domain not found" });
    return;
  }

  res.json(await buildDomainResponse(domain));
});

router.delete("/domains/:domainId", async (req, res): Promise<void> => {
  const params = DeleteDomainParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(domainsTable).where(eq(domainsTable.id, params.data.domainId));
  res.sendStatus(204);
});

router.post("/domains/:domainId/verify", async (req, res): Promise<void> => {
  const params = VerifyDomainParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [domain] = await db
    .update(domainsTable)
    .set({ verified: true, status: "active" })
    .where(eq(domainsTable.id, params.data.domainId))
    .returning();

  if (!domain) {
    res.status(404).json({ error: "Domain not found" });
    return;
  }

  await db.insert(activityTable).values({
    type: "domain_verified",
    userId: CURRENT_USER_ID,
    description: `Domain "${domain.domainName}" verified successfully`,
  });

  res.json(await buildDomainResponse(domain));
});

export default router;
