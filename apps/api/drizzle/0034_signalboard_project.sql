-- PRJ-0377 파워BI(Power BI) 커스텀 비주얼 마켓 판매 — 디자인 승인 후 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'power-bi-custom-visual-appsource', 'power-bi-custom-visual-appsource',
       '파워BI 보고서에서 기준을 벗어난 때를 찾아 차트 112종으로 보여 주는 추가 차트',
       'jeong-jihyun/power-bi-custom-visual-appsource'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/power-bi-custom-visual-appsource' OR p."slug" = 'power-bi-custom-visual-appsource');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'power-bi-custom-visual-appsource', 'https://github.com/jeong-jihyun/power-bi-custom-visual-appsource', 'https://github.com/jeong-jihyun/power-bi-custom-visual-appsource.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/power-bi-custom-visual-appsource#readme', 'https://signalboard-powerbi.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/power-bi-custom-visual-appsource' OR p."slug" = 'power-bi-custom-visual-appsource')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/power-bi-custom-visual-appsource' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/signalboard/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('벗어난 구간 요약', 'home', 0),
  ('차트 고르기', 'charts', 1),
  ('지점별 비교', 'groups', 2),
  ('되풀이 열지도', 'heat', 3),
  ('색 테마', 'themes', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/power-bi-custom-visual-appsource' OR p."slug" = 'power-bi-custom-visual-appsource';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '파워BI(Power BI) 커스텀 비주얼 마켓 판매',
    "summary" = '파워BI 보고서에서 기준을 벗어난 때를 찾아 차트 112종으로 보여 주는 추가 차트',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 6단계 중 4단계(색 테마와 서식) 확인 중\n• 시간, 측정값, 기준값을 넣으면 기준을 벗어난 구간을 찾음\n• 요약 문장을 복사해 보고서에 바로 붙일 수 있음\n• 차트 112종을 갈래와 이름으로 찾아 고르고, 지점별로 비교\n• 색 테마 7종, 밝고 어두운 바탕, 폰·폴더블·PC 크기 지원\n• 다음 단계: 폰·폴더블 마무리와 아주 많은 데이터 처리',
    "project_url" = 'https://signalboard-powerbi.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/power-bi-custom-visual-appsource'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('소프트웨어SaaS')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/power-bi-custom-visual-appsource' OR p."slug" = 'power-bi-custom-visual-appsource';
