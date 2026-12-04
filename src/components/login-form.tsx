import { BadgeCheck, Sparkles, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthPanel } from "@/components/auth-panel";
import SignIn from "@/components/ButtonLogin";

export function LoginForm({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-col", className)} {...props}>
      <AuthPanel>
        <div className="mb-5 text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#4CAF50]/25 bg-[#4CAF50]/5 px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-[#2f9e4f] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Welcome to Avyra
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-[#1b2a17]">Welcome back</h1>
          <p className="mt-1.5 text-sm text-[#3a4a35]/75">
            Sign in to track your nutrition
          </p>
        </div>

        <SignIn />

        <p className="mt-4 text-center text-xs leading-relaxed text-[#3a4a35]/70">
          Your account will be created automatically on first sign-in.
        </p>

        <div className="mt-5 flex items-center justify-center gap-5 border-t border-[#4CAF50]/10 pt-4">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3a4a35]/70">
            <Zap className="h-3.5 w-3.5 text-[#f59e0b]" />
            Instant access
          </span>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3a4a35]/70">
            <BadgeCheck className="h-3.5 w-3.5 text-[#4CAF50]" />
            Free forever
          </span>
        </div>
      </AuthPanel>

      <p className="mt-5 px-4 text-center text-xs leading-relaxed text-[#3a4a35]/70">
        By continuing, you agree to our{" "}
        <a
          href="#"
          className="font-medium text-[#4CAF50] underline underline-offset-4 hover:text-[#43a047]"
        >
          Terms of Service
        </a>{" "}
        and{" "}
        <a
          href="#"
          className="font-medium text-[#4CAF50] underline underline-offset-4 hover:text-[#43a047]"
        >
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}
