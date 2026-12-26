-- 살림당번(PRJ-0438): 2단계(집안일, 요일판, 끝낸 기록) 반영에 맞춰 소개와 화면 사진 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND a."url" LIKE '%/portfolio/shots/salim-dangbun/%'
  AND (lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner');
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/salim-dangbun/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘 할 일', 'today', 0),
  ('집안일 요일판', 'board', 1),
  ('장보기 목록', 'list', 2),
  ('마트 모드', 'corner', 3),
  ('끝낸 기록', 'done', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '장보기 목록과 집안일 담당을 냉장고 메모처럼 정리하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 2단계(집안일, 요일판, 끝낸 기록) 확인 중\n• 요일판에서 누가 무엇을 맡았는지 한 주를 한눈에 봄\n• 집 형태를 고르면 자주 하는 집안일이 채워짐\n• 못 끝낸 일은 끝냄이나 건너뛰기로 정리, 순위나 점수는 없음\n• 장보기는 초성 자동완성, 자주 사는 물건, 코너별 마트 모드 지원\n• 다음 단계: 가족 초대와 가족 폰끼리 함께 쓰기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
