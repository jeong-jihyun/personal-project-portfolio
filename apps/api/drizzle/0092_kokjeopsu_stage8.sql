-- PRJ-0447 콕접수 8단계(세대별 관리비) 반영
-- 만든 대화: https://claude.ai/chat/968f509f-f469-3a78-b7ab-a769108511c8
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, v.url, v.w, v.h, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('우리 집 관리비', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/fee.webp', 780, 1688, 14),
  ('PC에서 관리비 올리기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/kokjeopsu/fee-pc.webp', 1440, 900, 15)
) AS v(title, url, w, h, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = v.url);
--> statement-breakpoint
UPDATE "projects"
SET "description" = E'• 지금 단계: 8단계 중 8단계(세대별 관리비) 완료\n• QR마다 위치가 저절로 입력되고 로그인 없이 사진 10장까지 접수, 링크로 처리 과정 확인\n• 관리사무소는 담당자 추천을 보고 배정하고 위치 QR 안내판을 만들어 인쇄\n• 공지, 반상회, 행사 소식과 종이 전단지를 찍어 반듯하게 펴서 공유\n• 관리비 엑셀을 올리면 세대 코드로 우리 집 금액과 지난달, 작년, 같은 평형 평균을 비교\n• 메일 안내, 보관 기간이 지난 개인정보 자동 삭제',
    "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker';
