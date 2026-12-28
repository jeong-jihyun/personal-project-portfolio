-- PRJ-0119 사인함 (전자서명 SaaS) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'esign-saas', 'esign-saas',
       '계약서를 링크로 보내고 상대가 가입 없이 휴대폰으로 서명하는 웹앱',
       'jeong-jihyun/esign-saas'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'esign-saas', 'https://github.com/jeong-jihyun/esign-saas', 'https://github.com/jeong-jihyun/esign-saas.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/esign-saas#readme', 'https://sainham.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/esign-saas' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://sainham.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/esign-saas';
--> statement-breakpoint
-- 화면 사진 (인물은 AI로 만든 가상 인물)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('첫 화면', 'home', 0),
  ('문서와 서명 순서', 'document', 1),
  ('손가락으로 서명', 'signature', 2),
  ('자주 쓰는 서식', 'templates', 3),
  ('로그인', 'login', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '전자서명 SaaS',
    "summary" = '계약서를 링크로 보내고 상대가 가입 없이 휴대폰으로 서명하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 6단계 중 1단계(화면 틀과 로그인) 완료\n• 카카오, 네이버, 구글로 로그인하고 이름과 회사를 저장\n• 손떨림을 줄여 부드럽게 그려지는 내 서명\n• 문서마다 서명 순서, 남은 기한, 감사 기록을 보는 화면(지금은 예시 문서)\n• 폰, 폴더블, PC에 맞춘 화면\n• 다음 단계: PDF 올리기, 서명자 정하기, 서명 칸 놓기',
    "project_url" = 'https://sainham.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/esign-saas'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('소프트웨어SaaS')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas';
