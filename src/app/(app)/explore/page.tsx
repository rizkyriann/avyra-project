import type { Metadata } from "next";
import RecipeCollectionPage from "@/components/recipe-collection/page";

export const metadata: Metadata = {
  title: "Explore Recipes — Avyra",
  description: "Discover curated recipes and save them to your recipe collection.",
};

export default function ExplorePage() {
  return <RecipeCollectionPage />;
}
