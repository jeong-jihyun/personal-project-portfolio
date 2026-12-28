-- PRJ-0078 배움마당 — 5단계까지 만든 내용으로 소개 글 갱신
UPDATE "projects" p
SET "summary" = '스마트폰과 키오스크를 천천히 함께 배우는 시니어 학습 웹앱(시범 운영)',
    "description" = E'• 지금 단계: 계획한 5단계를 모두 만들어 시범 운영 중(수업은 예시 자료)\n• 요일과 주제로 수업을 찾아 신청하고, 자리가 차면 대기했다가 순서대로 신청\n• 사진 보내기와 키오스크 주문 모의 연습(로그인 없이 가능)\n• 이름을 가리고 전화번호를 막는 질문 게시판\n• 운영자와 강사 화면: 수업, 반 배정, 출석, 안내문 인쇄, 질문 답변, 쉬는 날\n• 글자 크기 4단계, 뚜렷하게 보기, 화면 글을 소리로 읽어 주기\n• 폰, 폴더블, PC 크기에 맞춘 흰 바탕과 주황 디자인',
    "updated_at" = now()
WHERE lower(p."github_repo") = 'jeong-jihyun/senior-digital-literacy-community' OR p."slug" = 'senior-digital-literacy-community';
