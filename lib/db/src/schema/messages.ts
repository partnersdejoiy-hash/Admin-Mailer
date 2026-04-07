import { pgTable, text, serial, boolean, integer, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").notNull().references(() => usersTable.id),
  recipientId: integer("recipient_id").references(() => usersTable.id),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  preview: text("preview").notNull().default(""),
  folder: text("folder", { enum: ["inbox", "sent", "drafts", "trash", "starred", "spam", "archive"] }).notNull().default("inbox"),
  isRead: boolean("is_read").notNull().default(false),
  isStarred: boolean("is_starred").notNull().default(false),
  hasAttachment: boolean("has_attachment").notNull().default(false),
  labelId: integer("label_id"),
  parentId: integer("parent_id"),
  threadId: integer("thread_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, createdAt: true });
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messagesTable.$inferSelect;
