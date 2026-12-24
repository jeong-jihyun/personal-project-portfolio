-- PRJ-0148 AI 맞춤 식단 플랜 서비스 — 마지막 단계 승인: 화면 사진과 지금 단계 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service'
  AND a."url" LIKE '%/portfolio/shots/mealmap/%';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mealmap/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘의 끼니', 's6-today', 0),
  ('근처에서 먹기', 's7-near', 1),
  ('장보기', 's7-shop', 2),
  ('하루 기록', 's6-log', 3),
  ('먹은 음식 찾기', 's6-find', 4),
  ('지난 7일', 's6-days', 5)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '식사 관리 목적과 알레르기에 맞춰 일주일 식단을 짜 주는 서비스',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 계획한 7단계 완료, 메뉴는 예시 46개\n• 혈당·혈압·콜레스테롤·콩팥·임신·수유 관리 목적에 맞춘 일주일 초안과 장보기 목록\n• 알레르기 성분이 든 메뉴는 빼고, 불확실하면 확인 필요로 표시\n• 아침·점심·저녁을 고르면 식단과 비슷한 음식을 파는 근처 음식점 안내\n• 먹은 음식을 양까지 남기면 칼로리와 영양소를 합산하고, 로그인하면 여러 기기에서 이어 보기\n• 다음 단계: 영양사 확인과 메뉴 늘리기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-meal-plan-service';
