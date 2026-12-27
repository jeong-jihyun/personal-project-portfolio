-- PRJ-0187 자동손: 1단계 승인(main 반영)에 맞춰 단계 문구 갱신
UPDATE "projects" p
SET "description" = E'• 지금 단계: 6단계 중 1단계(화면 틀, 로그인) 완료\n• 구글, 카카오, 네이버, 이메일 인증번호로 로그인\n• 기본 마켓과 환율을 저장해 폰과 PC에서 같은 값을 봄\n• 프로토타입에서 파이썬 스크립트 190개 중 184개를 브라우저로 실행해 확인\n• 폰, 폴더블, PC 크기에 맞춘 보라, 파랑, 녹색 그라데이션 디자인\n• 다음 단계: 주문 등록과 요구 확인',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/python-automation-script-shop' OR p."slug" = 'python-automation-script-shop';
