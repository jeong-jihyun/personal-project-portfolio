-- PRJ-0187 자동손: 개발이 끝나 개요의 '개발 중'을 뺀다
UPDATE "projects"
SET "summary" = '파이썬 자동화를 파는 1인 판매자의 상품, 견적, 주문, 테스트, 납품, 정산을 정리하는 웹앱', "summary_locked" = true, "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/python-automation-script-shop';
