ALTER TABLE "WorkoutLog" ADD COLUMN "durationMin" DOUBLE PRECISION;
ALTER TABLE "DiaryEntry" ADD COLUMN "source" TEXT, ADD COLUMN "barcode" TEXT;
ALTER TABLE "DiaryPreferences" ADD COLUMN "energyProfile" JSONB;

CREATE TABLE "DiaryMealTemplate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "servings" INTEGER NOT NULL,
    "items" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiaryMealTemplate_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "DiaryMealTemplate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "DiaryMealTemplate_userId_createdAt_idx" ON "DiaryMealTemplate"("userId", "createdAt");
