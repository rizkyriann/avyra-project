import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import "react-3d-button/styles";
import "./react-3d-button.css";
import "driver.js/dist/driver.css";
import { NavigationProgress } from "@/components/navigation-progress";

const interSans = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Avyra — Smart Nutrition Tracker",
  description:
    "Track calories, protein, carbs, and micronutrients from a curated Indonesian food database with Avyra.",
  openGraph: {
    title: "Avyra — Smart Nutrition Tracker",
    description:
      "Track calories, protein, carbs, and micronutrients from a curated Indonesian food database.",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        alt: "Avyra smart nutrition tracker",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${interSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
