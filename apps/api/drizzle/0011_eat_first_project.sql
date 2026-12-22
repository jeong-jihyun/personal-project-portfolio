-- PRJ-0232 주제 변경: 바이브코딩 앱 보일러플레이트 판매 → 먼저 먹자(음식 소비기한 관리)
-- 저장소 이름이 바뀌었으므로 기존 프로젝트의 연결을 새 이름으로 옮긴다. (그냥 두면 동기화가 새 프로젝트를 만든다)
-- 1) 카테고리 '생활편의' 추가
INSERT INTO "categories" ("owner_id", "name", "display_order")
SELECT p."owner_id", '생활편의', 10 FROM "projects" p WHERE p."slug" = 'vibe-coding-app-boilerplate'
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- 2) 동기화가 이미 새 이름으로 만들어 둔 빈 비공개 프로젝트가 있으면 정리
DELETE FROM "projects" d
USING "projects" p
WHERE p."slug" = 'vibe-coding-app-boilerplate' AND d."id" <> p."id" AND d."owner_id" = p."owner_id"
  AND lower(d."github_repo") = 'jeong-jihyun/eat-first-expiry-tracker'
  AND d."visibility" = 'PRIVATE' AND d."publication_status" = 'DRAFT'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = d."id");
--> statement-breakpoint
-- 3) 옛 상점 사진은 지우지 않고 비공개로 (관리자 화면에는 남는다)
UPDATE "assets" a SET "visibility" = 'PRIVATE', "updated_at" = now()
FROM "projects" p
WHERE a."project_id" = p."id" AND p."slug" = 'vibe-coding-app-boilerplate' AND a."type" = 'IMAGE';
--> statement-breakpoint
-- 4) 새 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/eat-first/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('먼저 먹을 음식 목록', 'home', 0),
  ('음식 넣기', 'add', 1),
  ('음식 상세와 개봉 표시', 'open', 2),
  ('먹은 것과 버린 것 기록', 'log', 3),
  ('알림 시점 설정', 'set', 4)
) AS v(title, file, ord)
WHERE p."slug" = 'vibe-coding-app-boilerplate';
--> statement-breakpoint
-- 5) 저장소 정보
UPDATE "repositories" r
SET "name" = 'eat-first-expiry-tracker',
    "url" = 'https://github.com/jeong-jihyun/eat-first-expiry-tracker',
    "clone_url" = 'https://github.com/jeong-jihyun/eat-first-expiry-tracker.git',
    "readme_url" = 'https://github.com/jeong-jihyun/eat-first-expiry-tracker#readme',
    "updated_at" = now()
FROM "projects" p
WHERE r."project_id" = p."id" AND p."slug" = 'vibe-coding-app-boilerplate'
  AND lower(r."url") = 'https://github.com/jeong-jihyun/vibe-coding-app-boilerplate';
--> statement-breakpoint
-- 6) 프로젝트 본문 (주소가 바뀌므로 마지막에)
UPDATE "projects" p
SET "title" = '먼저 먹자: 음식 소비기한 관리 앱',
    "slug" = 'eat-first-expiry-tracker',
    "summary" = '[PRJ-0232] 먼저 먹자: 음식 소비기한 관리 앱 - 음식의 소비기한을 적어 두면 먼저 먹을 것부터 보여 주고 며칠 전에 알려 주는 생활 앱',
    "description" = E'• 지금 단계: 분석·설계와 화면 시안까지 완료, 앱 개발 시작 전\n• 남은 날짜별로 묶은 목록, 7일 안에 먹을 것 모아 보기, 이름으로 찾기\n• 이름을 적으면 그림과 둘 자리를 미리 골라 줌\n• 개봉한 날부터 며칠 안에 먹을지 표시',
    "github_repo" = 'jeong-jihyun/eat-first-expiry-tracker',
    "project_url" = NULL,
    "category_id" = (SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = '생활편의'),
    "updated_at" = now()
WHERE p."slug" = 'vibe-coding-app-boilerplate';
