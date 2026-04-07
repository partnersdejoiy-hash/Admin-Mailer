import { Router, type IRouter } from "express";
import { eq, count, desc, and } from "drizzle-orm";
import { db, loginLogsTable, emailLogsTable, usersTable, messagesTable } from "@workspace/db";
import { ListLoginLogsQueryParams, ListEmailLogsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/logs/login", async (req, res): Promise<void> => {
  const parsed = ListLoginLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, limit = 50, offset = 0 } = parsed.data;

  const conditions = userId ? [eq(loginLogsTable.userId, userId)] : [];
  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(loginLogsTable).where(whereClause);

  const logs = await db
    .select()
    .from(loginLogsTable)
    .where(whereClause)
    .orderBy(desc(loginLogsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const result = await Promise.all(
    logs.map(async (log) => {
      const [user] = await db
        .select({ displayName: usersTable.displayName, email: usersTable.email })
        .from(usersTable)
        .where(eq(usersTable.id, log.userId))
        .limit(1);

      return {
        id: log.id,
        userId: log.userId,
        userDisplayName: user?.displayName ?? "Unknown",
        userEmail: user?.email ?? "",
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        success: log.success,
        createdAt: log.createdAt.toISOString(),
      };
    })
  );

  res.json({ logs: result, total: Number(total ?? 0) });
});

router.get("/logs/email", async (req, res): Promise<void> => {
  const parsed = ListEmailLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit = 50, offset = 0 } = parsed.data;

  const [{ total }] = await db.select({ total: count() }).from(emailLogsTable);

  const logs = await db
    .select()
    .from(emailLogsTable)
    .orderBy(desc(emailLogsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const result = logs.map((log) => ({
    id: log.id,
    senderId: log.senderId,
    senderEmail: log.senderEmail,
    recipientEmail: log.recipientEmail,
    subject: log.subject,
    status: log.status,
    createdAt: log.createdAt.toISOString(),
  }));

  res.json({ logs: result, total: Number(total ?? 0) });
});

export default router;
