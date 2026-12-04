/*
  Warnings:

  - Added the required column `fiberPer100g` to the `Recipe` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fiberPerServe` to the `Recipe` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sodiumPer100g` to the `Recipe` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sodiumPerServe` to the `Recipe` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sugarPer100g` to the `Recipe` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sugarPerServe` to the `Recipe` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN     "fiberPer100g" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "fiberPerServe" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "sodiumPer100g" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "sodiumPerServe" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "sugarPer100g" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "sugarPerServe" DOUBLE PRECISION NOT NULL;
