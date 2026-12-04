import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import DashboardPage from "@/components/dashboard/page";

export const metadata = {
  title: "Dashboard — Avyra",
  description: "Your nutrition dashboard with daily summaries and insights",
};

export default async function Dashboard() {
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
      gender: true,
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
          gender: true,
          birthDate: true,
          heightCm: true,
          weightKg: true,
          activityLevel: true,
        },
      });
  const selectedProfile = profile ?? fallbackProfile;

  if (!selectedProfile) redirect("/login");

  const activeGoal = await prisma.nutritionGoal.findFirst({
    where: {
      profileId: selectedProfile.id,
      effectiveFrom: { lte: new Date() },
      effectiveTo: null,
    },
    orderBy: { effectiveFrom: "desc" },
  });

  return (
    <DashboardPage
      profileId={selectedProfile.id}
      goal={activeGoal}
      profileComplete={
        selectedProfile.gender !== "UNSPECIFIED" &&
        selectedProfile.birthDate !== null &&
        selectedProfile.heightCm !== null &&
        selectedProfile.weightKg !== null
      }
      hasGoal={Boolean(activeGoal)}
      profile={selectedProfile}
    />
  );
}
