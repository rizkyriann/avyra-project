"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Profile {
  id: string;
  name: string;
  isSelf: boolean;
}

interface ProfileSwitcherProps {
  profiles: Profile[];
  currentProfileId: string;
}

export function ProfileSwitcher({ profiles, currentProfileId }: ProfileSwitcherProps) {
  const router = useRouter();
  const [selectedProfile, setSelectedProfile] = useState(currentProfileId);

  const handleProfileChange = async (profileId: string | null) => {
    if (!profileId) return;
    
    try {
      const response = await fetch("/api/v1/profiles/active", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId }),
      });

      if (!response.ok) {
        throw new Error("Failed to switch profile");
      }

      setSelectedProfile(profileId);
      router.refresh();
    } catch (error) {
      console.error("Error switching profile:", error);
    }
  };

  const currentProfile = profiles.find((p) => p.id === selectedProfile);

  return (
    <div className="flex items-center gap-2">
      <User className="h-4 w-4 text-muted-foreground" />
      <Select value={selectedProfile} onValueChange={handleProfileChange}>
        <SelectTrigger className="h-9 w-[180px] border-[#4CAF50]/30">
          <SelectValue>
            {currentProfile?.name || "Select profile"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {profiles.map((profile) => (
            <SelectItem key={profile.id} value={profile.id}>
              <div className="flex items-center gap-2">
                <span>{profile.name}</span>
                {profile.isSelf && (
                  <span className="text-xs text-muted-foreground">(You)</span>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
