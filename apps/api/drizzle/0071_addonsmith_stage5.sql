-- PRJ-0374 손끝도구 5단계까지 공개 — 문구와 판매 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', '판매 정리', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/addonsmith/sales.webp', 780, 1688, 'PUBLIC', 5
FROM "projects" p
WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales';
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 코드, 아이콘, 예제 파일마다 출처와 라이선스 기록\n• Blender 버전별로 직접 시험한 결과를 적고, 통과한 버전만 소개 글에 표시\n• 빠진 준비가 있으면 출시 보류로 알려 주는 출시 점검\n• 한국어 소개 글 초안과 영문 틀\n• 판매 CSV를 넣으면 환불을 빼고 애드온별로 합계\n• 요금제, 결제, 광고 없이 무료이고 폰, 폴더블, PC 크기에 맞춤\n• 준비 중: 구글 로그인으로 PC와 휴대폰 기록 이어 보기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/superhive-blender-addon-sales' OR p."slug" = 'superhive-blender-addon-sales';
