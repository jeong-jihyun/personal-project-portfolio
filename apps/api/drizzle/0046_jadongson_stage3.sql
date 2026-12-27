-- PRJ-0187 자동손: 3단계 승인(main 반영)에 맞춰 단계 문구와 화면 사진 갱신
UPDATE "assets" a SET "title" = '스크립트 실행 결과'
FROM "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' AND a."url" LIKE '%/shots/jadongson/run.webp';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '스크립트 190개 찾기', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/scripts.webp', 780, 1688, 'PUBLIC', 7
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/jadongson/scripts.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 3단계(스크립트 실행, 내 템플릿) 완료\n• 파이썬 스크립트 190개를 찾아보고 184개는 설치 없이 브라우저에서 바로 실행\n• 내 파일로 돌려 보고 결과를 표, 글, 그림으로 미리 보기. 파일은 기기 밖으로 나가지 않음\n• 실행한 스크립트를 최근 순으로 정리하고 오류가 난 것을 표시\n• 자주 쓰는 설정을 내 템플릿으로 저장해 주문에 바로 연결\n• 크몽과 Fiverr 주문을 마감 순으로 정리하고 시작 전 확인 네 가지를 점검\n• 다음 단계: 고객 샘플 테스트와 납품 묶음',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop';
