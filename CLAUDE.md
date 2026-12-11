# 작업 규칙

## 1. 반영 방식
- 확인하는 사람이 없으므로 브랜치·PR을 만들지 않고 **바로 main에 커밋·푸시**한다.
- main에 푸시하면 Vercel이 자동 배포한다. 푸시 뒤 배포 상태(READY)까지 확인하고 끝낸다.
- 푸시 전에 `pnpm typecheck`와 `pnpm --filter @ppp/api test`를 통과시킨다.

## 2. 화면(모바일·PC) 디자인 일관성
- margin·padding·간격은 `packages/design-tokens/tokens.css`의 값만 쓴다.
  - 간격: `--space-1`(4) `--space-2`(8) `--space-3`(12) `--space-4`(16) `--space-6`(24) `--space-8`(32)
  - 높이: `--control-height`(40), 터치 영역 `--touch-target`(44)
  - 둥근 모서리: 입력칸 `--radius-control`, 태그·칩 `--radius-pill`
  - 색: `--color-ink` `--color-muted` `--color-border` `--color-primary` 등 (임의 색 금지)
- 새 요소는 바로 옆 기존 요소(태그 버튼, 입력칸, 패널)와 높이·테두리·둥근 모서리·글자 크기를 맞춘다.
- CSS를 추가할 때는 기존 선택자 **사이**에 넣는다. 선택자 중간에 끼워 넣지 않는다 (예: `.pcard .kw-row` 사이에 끼우면 둘 다 깨진다).
- 모바일 기준 폭은 `max-width: 760px`. 이 폭에서 글자가 세로로 찌그러지거나 제목이 두 줄로 나뉘지 않게 한다.
- 반영 전에 개발 서버를 띄워 **휴대폰(약 390px)과 PC(1280px) 크기로 직접 화면을 찍어** 여백·정렬을 확인한다.
  - 공개 화면: `pnpm --filter @ppp/public-web dev` (5174, `/portfolio/`)
  - 관리자: `pnpm --filter @ppp/admin-web dev` (5173, `/admin/`)
  - API: `pnpm --filter @ppp/api dev:memory` (메모리 DB + 예시 데이터, `.env.example`을 `.env`로 복사)
