"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

export function AdminLogoutButton() {
  return (
    <Button
      variant="outline"
      onClick={() => void signOut({ callbackUrl: "/login-admin" })}
      aria-label="Logout"
      className="hover:bg-destructive/10 hover:text-destructive h-8 gap-1.5 px-3.5 text-sm font-medium transition-colors"
    >
      <LogOut className="size-3.5" aria-hidden="true" />
      Logout
    </Button>
  );
}
