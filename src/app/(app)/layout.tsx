import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/app-shell";
import { Toaster } from "@/components/ui/sonner";
import MealLoggingProvider from "@/components/meal-logging/meal-logging-provider";
import { ProfileSetupDialog } from "@/components/profile-setup-dialog";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  // Fetch all user profiles for switcher
  const profiles = await prisma.profile.findMany({
    where: { userId: session.user.id, deletedAt: null },
    orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      isSelf: true,
      photoUrl: true,
      gender: true,
      birthDate: true,
      heightCm: true,
      weightKg: true,
    },
  });

  if (profiles.length === 0) {
    redirect("/login");
  }

  // Get active profile from cookie, fallback to first profile (self)
  const cookieStore = await cookies();
  const activeProfileId = cookieStore.get("active-profile-id")?.value;

  // Verify active profile exists and belongs to user
  let currentProfile = profiles.find((p) => p.id === activeProfileId);

  // Fallback to first profile if cookie is invalid
  if (!currentProfile) {
    currentProfile = profiles[0];
  }

  // Profile is "complete" when the data needed for accurate nutrition
  // recommendations has been filled in.
  const profileComplete =
    currentProfile.gender !== "UNSPECIFIED" &&
    currentProfile.birthDate !== null &&
    currentProfile.heightCm !== null &&
    currentProfile.weightKg !== null;

  // Active goal = one that is currently in effect (no effectiveTo end date).
  const activeGoalCount = await prisma.nutritionGoal.count({
    where: {
      profileId: currentProfile.id,
      effectiveFrom: { lte: new Date() },
      effectiveTo: null,
    },
  });
  const hasGoal = activeGoalCount > 0;

  return (
    <MealLoggingProvider profileId={currentProfile.id}>
      <div className="relative flex min-h-screen flex-col bg-[#f7f5e3]">
        {/* <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-[15vh] opacity-60"
          aria-hidden="true"
        >
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1440 390"
            xmlns="http://www.w3.org/2000/svg"
            className="transition delay-150 duration-300 ease-in-out"
            preserveAspectRatio="none"
          >
            <path
              d="M 0,400 L 0,100 C 268.5,97 537,94 777,94 C 1017,94 1228.5,97 1440,100 L 1440,400 L 0,400 Z"
              stroke="none"
              strokeWidth="0"
              fill="#4caf50"
              fillOpacity="0.53"
              className="transition-all delay-150 duration-300 ease-in-out"
            />
            <path
              d="M 0,400 L 0,233 C 305,208 610,183 850,183 C 1090,183 1265,208 1440,233 L 1440,400 L 0,400 Z"
              stroke="none"
              strokeWidth="0"
              fill="#4caf50"
              fillOpacity="1"
              className="transition-all delay-150 duration-300 ease-in-out"
            />
          </svg>
        </div> */}
        <div className="relative z-10 flex flex-1 flex-col">
          <AppShell
            user={session.user}
            activeProfile={currentProfile}
            profileComplete={profileComplete}
          >
            {children}
          </AppShell>
        </div>
      </div>
      <Toaster />
      <ProfileSetupDialog
        profileId={currentProfile.id}
        profileName={currentProfile.name}
        profileComplete={profileComplete}
        hasGoal={hasGoal}
        disabled
      />
    </MealLoggingProvider>
  );
}
