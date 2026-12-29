-- PRJ-0483 물한잔 — 2단계 승인, 통계·설정 화면 사진 추가
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES ('최근 7일 통계', 'stats', 1), ('한 달 통계', 'month', 2), ('목표와 내 컵', 'settings', 3), ('어두운 화면 통계', 'dark-stats', 4)) AS v(title, file, ord)
WHERE (lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/' || v.file || '.webp');
--> statement-breakpoint
UPDATE "assets" a
SET "display_order" = v.ord
FROM (VALUES ('log', 5), ('dark', 6), ('add', 7), ('edit', 8)) AS v(file, ord)
WHERE a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/' || v.file || '.webp';
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 5단계 중 2단계(통계와 목표) 완료\n• 컵 버튼을 누르면 바로 기록되고 눈금 컵에 물이 차오름\n• 하루 목표는 스스로 정하고, 쓰지 않아도 됨\n• 최근 7일과 한 달 기록, 이어서 목표를 채운 날\n• 내 컵 6개까지, 카페인 음료 따로 보기, 어두운 화면\n• 로그인 없이 쓰고 기록은 기기에만 저장\n• 다음 단계: 홈 화면 설치, 인터넷 없이 쓰기, 아이콘 길게 눌러 기록',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/water-intake-tracker' OR p."slug" = 'water-intake-tracker';
