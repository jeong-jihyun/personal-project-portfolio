-- 시트 저장소 이름으로 맞추지 못한 공개 프로젝트에 카테고리 지정 (제목 기준, 카테고리가 비어 있는 것만)
UPDATE "projects" p
SET "category_id" = c."id"
FROM (VALUES
  ('효과음(SFX) 팩 판매', '디지털콘텐츠'),
  ('미국 채권 ETF 월 자동 적립 모바일 앱', '금융자동화'),
  ('자동화 워크플로 빌더', '업무자동화'),
  ('재개발 법률 자문 앱', '소프트웨어SaaS'),
  ('가상 비트코인 모의 투자 앱', '금융자동화'),
  ('보험 청구 앱 개발', '소프트웨어SaaS'),
  ('주식 투자', '금융자동화'),
  ('나에게 집중하는 시간 - 명상', '디지털콘텐츠'),
  ('버스 정류장 찾기', '소프트웨어SaaS'),
  ('공시 레이더', '금융자동화'),
  ('깃 허브 관리 블로그', '업무자동화')
) AS m(title, category)
JOIN "categories" c ON lower(c."name") = lower(m.category)
WHERE p."category_id" IS NULL
  AND c."owner_id" = p."owner_id"
  AND replace(p."title", ' ', '') = replace(m.title, ' ', '');
