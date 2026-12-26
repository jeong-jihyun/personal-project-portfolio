-- PRJ-0042 portrait.studio (AI 증명사진·프로필 사진 생성) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'ai-id-profile-photo-maker', 'ai-id-profile-photo-maker',
       '셀카의 배경·조명·피부만 다듬어 이력서·SNS용 프로필 사진으로 저장하는 웹앱',
       'jeong-jihyun/ai-id-profile-photo-maker'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/ai-id-profile-photo-maker' OR p."slug" = 'ai-id-profile-photo-maker');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'ai-id-profile-photo-maker', 'https://github.com/jeong-jihyun/ai-id-profile-photo-maker', 'https://github.com/jeong-jihyun/ai-id-profile-photo-maker.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/ai-id-profile-photo-maker#readme', 'https://ai-id-profile-photo-maker.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/ai-id-profile-photo-maker' OR p."slug" = 'ai-id-profile-photo-maker')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/ai-id-profile-photo-maker' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://ai-id-profile-photo-maker.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/ai-id-profile-photo-maker';
--> statement-breakpoint
-- 화면 사진 (인물은 AI로 만든 가상 인물)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/portrait-studio/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('첫 화면', 'home', 0),
  ('자를 부분 확인', 'check', 1),
  ('분위기 고르기', 'mood', 2),
  ('배경·조명 직접 연출', 'direct', 3),
  ('인화지에 여러 장 배치', 'print', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-id-profile-photo-maker' OR p."slug" = 'ai-id-profile-photo-maker';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = 'AI 증명사진·프로필 사진 생성',
    "summary" = '셀카의 배경·조명·피부만 다듬어 이력서·SNS용 프로필 사진으로 저장하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 5단계 중 5단계(벤치마킹 보완) 확인 중\n• 얼굴을 자동으로 찾아 배경을 지우고 분위기 7종이나 직접 고른 배경으로 바꿈\n• 잡티, 흉터, 다크서클을 정리하고 보정 정도를 조절. 얼굴형과 눈 크기는 바꾸지 않음\n• 이력서, SNS, 채용 사이트 규격과 파일 용량에 맞춰 저장\n• 4×6, 5×7, A4 인화지에 여러 장 배치\n• 사진은 기기 안에서만 처리. 여권·신분증 제출용은 아님\n• 다음 단계: 실제 폰과 인화물로 확인',
    "project_url" = 'https://ai-id-profile-photo-maker.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/ai-id-profile-photo-maker'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('AI활용')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-id-profile-photo-maker' OR p."slug" = 'ai-id-profile-photo-maker';
