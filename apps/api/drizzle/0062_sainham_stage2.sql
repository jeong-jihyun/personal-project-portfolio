-- PRJ-0119 사인함 — 2단계 승인, 서명 칸 놓기 화면 사진 추가
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '서명 칸 놓기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/place.webp', 780, 1688, 'PUBLIC', 5
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/sainham/place.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 2단계(PDF 올리기와 서명 칸) 완료\n• 계약서 PDF를 올리고 서명할 사람과 순서를 정함\n• (인), (서명) 자리를 자동으로 찾아 서명 칸을 놓고, 손가락으로 끌어서 옮김\n• 고칠 때마다 저장되어 나중에 이어서 작성\n• 카카오, 네이버, 구글로 로그인. 손떨림을 줄여 부드럽게 그려지는 내 서명\n• 다음 단계: 링크로 서명받기와 메일 발송',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/esign-saas' OR p."slug" = 'esign-saas';
