import { forbidden } from "next/navigation";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  // Non-admin dapat halaman 403 (app/forbidden.tsx)
  if (session.user.role !== "ADMIN") {
    forbidden();
  }

  return <>{children}</>;
}
