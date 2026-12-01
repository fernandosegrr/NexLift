BEGIN;
DO $$ DECLARE marker text; BEGIN
  SELECT shobj_description(oid, 'pg_database') INTO marker FROM pg_database WHERE datname=current_database();
  IF current_database() !~ '^nexlift_ops_test_phase6_[a-f0-9_]+$'
    OR marker IS NULL OR marker !~ '^NEXLIFT_PHASE31_DISPOSABLE:[a-f0-9-]{36}$'
    OR current_setting('nexlift.phase6_disposable', true) IS DISTINCT FROM marker
    OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet THEN
    RAISE EXCEPTION 'Diary requires verified NEW local disposable PostgreSQL';
  END IF;
END $$;
SET LOCAL lock_timeout='5s';

CREATE TABLE "DiaryDay" (
  id TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  date VARCHAR(10) NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  "waterMl" INTEGER NOT NULL DEFAULT 0 CHECK ("waterMl" BETWEEN 0 AND 20000),
  steps INTEGER CHECK (steps BETWEEN 0 AND 250000),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  supplements TEXT[] NOT NULL CHECK (cardinality(supplements) <= 30),
  closed BOOLEAN NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX "DiaryDay_userId_date_key" ON "DiaryDay"("userId",date);

CREATE TABLE "DiaryEntry" (
  id TEXT PRIMARY KEY, "dayId" TEXT NOT NULL REFERENCES "DiaryDay"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  meal TEXT NOT NULL CHECK (meal IN ('breakfast','lunch','dinner','snacks')),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  grams DOUBLE PRECISION NOT NULL CHECK (grams BETWEEN 0.1 AND 10000),
  "baseGrams" DOUBLE PRECISION NOT NULL CHECK ("baseGrams" BETWEEN 0.1 AND 10000),
  kcal DOUBLE PRECISION NOT NULL CHECK (kcal BETWEEN 0 AND 100000),
  protein DOUBLE PRECISION NOT NULL CHECK (protein BETWEEN 0 AND 10000),
  carbs DOUBLE PRECISION NOT NULL CHECK (carbs BETWEEN 0 AND 10000),
  fat DOUBLE PRECISION NOT NULL CHECK (fat BETWEEN 0 AND 10000),
  "foodKey" TEXT CHECK (char_length("foodKey") <= 80),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "DiaryEntry_dayId_createdAt_idx" ON "DiaryEntry"("dayId","createdAt");

CREATE TABLE "DiaryPreferences" (
  id TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "cupMl" INTEGER NOT NULL DEFAULT 250 CHECK ("cupMl" BETWEEN 50 AND 2000),
  sections TEXT[] NOT NULL CHECK (sections <@ ARRAY['water','steps','notes','supplements']::TEXT[] AND cardinality(sections) <= 4),
  kcal INTEGER CHECK (kcal BETWEEN 1 AND 20000),
  protein INTEGER CHECK (protein BETWEEN 1 AND 2000),
  carbs INTEGER CHECK (carbs BETWEEN 1 AND 2000),
  fat INTEGER CHECK (fat BETWEEN 1 AND 2000)
);
CREATE UNIQUE INDEX "DiaryPreferences_userId_key" ON "DiaryPreferences"("userId");

CREATE TABLE "DiaryEntryReceipt" (
  id TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  hash TEXT NOT NULL
);
CREATE INDEX "DiaryEntryReceipt_userId_idx" ON "DiaryEntryReceipt"("userId");
COMMIT;
