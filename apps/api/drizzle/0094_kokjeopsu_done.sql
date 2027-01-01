-- PRJ-0447 콕접수: 8단계 완료, 프로젝트 완료 반영 (사용자 확인 2027-01-01)
-- 만든 대화: https://claude.ai/chat/968f509f-f469-3a78-b7ab-a769108511c8
UPDATE "projects"
SET "description" = replace("description", '• 지금 단계: 8단계 중 8단계(세대별 관리비) 완료', '• 8단계 모두 완료 (2027-01-01)'),
    "status" = 'COMPLETED', "end_date" = '2027-01-01', "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/resident-complaint-qr-tracker';
