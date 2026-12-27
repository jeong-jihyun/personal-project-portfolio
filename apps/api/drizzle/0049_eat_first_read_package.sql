-- 먼저 먹자: 포장 글씨 읽기 소개 글
UPDATE "projects" SET "description" = replace("description", '포장 사진을 남겨 원재료와 영양정보를 다시 볼 수 있음', '자료에 없는 제품은 포장을 찍으면 이름과 정보를 폰 안에서 읽어 채움'), "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
