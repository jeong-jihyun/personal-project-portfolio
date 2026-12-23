-- 먼저 먹자 3단계 공개: 소개와 사진 두 장 교체
UPDATE "projects" SET "description" = E'• 지금 단계: 3단계(바코드, 가족과 함께 쓰기) 공개\n• 홈에서 먼저 먹을 음식 3개와 건강 뉴스를 보여 줌\n• 남은 날짜별로 묶은 목록, 7일 안에 먹을 것 모아 보기, 이름으로 찾기\n• 바코드를 찍으면 이름을 채우고, 한 번 적은 이름은 기억함\n• 고른 날 아침에 폰으로 알림\n• 링크 하나로 가족이 같은 냉장고를 봄. 목록은 암호로 바꿔 보관\n• 다음 단계: 전체 점검',
    "updated_at" = now()
WHERE "slug" = 'eat-first-expiry-tracker';
--> statement-breakpoint
UPDATE "assets" a SET "title" = '음식 넣기와 바코드', "url" = replace(a."url", '/add.webp', '/barcode.webp') FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/add.webp';
--> statement-breakpoint
UPDATE "assets" a SET "title" = '가족과 함께 쓰기', "url" = replace(a."url", '/set.webp', '/family.webp') FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/set.webp';
