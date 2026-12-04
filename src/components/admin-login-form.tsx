"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Lock, ShieldCheck, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthPanel } from "@/components/auth-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminLoginForm({ className, ...props }: React.ComponentProps<"div">) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid username or password");
        return;
      }

      // Login successful, redirect to admin dashboard
      router.push("/admin/audit-log");
      router.refresh();
    } catch (err) {
      setError("An error occurred. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col", className)} {...props}>
      <AuthPanel>
        <div className="mb-5 text-center">
          <span className="mx-auto mb-3 grid h-9 w-9 place-items-center rounded-xl border border-[#4CAF50]/25 bg-[#4CAF50]/10">
            <ShieldCheck className="h-4 w-4 text-[#4CAF50]" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-[#1b2a17]">Admin Login</h1>
          <p className="mt-1.5 text-sm text-[#3a4a35]/75">
            Sign in to access the admin dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-sm font-medium text-[#1b2a17]">
              Username
            </Label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#3a4a35]/50"
                aria-hidden="true"
              />
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                className="h-11 rounded-lg border-[#4CAF50]/30 bg-white pl-9 text-sm shadow-sm focus-visible:border-[#4CAF50] focus-visible:ring-[#4CAF50]/20"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium text-[#1b2a17]">
              Password
            </Label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#3a4a35]/50"
                aria-hidden="true"
              />
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="h-11 rounded-lg border-[#4CAF50]/30 bg-white pl-9 text-sm shadow-sm focus-visible:border-[#4CAF50] focus-visible:ring-[#4CAF50]/20"
                required
              />
            </div>
          </div>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
          <Button
            type="submit"
            disabled={isLoading}
            className="h-11 w-full bg-[#4CAF50] text-sm font-semibold text-white shadow-md shadow-[#4CAF50]/20 transition hover:bg-[#43a047] active:scale-[0.99]"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-[#4CAF50]/10 pt-4">
          <Lock className="h-3 w-3 text-[#4CAF50]/70" aria-hidden="true" />
          <p className="text-xs text-[#3a4a35]/70">Admin credentials only</p>
        </div>
      </AuthPanel>
    </div>
  );
}
