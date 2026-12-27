-- PRJ-0187 자동손: 4단계 승인(main 반영)에 맞춰 단계 문구와 화면 사진 갱신
UPDATE "assets" a SET "title" = '고객 샘플 테스트'
FROM "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' AND a."url" LIKE '%/shots/jadongson/test.webp';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '납품 묶음', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/kit.webp', 780, 1688, 'PUBLIC', 8
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/kit.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 4단계(고객 샘플 테스트, 납품 묶음) 완료\n• 파이썬 스크립트 190개를 찾아보고 184개는 설치 없이 브라우저에서 바로 실행\n• 고객 샘플 전부로 시험하고, 오류가 있으면 납품으로 넘어가지 못하게 막음\n• 스크립트, 실행.bat, 사용법, 테스트 결과를 고객에게 줄 zip 하나로 묶음\n• 고객 파일은 기기 밖으로 나가지 않고 원본도 바뀌지 않음\n• 크몽과 Fiverr 주문을 요구 확인부터 납품까지 순서대로 진행\n• 다음 단계: 정산과 수익 계산',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop';
