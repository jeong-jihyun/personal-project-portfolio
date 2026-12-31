-- PRJ-0447 콕접수 6단계(아파트 소식과 마트 전단지) 반영
-- 만든 대화: https://claude.ai/chat/968f509f-f469-3a78-b7ab-a769108511c8
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, v.url, v.w, v.h, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('아파트 소식', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/news.webp', 780, 1688, 9),
  ('마트 전단지 모아 보기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/mart.webp', 780, 1688, 10),
  ('전단지 확대와 안내 사각형', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/flyer.webp', 780, 1688, 11),
  ('PC에서 소식 관리', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/news-pc.webp', 1440, 900, 12)
) AS v(title, url, w, h, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = v.url);
--> statement-breakpoint
UPDATE "projects"
SET "description" = E'• 지금 단계: 8단계 중 6단계(아파트 소식과 마트 전단지) 완료\n• QR마다 위치가 저절로 입력되고 로그인 없이 사진 10장까지 접수\n• 나만의 링크로 처리 과정과 결과 사진 확인, 완료 뒤 7일 안에 다시 요청\n• 관리사무소는 담당자 추천을 보고 배정, 위치 QR 안내판을 만들어 인쇄\n• 공지, 반상회, 행사 소식과 종이 전단지를 찍어 반듯하게 펴서 공유\n• 다음 단계: 이메일 안내, 개인정보 자동 삭제',
    "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker';
