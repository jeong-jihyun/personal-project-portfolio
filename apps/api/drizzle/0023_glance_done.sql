-- PRJ-0344 한눈 6단계까지 완료
UPDATE "projects"
SET "status" = 'COMPLETED',
    "description" = E'• 6단계 개발 완료\n• 엑셀, CSV, JSON, XML 표를 읽고 날짜, 숫자, 항목 열을 스스로 가려냄\n• 막대, 선, 도넛, 산점도, 히트맵 등 차트 13종을 이유와 함께 추천\n• 0에서 시작하지 않는 막대처럼 오해를 부르는 차트를 알려 주고 한 번에 고침\n• 카카오, 네이버, 구글, 이메일로 로그인해 여러 기기에서 같은 차트를 봄\n• 블로그에 붙이는 코드와 링크로 게시, 원본 표는 내보내지 않음\n• 볼 수 있는 사람과 허용할 사이트를 정하고, 조회 수와 열린 곳을 확인\n• 붙여 둔 코드는 그대로 두고 데이터만 교체\n• Windows 11 앱 같은 화면, 어두운 화면, 키보드 조작 지원', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '조회 수와 공개 범위', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/glance/stats.webp', 780, 1688, 'PUBLIC', 8
FROM "projects" p
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-chart-embed-widget'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" LIKE '%/shots/glance/stats.webp');
