-- PRJ-0125 구조부터 보는 집 (집 찾기 앱) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'realestate-listing-alert-bot', 'realestate-listing-alert-bot',
       '사진과 집 구조를 먼저 보고 공공임대 공고와 동네 정보까지 읽는 무료 집 찾기 앱',
       'jeong-jihyun/realestate-listing-alert-bot'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/realestate-listing-alert-bot' OR p."slug" = 'realestate-listing-alert-bot');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'realestate-listing-alert-bot', 'https://github.com/jeong-jihyun/realestate-listing-alert-bot', 'https://github.com/jeong-jihyun/realestate-listing-alert-bot.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/realestate-listing-alert-bot#readme', 'https://realestate-listing-alert-bot.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/realestate-listing-alert-bot' OR p."slug" = 'realestate-listing-alert-bot')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/realestate-listing-alert-bot' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://realestate-listing-alert-bot.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/realestate-listing-alert-bot';
--> statement-breakpoint
-- 화면 사진 (집은 3D로 그린 견본, 공고는 마이홈포털 공개 자료)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/structure-first/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('첫 화면', 'home', 0),
  ('집 구조 보기 (견본)', 'plan', 1),
  ('공공임대 모집공고', 'notices', 2),
  ('공고 상세', 'notice', 3),
  ('가구 놓아 보기', 'room', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/realestate-listing-alert-bot' OR p."slug" = 'realestate-listing-alert-bot';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '구조부터 보는 집',
    "summary" = '사진과 집 구조를 먼저 보고 공공임대 공고와 동네 정보까지 읽는 무료 집 찾기 앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 6단계 중 2단계까지 공개, 3단계(실제 전월세 거래 가격) 작업 중\n• 마이홈포털의 공공임대 모집공고를 받아 마감이 가까운 순서로 보여 줌\n• 지역, 종류, 접수 상태, 이름으로 공고 찾기\n• 집 사진 위에서 방을 누르며 구조를 살펴보기 (지금은 3D로 그린 견본 집)\n• 가구 놓아 보기, 중개보수 계산기, 월 부담 비교 도구\n• 누구나 무료이고 폰, 폴더블, PC 크기에 맞춤\n• 준비 중: 로그인, 집 올리기, 사진이 담긴 매물 알림',
    "project_url" = 'https://realestate-listing-alert-bot.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/realestate-listing-alert-bot'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('소프트웨어SaaS')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/realestate-listing-alert-bot' OR p."slug" = 'realestate-listing-alert-bot';
