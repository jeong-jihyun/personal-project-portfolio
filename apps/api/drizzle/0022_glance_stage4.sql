-- PRJ-0344 한눈 4단계 승인: 진행 단계와 화면 사진 갱신
UPDATE "projects"
SET "description" = E'• 지금 단계: 6단계 중 4단계(로그인, 저장, 게시)까지 승인\n• 엑셀, CSV, JSON, XML 표를 읽고 날짜, 숫자, 항목 열을 스스로 가려냄\n• 막대, 선, 도넛, 산점도, 히트맵 등 차트 13종을 이유와 함께 추천\n• 0에서 시작하지 않는 막대처럼 오해를 부르는 차트를 알려 주고 한 번에 고침\n• 카카오, 네이버, 구글, 이메일로 로그인해 여러 기기에서 같은 차트를 봄\n• 블로그에 붙이는 코드와 링크로 게시, 원본 표는 내보내지 않음\n• Windows 11 앱 같은 화면, 어두운 화면 지원\n• 다음 단계: 공개 범위, 허용할 사이트, 조회 수', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '게시와 붙이는 코드', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/glance/publish.webp', 780, 1688, 'PUBLIC', 7
FROM "projects" p
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" LIKE '%/shots/glance/publish.webp');
