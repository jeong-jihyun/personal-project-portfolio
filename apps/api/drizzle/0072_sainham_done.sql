-- PRJ-0119 사인함 — 6단계 승인, 프로젝트 완료
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '계약서 보기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/contract-view.webp', 780, 1688, 'PUBLIC', 9
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/contract-view.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 6단계 모두 완료 (2026-12-30)\n• 상대는 가입 없이 메일 링크로 들어와 확인 코드를 넣고 서명\n• 서명하지 않으면 2일, 5일째 아침에 메일로 알리고, 기한이 지나면 보낸 사람에게 알림\n• 모두 서명하면 감사 기록이 붙은 완료본 PDF를 만들어 메일로 보냄\n• 자주 쓰는 계약서는 서식으로 저장해 사람만 바꿔 보냄\n• 폰, 폴더블, PC 화면에 맞춤',
    "status" = 'COMPLETED', "end_date" = '2026-12-30', "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas';
