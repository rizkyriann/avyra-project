import Image from "next/image";

interface AuthSplitLayoutProps {
  children: React.ReactNode;
}

/**
 * AuthSplitLayout — layout dua kolom untuk halaman auth.
 * Kiri: gambar latar full-bleed (murni, tanpa ornamen).
 * Kanan: area form login yang di-passing lewat `children`.
 */
export function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-svh overflow-hidden bg-[#FFF8EE]">
      {/* Left — full-bleed image panel (desktop only) */}
      <aside className="relative hidden w-[44%] shrink-0 overflow-hidden lg:block">
        <Image
          src="/background_hero.jpg"
          alt="Healthy food ingredients"
          fill
          priority
          className="object-cover"
        />
      </aside>

      {/* Right — form panel */}
      <main className="relative flex flex-1 overflow-x-hidden overflow-y-auto">
        {/* Soft decorative blobs (clipped, never cause page overflow) */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#4CAF50]/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#fbbf24]/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 m-auto w-full max-w-sm px-6 py-10 md:px-10 xl:max-w-md">
          {/* Mobile brand */}
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <Image
              src="/avyra.svg"
              alt="Avyra"
              width={110}
              height={36}
              className="h-9 w-auto"
            />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
