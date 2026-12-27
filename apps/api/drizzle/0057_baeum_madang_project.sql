-- PRJ-0078 배움마당 (시니어 디지털 교육 커뮤니티) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'senior-digital-literacy-community', 'senior-digital-literacy-community',
       '스마트폰과 키오스크를 천천히 함께 배우는 시니어 학습 웹앱(개발 중)',
       'jeong-jihyun/senior-digital-literacy-community'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/senior-digital-literacy-community' OR p."slug" = 'senior-digital-literacy-community');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'senior-digital-literacy-community', 'https://github.com/jeong-jihyun/senior-digital-literacy-community', 'https://github.com/jeong-jihyun/senior-digital-literacy-community.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/senior-digital-literacy-community#readme', 'https://senior-digital-literacy-community.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/senior-digital-literacy-community' OR p."slug" = 'senior-digital-literacy-community')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/senior-digital-literacy-community' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://senior-digital-literacy-community.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/senior-digital-literacy-community';
--> statement-breakpoint
-- 화면 사진 (예시 수업)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/baeum-madang/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈', 'home', 0),
  ('수업 찾기', 'classes', 1),
  ('수업 상세', 'detail', 2),
  ('글자 크기와 보기 설정', 'my', 3),
  ('자주 묻는 질문', 'help', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/senior-digital-literacy-community' OR p."slug" = 'senior-digital-literacy-community';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '시니어 디지털 교육 커뮤니티',
    "summary" = '스마트폰과 키오스크를 천천히 함께 배우는 시니어 학습 웹앱(개발 중)',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 1단계(홈, 수업 찾기와 상세, 보기 설정) 공개, 2단계(로그인, 수업 신청) 준비 중\n• 배우고 싶은 것과 올 수 있는 요일로 수업 찾기(지금은 예시 수업)\n• 글자 크기 4단계와 뚜렷하게 보기, 화면 글을 소리로 읽어 주기\n• 로그인하지 않고 둘러보기\n• 폰, 폴더블, PC 크기에 맞춘 흰 바탕과 주황 디자인\n• 다음 단계: 키오스크와 사진 보내기 모의 연습, 질문 게시판',
    "project_url" = 'https://senior-digital-literacy-community.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/senior-digital-literacy-community'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('커뮤니티플랫폼')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/senior-digital-literacy-community' OR p."slug" = 'senior-digital-literacy-community';
