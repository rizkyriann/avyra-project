"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, UserRound } from "lucide-react";
import { Button3D } from "react-3d-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn, getInitials } from "@/lib/utils";
import { toast } from "sonner";
import ProfileFormDialog from "./profile-form-dialog";
import ProfileDeleteDialog from "./profile-delete-dialog";
import ActivityLevelDialog from "./activity-level-dialog";
import PersonalInfoCard from "./personal-info-card";
import NutritionTargetCard from "./nutrition-target-card";
import type { NutritionGoal } from "./nutrition-target-card";

interface Profile {
  id: string;
  name: string;
  photoUrl: string | null;
  gender: string;
  birthDate: Date | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string;
  isSelf: boolean;
}

interface ProfilesPageProps {
  profiles: Profile[];
  initialActiveProfileId?: string;
  initialActiveGoal: NutritionGoal | null;
}

const activityLabels: Record<string, string> = {
  SEDENTARY: "Sedentary",
  LIGHT: "Lightly active",
  MODERATE: "Moderately active",
  ACTIVE: "Active",
  VERY_ACTIVE: "Very active",
};

function genderLabel(gender: string) {
  if (gender === "MALE") return "Laki-laki";
  if (gender === "FEMALE") return "Perempuan";
  return "Belum diisi";
}

