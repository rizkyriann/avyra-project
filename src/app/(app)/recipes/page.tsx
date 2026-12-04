import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import RecipesPage from "@/components/recipes/page";

export const metadata = {
  title: "Recipes — Avyra",
  description: "Create and manage your recipes",
};

export default async function Recipes() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await prisma.profile.findFirst({
    where: { userId: session.user.id, deletedAt: null },
    orderBy: { isSelf: "desc" },
    select: { id: true },
  });

  if (!profile) redirect("/login");

  // Fetch user's recipes
  const recipes = await prisma.recipe.findMany({
    where: { userId: session.user.id, deletedAt: null },
    select: {
      id: true,
      name: true,
      description: true,
      photoUrl: true,
      caloriesPerServe: true,
      proteinPerServe: true,
      carbsPerServe: true,
      fatPerServe: true,
      totalServings: true,
      cookedWeightGrams: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return <RecipesPage profileId={profile.id} initialRecipes={recipes} />;
}
