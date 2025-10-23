/*
  Warnings:

  - You are about to drop the column `recieveEmail` on the `UserPreference` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "UserPreference" DROP COLUMN "recieveEmail",
ADD COLUMN     "receiveEmail" BOOLEAN NOT NULL DEFAULT false;
