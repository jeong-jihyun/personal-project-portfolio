-- PRJ-0215 레이어공작실 — 4단계까지 승인, 출력 기록·권리 화면 사진 추가
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/layer-works/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('시험 출력 기록', 'prints', 5),
  ('출력 결과 남기기', 'log', 6),
  ('권리와 게시한 곳 비교', 'rights', 7)
) AS v(title, file, ord)
WHERE (lower(p."github_repo") = 'jeong-jihyun/3d-printing-model-subscription' OR p."slug" = '3d-printing-model-subscription')
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/layer-works/' || v.file || '.webp');
--> statement-breakpoint
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 4단계(모델, 출력 기록, 로그인 저장, 권리·게시) 완료\n• STL, 3MF, OBJ 파일을 3D로 돌려 보고 크기, 예상 무게, 예전 버전과 달라진 곳을 확인\n• 시험 출력 결과와 실패 이유를 남기고, 성공한 프린터·재료·설정 조합을 모음\n• 여러 모델을 ZIP으로 한꺼번에 등록\n• 이용 조건을 정하고, 판매 사이트에 건 라이선스가 다르면 알려 줌\n• 로그인하면 폰과 PC에서 같은 자료를 봄. 3D 원본은 넣은 기기에만 저장\n• 다음 단계: 월 공개 일정과 판매 CSV 집계',
    "summary" = '3D 프린팅 모델의 버전, 시험 출력, 권리, 게시를 한 줄로 관리하는 웹앱',
    "summary_locked" = true,
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/3d-printing-model-subscription' OR p."slug" = '3d-printing-model-subscription';
