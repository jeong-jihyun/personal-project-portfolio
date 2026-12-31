-- PRJ-0447 콕접수 4단계(관리사무소 로그인, 배정, 상태 변경) 반영
-- 만든 대화: https://claude.ai/chat/968f509f-f469-3a78-b7ab-a769108511c8
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, v.url, v.w, v.h, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('관리사무소 현황', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/office.webp', 780, 1688, 5),
  ('PC에서 민원 처리', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/office-pc.webp', 1440, 900, 6)
) AS v(title, url, w, h, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = v.url);
--> statement-breakpoint
UPDATE "projects"
SET "description" = E'• 지금 단계: 6단계 중 4단계(관리사무소 로그인, 배정, 상태 변경) 완료\n• QR마다 위치가 저절로 입력되고 로그인 없이 사진 10장까지 접수\n• 나만의 링크로 처리 과정과 결과 사진 확인, 완료 뒤 7일 안에 다시 요청\n• 관리사무소는 담당자 추천을 보고 배정, 목표 시간을 넘긴 민원을 먼저 표시\n• 담당자는 맡은 민원만, 동까지만 볼 수 있음\n• 다음 단계: 위치 QR 만들기와 인쇄, 단지 설정',
    "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker';
