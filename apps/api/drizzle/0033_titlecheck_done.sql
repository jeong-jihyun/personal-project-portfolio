-- PRJ-0395 제목거울 — 로그인·기록 저장·공유 링크 연결 완료에 맞춰 설명 갱신
UPDATE "projects" p
SET "description" = E'• 지금 단계: 계획한 6단계 완료, 구독과 광고는 모의 화면\n• 제목 길이와 핵심어 위치 점검, 제목 후보 비교\n• 긴 문장과 문단, 반복 표현, 어려운 말을 이유와 함께 표시\n• 규칙으로 만든 고친 예를 골라 새 글을 만들고 수정 전후 비교\n• 카카오·네이버·구글로 로그인하면 점검 결과와 내 기준을 여러 기기에서 이어 보기\n• 본문을 뺀 결과 요약을 링크로 공유\n• 제목과 본문은 기기 안에서만 점검하며, 로그인하면 제목 앞 15자와 결과만 저장',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/blog-title-readability-checker' OR p."slug" = 'blog-title-readability-checker';
