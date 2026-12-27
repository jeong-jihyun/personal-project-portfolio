-- 살림당번(PRJ-0438): 3단계(그룹, 초대, 함께 쓰기) 반영에 맞춰 소개와 화면 사진 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND a."url" LIKE '%/portfolio/shots/salim-dangbun/%'
  AND (lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner');
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/salim-dangbun/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘 할 일', 'home3', 0),
  ('내 그룹', 'groups', 1),
  ('사람과 초대', 'people', 2),
  ('직장 그룹 홈', 'office', 3),
  ('집안일 요일판', 'board3', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = '가족, 직장, 친구, 모임이 장보기와 할 일을 함께 정리하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 3단계(그룹, 초대, 함께 쓰기) 완료\n• 초대 코드를 카카오톡이나 문자로 보내고, 받은 사람은 로그인 없이 들어옴\n• 가족, 직장, 친구, 모임마다 홈 그림과 메뉴 이름이 다르고 기능을 켜고 끔\n• 한 폰에서 바꾸면 다른 폰에 보이고, 인터넷이 끊긴 동안 적은 것도 합쳐짐\n• 요일판, 끝낸 기록, 초성 자동완성, 코너별 마트 모드 지원. 순위나 점수는 없음\n• 다음 단계: 누가 할지 뽑는 룰렛, 다음 주 나누기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
