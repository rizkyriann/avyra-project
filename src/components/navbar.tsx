"use client";

import { signOut } from "next-auth/react";
import Image from "next/image";
import { LogOut, Menu } from "lucide-react";
import { Button3D } from "react-3d-button";

interface NavbarProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  onMenuClick?: () => void;
}

export function Navbar({ user, onMenuClick }: NavbarProps) {
  const initials = user.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 shadow-md backdrop-blur">
      <div className="lg:pl-64">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          {/* Hamburger Menu (Mobile Only) */}
          <button
            onClick={onMenuClick}
            className="text-foreground hover:bg-muted flex size-10 items-center justify-center rounded-lg transition-colors max-sm:size-11 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>

          {/* User + Logout */}
          <div className="ml-auto flex items-center gap-2">
            <div className="bg-muted/50 flex h-10 items-center gap-2 rounded-lg px-2 py-1">
              {user.image ? (
                <Image
                  src={user.image}
                  alt={user.name ?? "User"}
                  width={30}
                  height={30}
                  className="ring-background !size-[30px] shrink-0 rounded-full object-cover ring-2"
                />
              ) : (
                <div className="bg-primary/10 text-primary flex size-[30px] shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                  {initials}
                </div>
              )}
              <div className="hidden flex-col sm:flex">
                <span className="text-sm leading-tight font-medium">{user.name}</span>
                {user.email && (
                  <span className="text-muted-foreground/70 max-w-[140px] truncate text-xs">
                    {user.email}
                  </span>
                )}
              </div>
            </div>
            <Button3D
              type="danger"
              size="md"
              rounded="md"
              onPress={() => signOut({ callbackUrl: "/login" })}
              aria-label="Logout"
              before={<LogOut className="size-3" aria-hidden="true" />}
              className="nutrilog-3d-button h-10"
            >
              Logout
            </Button3D>
          </div>
        </div>
      </div>
    </header>
  );
}
