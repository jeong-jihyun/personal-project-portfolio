ALTER TABLE "projects" ADD COLUMN "downloads" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
-- 예전 'APK 다운로드 주소'를 다운로드 파일 목록으로 옮긴다 (예전 칸 값은 그대로 둠)
UPDATE "projects"
SET "downloads" = jsonb_build_array(jsonb_build_object(
  'name', COALESCE(NULLIF(regexp_replace(split_part("apk_url", '?', 1), '^.*/', ''), ''), 'app.apk'),
  'kind', 'android',
  'size', 0,
  'url', "apk_url",
  'version', NULL
))
WHERE "apk_url" IS NOT NULL AND "apk_url" <> '' AND "downloads" = '[]'::jsonb;
