import { cn } from "@/lib/utils";

interface AuthPanelProps extends React.ComponentProps<"div"> {
  children: React.ReactNode;
}

/**
 * AuthPanel — kartu auth modern yang dipakai bersama di halaman login
 * dan login admin: border tegas, aksen gradien di atas, pola titik halus,
 * serta padding yang ringkas. Murni presentasional, tanpa logic.
 */
export function AuthPanel({ children, className, ...props }: AuthPanelProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#4CAF50]/25 bg-white shadow-xl shadow-[#1b2a17]/5",
        className
      )}
      {...props}
    >
      {/* Accent bar */}
      <div
        className="h-1.5 bg-gradient-to-r from-[#4CAF50] via-[#8ee291] to-[#fbbf24]"
        aria-hidden="true"
      />
      {/* Subtle dot pattern */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(27,42,23,0.08)_1px,transparent_0)] [background-size:18px_18px]"
        aria-hidden="true"
      />
      <div className="relative p-6 md:p-7">{children}</div>
    </div>
  );
}
