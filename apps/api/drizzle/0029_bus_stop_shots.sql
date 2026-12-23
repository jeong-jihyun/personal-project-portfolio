-- PRJ-0474 버스 정류장 찾기 — 새 컨셉 디자인 화면 사진으로 교체 (예시 데이터 + 직접 그린 지도 배경)
-- 1) 이전 화면 사진은 지우지 않고 비공개로 (관리자 화면에는 남는다)
UPDATE "assets" a SET "visibility" = 'PRIVATE', "updated_at" = now()
FROM "projects" p
WHERE a."project_id" = p."id" AND a."type" = 'IMAGE'
  AND (lower(p."github_repo") = 'jeong-jihyun/korea-bus-stop-map' OR p."slug" = 'project-c96d04')
  AND a."url" NOT LIKE '%/portfolio/shots/bus-stop/%';
--> statement-breakpoint
-- 2) 다시 실행해도 겹치지 않게 같은 폴더 사진은 먼저 지움
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id"
  AND (lower(p."github_repo") = 'jeong-jihyun/korea-bus-stop-map' OR p."slug" = 'project-c96d04')
  AND a."url" LIKE '%/portfolio/shots/bus-stop/%';
--> statement-breakpoint
-- 3) 새 화면 사진
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/bus-stop/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('홈: 주변 정류장과 서는 버스', 'home', 0),
  ('버스 번호 검색', 'search', 1),
  ('노선 지도와 실시간 버스 위치', 'route', 2),
  ('정류장 상세', 'stop', 3),
  ('즐겨찾기', 'fav', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/korea-bus-stop-map' OR p."slug" = 'project-c96d04';
