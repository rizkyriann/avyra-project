"use client";

import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { Button3D } from "react-3d-button";
import { ArrowLeft, Home, PawPrint } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-7 px-6 py-12 text-center">
      {/* Dog eating animation */}
      <div className="relative flex h-48 w-48 items-center justify-center">
        <div
          className="bg-primary/5 absolute inset-0 animate-ping rounded-full"
          style={{ animationDuration: "2s" }}
        />
        <div className="bg-muted/60 relative flex h-40 w-40 items-center justify-center rounded-full shadow-sm">
          <DotLottieReact src="/eating-dog.lottie" autoplay loop className="h-36 w-36" />
        </div>
        <span
          className="bg-accent text-accent-foreground absolute -top-1 -right-1 flex size-9 items-center justify-center rounded-full shadow-sm"
          aria-hidden="true"
        >
          <PawPrint className="size-4" />
        </span>
      </div>

      {/* Copy */}
      <div className="space-y-2">
        <p className="text-primary text-xs font-bold tracking-[0.2em] uppercase">
          404 · Page not found
        </p>
        <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
          This page has been eaten!
        </h1>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
          Looks like you wandered into the kitchen — the page you&apos;re looking for isn&apos;t
          here. Maybe our pup already had a snack. Let&apos;s head back to the table.
        </p>
      </div>

      {/* CTAs */}
      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <Button3D
          type="success"
          size="lg"
          rounded="lg"
          href="/dashboard"
          before={<Home className="size-4" aria-hidden="true" />}
          className="nutrilog-3d-button"
        >
          Back to Dashboard
        </Button3D>
        <Button3D
          type="secondary"
          size="lg"
          rounded="lg"
          href="/"
          before={<ArrowLeft className="size-4" aria-hidden="true" />}
          className="nutrilog-3d-button"
        >
          Go Home
        </Button3D>
      </div>
    </main>
  );
}
