import { asc, desc, eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import cookieParser from "cookie-parser";
import express, { Router, type IRouter, type Request, type Response } from "express";
import {
  AdminLoginBody,
  CreateMenuItemBody,
  CreateOfferBody,
  GetAdminMenuResponse,
  GetAdminOffersResponse,
  UpdateMenuItemBody,
  UpdateOfferBody,
  UpdateOfferParams,
} from "@workspace/api-zod";
import { db, imagesTable, menuCategoriesTable, menuItemsTable, offersTable } from "@workspace/db";
import {
  adminPassword,
  createSession,
  isLockedOut,
  isSamePassword,
  isValidSession,
  recordFailure,
  SESSION_DAYS,
} from "../lib/admin-auth";

const router: IRouter = Router();
const cookieName = "bianco_admin";

const isSignedIn = (req: Request) => {
  const password = adminPassword();
  return Boolean(password && isValidSession(req.cookies?.[cookieName], password));
};

// SameSite=Strict keeps other sites from using the staff member's session.
const cookieOptions = (req: Request) => ({
  httpOnly: true,
  sameSite: "strict" as const,
  // Not read from proxy headers: Cloudflare reaches this server over plain HTTP.
  secure: !req.hostname.endsWith("localhost") && req.hostname !== "127.0.0.1",
  path: "/api/admin",
});

router.use("/admin", cookieParser(), (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.get("/admin/session", (req, res) => {
  res.json({ signedIn: isSignedIn(req), configured: Boolean(adminPassword()) });
});

router.post("/admin/login", (req, res) => {
  const password = adminPassword();
  if (!password) {
    res.status(503).json({ message: "ADMIN_PASSWORD is not set, or is shorter than 12 characters." });
    return;
  }
  const client = String(req.headers["cf-connecting-ip"] ?? req.ip);
  if (isLockedOut(client)) {
    res.status(429).json({ message: "Too many attempts." });
    return;
  }
  const body = AdminLoginBody.safeParse(req.body);
  if (!body.success || !isSamePassword(body.data.password, password)) {
    recordFailure(client);
    res.status(401).json({ message: "Wrong password." });
    return;
  }
  res.cookie(cookieName, createSession(password), { ...cookieOptions(req), maxAge: SESSION_DAYS * 86_400_000 });
  res.json({ signedIn: true, configured: true });
});

router.post("/admin/logout", (req, res) => {
  res.clearCookie(cookieName, cookieOptions(req));
  res.json({ signedIn: false, configured: true });
});

// Everything below needs a signed-in staff member.
router.use("/admin", (req, res, next) => {
  if (isSignedIn(req)) next();
  else res.status(401).json({ message: "Please sign in." });
});

const invalid = (res: Response, message: string) => void res.status(400).json({ message });
const isRealDay = (day: string | null) => {
  if (!day) return true;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
};
const datesAreValid = (offer: { startsOn: string | null; endsOn: string | null }) =>
  isRealDay(offer.startsOn) && isRealDay(offer.endsOn) && !(offer.startsOn && offer.endsOn && offer.endsOn < offer.startsOn);

router.get("/admin/offers", async (_req, res) => {
  const offers = await db.select().from(offersTable).orderBy(desc(offersTable.createdAt));
  res.json(GetAdminOffersResponse.parse({ offers }));
});

router.post("/admin/offers", async (req, res) => {
  const body = CreateOfferBody.safeParse(req.body);
  if (!body.success || !datesAreValid(body.data)) return invalid(res, "Check the offer details and dates.");
  const [offer] = await db.insert(offersTable).values(body.data).returning();
  res.status(201).json(offer);
});

router.put("/admin/offers/:offerId", async (req, res) => {
  const params = UpdateOfferParams.safeParse(req.params);
  const body = UpdateOfferBody.safeParse(req.body);
  if (!params.success || !body.success || !datesAreValid(body.data)) return invalid(res, "Check the offer details and dates.");
  const [offer] = await db.update(offersTable).set(body.data).where(eq(offersTable.id, params.data.offerId)).returning();
  if (offer) res.json(offer);
  else res.status(404).json({ message: "Offer not found." });
});

router.delete("/admin/offers/:offerId", async (req, res) => {
  const params = UpdateOfferParams.safeParse(req.params);
  if (!params.success) return invalid(res, "Invalid offer.");
  const deleted = await db.delete(offersTable).where(eq(offersTable.id, params.data.offerId)).returning({ id: offersTable.id });
  if (deleted.length) res.status(204).end();
  else res.status(404).json({ message: "Offer not found." });
});

router.get("/admin/menu", async (_req, res) => {
  const [categories, items] = await Promise.all([
    db.select().from(menuCategoriesTable).orderBy(asc(menuCategoriesTable.sortOrder)),
    db.select().from(menuItemsTable).orderBy(asc(menuItemsTable.sortOrder)),
  ]);
  res.json(
    GetAdminMenuResponse.parse({
      categories: categories.map((category) => ({ ...category, items: items.filter((item) => item.categoryId === category.id) })),
    }),
  );
});

const categoryExists = async (id: string) =>
  (await db.select({ id: menuCategoriesTable.id }).from(menuCategoriesTable).where(eq(menuCategoriesTable.id, id)).limit(1)).length > 0;

router.post("/admin/menu-items", async (req, res) => {
  const body = CreateMenuItemBody.safeParse(req.body);
  if (!body.success || !(await categoryExists(body.data.categoryId))) return invalid(res, "Check the dish details.");
  const slug = body.data.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "dish";
  const [item] = await db
    .insert(menuItemsTable)
    .values({
      ...body.data,
      id: `${slug}-${randomBytes(3).toString("hex")}`,
      sortOrder: sql`(select coalesce(max(sort_order), -1) + 1 from menu_items where category_id = ${body.data.categoryId})`,
    })
    .returning();
  res.status(201).json(item);
});

// Dishes are hidden with `available`, never deleted, because saved carts point to them.
router.put("/admin/menu-items/:itemId", async (req, res) => {
  const body = UpdateMenuItemBody.safeParse(req.body);
  if (!body.success || !(await categoryExists(body.data.categoryId))) return invalid(res, "Check the dish details.");
  const [item] = await db.update(menuItemsTable).set(body.data).where(eq(menuItemsTable.id, req.params.itemId)).returning();
  if (item) res.json(item);
  else res.status(404).json({ message: "Dish not found." });
});

// The type comes from the bytes, not from what the browser claims.
function imageType(data: Buffer): string | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

router.post("/admin/images", express.raw({ type: "image/*", limit: "4mb" }), async (req, res) => {
  const contentType = Buffer.isBuffer(req.body) ? imageType(req.body) : null;
  if (!contentType) return invalid(res, "Use a JPG, PNG or WebP photo.");
  // Clears photos that no offer or dish uses any more; the day's grace covers forms still open.
  await db.execute(sql`delete from images where created_at < now() - interval '1 day'
    and not exists (select 1 from offers where image_path = 'api/images/' || images.id)
    and not exists (select 1 from menu_items where image_path = 'api/images/' || images.id)`);
  const [image] = await db.insert(imagesTable).values({ contentType, data: req.body }).returning({ id: imagesTable.id });
  res.status(201).json({ path: `api/images/${image!.id}` });
});

export default router;
