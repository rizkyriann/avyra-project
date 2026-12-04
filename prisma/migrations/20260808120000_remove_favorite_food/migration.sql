/*
  Favorite Food was removed from the product scope.
  The table is no longer represented in prisma/schema.prisma.
*/

-- DropForeignKey
ALTER TABLE "FavoriteFood" DROP CONSTRAINT "FavoriteFood_foodId_fkey";

-- DropForeignKey
ALTER TABLE "FavoriteFood" DROP CONSTRAINT "FavoriteFood_profileId_fkey";

-- DropTable
DROP TABLE "FavoriteFood";
