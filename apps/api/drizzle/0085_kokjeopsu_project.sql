-- PRJ-0447 콕접수(입주민 민원 QR 접수·처리 상태 안내 서비스) — 포트폴리오 등록
-- 만든 대화: https://claude.ai/chat/968f509f-f469-3a78-b7ab-a769108511c8
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'resident-complaint-qr-tracker', 'resident-complaint-qr-tracker',
       '공용공간의 QR을 찍어 불편을 사진과 함께 접수하고, 링크로 처리 상황을 확인하는 아파트 민원 웹앱',
       'jeong-jihyun/resident-complaint-qr-tracker'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker' OR p."slug" = 'resident-complaint-qr-tracker');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'resident-complaint-qr-tracker', 'https://github.com/jeong-jihyun/resident-complaint-qr-tracker', 'https://github.com/jeong-jihyun/resident-complaint-qr-tracker.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/resident-complaint-qr-tracker#readme', 'https://resident-complaint-qr-tracker.pages.dev', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker' OR p."slug" = 'resident-complaint-qr-tracker')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/resident-complaint-qr-tracker' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://resident-complaint-qr-tracker.pages.dev', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/resident-complaint-qr-tracker';
--> statement-breakpoint
-- 화면 사진 (단지 풍경은 AI로 만든 사진, 민원 사진은 CC0). 세로는 폰 화면, 가로는 PC 화면
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/' || v.file || '.webp', v.w, v.h, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('QR을 찍으면 나오는 첫 화면', 'home', 780, 1688, 0),
  ('사진과 함께 접수', 'report', 780, 1688, 1),
  ('접수 완료와 조회 링크', 'link', 780, 1688, 2),
  ('처리 과정과 결과 사진', 'track', 780, 1688, 3),
  ('PC 첫 화면', 'pc', 1440, 900, 4)
) AS v(title, file, w, h, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker' OR p."slug" = 'resident-complaint-qr-tracker';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '입주민 민원 QR 접수·처리 상태 안내 서비스',
    "summary" = '공용공간의 QR을 찍어 불편을 사진과 함께 접수하고, 링크로 처리 상황을 확인하는 아파트 민원 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 6단계 중 3단계(조회 링크, 다시 요청, 수정과 삭제) 완료\n• QR마다 위치가 저절로 입력되고 로그인 없이 접수\n• 사진 10장까지, 동·호수와 이메일은 선택 입력\n• 나만의 링크로 처리 과정과 결과 사진 확인, 완료 뒤 7일 안에 다시 요청\n• 관리사무소가 확인하기 전까지 직접 수정하고 삭제\n• 다음 단계: 관리사무소 직원 로그인, 담당자 배정과 상태 변경',
    "project_url" = 'https://resident-complaint-qr-tracker.pages.dev',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/resident-complaint-qr-tracker'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('업무자동화')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker' OR p."slug" = 'resident-complaint-qr-tracker';
