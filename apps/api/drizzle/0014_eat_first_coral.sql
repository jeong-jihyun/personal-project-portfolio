-- 먼저 먹자 새 디자인(코랄) 사진으로 교체
UPDATE "assets" a SET "url" = replace(a."url", '/shots/eat-first/', '/shots/eat-first-coral/') FROM "projects" p WHERE a."project_id" = p."id" AND p."slug" = 'eat-first-expiry-tracker' AND a."url" LIKE '%/shots/eat-first/%';
--> statement-breakpoint
UPDATE "projects" SET "updated_at" = now() WHERE "slug" = 'eat-first-expiry-tracker';
