-- PRJ-0344 한눈: 완료한 날
UPDATE "projects" SET "end_date" = '2026-12-23', "updated_at" = now() WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
