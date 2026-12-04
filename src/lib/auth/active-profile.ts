import { cookies } from "next/headers";
import { prisma } from "@/lib/db/prisma";

const activeProfileSelect = {
  id: true,
  name: true,
  isSelf: true,
  photoUrl: true,
} as const;

export async function getActiveProfile(userId: string) {
  const cookieStore = await cookies();
  const activeProfileId = cookieStore.get("active-profile-id")?.value;

  const profile = await prisma.profile.findFirst({
    where: {
      userId,
      deletedAt: null,
      ...(activeProfileId ? { id: activeProfileId } : {}),
    },
    orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    select: activeProfileSelect,
  });

  if (profile) return profile;

  return prisma.profile.findFirst({
    where: { userId, deletedAt: null },
    orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    select: activeProfileSelect,
  });
}
