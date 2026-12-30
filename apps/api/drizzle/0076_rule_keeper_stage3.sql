-- PRJ-0252 Rule Keeper — 3단계 완료 반영
UPDATE "projects" p
SET "description" = E'• 지금 단계: 8단계 중 3단계(한 번에 고치기, 되돌리기) 완료\n• 어긋난 지시, 비밀 정보, 겹친 문장, 모호한 표현을 정해진 기준으로 찾아 줄 번호와 함께 보여 줌\n• 한 번에 고치고, 고친 줄을 비교하고, 언제든 되돌리기\n• 규칙과 스킬 파일을 미리보기와 나란히 편집\n• AGENTS.md, CLAUDE.md, Cursor, Copilot, Gemini용 파일로 변환\n• AI를 쓰지 않으며 글을 밖으로 보내지 않음\n• 다음 단계: 도구별 변환 보강, 한꺼번에 내려받기',
    "project_url" = 'https://rule-keeper.vercel.app',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace';
