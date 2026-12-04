/*
  Warnings:

  - You are about to drop the column `profileId` on the `FavoriteFood` table. All the data will be lost.
  - Added the required column `userId` to the `FavoriteFood` table without a default value. This is not possible if the table is not empty.
  - Made the column `foodId` on table `FavoriteFood` optional. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "FavoriteFood" DROP CONSTRAINT "FavoriteFood_profileId_fkey";

-- DropIndex
DROP INDEX "FavoriteFood_profileId_foodId_key";

-- AlterTable
ALTER TABLE "FavoriteFood" DROP COLUMN "profileId",
ADD COLUMN     "userId" TEXT NOT NULL,
ADD COLUMN     "recipeId" TEXT,
ALTER COLUMN "foodId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "FavoriteFood_userId_foodId_recipeId_key" ON "FavoriteFood"("userId", "foodId", "recipeId");

-- CreateIndex
CREATE INDEX "FavoriteFood_userId_createdAt_idx" ON "FavoriteFood"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "FavoriteFood_userId_recipeId_idx" ON "FavoriteFood"("userId", "recipeId");

-- AddForeignKey
ALTER TABLE "FavoriteFood" ADD CONSTRAINT "FavoriteFood_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FavoriteFood" ADD CONSTRAINT "FavoriteFood_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;
