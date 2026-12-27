-- PRJ-0042 portrait.studio — 5단계 승인, 새 디자인 화면 사진과 만화 도움말 추가
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '만화로 보는 사용법', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/portrait-studio/help.webp', 780, 1688, 'PUBLIC', 5
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/ai-id-profile-photo-maker' OR p."slug" = 'ai-id-profile-photo-maker')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/portrait-studio/help.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 5단계까지 모두 완료\n• 얼굴을 자동으로 찾아 배경을 지우고 분위기 7종이나 직접 고른 배경으로 바꿈\n• 피부톤을 맞추고 잡티, 흉터, 다크서클을 정리. 얼굴형과 눈 크기는 바꾸지 않음\n• 이력서, SNS, 채용 사이트 규격과 파일 용량에 맞춰 저장\n• 4×6, 5×7, A4 인화지에 여러 장 배치. 사용법은 만화 7컷으로 안내\n• 사진은 기기 안에서만 처리. 여권·신분증 제출용은 아님\n• 다음 단계: 실제 폰과 인화물로 확인',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/ai-id-profile-photo-maker' OR p."slug" = 'ai-id-profile-photo-maker';
