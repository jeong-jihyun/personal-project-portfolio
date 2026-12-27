-- 살림당번(PRJ-0438): 4단계 뽑기 게임 반영에 맞춰 소개와 화면 사진 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND a."url" LIKE '%/portfolio/shots/salim-dangbun/%'
  AND (lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner');
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/salim-dangbun/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('누가 할지 뽑는 룰렛', 'spin', 0),
  ('사다리 타기', 'ladder', 1),
  ('카드 뒤집기', 'cards', 2),
  ('캡슐 뽑기', 'capsule', 3),
  ('다음 주 나누기', 'split', 4),
  ('오늘 할 일', 'home3', 5),
  ('사람 더하기와 초대', 'people5', 6),
  ('직장 그룹 홈', 'office', 7)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '가족, 직장, 친구, 모임이 장보기와 할 일을 함께 정리하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 4단계 진행 중(뽑기 게임, 다음 주 나누기 완료)\n• 걸리는 시간과 되는 요일에 맞춰 다음 주 담당을 고르게 나눔\n• 일 하나를 누가 할지 룰렛, 사다리, 카드, 캡슐로 뽑아 그 사람의 오늘 할 일로 넣음\n• 이름만 적어 사람을 더하거나, 초대 코드로 로그인 없이 들어옴\n• 가족, 직장, 친구, 모임마다 홈 그림과 메뉴 이름이 다르고, 다른 폰과 함께 씀\n• 다음 단계: 바꾸기 부탁, 장보기 부탁 링크, 폰 알림',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
