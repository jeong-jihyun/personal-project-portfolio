-- 먼저 먹자: 포장 사진 남기기 소개 글
UPDATE "projects" SET "description" = replace("description", '보관 기간, 원재료를 보여 줌', '보관 기간, 원재료를 보여 줌
• 포장 사진을 남겨 원재료와 영양정보를 다시 볼 수 있음'), "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
--> statement-breakpoint
UPDATE "assets" a SET "url" = replace(a."url", '/shots/eat-first-coral/open.webp', '/shots/eat-first-coral/detail.webp'), "title" = '음식 상세와 포장 사진' FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first-coral/open.webp';
