-- PRJ-0215 레이어공작실 (3D 프린팅 모델 판매·구독) — 포트폴리오 등록
-- 동기화가 이미 만들어 둔 프로젝트가 있으면 그것을 쓰고, 없으면 새로 만든다.
INSERT INTO "projects" ("owner_id", "title", "slug", "summary", "github_repo")
SELECT u."id", '3d-printing-model-subscription', '3d-printing-model-subscription',
       '3D 프린팅 모델의 버전과 시험 출력 결과를 한 줄로 관리하는 웹앱',
       'jeong-jihyun/3d-printing-model-subscription'
FROM (SELECT "id" FROM "users" ORDER BY "created_at" LIMIT 1) u
WHERE NOT EXISTS (SELECT 1 FROM "projects" p WHERE lower(p."github_repo") = 'jeong-jihyun/3d-printing-model-subscription' OR p."slug" = '3d-printing-model-subscription');
--> statement-breakpoint
INSERT INTO "repositories" ("project_id", "name", "url", "clone_url", "default_branch", "visibility", "readme_url", "deployment_url", "is_primary")
SELECT p."id", '3d-printing-model-subscription', 'https://github.com/jeong-jihyun/3d-printing-model-subscription', 'https://github.com/jeong-jihyun/3d-printing-model-subscription.git',
       'main', 'PUBLIC', 'https://github.com/jeong-jihyun/3d-printing-model-subscription#readme', 'https://layer-works-xi.vercel.app', true
FROM "projects" p
WHERE (lower(p."github_repo") = 'jeong-jihyun/3d-printing-model-subscription' OR p."slug" = '3d-printing-model-subscription')
  AND NOT EXISTS (SELECT 1 FROM "repositories" r WHERE lower(r."url") = 'https://github.com/jeong-jihyun/3d-printing-model-subscription' OR (r."project_id" = p."id" AND r."is_primary"));
--> statement-breakpoint
-- 동기화가 만든 저장소가 있으면 공개와 배포 주소만 맞춘다
UPDATE "repositories" r
SET "visibility" = 'PUBLIC', "deployment_url" = 'https://layer-works-xi.vercel.app', "updated_at" = now()
WHERE lower(r."url") = 'https://github.com/jeong-jihyun/3d-printing-model-subscription';
--> statement-breakpoint
-- 화면 사진 (예시 모델)
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/layer-works/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES
  ('다음에 뽑을 모델이 움직이는 홈', 'home', 0),
  ('모델 목록과 상태', 'models', 1),
  ('돌려 보는 모델 상세', 'detail', 2),
  ('버전 겹쳐 비교', 'compare', 3),
  ('층별 미리보기', 'layer', 4)
) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/3d-printing-model-subscription' OR p."slug" = '3d-printing-model-subscription';
--> statement-breakpoint
-- 프로젝트 본문과 공개
UPDATE "projects" p
SET "title" = '3D 프린팅 모델 판매·구독',
    "summary" = '3D 프린팅 모델의 버전과 시험 출력 결과를 한 줄로 관리하는 웹앱',
    "summary_locked" = true,
    "description" = E'• 지금 단계: 6단계 중 1단계(모델·버전·3D 보기) 완료\n• STL, 3MF, OBJ 파일을 넣으면 3D로 돌려 보고 크기, 부피, 예상 무게를 계산\n• 새 버전을 만들면 예전 버전과 겹쳐서 비교\n• 프린터 베드에 들어가는지, 막히지 않은 모서리가 있는지 확인\n• 출력, 권리 확인, 게시까지 어디에서 멈췄는지 표시\n• 다음 단계: 시험 출력 기록과 통과한 설정 모음',
    "project_url" = 'https://layer-works-xi.vercel.app',
    "github_repo" = COALESCE(p."github_repo", 'jeong-jihyun/3d-printing-model-subscription'),
    "status" = 'IN_PROGRESS',
    "visibility" = 'PUBLIC',
    "publication_status" = 'PUBLISHED',
    "category_id" = COALESCE((SELECT c."id" FROM "categories" c WHERE c."owner_id" = p."owner_id" AND lower(c."name") = lower('디지털콘텐츠')), p."category_id"),
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/3d-printing-model-subscription' OR p."slug" = '3d-printing-model-subscription';
