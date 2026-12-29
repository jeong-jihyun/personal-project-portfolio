-- PRJ-0483 물한잔: 목록과 대표 화면에서 창에 가려진 사진이 먼저 보이지 않게 순서를 바꾼다
UPDATE "assets" a
SET "display_order" = v.ord
FROM (VALUES ('home', 0), ('log', 1), ('dark', 2), ('add', 3), ('edit', 4)) AS v(file, ord)
WHERE a."url" = 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/mul-hanjan/' || v.file || '.webp';
