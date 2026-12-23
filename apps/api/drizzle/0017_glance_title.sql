-- 프로젝트명은 채팅방 제목에서 프로젝트 ID(PRJ-0344)를 뺀 이름으로
UPDATE "projects" SET "title" = '데이터 붙여넣기 AI 차트 임베드 위젯 서비스', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
