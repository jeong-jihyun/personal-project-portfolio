-- PRJ-0148 AI 맞춤 식단 플랜 서비스 — 장보기와 새 디자인 승인: 화면 사진과 지금 단계 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service'
  AND a."url" LIKE '%/portfolio/shots/mealmap/%';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mealmap/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘의 끼니', 's5-today', 0),
  ('주간 식단', 's5-week', 1),
  ('장보기', 's5-shop', 2),
  ('바라는 식사 적기', 's5-wish', 3),
  ('메뉴와 만드는 법', 's5-menu', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '식사 관리 목적과 알레르기에 맞춰 일주일 식단을 짜 주는 서비스',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 맞춤 식단, 장보기, 건강 식단 뉴스 공개, 메뉴는 예시 46개\n• 혈당·혈압·콜레스테롤·콩팥·임신·수유 관리 목적에 맞춘 일주일 초안\n• 바라는 식사를 한 줄로 적으면 남은 메뉴 안에서 맞춤\n• 알레르기 성분이 든 메뉴는 빼고, 불확실하면 확인 필요로 표시\n• 남은 끼니의 재료를 하나로 합친 장보기 목록\n• 다음 단계: 먹은 기록 돌아보기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
