import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import GoalsPage from "@/components/goals/page";

export const metadata = {
  title: "Nutrition Goals — Avyra",
  description: "Set and manage your nutrition goals",
};

export default async function Goals() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const cookieStore = await cookies();
  const activeProfileId = cookieStore.get("active-profile-id")?.value;

  const profile = await prisma.profile.findFirst({
    where: {
      userId: session.user.id,
      deletedAt: null,
      ...(activeProfileId ? { id: activeProfileId } : {}),
    },
    orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      birthDate: true,
      heightCm: true,
      weightKg: true,
      activityLevel: true,
    },
  });

  const fallbackProfile = profile
    ? null
    : await prisma.profile.findFirst({
        where: { userId: session.user.id, deletedAt: null },
        orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          birthDate: true,
          heightCm: true,
          weightKg: true,
          activityLevel: true,
        },
      });
  const selectedProfile = profile ?? fallbackProfile;

  if (!selectedProfile) redirect("/login");

  // Fetch current goal
  const currentGoal = await prisma.nutritionGoal.findFirst({
    where: {
      profileId: selectedProfile.id,
      effectiveFrom: { lte: new Date() },
      effectiveTo: null,
    },
    orderBy: { effectiveFrom: "desc" },
  });

  return (
    <GoalsPage profileId={selectedProfile.id} profile={selectedProfile} currentGoal={currentGoal} />
  );
}
