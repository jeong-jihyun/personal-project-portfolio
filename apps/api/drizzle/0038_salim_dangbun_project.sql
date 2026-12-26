-- PRJ-0438 살림당번 (가족 공유 장보기·집안일 분담 자동 알림 서비스) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'family-shopping-chores-planner', 'family-shopping-chores-planner',
       '장보기 목록을 냉장고 메모처럼 적고 마트에서 코너별로 체크하는 웹앱',
       'jeong-jihyun/family-shopping-chores-planner'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'family-shopping-chores-planner', 'https://github.com/jeong-jihyun/family-shopping-chores-planner', 'https://github.com/jeong-jihyun/family-shopping-chores-planner.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/family-shopping-chores-planner#readme', 'https://salim-dangbun.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/family-shopping-chores-planner' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://salim-dangbun.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/family-shopping-chores-planner';
--> statement-breakpoint
-- 화면 사진 (예시 데이터)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/salim-dangbun/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈', 'home', 0),
  ('장보기 목록', 'shopping', 1),
  ('마트 모드', 'mart', 2),
  ('물건 고치기', 'edit', 3),
  ('처음 시작한 홈', 'empty', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '가족 공유 장보기·집안일 분담 자동 알림 서비스',
    "summary" = '장보기 목록을 냉장고 메모처럼 적고 마트에서 코너별로 체크하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 1단계(화면 틀, 장보기, 마트 모드) 확인 중\n• 이름 뒤에 숫자를 쓰면 수량까지 한 번에 적힘\n• 마트 모드에서 채소, 유제품 같은 코너별로 묶어 크게 보여 줌\n• 자주 사는 물건은 한 번 눌러 추가, 지운 것은 되돌리기\n• 폰, 폴더블, PC 크기에 맞춘 냉장고 메모판 디자인\n• 다음 단계: 집안일 요일판과 끝낸 기록',
    "project_url" = 'https://salim-dangbun.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/family-shopping-chores-planner'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('소프트웨어SaaS')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/family-shopping-chores-planner' OR p."slug" = 'family-shopping-chores-planner';
