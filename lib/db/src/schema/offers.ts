import { boolean, customType, date, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const offersTable = pgTable("offers", {
  id: uuid("id").primaryKey().defaultRandom(),
  titleEn: text("title_en").notNull(),
  titleAr: text("title_ar").notNull(),
  detailsEn: text("details_en").notNull().default(""),
  detailsAr: text("details_ar").notNull().default(""),
  price: integer("price_sar"),
  imagePath: text("image_path"),
  // Calendar days in Madinah, both included. Empty means no limit.
  startsOn: date("starts_on"),
  endsOn: date("ends_on"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

// Photos uploaded in the admin. Kept in the database because the container's own files are lost on every deploy.
export const imagesTable = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
