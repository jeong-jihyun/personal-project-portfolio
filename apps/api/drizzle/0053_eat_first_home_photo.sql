-- 먼저 먹자: 홈에 냉장고 사진과 앱 설명, 건강 뉴스 제거
UPDATE "projects" SET "description" = replace("description", '• 홈에서 먼저 먹을 음식 3개와 건강 뉴스를 보여 줌', '• 홈에서 냉장고 사진과 먼저 먹을 음식 3개, 쓰는 법을 보여 줌'), "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
--> statement-breakpoint
UPDATE "assets" a SET "title" = '홈' FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."title" LIKE '%건강 뉴스%';
