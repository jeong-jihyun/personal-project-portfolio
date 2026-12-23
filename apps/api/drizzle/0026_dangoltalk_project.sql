-- PRJ-0133 단골톡 — 디자인 승인 후 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'kakao-channel-marketing-automation', 'kakao-channel-marketing-automation',
       '동네 가게가 카카오톡 채널 메시지를 준비하고 쿠폰 성과를 적어 두도록 돕는 도구',
       'jeong-jihyun/kakao-channel-marketing-automation'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation' OR p."slug" = 'kakao-channel-marketing-automation');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'kakao-channel-marketing-automation', 'https://github.com/jeong-jihyun/kakao-channel-marketing-automation', 'https://github.com/jeong-jihyun/kakao-channel-marketing-automation.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/kakao-channel-marketing-automation#readme', 'https://dangoltalk.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation' OR p."slug" = 'kakao-channel-marketing-automation')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/kakao-channel-marketing-automation' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/dangoltalk/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈', 'home', 0),
  ('메시지', 'messages', 1),
  ('동의·대상', 'consent', 2),
  ('성과', 'results', 3),
  ('마이', 'my', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation' OR p."slug" = 'kakao-channel-marketing-automation';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '자동화 카카오톡 채널 마케팅',
    "summary" = '동네 가게가 카카오톡 채널 메시지를 준비하고 쿠폰 성과를 적어 두도록 돕는 도구',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 7단계 중 2단계(메시지 쓰기, 예시 문구) 공개\n• 다음에 보낼 메시지와 확인할 일을 홈에서 한눈에 보기\n• 수신동의를 언제 어디서 받았는지 묶음으로 보고 2년 확인 기한 알림\n• 메시지별 쿠폰 매출과 사용률 비교 (예시 데이터)\n• 폰, 펼친 폴드, PC 화면에 맞춘 배치\n• 다음 단계: 광고 문구 점검, 야간 시간 경고',
    "project_url" = 'https://dangoltalk.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/kakao-channel-marketing-automation'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('마케팅제휴')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation' OR p."slug" = 'kakao-channel-marketing-automation';
