-- PRJ-0374 손끝도구 자동 검사 앱으로 바뀐 내용 — 문구와 새 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/addonsmith/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('애드온 파일 검사', 'scan', 6),
  ('판매 그림 정리', 'shots', 7)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales';
--> statement-breakpoint
UPDATE "projects" p
SET "summary" = 'Blender 애드온 ZIP을 올리면 문제를 찾고 판매 자료까지 묶어 주는 무료 웹앱',
    "description" = E'• 애드온 ZIP을 올리면 버전, 라이선스, 기능을 자동으로 찾고 고쳐야 할 줄을 표시\n• 스크린샷을 Superhive 상품 그림 크기(2:1)로 맞춤\n• 영어·한국어 소개 글, 그림, 검사 결과, 애드온을 ZIP 하나로 묶어 받기\n• 출처와 라이선스, Blender 버전별 시험 결과를 모아 빠진 준비가 있으면 출시 보류로 표시\n• 판매 CSV를 넣으면 환불을 빼고 애드온별로 합계\n• 요금제, 결제, 광고 없이 무료이고 폰, 폴더블, PC 크기에 맞춤\n• 마지막 확인 중: 실제 Blender 자동 시험, 구글 로그인으로 기록 이어 보기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales';
