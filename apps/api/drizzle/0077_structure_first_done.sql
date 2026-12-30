-- PRJ-0125 구조부터 보는 집 — 6단계 승인, 프로젝트 완료
UPDATE "projects" p
SET "description" = E'• 6단계 모두 완료 (2026-12-31)\n• 거실, 침실, 평면도 사진으로 구조부터 보는 전월세 집 찾기 (지금 보이는 집은 견본)\n• 마이홈포털의 공공임대 모집공고를 받아 마감이 가까운 순서로 보여 줌\n• 국토교통부 실거래 자료로 전국 동네의 전월세 시세 비교\n• 조건에 맞는 새 집, 저장한 집의 가격 변화, 문의, 새 공고를 사진과 함께 카카오톡과 휴대폰으로 알림\n• 구글, 카카오, 네이버 로그인과 공인중개사 매물 등록, 앱 안 문의\n• 가구 놓아 보기, 중개보수 계산기, 월 부담 비교, 집 이야기 16편\n• 누구나 무료이고 폰, 폴더블, PC 화면에 맞춤',
    "status" = 'COMPLETED', "end_date" = '2026-12-31', "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/realestate-listing-alert-bot' OR p."slug" = 'realestate-listing-alert-bot';
