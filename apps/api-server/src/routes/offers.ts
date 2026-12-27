import { and, desc, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { GetOffersResponse } from "@workspace/api-zod";
import { db, imagesTable, offersTable } from "@workspace/db";
import { getDatabaseState } from "../lib/database-state";

const router: IRouter = Router();
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

router.get("/offers", async (_req, res) => {
  if (getDatabaseState() !== "ready") {
    res.json({ offers: [] });
    return;
  }
  const today = sql`(now() at time zone 'Asia/Riyadh')::date`;
  const offers = await db
    .select()
    .from(offersTable)
    .where(
      and(
        eq(offersTable.active, true),
        or(isNull(offersTable.startsOn), lte(offersTable.startsOn, today)),
        or(isNull(offersTable.endsOn), gte(offersTable.endsOn, today)),
      ),
    )
    .orderBy(desc(offersTable.createdAt));
  res.json(GetOffersResponse.parse({ offers }));
});

router.get("/images/:id", async (req, res) => {
  const [image] = uuidPattern.test(req.params.id)
    ? await db.select().from(imagesTable).where(eq(imagesTable.id, req.params.id)).limit(1)
    : [];
  if (!image) {
    res.status(404).json({ message: "Image not found." });
    return;
  }
  res.set({
    "Content-Type": image.contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  res.send(image.data);
});

export default router;
