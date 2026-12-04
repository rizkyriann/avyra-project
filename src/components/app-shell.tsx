"use client";

import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/mobile-sidebar";

interface AppShellProps {
  children: React.ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  activeProfile: {
    name: string;
    isSelf: boolean;
    photoUrl: string | null;
  };
  profileComplete: boolean;
}

export function AppShell({ children, user, activeProfile, profileComplete }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
      <Navbar user={user} onMenuClick={() => setSidebarOpen(true)} />
      <div className="flex flex-1">
        <Sidebar activeProfile={activeProfile} profileComplete={profileComplete} />
        <MobileSidebar
          open={sidebarOpen}
          onOpenChange={setSidebarOpen}
          activeProfile={activeProfile}
          profileComplete={profileComplete}
        />
        <main className="flex-1 overflow-auto max-lg:min-w-0 lg:ml-64">{children}</main>
      </div>
    </>
  );
}
