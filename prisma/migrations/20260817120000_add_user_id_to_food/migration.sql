-- AlterTable
ALTER TABLE "Food" ADD COLUMN "userId" TEXT;

-- CreateIndex
CREATE INDEX "Food_userId_idx" ON "Food"("userId");

-- AddForeignKey
ALTER TABLE "Food" ADD CONSTRAINT "Food_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
