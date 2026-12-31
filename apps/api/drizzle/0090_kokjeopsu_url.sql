-- PRJ-0447 콕접수 서비스 주소가 GitHub 동기화로 비워져 다시 적음 (GitHub 저장소 Website에도 같은 주소를 적음)
-- 만든 대화: https://claude.ai/chat/968f509f-f469-3a78-b7ab-a769108511c8
UPDATE "projects" SET "project_url" = 'https://resident-complaint-qr-tracker.pages.dev', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker';
