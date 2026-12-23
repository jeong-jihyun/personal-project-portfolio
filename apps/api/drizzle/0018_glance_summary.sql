-- 개요를 한 문장으로 (GitHub 저장소 설명도 같은 글로 바꿈)
UPDATE "projects" SET "summary" = '표나 CSV를 붙여넣으면 어울리는 차트를 이유와 함께 추천해 주는 서비스', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
