-- 먼저 먹자: 바코드로 제품 정보 보기 (사진과 소개 글)
UPDATE "assets" a SET "url" = replace(a."url", '/shots/eat-first-coral/barcode.webp', '/shots/eat-first-coral/info.webp'), "title" = '바코드로 제품 정보 보기' FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first-coral/barcode.webp';
--> statement-breakpoint
UPDATE "projects" SET "description" = replace("description", '바코드를 찍으면 이름을 채우고, 한 번 적은 이름은 기억함', '바코드를 찍으면 이름, 만든 곳, 종류, 보관 기간, 원재료를 보여 줌'), "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
