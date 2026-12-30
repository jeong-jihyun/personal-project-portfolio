-- PRJ-0252 Rule Keeper (AI 코딩 에이전트 지침서·룰 파일 마켓) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'coding-agent-rules-marketplace', 'coding-agent-rules-marketplace',
       'AI 코딩 규칙과 스킬 파일을 점검하고 고쳐 도구별 파일로 바꾸는 웹앱',
       'jeong-jihyun/coding-agent-rules-marketplace'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace' OR p."slug" = 'coding-agent-rules-marketplace');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'coding-agent-rules-marketplace', 'https://github.com/jeong-jihyun/coding-agent-rules-marketplace', 'https://github.com/jeong-jihyun/coding-agent-rules-marketplace.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/coding-agent-rules-marketplace#readme', 'https://rule-keeper.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace' OR p."slug" = 'coding-agent-rules-marketplace')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/coding-agent-rules-marketplace' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://rule-keeper.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/coding-agent-rules-marketplace';
--> statement-breakpoint
-- 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/rule-keeper/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('첫 화면', 'home', 0),
  ('점검 결과', 'check', 1),
  ('마크다운 편집기', 'edit', 2),
  ('스킬 파일 쓰기', 'skill', 3),
  ('도구별 변환', 'convert', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace' OR p."slug" = 'coding-agent-rules-marketplace';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = 'AI 코딩 에이전트 지침서·룰 파일 마켓',
    "summary" = 'AI 코딩 규칙과 스킬 파일을 점검하고 고쳐 도구별 파일로 바꾸는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 8단계 중 1단계(화면 틀, 편집기) 완료\n• 어긋난 지시, 비밀 정보, 겹친 문장, 모호한 표현을 정해진 기준으로 찾아 줄 번호와 함께 보여 줌\n• 버튼으로 고치고 되돌리기 가능\n• 규칙과 스킬 파일을 미리보기와 나란히 편집\n• AGENTS.md, CLAUDE.md, Cursor, Copilot, Gemini용 파일로 변환\n• AI를 쓰지 않으며 글을 밖으로 보내지 않음\n• 다음 단계: 점검 정확도 보강',
    "project_url" = 'https://rule-keeper.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/coding-agent-rules-marketplace'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('라이선싱')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace' OR p."slug" = 'coding-agent-rules-marketplace';
