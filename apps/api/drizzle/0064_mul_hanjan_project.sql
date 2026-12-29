-- PRJ-0483 물한잔 (물 마시기 기록·알림 앱) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'water-intake-tracker', 'water-intake-tracker',
       '컵 버튼 한 번으로 마신 물을 기록하고 오늘 마신 양을 보는 웹앱',
       'jeong-jihyun/water-intake-tracker'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'water-intake-tracker', 'https://github.com/jeong-jihyun/water-intake-tracker', 'https://github.com/jeong-jihyun/water-intake-tracker.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/water-intake-tracker#readme', 'https://mul-hanjan.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/water-intake-tracker' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://mul-hanjan.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/water-intake-tracker';
--> statement-breakpoint
-- 화면 사진 (예시 기록)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈', 'home', 0),
  ('한 잔 추가', 'add', 1),
  ('기록 고치기', 'edit', 2),
  ('날짜별 기록', 'log', 3),
  ('어두운 화면', 'dark', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '물 마시기 기록·알림 앱',
    "summary" = '컵 버튼 한 번으로 마신 물을 기록하고 오늘 마신 양을 보는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 1단계(기록하기) 확인 중\n• 컵 버튼을 누르면 바로 기록되고 눈금 컵에 물이 차오름\n• 5초 안에 되돌리기, 지난 기록 고치기와 지우기\n• 날짜별로 마신 양을 보고 빠뜨린 날에도 추가\n• 로그인 없이 쓰고 기록은 기기에만 저장\n• 다음 단계: 통계, 목표, 내 컵, 카페인 음료 따로 보기',
    "project_url" = 'https://mul-hanjan.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/water-intake-tracker'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('생활편의')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker';
