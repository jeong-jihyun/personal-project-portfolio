-- 먼저 먹자: 제품 데이터베이스 소개 글
UPDATE "projects" SET "description" = replace("description", '• 고른 날 아침에 폰으로 알림', '• 공공자료에 없는 제품은 한 번 넣으면 저장되어 다음부터 바코드로 찾음
• 고른 날 아침에 폰으로 알림'), "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
