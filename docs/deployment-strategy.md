# 배포 전략

## 전체 흐름

```
PR ─▶ CI (lint · coverage · test · e2e) ─▶ PR Preview (GitHub Pages /preview/pr-N/)
                                         ─▶ Docker 이미지 빌드만 (push 없음)

main 병합 ─▶ CI ─▶ GitHub Pages 배포 (프런트엔드 + DORA 대시보드)
          ─▶ Docker ─▶ build ─▶ ghcr.io push ─▶ verify (컨테이너 실행·헬스체크) ─▶ deploy (Render)
          ─▶ Publish Package (@oocumu/teum-core, 버전이 바뀐 경우만)

30분마다 ─▶ Uptime Monitor (Pages, /healthz) ─▶ 실패 시 incident 이슈
```

## 환경

| 환경 | 대상 | 트리거 | `APP_ENV` | 플래그 차이 |
|---|---|---|---|---|
| development | 로컬 `npm start` | 수동 | development | 모든 플래그 평가 |
| preview | `https://oocumu.github.io/teum-planner/preview/pr-N/` | PR CI 성공 | preview | `habit_parsing` 켜짐 |
| production (정적) | `https://oocumu.github.io/teum-planner/` | main 병합 | production | `habit_parsing` 꺼짐 |
| production (API) | Render 컨테이너 | main 병합 + 이미지 검증 통과 | production | `ai_parsing` 사용 |

## Docker 이미지 전략

| 항목 | 결정 | 이유 |
|---|---|---|
| 베이스 이미지 | `node:22-alpine` | 런타임 의존성이 없어 작은 이미지로 충분 |
| 실행 사용자 | `node` (root 아님) | 컨테이너 탈출 시 피해 축소 |
| 빌드 결과 | 이미지 하나를 빌드해 검증·배포에 같은 digest 사용 | "검증한 이미지 = 배포한 이미지" 보장 |
| 태그 | `sha-<커밋>`, `v<package 버전>`, `latest` | 커밋 추적, 버전 고정, 최신 확인 |
| 빌드 캐시 | `type=gha` 레이어 캐시 | 코드만 바뀌면 의존성 레이어 재사용 |
| 메타데이터 | OCI 라벨, `GIT_SHA`·`APP_VERSION` 빌드 인자 | `/healthz`에서 실행 중인 커밋 확인 |
| 헬스체크 | Dockerfile `HEALTHCHECK` + `/healthz` | 런타임(Docker, Render)이 같은 기준으로 판단 |
| PR | 빌드만 하고 push 하지 않음 | 레지스트리 오염 방지, Dockerfile 오류 조기 발견 |

## 배포 단계와 실패 처리

1. **build**: 이미지 빌드 후 ghcr.io에 push, digest 출력
2. **verify**: 같은 digest로 컨테이너를 띄워 `HEALTHCHECK`가 healthy가 될 때까지 대기, `/healthz`의 커밋 확인, `/api/plan` 호출 결과 확인
3. **deploy**: Render deploy hook에 digest를 넘겨 배포, `/healthz`의 커밋이 새 커밋으로 바뀔 때까지 최대 10분 확인
4. **실패 시**: verify 실패 → 배포하지 않음. deploy 헬스체크 실패 → `incident` 이슈 생성 (DORA MTTR 집계 대상). Render는 새 인스턴스가 헬스체크를 통과하지 못하면 이전 인스턴스를 유지

## 롤백

- 이미지: 이전 `sha-<커밋>` 태그의 digest로 deploy hook을 다시 호출
- 기능: Feature Flag를 끄거나 `config/rollout.json`의 `current`를 0으로 (Canary 워크플로우가 자동 수행)

## 클라우드 설정 (Render)

1. [render.com](https://render.com) 가입 → **New › Web Service › Existing Image**
2. Image URL: `ghcr.io/oocumu/teum-planner:latest` (패키지를 Public으로 설정)
3. Health Check Path: `/healthz`, 환경 변수 `GEMINI_API_KEY`(선택)
4. Settings › Deploy Hook URL 복사
5. 저장소 Settings › Secrets and variables › Actions
   - Secret `RENDER_DEPLOY_HOOK_URL` = Deploy Hook URL
   - Variable `DEPLOY_URL` = `https://<서비스명>.onrender.com`
6. Actions › Docker › Run workflow
