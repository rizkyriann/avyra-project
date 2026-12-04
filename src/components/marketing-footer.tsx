import Image from "next/image";
import Link from "next/link";

const productLinks = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Family profiles", href: "/#family" },
  { label: "Features", href: "/#features" },
  { label: "Product demo", href: "/demo" },
];

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "Terms of service", href: "/terms-of-service" },
];

export function MarketingFooter() {
  return (
    <footer className="border-primary/20 bg-secondary/30 text-foreground border-t">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-2 py-12 sm:grid-cols-[1.3fr_0.7fr_0.7fr] sm:px-4 lg:px-10">
        <div className="max-w-sm">
          <Link
            href="/"
            aria-label="Avyra home"
            className="inline-flex items-center gap-2.5 rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <Image src="/avyra.svg" alt="Avyra" width={75} height={24} className="h-6 w-auto" />
          </Link>
          <p className="text-muted-foreground mt-4 text-sm leading-relaxed">
            Simple nutrition tracking for Indonesian households, with automatic calculations and
            separate goals for every family member.
          </p>
        </div>

        <div>
          <h2 className="text-foreground text-sm font-bold">Product</h2>
          <ul className="mt-4 space-y-3">
            {productLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-muted-foreground hover:text-primary text-sm transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-foreground text-sm font-bold">Company</h2>
          <ul className="mt-4 space-y-3">
            {companyLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-muted-foreground hover:text-primary text-sm transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-primary/20 border-t">
        <div className="text-muted-foreground mx-auto flex w-full max-w-7xl flex-col gap-2 px-2 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-4 lg:px-10">
          <p>&copy; {new Date().getFullYear()} Avyra.</p>
          <p>Free forever. Built for everyday meals.</p>
        </div>
      </div>
    </footer>
  );
}
