import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Forbidden() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-muted-foreground text-sm font-medium">403</p>
      <h1 className="text-2xl font-semibold tracking-tight">Access denied</h1>
      <p className="text-muted-foreground max-w-sm text-sm">
        You are not authorized to access this page. This area is restricted to
        administrators.
      </p>
      <Link href="/dashboard">
        <Button variant="outline">
          Back to dashboard
        </Button>
      </Link>
    </main>
  );
}
