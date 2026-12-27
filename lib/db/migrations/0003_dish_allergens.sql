ALTER TABLE "menu_items" ADD COLUMN "allergens" text[];
--> statement-breakpoint
-- The list that used to live in the website code.
UPDATE "menu_items" SET "allergens" = v.allergens FROM (VALUES
  ('arancini', ARRAY['gluten', 'milk', 'egg']::text[]),
  ('chili-shrimp', ARRAY['crustaceans']::text[]),
  ('mushroom-soup', ARRAY['milk']::text[]),
  ('pumpkin-soup', ARRAY['milk']::text[]),
  ('burrata-salad', ARRAY['milk']::text[]),
  ('portobello-shrimp-salad', ARRAY['crustaceans']::text[]),
  ('margherita-pizza', ARRAY['gluten', 'milk']::text[]),
  ('diavola-pizza', ARRAY['gluten', 'milk']::text[]),
  ('beef-bianco-pizza', ARRAY['gluten', 'milk', 'nuts']::text[]),
  ('chicken-polo-pizza', ARRAY['gluten', 'milk']::text[]),
  ('truffle-pizza', ARRAY['gluten', 'milk']::text[]),
  ('pesto-pizza', ARRAY['gluten', 'milk', 'nuts']::text[]),
  ('seafood-spaghetti', ARRAY['gluten', 'fish', 'crustaceans', 'molluscs']::text[]),
  ('penne-rose', ARRAY['gluten', 'milk']::text[]),
  ('rigatoni-pesto', ARRAY['gluten', 'milk', 'nuts']::text[]),
  ('funghi-risotto', ARRAY['milk']::text[]),
  ('truffle-fettuccine', ARRAY['gluten', 'milk', 'egg']::text[]),
  ('beef-bianco', ARRAY['milk']::text[]),
  ('grilled-salmon', ARRAY['fish', 'milk']::text[]),
  ('chicken-pesto-roulade', ARRAY['milk', 'nuts']::text[]),
  ('tiramisu', ARRAY['gluten', 'milk', 'egg']::text[]),
  ('flat-white', ARRAY['milk']::text[]),
  ('orange-juice', ARRAY[]::text[]),
  ('coffee-americano', ARRAY[]::text[]),
  ('iced-americano', ARRAY[]::text[]),
  ('soft-drinks', ARRAY[]::text[]),
  ('water', ARRAY[]::text[]),
  ('mineral-water', ARRAY[]::text[]),
  ('carbonated-water', ARRAY[]::text[])
) AS v(id, allergens) WHERE "menu_items"."id" = v.id;
