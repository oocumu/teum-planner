# 10주차 · 멀티 플랫폼 배포 자동화

## 라이브 URL

| 환경 | URL |
|---|---|
| 프런트엔드 (GitHub Pages) | https://oocumu.github.io/teum-planner/ |
| PR 프리뷰 | `https://oocumu.github.io/teum-planner/preview/pr-<번호>/` (PR에 자동 댓글) |
| DORA 대시보드 | https://oocumu.github.io/teum-planner/dashboard/ |
| 백엔드 API (Render 컨테이너) | https://teum-planner-latest.onrender.com/healthz |
| 컨테이너 이미지 | [ghcr.io/oocumu/teum-planner](https://github.com/oocumu/teum-planner/pkgs/container/teum-planner) |

## 1. 프런트엔드 자동 배포와 PR 프리뷰

| 항목 | 링크 |
|---|---|
| 공통 Pages 배포 (main + 열린 PR 전부) | [reusable-pages.yml](../../.github/workflows/reusable-pages.yml) |
| main 배포 | [ci.yml](../../.github/workflows/ci.yml) `deploy` 잡 · [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118542124) |
| PR 프리뷰 | [pr-preview.yml](../../.github/workflows/pr-preview.yml) · [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118703554) |
| 프리뷰 댓글 예시 | [PR #23](https://github.com/oocumu/teum-planner/pull/23) |

PR의 CI가 성공하면 main 사이트와 열린 PR들을 함께 빌드해 `/preview/pr-N/`에 배포하고, PR에 주소를 댓글로 남깁니다. 프리뷰는 `APP_ENV=preview`로 빌드되어 `habit_parsing` 플래그가 켜진 상태를 미리 확인할 수 있습니다. PR이 닫히면 다음 배포에서 제거됩니다. PR 코드는 실행하지 않고 파일만 복사해 빌드합니다.

## 2. Docker 기반 배포 파이프라인 전략

[docs/deployment-strategy.md](../deployment-strategy.md) — 환경 구분, 이미지 태그·digest 전략, 단계별 실패 처리, 롤백 방법

## 3. 클라우드 컨테이너 배포와 헬스체크·모니터링

| 항목 | 링크 |
|---|---|
| 클라우드 배포 실행 기록 | [https://github.com/oocumu/teum-planner/actions/runs/49120422880](https://github.com/oocumu/teum-planner/actions/runs/49120422880) build → verify → deploy 모두 성공, 새 커밋 `e141a06`이 `/healthz`에 반영된 것까지 확인 |
| 클라우드 배포 (Render) | [docker.yml](../../.github/workflows/docker.yml) `deploy` 잡: deploy hook에 검증한 이미지 digest 전달 → `/healthz`의 커밋이 새 커밋이 될 때까지 최대 10분 확인 → 실패 시 `incident` 이슈 |
| 헬스체크 엔드포인트 | [src/server.js](../../src/server.js) `GET /healthz` · Dockerfile `HEALTHCHECK` |
| 모니터링 | [uptime.yml](../../.github/workflows/uptime.yml) 30분마다 Pages와 API 확인, 실패 시 `incident` 이슈, 복구 시 자동 종료 · [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118828107) |
