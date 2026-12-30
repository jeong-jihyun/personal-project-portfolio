-- PRJ-0160 초록선반 (친환경 제품 드롭쉬핑) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", 'eco-product-dropshipping', 'eco-product-dropshipping',
       '도매 상품을 찾아 담고 한 개 팔면 얼마가 남는지 계산하는 친환경 상품 셀러용 웹앱',
       'jeong-jihyun/eco-product-dropshipping'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/eco-product-dropshipping' OR p."slug" = 'eco-product-dropshipping');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", 'eco-product-dropshipping', 'https://github.com/jeong-jihyun/eco-product-dropshipping', 'https://github.com/jeong-jihyun/eco-product-dropshipping.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/eco-product-dropshipping#readme', 'https://eco-product-dropshipping.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/eco-product-dropshipping' OR p."slug" = 'eco-product-dropshipping')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/eco-product-dropshipping' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://eco-product-dropshipping.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/eco-product-dropshipping';
--> statement-breakpoint
-- 화면 사진 (상품은 도매매 공개 상품, 가격 계산 화면은 견본 상품)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/greenshelf/' || v.file || '.webp', v.w, v.h, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('첫 화면', 'home', 486, 992, 0),
  ('도매 상품 찾기', 'search', 486, 992, 1),
  ('가격과 예상 이익 (견본)', 'price', 780, 1688, 2),
  ('PC 화면', 'web-find', 1266, 800, 3)
) AS v(title, file, w, h, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/eco-product-dropshipping' OR p."slug" = 'eco-product-dropshipping';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '초록선반 (친환경 제품 드롭쉬핑)',
    "summary" = '도매 상품을 찾아 담고 한 개 팔면 얼마가 남는지 계산하는 친환경 상품 셀러용 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 7단계 중 2단계(도매매 상품 연결)까지 공개, 3단계(환경표지 확인) 작업 중\n• 도매매 상품을 이름이나 분류로 찾아 담기\n• 담으면 공급가, 배송비, 공급사를 자동으로 채움\n• 수수료, 광고비, 반품까지 넣어 한 개 팔 때 남는 돈을 계산\n• 공급가가 바뀌거나 판매가 끝난 상품을 상품 화면에서 알려 줌\n• 카카오, 네이버, 구글 로그인과 폰, 폴더블, PC 크기 지원\n• 준비 중: 환경표지 인증 확인, 상세페이지 문구 점검, 주문 엑셀로 발주서 만들기',
    "project_url" = 'https://eco-product-dropshipping.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/eco-product-dropshipping'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('이커머스')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/eco-product-dropshipping' OR p."slug" = 'eco-product-dropshipping';
