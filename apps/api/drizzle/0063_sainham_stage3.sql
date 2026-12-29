-- PRJ-0119 사인함 — 3단계 승인, 링크로 서명하기 화면 사진 추가
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '링크로 서명하기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/link-sign.webp', 780, 1688, 'PUBLIC', 6
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/link-sign.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 3단계(링크로 서명받기와 메일 발송) 완료\n• 상대는 가입 없이 메일 링크로 들어와 확인 코드를 넣고 서명\n• 서명 순서대로 다음 사람에게 메일을 자동으로 보냄. 링크 복사도 가능\n• 계약서 PDF에서 (인), (서명) 자리를 찾아 서명 칸을 놓음\n• 열람, 서명, 거절 시각을 기록으로 남김\n• 다음 단계: 완료본 PDF와 감사 기록',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas';
