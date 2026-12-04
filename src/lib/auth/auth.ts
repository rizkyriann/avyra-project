import { timingSafeEqual } from "node:crypto";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";

import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db/prisma";

// Perbandingan constant-time untuk kredensial admin (anti timing attack).
// Kredensial ambil dari env, bukan hardcoded di source.
function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

function isAdmin(username: string, password: string) {
  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPass) return false;
  return safeEqual(username, expectedUser) && safeEqual(password, expectedPass);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),

  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    Credentials({
      name: "Admin",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const username = credentials?.username as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!username || !password) return null;
        if (!isAdmin(username, password)) return null;

        // Admin diwakili row User role ADMIN yang nyata di DB supaya
        // FK AuditLog.adminId (→ User.id) tetap valid.
        const email = process.env.ADMIN_EMAIL ?? "admin@nutrilog.local";
        const admin = await prisma.user.upsert({
          where: { email },
          create: { email, name: "Admin", role: "ADMIN" },
          update: { role: "ADMIN" },
        });

        return {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: admin.role as "ADMIN",
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    // Simpan id + role di JWT saat login (user hanya tersedia saat sign-in).
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "USER";
        token.picture = user.image;
      }
      return token;
    },
    // Expose id + role ke session supaya bisa dipakai role-check (admin).
    session({ session, token }) {
      if (token.id) session.user.id = token.id as string;
      session.user.role = (token.role as "USER" | "ADMIN") ?? "USER";
      session.user.image = token.picture as string | null;
      return session;
    },
  },

  events: {
    // Auto-create default Profile (isSelf=true) saat login pertama kali.
    // Idempotent: cek dulu apakah user sudah punya profile, jadi login
    // berulang tidak membuat duplikat.
    async signIn({ user }) {
      if (!user.id) return;

      const existingProfiles = await prisma.profile.count({
        where: { userId: user.id },
      });

      if (existingProfiles === 0) {
        await prisma.profile.create({
          data: {
            userId: user.id,
            name: user.name ?? user.email?.split("@")[0] ?? "Me",
            isSelf: true,
          },
        });
      }
    },
  },
});
