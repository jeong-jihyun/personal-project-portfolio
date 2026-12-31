-- PRJ-0160 초록선반 — 폰 틀에서 좌우가 잘리지 않게 바꾼 사진의 크기 반영
UPDATE "assets"
SET "width" = 486, "height" = 1052
WHERE "url" IN ('https://personal-project-portfolio-pi.vercel.app/portfolio/shots/greenshelf/home.webp', 'https://personal-project-portfolio-pi.vercel.app/portfolio/shots/greenshelf/search.webp');
