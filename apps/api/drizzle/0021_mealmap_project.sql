-- PRJ-0148 AI 맞춤 식단 플랜 서비스 — 디자인 승인 후 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'ai-meal-plan-service', 'ai-meal-plan-service',
       '일주일 끼니를 한눈에 계획하고 먹은 끼니를 표시하는 서비스',
       'jeong-jihyun/ai-meal-plan-service'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service' OR p."slug" = 'ai-meal-plan-service');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'ai-meal-plan-service', 'https://github.com/jeong-jihyun/ai-meal-plan-service', 'https://github.com/jeong-jihyun/ai-meal-plan-service.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/ai-meal-plan-service#readme', 'https://ai-meal-plan-service.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service' OR p."slug" = 'ai-meal-plan-service')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/ai-meal-plan-service' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mealmap/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘의 끼니', 'today', 0),
  ('재료와 양념 펼쳐 보기', 'meals', 1),
  ('담긴 식품군', 'groups', 2),
  ('주간 식단', 'week', 3),
  ('마이', 'my', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service' OR p."slug" = 'ai-meal-plan-service';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = 'AI 맞춤 식단 플랜 서비스',
    "summary" = '일주일 끼니를 한눈에 계획하고 먹은 끼니를 표시하는 서비스',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 7단계 중 1단계(오늘·주간 화면) 공개, 메뉴는 예시\n• 일주일 끼니를 한눈에 보는 끼니 지도와 먹은 끼니 표시\n• 메뉴에 담긴 식품군을 접시 그림으로 보여 줌\n• 열량 숫자는 추정치로만 작게 표시하고 숨길 수 있음\n• 폰, 폴더블, PC에 맞춘 화면\n• 다음 단계: 취향·알레르기 설정과 건강 확인',
    "project_url" = 'https://ai-meal-plan-service.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/ai-meal-plan-service'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('AI활용')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service' OR p."slug" = 'ai-meal-plan-service';
