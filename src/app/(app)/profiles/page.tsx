import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import ProfilesPage from "@/components/profiles/page";

export const metadata = {
  title: "Profiles — Avyra",
  description: "Manage family profiles",
};

export default async function Profiles() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [profiles, cookieStore] = await Promise.all([
    prisma.profile.findMany({
      where: { userId: session.user.id, deletedAt: null },
      orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        photoUrl: true,
        gender: true,
        birthDate: true,
        heightCm: true,
        weightKg: true,
        activityLevel: true,
        isSelf: true,
      },
    }),
    cookies(),
  ]);

  const cookieProfileId = cookieStore.get("active-profile-id")?.value;
  const activeProfileId = profiles.some((profile) => profile.id === cookieProfileId)
    ? cookieProfileId!
    : profiles[0]?.id;

  const activeGoal = activeProfileId
    ? await prisma.nutritionGoal.findFirst({
        where: { profileId: activeProfileId, effectiveTo: null },
        orderBy: { effectiveFrom: "desc" },
        select: {
          id: true,
          profileId: true,
          objective: true,
          calories: true,
          protein: true,
          carbs: true,
          fat: true,
          effectiveFrom: true,
        },
      })
    : null;

  return (
    <ProfilesPage
      key={activeProfileId}
      profiles={profiles}
      initialActiveProfileId={activeProfileId}
      initialActiveGoal={activeGoal}
    />
  );
}