export default function ProfilesPage({
  profiles,
  initialActiveProfileId,
  initialActiveGoal,
}: ProfilesPageProps) {
  const router = useRouter();
  const [isSwitchingProfile, startProfileTransition] = useTransition();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [profilesState, setProfilesState] = useState(profiles);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(
    profiles.find((profile) => profile.id === initialActiveProfileId) || profiles[0] || null,
  );

  const handleDelete = (profile: Profile) => {
    setSelectedProfile(profile);
    setIsDeleteOpen(true);
  };

  const handleAddNew = () => {
    setSelectedProfile(null);
    setIsFormOpen(true);
  };

  const handleProfileUpdated = (updatedProfile: Profile) => {
    const exists = profilesState.some((p) => p.id === updatedProfile.id);
    if (exists) {
      setProfilesState(profilesState.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      if (activeProfile?.id === updatedProfile.id) {
        setActiveProfile(updatedProfile);
      }
    } else {
      setProfilesState([...profilesState, updatedProfile]);
    }
    setIsFormOpen(false);
    setSelectedProfile(null);
  };

  const handleProfileDeleted = (profileId: string) => {
    setProfilesState(profilesState.filter((p) => p.id !== profileId));
    if (activeProfile?.id === profileId) {
      setActiveProfile(profilesState.find((p) => p.id !== profileId) || null);
    }
    setIsDeleteOpen(false);
    setSelectedProfile(null);
  };

  const handleSelectProfile = (profile: Profile) => {
    if (profile.id === activeProfile?.id || isSwitchingProfile) return;

    startProfileTransition(async () => {
      try {
        const response = await fetch("/api/v1/profiles/active", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId: profile.id }),
        });

        if (!response.ok) throw new Error("Profile switch failed");

        setActiveProfile(profile);
        router.refresh();
      } catch {
        toast.error("Profil tidak dapat dipilih. Silakan coba lagi.");
      }
    });
  };

  const handleSelectActivityLevel = async (level: string) => {
    if (!activeProfile || activeProfile.activityLevel === level) {
      setIsActivityOpen(false);
      return;
    }

    try {
      const response = await fetch(`/api/v1/profiles/${activeProfile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityLevel: level }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Gagal memperbarui tingkat aktivitas");
      }

      const updatedProfile = await response.json();
      setProfilesState(profilesState.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      setActiveProfile(updatedProfile);
      setIsActivityOpen(false);
      toast.success("Tingkat aktivitas berhasil diperbarui");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-8 sm:py-4">
        <header className="border-primary/20 bg-primary/5 relative mb-5 overflow-hidden rounded-2xl border px-4 py-2 sm:px-5 sm:py-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0">
                <p className="text-primary mb-0.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                  Akun keluarga
                </p>
                <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                  Profil & keluarga
                </h1>
                <p className="text-muted-foreground mt-0.5 max-w-xl text-sm leading-relaxed">
                  Kelola informasi kesehatan setiap anggota keluarga di satu tempat.
                </p>
                <span className="text-primary bg-background/70 border-primary/20 mt-2 inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold">
                  {profilesState.length} profil terhubung
                </span>
              </div>
            </div>
            <Button3D
              type="success"
              size="lg"
              rounded="lg"
              onPress={handleAddNew}
              before={<Plus className="size-4" aria-hidden="true" />}
              className="nutrilog-3d-button w-full min-w-[160px] sm:w-auto"
            >
              Tambah profil
            </Button3D>
          </div>
        </header>

        <section className="mb-3" aria-labelledby="family-profiles-heading">
          <div className="mb-1 flex items-center justify-between gap-4">
            <div>
              <h2 id="family-profiles-heading" className="text-lg font-semibold sm:text-xl">
                Anggota keluarga
              </h2>
              <p className="text-muted-foreground mt-1 mb-1 text-sm">
                {profilesState.length} profil terhubung
              </p>
            </div>
          </div>

          {profilesState.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {profilesState.map((profile) => {
                const isActive = activeProfile?.id === profile.id;
                return (
                  <Card
                    key={profile.id}
                    className={cn(
                      "border-muted bg-card text-foreground ring-muted/50 relative gap-0 overflow-hidden rounded-xl border-2 p-0 shadow-lg ring-2 transition-[box-shadow,transform]",
                      isActive ? "" : "hover:-translate-y-0.5 hover:shadow-xl",
                    )}
                  >
                    <div className={cn("h-1 w-full", isActive ? "bg-primary" : "bg-muted")} />

                    <div className="flex flex-1 flex-col p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={cn(
                            "flex size-14 items-center justify-center rounded-lg border text-xl font-bold",
                            isActive
                              ? "border-primary/20 bg-primary/10 text-primary"
                              : "border-border bg-muted/60 text-muted-foreground",
                          )}
                          aria-hidden="true"
                        >
                          {getInitials(profile.name)}
                        </div>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {profile.isSelf ? (
                            <span className="bg-primary/10 text-primary rounded-full px-2 py-1 text-[10px] font-bold tracking-wider uppercase">
                              Anda
                            </span>
                          ) : null}
                          {isActive ? (
                            <span className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold tracking-wider uppercase">
                              <Check className="size-3" aria-hidden="true" />
                              Aktif
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <h3 className="mt-3 truncate text-base font-semibold">{profile.name}</h3>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {profile.isSelf ? "Profil utama" : "Profil keluarga"}
                      </p>

                      <dl className="border-border/70 mt-3 grid grid-cols-2 gap-x-3 border-t pt-2.5">
                        <div className="min-w-0">
                          <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                            Gender
                          </dt>
                          <dd className="text-foreground mt-0.5 truncate text-xs font-semibold">
                            {genderLabel(profile.gender)}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                            Aktivitas
                          </dt>
                          <dd className="text-foreground mt-0.5 truncate text-xs font-semibold">
                            {activityLabels[profile.activityLevel] ?? "Belum diisi"}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="border-border/70 border-t p-2">
                      {isActive ? (
                        <Button3D
                          type="success"
                          size="sm"
                          rounded="lg"
                          disabled
                          before={<Check className="size-3.5" aria-hidden="true" />}
                          className="nutrilog-3d-button w-full"
                          containerProps={{ "aria-current": "true" }}
                        >
                          Profil terpilih
                        </Button3D>
                      ) : (
                        <Button3D
                          type="success"
                          size="md"
                          rounded="lg"
                          onPress={() => handleSelectProfile(profile)}
                          disabled={isSwitchingProfile}
                          loading={isSwitchingProfile}
                          loadingText="Memilih..."
                          className="nutrilog-3d-button w-full"
                        >
                          Pilih profil
                        </Button3D>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="border-muted bg-card ring-muted/50 items-center justify-center gap-0 rounded-xl border-2 px-6 py-14 text-center shadow-lg ring-2">
              <div className="bg-primary/10 text-primary mb-4 flex h-12 w-12 items-center justify-center rounded-xl">
                <UserRound className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Belum ada profil</h3>
                <p className="text-muted-foreground mt-1 mb-5 text-sm">
                  Tambahkan profil untuk mulai mencatat kebutuhan nutrisi.
                </p>
                <Button onClick={handleAddNew} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Buat profil pertama
                </Button>
              </div>
            </Card>
          )}
        </section>

        {activeProfile && (
          <section aria-labelledby="active-profile-heading">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="h-full space-y-4 xl:col-span-7">
                <PersonalInfoCard
                  profile={activeProfile}
                  profilesCount={profilesState.length}
                  onDelete={() => handleDelete(activeProfile)}
                  onActivityClick={() => setIsActivityOpen(true)}
                  onProfileUpdated={handleProfileUpdated}
                />
              </div>

              <div className="h-full xl:col-span-5">
                <NutritionTargetCard goal={initialActiveGoal} />
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Dialogs */}
      <ProfileFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        profile={selectedProfile}
        onProfileUpdated={handleProfileUpdated}
      />

      <ProfileDeleteDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        profile={selectedProfile}
        onProfileDeleted={handleProfileDeleted}
      />

      <ActivityLevelDialog
        open={isActivityOpen}
        onOpenChange={setIsActivityOpen}
        profile={activeProfile}
        onSelect={handleSelectActivityLevel}
      />
    </div>
  );
}
