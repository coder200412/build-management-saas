-- AlterTable
ALTER TABLE "auth_challenges" ADD COLUMN     "email" TEXT,
ADD COLUMN     "first_name" TEXT,
ADD COLUMN     "last_name" TEXT,
ADD COLUMN     "password_hash" TEXT,
ALTER COLUMN "user_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "auth_challenges_email_purpose_consumed_at_idx" ON "auth_challenges"("email", "purpose", "consumed_at");
