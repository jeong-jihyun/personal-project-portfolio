-- PRJ-0344 한눈: 표를 차트로 — 디자인 승인 후 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'ai-chart-embed-widget', 'ai-chart-embed-widget',
       '[PRJ-0344] 한눈: 표를 차트로 - 표나 CSV를 붙여넣으면 어울리는 차트를 이유와 함께 추천해 주는 서비스',
       'jeong-jihyun/ai-chart-embed-widget'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget' OR p."slug" = 'ai-chart-embed-widget');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'ai-chart-embed-widget', 'https://github.com/jeong-jihyun/ai-chart-embed-widget', 'https://github.com/jeong-jihyun/ai-chart-embed-widget.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/ai-chart-embed-widget#readme', 'https://glance-chart.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget' OR p."slug" = 'ai-chart-embed-widget')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/ai-chart-embed-widget' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/glance/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈', 'home', 0),
  ('표 붙여넣기', 'check', 1),
  ('막대 차트 추천', 'bar', 2),
  ('도넛 차트로 바꿔 보기', 'donut', 3),
  ('보관함', 'library', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget' OR p."slug" = 'ai-chart-embed-widget';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '한눈: 표를 차트로',
    "description" = E'• 지금 단계: 6단계 중 1단계(표 붙여넣기, 차트 추천) 공개\n• 엑셀이나 구글 시트에서 복사한 표와 CSV 파일을 읽음\n• 날짜, 숫자, 항목 열을 스스로 가려냄\n• 막대, 선, 도넛, 표 가운데 어울리는 차트를 이유와 함께 추천\n• Windows 11 앱 같은 화면, 어두운 화면 지원\n• 다음 단계: 차트 편집, 오해를 부르는 차트 경고, 이미지로 내려받기',
    "project_url" = 'https://glance-chart.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/ai-chart-embed-widget'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('소프트웨어SaaS')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget' OR p."slug" = 'ai-chart-embed-widget';
