-- 먼저 먹자 1단계 공개: 서비스 주소와 소개, 사진 한 장(기록 → 냉장고 목록) 교체
UPDATE "projects" SET "project_url" = 'https://eat-first-app.vercel.app',
    "description" = E'• 지금 단계: 1단계(홈, 음식 넣기, 냉장고, 기록, 설정) 공개\n• 홈에서 먼저 먹을 음식 3개와 건강 뉴스를 보여 줌\n• 남은 날짜별로 묶은 목록, 7일 안에 먹을 것 모아 보기, 이름으로 찾기\n• 이름을 적으면 그림과 둘 자리를 미리 골라 줌\n• 개봉한 날부터 며칠 안에 먹을지 표시\n• 다음 단계: 알림',
    "updated_at" = now()
WHERE "slug" = 'eat-first-expiry-tracker';
--> statement-breakpoint
UPDATE "assets" a SET "title" = '홈과 건강 뉴스' FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/home.webp';
--> statement-breakpoint
UPDATE "assets" a SET "display_order" = 2 FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/add.webp';
--> statement-breakpoint
UPDATE "assets" a SET "display_order" = 3 FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/open.webp';
--> statement-breakpoint
UPDATE "assets" a SET "title" = '냉장고 목록', "display_order" = 1, "url" = replace(a."url", '/log.webp', '/list.webp') FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/log.webp';
