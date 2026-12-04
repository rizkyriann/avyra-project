import { publicFoodWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { normalizeSourceUrl } from "@/lib/services/recipe-source";

export interface FoodMatch {
  id: string;
  name: string;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  confidence: number;
}

export interface DuplicateRecipeWarning {
  recipeId: string;
  recipeName: string;
}

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreCandidate(query: string, candidate: string): number {
  const normalizedQuery = normalizeName(query);
  const normalizedCandidate = normalizeName(candidate);
  if (normalizedQuery === normalizedCandidate) return 1;
  if (normalizedCandidate.startsWith(normalizedQuery)) return 0.95;
  if (normalizedCandidate.includes(normalizedQuery)) return 0.85;

  const queryTokens = new Set(normalizedQuery.split(" ").filter((token) => token.length > 1));
  const candidateTokens = new Set(normalizedCandidate.split(" ").filter((token) => token.length > 1));
  if (queryTokens.size === 0) return 0;
  const overlap = [...queryTokens].filter((token) => candidateTokens.has(token)).length;
  return overlap / queryTokens.size;
}

export async function findPublicFoodCandidates(normalizedName: string, limit = 5): Promise<FoodMatch[]> {
  const query = normalizeName(normalizedName);
  if (!query) return [];

  const tokens = query.split(" ").filter((token) => token.length > 1);
  const foods = await prisma.food.findMany({
    where: {
      ...publicFoodWhere,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        ...tokens.map((token) => ({ name: { contains: token, mode: "insensitive" as const } })),
      ],
    },
    select: {
      id: true,
      name: true,
      servingType: true,
      servingWeight: true,
      calories: true,
      protein: true,
      carbs: true,
      fat: true,
      fiber: true,
      sugar: true,
      sodium: true,
    },
    take: 100,
  });

  return foods
    .map((food) => ({ ...food, confidence: scoreCandidate(query, food.name) }))
    .filter((food) => food.confidence > 0)
    .sort((left, right) => right.confidence - left.confidence || left.name.localeCompare(right.name))
    .slice(0, limit);
}

export async function findDuplicatePublicRecipe(
  sourceUrl: string | null,
  sourceContentHash: string,
): Promise<DuplicateRecipeWarning | null> {
  const normalizedUrl = normalizeSourceUrl(sourceUrl);
  if (!normalizedUrl) return null;

  const duplicate = await prisma.recipe.findFirst({
    where: {
      userId: null,
      deletedAt: null,
      sourceUrl: normalizedUrl,
      sourceContentHash,
    },
    select: { id: true, name: true },
  });

  return duplicate ? { recipeId: duplicate.id, recipeName: duplicate.name } : null;
}
