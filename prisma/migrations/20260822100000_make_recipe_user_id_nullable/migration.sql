-- Allow recipes with userId = NULL to represent admin-managed public recipes.
ALTER TABLE "Recipe"
ALTER COLUMN "userId" DROP NOT NULL;
