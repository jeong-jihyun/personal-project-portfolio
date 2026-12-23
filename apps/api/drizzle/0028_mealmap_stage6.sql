-- PRJ-0148 AI 맞춤 식단 플랜 서비스 — 기록 흐름과 흰 카드 디자인 승인: 화면 사진과 지금 단계 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service'
  AND a."url" LIKE '%/portfolio/shots/mealmap/%';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mealmap/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘의 끼니', 's6-today', 0),
  ('하루 기록', 's6-log', 1),
  ('먹은 음식 찾기', 's6-find', 2),
  ('지난 7일', 's6-days', 3),
  ('장보기', 's6-shop', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '식사 관리 목적과 알레르기에 맞춰 일주일 식단을 짜 주는 서비스',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 맞춤 식단, 장보기, 식사 기록, 건강 식단 뉴스 공개, 메뉴는 예시 46개\n• 혈당·혈압·콜레스테롤·콩팥·임신·수유 관리 목적에 맞춘 일주일 초안\n• 알레르기 성분이 든 메뉴는 빼고, 불확실하면 확인 필요로 표시\n• 먹은 음식을 찾아 양까지 남기면 칼로리와 영양소를 합산\n• 지난 7일 기록을 병원이나 영양사에게 보낼 글로 정리\n• 다음 단계: 로그인과 저장',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
