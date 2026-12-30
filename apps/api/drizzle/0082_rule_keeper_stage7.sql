-- PRJ-0252 Rule Keeper — 7단계 완료 반영
UPDATE "projects" p
SET "project_url" = 'https://rule-keeper.vercel.app', "description" = E'• 지금 단계: 8단계 중 7단계(점검 기준 정하기, 사용 방법) 완료\n• 어긋난 지시, 비밀 정보, 겹친 문장, 모호한 표현을 정해진 기준으로 찾아 줄 번호와 함께 보여 줌\n• 한 번에 고치고, 고친 줄을 비교하고, 언제든 되돌리기\n• 규칙과 스킬 파일을 미리보기와 나란히 편집\n• AGENTS.md, CLAUDE.md, Cursor, Copilot, Gemini용 파일로 변환하고 zip으로 내려받기\n• 정한 파일에만 적용되는 규칙 만들기\n• 바로 쓰는 규칙과 스킬 67개, 예전 파일과 zip 한꺼번에 올리기\n• 편집기 콘솔이 문제를 줄과 칸으로 알려 줌\n• 저장 기록에 메모를 적고, 비교하고, 그때 글로 되돌리기\n• 줄 수와 찾을 말을 직접 정하는 점검 기준, 나쁜 예와 좋은 예\n• 다음 단계: 전체 검수, 마무리',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace';
--> statement-breakpoint
INSERT INTO "assets" ("project_id", "type", "title", "url", "width", "height", "visibility", "display_order")
SELECT p."id", 'IMAGE', v.title, 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/rule-keeper/' || v.file || '.webp', 780, 1688, 'PUBLIC', v.ord
FROM "projects" p, (VALUES ('버전 메모', 'history', 7), ('점검 기준 정하기', 'criteria', 8), ('좋은 예 보기', 'guide', 9)) AS v(title, file, ord)
WHERE lower(p."github_repo") = 'jeong-jihyun/coding-agent-rules-marketplace'
  AND NOT EXISTS (SELECT 1 FROM "assets" a WHERE a."project_id" = p."id" AND a."url" LIKE '%/rule-keeper/' || v.file || '.webp');
