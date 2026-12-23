-- 먼저 먹자 4단계(전체 점검) 완료: 소개 글
UPDATE "projects" SET "description" = replace(replace("description", '지금 단계: 3단계(바코드, 가족과 함께 쓰기) 공개', '지금 단계: 4단계까지 모두 공개'), '다음 단계: 전체 점검', '인터넷이 없어도 열리고, 큰 글씨와 어두운 화면도 됨'), "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
