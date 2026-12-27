-- PRJ-0187 자동손: 7단계까지 완료(main 반영). 단계 문구, 상태, 판매·견적·수익 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '내 상품', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/sell.webp', 780, 1688, 'PUBLIC', 9
FROM "projects" p
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/sell.webp');
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '문의와 견적', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/quote.webp', 780, 1688, 'PUBLIC', 10
FROM "projects" p
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/quote.webp');
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '정산과 수익', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/revenue.webp', 780, 1688, 'PUBLIC', 11
FROM "projects" p
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/revenue.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 7단계 모두 완료\n• 팔 상품과 패키지 가격을 정하고, 고객 문의에 견적을 답하면 주문으로 이어짐\n• 파이썬 스크립트 190개를 찾아보고 184개는 설치 없이 브라우저에서 바로 실행\n• 고객 샘플로 시험하고, 오류가 있으면 납품으로 넘어가지 못하게 막음\n• 스크립트, 실행.bat, 사용법, 테스트 결과를 고객에게 줄 zip 하나로 묶음\n• 수수료와 환불을 뺀 예상 정산액과 시간당 수익을 보여 줌\n• 고객 파일은 기기 밖으로 나가지 않음',
    "status" = 'COMPLETED',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop';
