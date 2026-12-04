import type { Prisma } from "@/generated/prisma/client";

/** Foods available to a user-owned recipe or meal log. */
export function accessibleFoodWhere(userId: string): Prisma.FoodWhereInput {
  return {
    deletedAt: null,
    OR: [{ userId: null }, { userId }],
  };
}

/** Foods allowed in admin-managed public recipes. */
export const publicFoodWhere: Prisma.FoodWhereInput = {
  deletedAt: null,
  userId: null,
};

/** Recipes available in the public collection.
 *
 * AI recipes intentionally contain source-only ingredients without Food rows,
 * while database recipes must still reference active public Foods.
 */
export const publicRecipeWhere = {
  userId: null,
  deletedAt: null,
  OR: [
    { nutritionSource: "AI_ESTIMATED" as const },
    {
      nutritionSource: "FOOD_DATABASE" as const,
      ingredients: { every: { food: publicFoodWhere } },
    },
  ],
} satisfies Prisma.RecipeWhereInput;

/** Recipes a user may discover and use as a meal-log source. */
export function accessibleRecipeWhere(userId: string) {
  return {
    deletedAt: null,
    OR: [
      publicRecipeWhere,
      {
        userId,
        deletedAt: null,
        OR: [
          { nutritionSource: "AI_ESTIMATED" as const },
          {
            nutritionSource: "FOOD_DATABASE" as const,
            ingredients: { every: { food: accessibleFoodWhere(userId) } },
          },
        ],
      },
    ],
  } satisfies Prisma.RecipeWhereInput;
}
