-- Photos for the five items that had none. Keeps any photo set by hand.
UPDATE "menu_items" SET "image_path" = 'menu-dishes/tiramisu.webp' WHERE "id" = 'tiramisu' AND "image_path" IS NULL;
--> statement-breakpoint
UPDATE "menu_items" SET "image_path" = 'menu-dishes/soft-drinks.webp' WHERE "id" = 'soft-drinks' AND "image_path" IS NULL;
--> statement-breakpoint
UPDATE "menu_items" SET "image_path" = 'menu-dishes/water.webp' WHERE "id" = 'water' AND "image_path" IS NULL;
--> statement-breakpoint
UPDATE "menu_items" SET "image_path" = 'menu-dishes/mineral-water.webp' WHERE "id" = 'mineral-water' AND "image_path" IS NULL;
--> statement-breakpoint
UPDATE "menu_items" SET "image_path" = 'menu-dishes/carbonated-water.webp' WHERE "id" = 'carbonated-water' AND "image_path" IS NULL;
