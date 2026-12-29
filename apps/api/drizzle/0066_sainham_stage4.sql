-- PRJ-0119 사인함 — 4단계 승인, 완료본 받기 화면 사진 추가
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '완료본 받기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/final.webp', 780, 1688, 'PUBLIC', 7
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/final.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 4단계(완료본 PDF와 감사 기록) 완료\n• 상대는 가입 없이 메일 링크로 들어와 확인 코드를 넣고 서명\n• 모두 서명하면 감사 기록이 붙은 완료본 PDF를 만들어 메일로 보냄\n• 가지고 있는 완료본이 만든 뒤에 바뀌었는지 확인\n• 계약서 PDF에서 (인), (서명) 자리를 찾아 서명 칸을 놓음\n• 다음 단계: 자동 알림, 기한 늘리기, 서식',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas';
