-- 개요 고정: 켜 두면 GitHub 동기화가 개요를 덮어쓰지 않는다
ALTER TABLE "projects" ADD COLUMN "summary_locked" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE "projects" SET "summary" = '표나 CSV를 붙여넣으면 어울리는 차트를 이유와 함께 추천해 주는 서비스', "summary_locked" = true, "updated_at" = now()
WHERE lower("github_repo") = 'jeong-jihyun/ai-chart-embed-widget';
