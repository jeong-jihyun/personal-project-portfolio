-- PRJ-0344 한눈 2단계 승인: 진행 단계와 화면 사진 갱신 (개요는 고정이라 건드리지 않음)
UPDATE "projects"
SET "description" = E'• 지금 단계: 6단계 중 2단계(차트 편집, 오해 경고, 이미지 내려받기)까지 승인\n• 엑셀, CSV, JSON, XML 표를 읽고 날짜, 숫자, 항목 열을 스스로 가려냄\n• 막대, 선, 도넛, 산점도, 히트맵 등 차트 13종을 이유와 함께 추천\n• 0에서 시작하지 않는 막대처럼 오해를 부르는 차트를 알려 주고 한 번에 고침\n• PNG 이미지로 내려받기\n• Windows 11 앱 같은 화면, 어두운 화면 지원\n• 다음 단계: 로그인, 내 계정에 저장', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, v.url, 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('히트맵 추천', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/glance/heatmap.webp', 5),
  ('차트 편집', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/glance/edit.webp', 6)
) AS v(title, url, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = v.url);
