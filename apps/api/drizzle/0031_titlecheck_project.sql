-- PRJ-0395 제목거울 (블로그 제목·가독성 점검 도구) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'blog-title-readability-checker', 'blog-title-readability-checker',
       '블로그 글을 올리기 전에 제목과 본문을 점검해 고칠 곳을 알려 주는 도구',
       'jeong-jihyun/blog-title-readability-checker'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/blog-title-readability-checker' OR p."slug" = 'blog-title-readability-checker');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'blog-title-readability-checker', 'https://github.com/jeong-jihyun/blog-title-readability-checker', 'https://github.com/jeong-jihyun/blog-title-readability-checker.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/blog-title-readability-checker#readme', 'https://blog-title-readability-checker.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/blog-title-readability-checker' OR p."slug" = 'blog-title-readability-checker')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/blog-title-readability-checker' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://blog-title-readability-checker.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/blog-title-readability-checker';
--> statement-breakpoint
-- 화면 사진 (예시 글)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/titlecheck/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('점검 요약', 'check', 0),
  ('제목 점검과 후보 비교', 'title', 1),
  ('본문 점검', 'body', 2),
  ('고친 예 고르기', 'fix', 3),
  ('수정 전후 비교', 'recheck', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/blog-title-readability-checker' OR p."slug" = 'blog-title-readability-checker';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '블로그 제목·가독성 점검 도구',
    "summary" = '블로그 글을 올리기 전에 제목과 본문을 점검해 고칠 곳을 알려 주는 도구',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 점검 기능 공개, 로그인·기록 저장·공유 링크는 연결 준비 중\n• 제목 길이와 핵심어 위치 점검, 제목 후보 비교\n• 긴 문장과 문단, 반복 표현, 어려운 말을 이유와 함께 표시\n• 규칙으로 만든 고친 예를 골라 새 글을 만들고 수정 전후 비교\n• 제목과 본문은 기기 안에서만 점검하고 서버로 보내지 않음\n• 폰, 펼친 폴드, PC 화면에 맞춘 배치',
    "project_url" = 'https://blog-title-readability-checker.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/blog-title-readability-checker'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('마케팅제휴')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/blog-title-readability-checker' OR p."slug" = 'blog-title-readability-checker';
