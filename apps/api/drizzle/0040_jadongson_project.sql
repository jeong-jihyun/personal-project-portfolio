-- PRJ-0187 자동손: 디자인 승인 후 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'python-automation-script-shop', 'python-automation-script-shop',
       '파이썬 자동화를 파는 1인 판매자의 주문부터 납품까지 정리하는 웹앱(개발 중)',
       'jeong-jihyun/python-automation-script-shop'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'python-automation-script-shop', 'https://github.com/jeong-jihyun/python-automation-script-shop', 'https://github.com/jeong-jihyun/python-automation-script-shop.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/python-automation-script-shop#readme', 'https://jadongson.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/python-automation-script-shop' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://jadongson.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/python-automation-script-shop';
--> statement-breakpoint
-- 화면 사진 (예시 이름). 아직 개발 전인 기능은 프로토타입이라고 적는다
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈', 'home', 0),
  ('로그인', 'login', 1),
  ('마이: 기본값', 'me', 2),
  ('프로토타입: 스크립트 실행', 'run', 3),
  ('프로토타입: 샘플 테스트', 'test', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = 'Python 업무 자동화 스크립트 판매',
    "summary" = '파이썬 자동화를 파는 1인 판매자의 주문부터 납품까지 정리하는 웹앱(개발 중)',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 6단계 중 1단계(화면 틀, 로그인) 확인 중\n• 구글, 카카오, 네이버, 이메일 인증번호로 로그인\n• 기본 마켓과 환율을 저장해 폰과 PC에서 같은 값을 봄\n• 프로토타입에서 파이썬 스크립트 190개 중 184개를 브라우저로 실행해 확인\n• 폰, 폴더블, PC 크기에 맞춘 보라, 파랑, 녹색 그라데이션 디자인\n• 다음 단계: 주문 등록과 요구 확인',
    "project_url" = 'https://jadongson.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/python-automation-script-shop'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('업무자동화')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop';
