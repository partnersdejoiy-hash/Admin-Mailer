import { pgTable, text, serial, boolean, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const domainsTable = pgTable("domains", {
  id: serial("id").primaryKey(),
  domainName: text("domain_name").notNull().unique(),
  verified: boolean("verified").notNull().default(false),
  status: text("status", { enum: ["active", "inactive", "pending"] }).notNull().default("pending"),
  mxRecord: text("mx_record"),
  spfRecord: text("spf_record"),
  dkimRecord: text("dkim_record"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDomainSchema = createInsertSchema(domainsTable).omit({ id: true, createdAt: true });
export type InsertDomain = z.infer<typeof insertDomainSchema>;
export type Domain = typeof domainsTable.$inferSelect;
