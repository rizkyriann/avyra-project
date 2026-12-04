"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button3D } from "react-3d-button";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";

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

interface ProfileDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile | null;
  onProfileDeleted: (profileId: string) => void;
}

export default function ProfileDeleteDialog({
  open,
  onOpenChange,
  profile,
  onProfileDeleted,
}: ProfileDeleteDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    if (!profile) return;

    try {
      setIsLoading(true);

      const res = await fetch(`/api/v1/profiles/${profile.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to delete profile");
      }

      onProfileDeleted(profile.id);
      toast.success("Profile deleted successfully");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden rounded-xl p-2 sm:max-w-md">
        <div className="p-2.5">
          {/* Icon */}
          <div className="bg-destructive/10 mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full">
            <Trash2 className="text-destructive h-8 w-8" />
          </div>

          {/* Title */}
          <h2 className="text-center text-xl font-bold">Delete Profile?</h2>

          {/* Description */}
          <p className="text-muted-foreground mx-auto mt-2 max-w-[260px] text-center text-sm leading-2">
            You&apos;re about to permanently delete
          </p>

          <div className="bg-muted mx-auto mt-3 w-full max-w-[260px] rounded-xl px-4 py-2.5 text-center">
            <p className="text-foreground truncate text-sm font-semibold">{profile?.name}</p>
          </div>

          <p className="text-muted-foreground mx-auto mt-2 max-w-[260px] text-center text-sm leading-2">
            This action <span className="font-semibold">cannot be undone</span>, but your meal
            history will be preserved.
          </p>

          {/* Buttons */}
          <div className="mt-4 flex gap-3">
            <Button3D
              type="secondary"
              size="md"
              rounded="lg"
              disabled={isLoading}
              onPress={() => onOpenChange(false)}
              className="nutrilog-3d-button flex-1"
            >
              Cancel
            </Button3D>
            <Button3D
              type="danger"
              size="md"
              rounded="lg"
              disabled={isLoading}
              loading={isLoading}
              loadingText="Deleting..."
              onPress={handleDelete}
              className="nutrilog-3d-button flex-1"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button3D>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
