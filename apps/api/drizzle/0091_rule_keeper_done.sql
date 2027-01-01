-- PRJ-0252 Rule Keeper — 8단계 완료, 프로젝트 완료 반영
UPDATE "projects" p
SET "project_url" = 'https://rule-keeper.vercel.app', "description" = E'• 8단계 모두 완료 (2027-01-01)\n• 어긋난 지시, 비밀 정보, 겹친 문장, 모호한 표현을 정해진 기준으로 찾아 줄 번호와 함께 보여 줌\n• 한 번에 고치고, 고친 줄을 비교하고, 언제든 되돌리기\n• 규칙과 스킬 파일을 미리보기와 나란히 편집\n• AGENTS.md, CLAUDE.md, Cursor, Copilot, Gemini용 파일로 변환하고 zip으로 내려받기\n• 정한 파일에만 적용되는 규칙 만들기\n• 바로 쓰는 규칙과 스킬 67개, 예전 파일과 zip 한꺼번에 올리기\n• 편집기 콘솔이 문제를 줄과 칸으로 알려 줌\n• 저장 기록에 메모를 적고, 비교하고, 그때 글로 되돌리기\n• 줄 수와 찾을 말을 직접 정하는 점검 기준, 나쁜 예와 좋은 예\n• 접근성 자동 점검 문제 0건, 로그인 서버 말고는 글을 보내지 않게 막음',
    "status" = 'COMPLETED', "end_date" = '2027-01-01', "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace';
