-- Add source fidelity and import status metadata for recipes.
CREATE TYPE "RecipeSourceStatus" AS ENUM ('NONE', 'ORIGINAL', 'MODIFIED');

ALTER TABLE "Recipe"
ADD COLUMN "importArtifactId" TEXT,
ADD COLUMN "sourceTitle" TEXT,
ADD COLUMN "sourceInstructions" TEXT,
ADD COLUMN "sourceSiteName" TEXT,
ADD COLUMN "sourceUrl" TEXT,
ADD COLUMN "sourceServingsText" TEXT,
ADD COLUMN "sourceFetchedAt" TIMESTAMP(3),
ADD COLUMN "sourceContentHash" TEXT,
ADD COLUMN "sourceSnapshotStatus" "RecipeSourceStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN "nutritionIsEstimated" BOOLEAN NOT NULL DEFAULT false;

-- Existing ingredient order is not recoverable, so use the stable legacy id order.
ALTER TABLE "RecipeIngredient"
ADD COLUMN "position" INTEGER,
ADD COLUMN "sourceText" TEXT,
ADD COLUMN "weightIsEstimated" BOOLEAN NOT NULL DEFAULT false;

WITH ranked_ingredients AS (
  SELECT
    "id",
    (ROW_NUMBER() OVER (PARTITION BY "recipeId" ORDER BY "id") - 1)::INTEGER AS "position"
  FROM "RecipeIngredient"
)
UPDATE "RecipeIngredient" AS ingredient
SET "position" = ranked."position"
FROM ranked_ingredients AS ranked
WHERE ingredient."id" = ranked."id";

ALTER TABLE "RecipeIngredient"
ALTER COLUMN "position" SET NOT NULL;

CREATE UNIQUE INDEX "Recipe_importArtifactId_key" ON "Recipe"("importArtifactId");
CREATE UNIQUE INDEX "RecipeIngredient_recipeId_position_key"
ON "RecipeIngredient"("recipeId", "position");
