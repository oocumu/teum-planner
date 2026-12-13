# 9주차 · GitHub Packages 및 의존성 보안 자동화

## 1. npm 패키지 GitHub Packages 배포와 버전 업데이트

| 항목 | 링크 |
|---|---|
| 패키지 | [@oocumu/teum-core](https://github.com/oocumu?tab=packages) |
| 패키지 코드 | [packages/core](../../packages/core) · [CHANGELOG](../../packages/core/CHANGELOG.md) |
| 배포 워크플로우 | [publish-package.yml](../../.github/workflows/publish-package.yml) |
| 1.0.0 배포 + 설치 검증 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118541992) |
| 1.0.0 → 1.0.1 버전 업데이트 PR | [#30](https://github.com/oocumu/teum-planner/pull/30) (제목 조사·어미 정리 버그 수정, patch) |
| 1.0.1 배포 + 설치 검증 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118937595) |

배포 흐름: `packages/core/package.json` 버전이 바뀐 커밋이 main에 들어오면 `publish` 잡이 레지스트리에 같은 버전이 있는지 확인하고 없을 때만 `npm publish` 합니다. 이어서 `verify` 잡이 빈 프로젝트에 방금 배포한 버전을 `npm install` 해 실제로 동작하는지 확인합니다.

## 2. Docker 이미지 자동 빌드·푸시와 실행 검증

| 항목 | 링크 |
|---|---|
| 이미지 | [ghcr.io/oocumu/teum-planner](https://github.com/oocumu/teum-planner/pkgs/container/teum-planner) |
| Dockerfile | [Dockerfile](../../Dockerfile) (비root 실행, HEALTHCHECK) |
| 워크플로우 | [docker.yml](../../.github/workflows/docker.yml) |
| 빌드 → 푸시 → 실행 검증 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118542069) |

`verify` 잡은 방금 푸시한 이미지를 digest로 내려받아 컨테이너를 띄우고, HEALTHCHECK가 healthy가 될 때까지 기다린 뒤 `/healthz`의 커밋과 `/api/plan` 응답을 확인합니다.

로컬(Mac)에서 직접 확인:

```bash
docker run --rm -p 3000:3000 ghcr.io/oocumu/teum-planner:latest
curl localhost:3000/healthz
```

## 3. Dependabot 정책과 보안 스캔 자동화

| 항목 | 링크 |
|---|---|
| Dependabot 설정 | [dependabot.yml](../../.github/dependabot.yml) |
| 자동 병합 워크플로우 | [dependabot-automerge.yml](../../.github/workflows/dependabot-automerge.yml) |
| Dependabot이 만든 PR | [#28](https://github.com/oocumu/teum-planner/pull/28) (Docker node 26) · [#29](https://github.com/oocumu/teum-planner/pull/29) (lint 그룹) · [#31](https://github.com/oocumu/teum-planner/pull/31) (@eslint/js) |
| 보안 스캔 워크플로우 | [security-audit.yml](../../.github/workflows/security-audit.yml) · [리포트 생성 스크립트](../../scripts/audit-report.js) |
| npm audit 실행 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118817982) |
| 자동 생성된 보안 리포트 이슈 | [#33](https://github.com/oocumu/teum-planner/issues/33) |

| 정책 | 설정 |
|---|---|
| 스케줄 | npm·Docker 매주 월요일 09:00 KST, GitHub Actions 매월 |
| 그룹 | `lint` (eslint, @eslint/*, globals), `test-tools` (@playwright/*), `dev-minor-patch` (개발 의존성 minor·patch), `actions` (전체) |
| 자동 병합 조건 | CI 성공 + (patch 업데이트 \| 개발 의존성 minor \| GitHub Actions major 제외) |
| 자동 병합 제외 | major 업데이트, 운영 의존성 minor → PR에 검토 요청 댓글 |
| 보안 스캔 | 매주 월요일 + `package.json` 변경 시 `npm audit` → moderate 이상이 있으면 이슈 유지, 없으면 리포트를 남기고 종료. `SNYK_TOKEN` 시크릿이 있으면 Snyk도 실행 |
