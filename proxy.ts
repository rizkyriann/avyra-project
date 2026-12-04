import { auth } from "@/lib/auth/auth";

/**
 * Middleware: Protect all authenticated routes
 * 
 * Routes protected by this middleware:
 * - /dashboard/* and all (app) group routes (calendar, recipes, profiles, settings, etc.)
 * - /admin/* and admin routes (protected by role check in layout.tsx)
 * 
 * Routes allowed without auth:
 * - /login (public auth page)
 * - /demo (public dashboard demo)
 * - /terms-of-service, /privacy-policy (public content)
 * - /api/* (handled by route-level auth checks)
 * - /_next/*, /public/*, /favicon.ico (static assets)
 * 
 * Pattern explanation:
 * - Negative lookahead excludes specific paths
 * - Catch-all approach prevents bypasses
 * - Individual route handlers have their own auth() checks (belt-and-suspenders)
 */
export default auth((req) => {
  if (!req.auth) {
    return Response.redirect(new URL("/login", req.url));
  }
});

export const config = {
  matcher: [
    // Protect all app routes except static assets and public pages
    "/((?!api|_next/static|_next/image|favicon.ico|login|demo|terms|privacy|public).*)",
  ],
};
