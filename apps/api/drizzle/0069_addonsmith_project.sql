-- PRJ-0374 손끝도구 (Blender 애드온 출시 준비 도구) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'superhive-blender-addon-sales', 'superhive-blender-addon-sales',
       'Blender 애드온을 팔기 전에 출처, 버전 시험, 빠진 준비를 점검하는 무료 웹앱',
       'jeong-jihyun/superhive-blender-addon-sales'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'superhive-blender-addon-sales', 'https://github.com/jeong-jihyun/superhive-blender-addon-sales', 'https://github.com/jeong-jihyun/superhive-blender-addon-sales.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/superhive-blender-addon-sales#readme', 'https://addonsmith.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/superhive-blender-addon-sales' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://addonsmith.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/superhive-blender-addon-sales';
--> statement-breakpoint
-- 화면 사진 (예시 기록)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/addonsmith/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('오늘', 'home', 0),
  ('출처와 라이선스', 'license', 1),
  ('Blender 버전 시험', 'test', 2),
  ('출시 점검', 'final', 3),
  ('검수 한눈에 보기', 'review', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '손끝도구 (Blender 애드온 출시 준비)',
    "summary" = 'Blender 애드온을 팔기 전에 출처, 버전 시험, 빠진 준비를 점검하는 무료 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 3단계까지 공개, 4단계(판매 내역 정리) 작업 중\n• 코드, 아이콘, 예제 파일마다 출처와 라이선스 기록\n• Blender 버전별로 직접 시험한 결과를 적고, 통과한 버전만 소개 글에 표시\n• 빠진 준비가 있으면 출시 보류로 알려 주는 출시 점검\n• 한국어 소개 글 초안과 영문 틀\n• 요금제, 결제, 광고 없이 무료이고 폰, 폴더블, PC 크기에 맞춤\n• 준비 중: 구글 로그인으로 PC와 휴대폰 기록 이어 보기',
    "project_url" = 'https://addonsmith.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/superhive-blender-addon-sales'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('디지털콘텐츠')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales';
