-- PRJ-0483 물한잔 — 5단계까지 모두 완료(main 반영). 단계 문구, 상태, 알림 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '마시기 알림', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/remind.webp', 780, 1688, 'PUBLIC', 9
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/remind.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 5단계 모두 완료\n• 컵 버튼을 누르면 바로 기록되고 눈금 컵에 물이 차오름\n• 앱을 닫아도 오는 마시기 알림, 알림에서 바로 기록\n• 하루 목표, 최근 7일과 한 달 기록, 내 컵 6개, 카페인 음료 따로 보기\n• 홈 화면에 설치하고 인터넷 없이도 사용\n• 백업 파일로 다른 기기에 옮기기\n• 로그인 없이 쓰고 마신 기록은 기기에만 저장',
    "status" = 'COMPLETED',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker';
