-- SIGNALBOARD(PRJ-0377): 6단계 반영에 맞춰 설명 갱신
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 6단계(무료 공개판 1.0과 등록 자료) 확인 중\n• 시간, 측정값, 기준값을 넣으면 기준을 벗어난 구간을 찾음\n• 요약 문장을 복사해 보고서에 바로 붙일 수 있음\n• 차트 112종을 갈래와 이름으로 찾아 고르고, 지점별로 비교\n• 색 테마 7종, 폰·폴더블·PC 크기, 데이터 15만 개까지 지원\n• 다음 단계: 실제 파워BI 확인 뒤 마켓플레이스 등록',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/power-bi-custom-visual-appsource' OR p."slug" = 'power-bi-custom-visual-appsource';
