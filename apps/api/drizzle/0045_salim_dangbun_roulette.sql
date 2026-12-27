-- 살림당번(PRJ-0438): 4단계 룰렛 반영에 맞춰 소개와 화면 사진 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND a."url" LIKE '%/portfolio/shots/salim-dangbun/%'
  AND (lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner');
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/salim-dangbun/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('누가 할지 뽑는 룰렛', 'spin', 0),
  ('오늘 할 일', 'home3', 1),
  ('룰렛 돌리기 전', 'spin-ready', 2),
  ('집안일 요일판', 'board4', 3),
  ('사람과 초대', 'people4', 4),
  ('직장 그룹 홈', 'office', 5)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '가족, 직장, 친구, 모임이 장보기와 할 일을 함께 정리하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 4단계 진행 중(룰렛 완료)\n• 일 하나를 누가 할지 룰렛으로 뽑아 그 사람의 오늘 할 일로 넣음\n• 초대 코드를 카카오톡이나 문자로 보내고, 받은 사람은 로그인 없이 들어옴\n• 가족, 직장, 친구, 모임마다 홈 그림과 메뉴 이름이 다르고 기능을 켜고 끔\n• 한 폰에서 바꾸면 다른 폰에 보이고, 인터넷이 끊긴 동안 적은 것도 합쳐짐\n• 다음 단계: 다음 주 나누기, 바꾸기 부탁, 장보기 부탁 링크',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
