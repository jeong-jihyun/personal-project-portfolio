-- PRJ-0252 Rule Keeper — 5단계 완료 반영
UPDATE "projects" p
SET "description" = E'• 지금 단계: 8단계 중 5단계(저장 기록 비교, 백업) 완료\n• 어긋난 지시, 비밀 정보, 겹친 문장, 모호한 표현을 정해진 기준으로 찾아 줄 번호와 함께 보여 줌\n• 한 번에 고치고, 고친 줄을 비교하고, 언제든 되돌리기\n• 규칙과 스킬 파일을 미리보기와 나란히 편집\n• AGENTS.md, CLAUDE.md, Cursor, Copilot, Gemini용 파일로 변환하고 zip으로 내려받기\n• 정한 파일에만 적용되는 규칙 만들기\n• 저장 기록을 비교하고 그때 글로 되돌리기, 백업 파일\n• 다음 단계: 로그인, 기기 간 이어 쓰기',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace';
