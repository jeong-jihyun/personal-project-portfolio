-- PRJ-0187 자동손: 2단계 승인(main 반영)에 맞춰 단계 문구와 화면 사진 갱신
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES ('주문 목록', 'orders', 5), ('주문 상세와 요구 확인', 'order', 6)) AS v(title, file, ord)
WHERE (lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/' || v.file || '.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 2단계(주문 등록, 요구 확인) 완료\n• 크몽과 Fiverr에서 받은 주문을 마감 순으로 정리하고 오늘 먼저 할 일을 홈에 표시\n• 입력 파일, 결과 모양, 실행할 PC, 샘플을 모두 확인해야 작업을 시작\n• 빠진 내용을 고객에게 물어보는 문구와 거절 문구를 바로 복사\n• 구글, 카카오, 네이버, 이메일로 로그인해 폰과 PC에서 같은 내용을 봄\n• 다음 단계: 파이썬 스크립트 190개를 찾아 브라우저에서 실행',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop';
