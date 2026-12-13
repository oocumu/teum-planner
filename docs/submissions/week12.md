# 12주차 · Shift-Left 테스트 자동화

## 1. 단위 테스트 커버리지 80% 이상 + CI 자동 실행

| 항목 | 내용 |
|---|---|
| 테스트 러너 | Node.js 내장 `node:test` (Jest와 같은 역할, 의존성 없음) |
| 기준 | line·branch·function 각각 80% 미만이면 CI 실패 (`npm run test:coverage`) |
| 결과 | **line 98.5% · branch 91.0% · function 96.7%** (단위·통합 테스트 45개, E2E 5개) |
| CI 잡 | [ci.yml](../../.github/workflows/ci.yml) `coverage` 잡 · [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118542124) (Summary에 파일별 표, `coverage` 아티팩트에 lcov) |
| 테스트 코드 | [test/](../../test) |

## 2. TDD (Red → Green → Refactor) 핵심 기능 7개

PR [#19](https://github.com/oocumu/teum-planner/pull/19/commits)에 기능마다 실패하는 테스트 커밋(Red) → 구현 커밋(Green) → 정리 커밋(Refactor)을 나눠 남겼습니다. 통과·실패 수는 각 커밋 시점에 `node --test`를 실행한 결과입니다.

| 기능 | 단계 | 커밋 | 메시지 | 통과 | 실패 |
|---|---|---|---|---|---|
| 1. 새벽 시각 | Red | [`83693cd`](https://github.com/oocumu/teum-planner/pull/19/commits/83693cdea8bbde98c56cecab65b08d0748fc2d3f) | test(parser): 새벽 시각 인식 테스트 추가 | 15 | 1 |
| 1. 새벽 시각 | Green | [`56eda0f`](https://github.com/oocumu/teum-planner/pull/19/commits/56eda0f1ba4ddea0a021d3493197b7ab59bc6123) | feat(parser): 새벽 시각 인식 | 16 | 0 |
| 1. 새벽 시각 | Refactor | [`ac448f5`](https://github.com/oocumu/teum-planner/pull/19/commits/ac448f5ff9b914487c91ab72334ff1b4283ff04b) | refactor(parser): 오전/오후 표현을 상수로 분리 | 16 | 0 |
| 2. 시간 범위 | Red | [`650862a`](https://github.com/oocumu/teum-planner/pull/19/commits/650862a3381ea37ae086681e82e069c781cc1d6a) | test(parser): 시간 범위 표현 테스트 추가 | 16 | 1 |
| 2. 시간 범위 | Green | [`ff249db`](https://github.com/oocumu/teum-planner/pull/19/commits/ff249db19830356063a46500f4e4d0d58a953e38) | feat(parser): 시간 범위 표현을 시작 시각과 소요 시간으로 변환 | 17 | 0 |
| 2. 시간 범위 | Refactor | [`8c86d12`](https://github.com/oocumu/teum-planner/pull/19/commits/8c86d125f39ec6f3b0244499c779d0c4d6b5ff21) | refactor(parser): 시각 보정 로직을 toHour로 통합 | 17 | 0 |
| 3. 반복 일정 파싱 | Red | [`5d4827c`](https://github.com/oocumu/teum-planner/pull/19/commits/5d4827cd876ddd4efdf9d0d12eb62f4636b07254) | test(parser): 반복 일정(habit) 파싱 테스트 추가 | 18 | 1 |
| 3. 반복 일정 파싱 | Green | [`71f5055`](https://github.com/oocumu/teum-planner/pull/19/commits/71f5055b26ce02d87a1606b4e160431e88b8001b) | feat(parser): 매일·평일·주말·요일 반복 일정 파싱 | 19 | 0 |
| 3. 반복 일정 파싱 | Refactor | [`dea7c19`](https://github.com/oocumu/teum-planner/pull/19/commits/dea7c1962b55215d6c90e1378e72cc58aa375ef2) | refactor(parser): 반복 요일 프리셋을 표로 분리 | 19 | 0 |
| 4. 반복 일정 배치 | Red | [`4757418`](https://github.com/oocumu/teum-planner/pull/19/commits/475741873ae42daaf68564238c37c10115f778de) | test(scheduler): 반복 일정 배치 테스트 추가 | 19 | 2 |
| 4. 반복 일정 배치 | Green | [`0dd5acd`](https://github.com/oocumu/teum-planner/pull/19/commits/0dd5acd8b2540da7f10c10bb3b2245c858e52169) | feat(scheduler): 반복 일정을 기간 안의 회차로 펼쳐 배치 | 21 | 0 |
| 4. 반복 일정 배치 | Refactor | [`24e5035`](https://github.com/oocumu/teum-planner/pull/19/commits/24e5035d9d524eea86df4fc7f804c7da9437e295) | refactor(scheduler): 날짜 키 생성 함수 분리 | 21 | 0 |
| 5. 휴식 버퍼 | Red | [`6775516`](https://github.com/oocumu/teum-planner/pull/19/commits/67755165ddbbf418e0886588a896b00bca6cecaf) | test(scheduler): 일정 사이 휴식 버퍼 테스트 추가 | 21 | 2 |
| 5. 휴식 버퍼 | Green | [`792179e`](https://github.com/oocumu/teum-planner/pull/19/commits/792179e577f8582d90823bb6ebf9017f477e2614) | feat(scheduler): 일정 사이 휴식 버퍼 옵션 | 23 | 0 |
| 5. 휴식 버퍼 | Refactor | [`f882488`](https://github.com/oocumu/teum-planner/pull/19/commits/f88248822141ff41f544ee32e5edb07b6ac8a6aa) | refactor(scheduler): 버퍼 계산을 findSlot 진입부로 이동 | 23 | 0 |
| 6. A/B 할당·이벤트 | Red | [`4a57690`](https://github.com/oocumu/teum-planner/pull/19/commits/4a576905afa93ae4fd16ac2cc55e5437bb49bbe0) | test(experiment): 사용자 버킷·variant 할당·이벤트 추적 테스트 추가 | 24 | 3 |
| 6. A/B 할당·이벤트 | Green | [`7f4436d`](https://github.com/oocumu/teum-planner/pull/19/commits/7f4436d864ca663246e6603616031283feb9010e) | feat(experiment): FNV-1a 해시 기반 variant 할당과 이벤트 추적 | 27 | 0 |
| 7. Feature Flag 평가 | Red | [`ecb7e1f`](https://github.com/oocumu/teum-planner/pull/19/commits/ecb7e1fd7765e8b39177c62c711e7435f36c3695) | test(flags): 환경·대상 사용자·롤아웃·override 평가 테스트 추가 | 27 | 5 |
| 7. Feature Flag 평가 | Green | [`d465cf5`](https://github.com/oocumu/teum-planner/pull/19/commits/d465cf5117c573960d23ac5ad45a37e45a14799c) | feat(flags): 환경·대상 사용자·롤아웃 비율 기반 Feature Flag 평가 | 32 | 0 |

PR [#30](https://github.com/oocumu/teum-planner/pull/30)도 같은 방식(Red 테스트 → 수정)으로 페르소나 피드백 버그를 고쳤습니다.

## 3. (선택) Playwright E2E와 실패 스크린샷 아티팩트

| 항목 | 링크 |
|---|---|
| 설정 | [playwright.config.js](../../playwright.config.js) (`screenshot: 'only-on-failure'`, `trace: 'retain-on-failure'`) |
| 시나리오 | [e2e/plan.spec.js](../../e2e/plan.spec.js) 입력 → 정리 → 카드 확인 · [e2e/experiment.spec.js](../../e2e/experiment.spec.js) A/B·플래그 |
| CI 잡 | [ci.yml](../../.github/workflows/ci.yml) `e2e` 잡, 실패 시 `e2e-failure-screenshots` 아티팩트 업로드 |
| 성공 실행 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118542124) |
| 실패 시 스크린샷 저장 확인 | [수동 실행 기록](https://github.com/oocumu/teum-planner/actions/workflows/ci.yml?query=event%3Aworkflow_dispatch) (`e2e_force_fail` 입력으로 기대 카드 수를 99로 바꿔 일부러 실패 → Artifacts의 `e2e-failure-screenshots`) |

## 4. (선택) 레거시 코드 테스트 보강 후 리팩토링

1. 기존 `src/server.js`(if 분기 구조)에 특성 테스트 4개 작성 → [test/server.test.js](../../test/server.test.js), 커밋 `test(server): 레거시 서버 동작 특성 테스트 추가`
2. 테스트를 고치지 않은 채 라우트 테이블 구조로 재작성 → 커밋 `refactor(server): 라우트 테이블 구조로 재작성…`, 4개 모두 통과
3. 새 기능(`/healthz`, `/api/events`, 플래그 연동) 테스트 추가 → [test/server-features.test.js](../../test/server-features.test.js), `server.js` line 커버리지 97.6%
