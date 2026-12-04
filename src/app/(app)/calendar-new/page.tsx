import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { getActiveProfile } from "@/lib/auth/active-profile";
import CalendarNewPage from "@/components/calendar-new/page";
import type { NutritionGoalVersion } from "@/components/calendar-new/goals";

export const metadata = {
  title: "Food Diary (New) — Avyra",
  description: "View your daily food intake and nutrition tracking",
};

export default async function CalendarNew() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await getActiveProfile(session.user.id);

  if (!profile) redirect("/login");

  const goalRows = await prisma.nutritionGoal.findMany({
    where: { profileId: profile.id },
    orderBy: { effectiveFrom: "asc" },
    select: {
      id: true,
      calories: true,
      protein: true,
      carbs: true,
      fat: true,
      effectiveFrom: true,
      effectiveTo: true,
    },
  });

  const goals: NutritionGoalVersion[] = goalRows.map((g) => ({
    id: g.id,
    calories: g.calories,
    protein: g.protein,
    carbs: g.carbs,
    fat: g.fat,
    effectiveFrom: g.effectiveFrom.toISOString(),
    effectiveTo: g.effectiveTo ? g.effectiveTo.toISOString() : null,
  }));

  return (
    <CalendarNewPage
      profileId={profile.id}
      profileName={profile.name}
      goals={goals}
    />
  );
}
