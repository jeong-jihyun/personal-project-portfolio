-- PRJ-0133 단골톡 — 쿠폰 행사(프로모션·적립식)로 바뀐 앱: 화면 사진과 설명 갱신
DELETE FROM "assets" a USING "projects" p
WHERE a."project_id" = p."id" AND lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation'
  AND a."url" LIKE '%/portfolio/shots/dangoltalk/%';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/dangoltalk/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('쿠폰 행사 (예시 데이터)', 'ev-home', 0),
  ('쿠폰 디자인', 'ev-design', 1),
  ('손님 적립 쿠폰', 'ev-card', 2),
  ('계산대', 'ev-till', 3),
  ('결과와 정산 (시험 데이터)', 'ev-result', 4),
  ('소식 메시지', 'ev-news', 5)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation';
--> statement-breakpoint
UPDATE "projects" p
SET "title" = '자동화 카카오톡 채널 마케팅',
    "summary" = '가게가 쿠폰을 주문하면 만들어 카카오톡으로 보내고 결과와 정산까지 세어 주는 서비스',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 8단계 적립식 쿠폰까지 공개, 실제 유료 발송은 이용 업체가 생기면 연결\n• 프로모션 쿠폰과 적립식 쿠폰을 주문하고 템플릿 7개 또는 받은 시안으로 디자인\n• 업주가 링크에서 승인하면 쿠폰 번호, 바코드, QR을 장수만큼 자동 생성\n• 엑셀 명단을 올리고 시각을 정하면 저절로 발송 (지금은 시험 발송)\n• 계산대에서 번호나 QR로 확인하고, 적립식은 올 때마다 도장 찍기\n• 받은 수, 쓴 수, 온 곳, 받을 돈을 자동 집계\n• 다음 단계: 폰 카메라 QR과 실제 발송 시험',
    "project_url" = 'https://dangoltalk.vercel.app',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/kakao-channel-marketing-automation';
