-- PRJ-0148 AI 맞춤 식단 플랜 서비스 — 2단계 승인: 화면 사진과 지금 단계 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service'
  AND a."url" LIKE '%/portfolio/shots/mealmap/%';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mealmap/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘의 끼니', 's2-today', 0),
  ('식사 관리 목적 고르기', 's2-setup', 1),
  ('메뉴 바꾸기', 's2-pick', 2),
  ('메뉴 상세와 만드는 법', 's2-menu', 3),
  ('건강 식단 뉴스', 's2-news', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '식사 관리 목적과 알레르기에 맞춰 일주일 식단을 짜 주는 서비스',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 7단계 중 2단계(맞춤 설정과 건강 식단 뉴스) 공개, 메뉴는 예시 46개\n• 혈당·혈압·콜레스테롤·콩팥·임신·수유 관리 목적에 맞춘 일주일 초안\n• 알레르기 성분이 든 메뉴는 빼고, 불확실하면 확인 필요로 표시\n• 끼니마다 메뉴 바꾸기, 만드는 법, 출처를 단 길잡이\n• 식약처·질병관리청의 식생활 소식\n• 다음 단계: 입맛과 생활 패턴을 먼저 묻는 맞춤 구성',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
