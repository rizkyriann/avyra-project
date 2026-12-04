-- Add the second recipe nutrition mode without changing existing manual recipes.
CREATE TYPE "RecipeNutritionSource" AS ENUM ('FOOD_DATABASE', 'AI_ESTIMATED');

ALTER TABLE "Recipe"
ADD COLUMN "sourceRawText" TEXT,
ADD COLUMN "nutritionSource" "RecipeNutritionSource" NOT NULL DEFAULT 'FOOD_DATABASE',
ADD COLUMN "nutritionConfidence" DOUBLE PRECISION,
ADD COLUMN "nutritionNote" TEXT;

-- AI imported ingredients preserve source text and do not require Food rows.
ALTER TABLE "RecipeIngredient"
ADD COLUMN "normalizedName" TEXT,
ADD COLUMN "quantityText" TEXT,
ALTER COLUMN "foodId" DROP NOT NULL,
ALTER COLUMN "weightGrams" DROP NOT NULL;
