import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pairingSessionsTable = pgTable("pairing_sessions", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  mode: text("mode").notNull().default("both"),
  drawCount: integer("draw_count").notNull().default(1),
  sourceTitle: text("source_title").notNull(),
  sourceColorName: text("source_color_name").notNull(),
  sourceColorHex: text("source_color_hex").notNull(),
  sourcePattern: text("source_pattern").notNull(),
  sourceComposition: text("source_composition").notNull(),
  sourceImagePrompt: text("source_image_prompt").notNull(),
  sourceImageStatus: text("source_image_status").notNull().default("pending"),
  sourceImageObjectPath: text("source_image_object_path"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const textileSwatchesTable = pgTable("textile_swatches", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => pairingSessionsTable.id, { onDelete: "cascade" }),
  slotIndex: integer("slot_index").notNull(),
  drawNumber: integer("draw_number").notNull().default(1),
  active: boolean("active").notNull().default(true),
  relationship: text("relationship").notNull(),
  title: text("title").notNull(),
  colorName: text("color_name").notNull(),
  colorHex: text("color_hex").notNull(),
  accentHex: text("accent_hex"),
  pattern: text("pattern").notNull(),
  composition: text("composition").notNull(),
  weightFinish: text("weight_finish").notNull(),
  pairingNote: text("pairing_note").notNull(),
  imagePrompt: text("image_prompt").notNull(),
  imageStatus: text("image_status").notNull().default("pending"),
  imageObjectPath: text("image_object_path"),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPairingSessionSchema = createInsertSchema(
  pairingSessionsTable,
).omit({ id: true, createdAt: true });
export type InsertPairingSession = z.infer<typeof insertPairingSessionSchema>;
export type PairingSessionRow = typeof pairingSessionsTable.$inferSelect;

export const insertTextileSwatchSchema = createInsertSchema(
  textileSwatchesTable,
).omit({ id: true, createdAt: true });
export type InsertTextileSwatch = z.infer<typeof insertTextileSwatchSchema>;
export type TextileSwatchRow = typeof textileSwatchesTable.$inferSelect;
