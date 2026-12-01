ALTER TABLE "DiaryEntry"
    ADD COLUMN "basisUnit" TEXT,
    ADD COLUMN "portionLabel" TEXT,
    ADD COLUMN "portionQuantity" DOUBLE PRECISION,
    ADD COLUMN "preparation" TEXT,
    ADD COLUMN "sourceVersion" TEXT,
    ADD COLUMN "externalId" TEXT,
    ADD COLUMN "missingNutrients" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "DiaryEntry"
    ADD CONSTRAINT "DiaryEntry_basisUnit_check" CHECK ("basisUnit" IS NULL OR "basisUnit" IN ('g', 'ml')),
    ADD CONSTRAINT "DiaryEntry_portionLabel_check" CHECK ("portionLabel" IS NULL OR char_length("portionLabel") <= 120),
    ADD CONSTRAINT "DiaryEntry_portionQuantity_check" CHECK ("portionQuantity" IS NULL OR ("portionQuantity" > 0 AND "portionQuantity" <= 10000)),
    ADD CONSTRAINT "DiaryEntry_preparation_check" CHECK ("preparation" IS NULL OR char_length("preparation") <= 80),
    ADD CONSTRAINT "DiaryEntry_sourceVersion_check" CHECK ("sourceVersion" IS NULL OR char_length("sourceVersion") <= 40),
    ADD CONSTRAINT "DiaryEntry_externalId_check" CHECK ("externalId" IS NULL OR char_length("externalId") <= 80),
    ADD CONSTRAINT "DiaryEntry_missingNutrients_check" CHECK ("missingNutrients" <@ ARRAY['kcal'::text, 'protein'::text, 'carbs'::text, 'fat'::text] AND cardinality("missingNutrients") <= 4);

CREATE TABLE "FoodCatalogItem" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceVersion" TEXT NOT NULL,
    "sourceLicense" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "nameOriginal" TEXT NOT NULL,
    "nameEs" TEXT NOT NULL,
    "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "category" TEXT,
    "preparation" TEXT,
    "basisUnit" TEXT NOT NULL DEFAULT 'g',
    "basisAmount" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "kcal" DOUBLE PRECISION,
    "protein" DOUBLE PRECISION,
    "carbs" DOUBLE PRECISION,
    "fat" DOUBLE PRECISION,
    "completeness" TEXT NOT NULL DEFAULT 'complete',
    "portions" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "searchText" TEXT NOT NULL,
    "searchTokens" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "popularityRank" INTEGER NOT NULL DEFAULT 0,
    "isMexicanCurated" BOOLEAN NOT NULL DEFAULT false,
    "referenceNote" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FoodCatalogItem_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "FoodCatalogItem_basisUnit_check" CHECK ("basisUnit" IN ('g', 'ml')),
    CONSTRAINT "FoodCatalogItem_basisAmount_check" CHECK ("basisAmount" >= 0.1 AND "basisAmount" <= 10000),
    CONSTRAINT "FoodCatalogItem_completeness_check" CHECK ("completeness" IN ('complete', 'partial')),
    CONSTRAINT "FoodCatalogItem_kcal_check" CHECK ("kcal" IS NULL OR ("kcal" >= 0 AND "kcal" <= 100000)),
    CONSTRAINT "FoodCatalogItem_protein_check" CHECK ("protein" IS NULL OR ("protein" >= 0 AND "protein" <= 10000)),
    CONSTRAINT "FoodCatalogItem_carbs_check" CHECK ("carbs" IS NULL OR ("carbs" >= 0 AND "carbs" <= 10000)),
    CONSTRAINT "FoodCatalogItem_fat_check" CHECK ("fat" IS NULL OR ("fat" >= 0 AND "fat" <= 10000))
);

CREATE UNIQUE INDEX "FoodCatalogItem_source_externalId_key" ON "FoodCatalogItem"("source", "externalId");
CREATE INDEX "FoodCatalogItem_source_idx" ON "FoodCatalogItem"("source");
CREATE INDEX "FoodCatalogItem_completeness_idx" ON "FoodCatalogItem"("completeness");
CREATE INDEX "FoodCatalogItem_popularityRank_idx" ON "FoodCatalogItem"("popularityRank");
CREATE INDEX "FoodCatalogItem_searchTokens_gin_idx" ON "FoodCatalogItem" USING GIN ("searchTokens");
