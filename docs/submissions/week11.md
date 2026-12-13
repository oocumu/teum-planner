# 11주차 · Feature Flags 및 점진적 배포

## 1. Feature Flag 3종

| 플래그 | 제어 기준 | 동작 |
|---|---|---|
| `habit_parsing` | 환경 (development, preview만) | 반복 일정(매일·평일·요일) 인식 |
| `break_buffer` | 대상 사용자 (`tester-01`, `tester-02`) + 롤아웃 비율 | 일정 사이 10분 휴식 |
| `ai_parsing` | 환경 + 환경 변수 `FLAG_AI_PARSING` | Gemini API 분석 사용 (서버 전용) |

| 항목 | 링크 |
|---|---|
| 플래그 설정 | [config/flags.json](../../config/flags.json) · [config/rollout.json](../../config/rollout.json) |
| 평가 로직 | [src/flags.js](../../src/flags.js) (override → 환경 변수 → 환경 → 대상 사용자 → 비율) |
| 서버 적용 | [src/server.js](../../src/server.js) `POST /api/plan` |
| 브라우저 적용 | [public/app.js](../../public/app.js) |
| 테스트 | [test/tdd-flags.test.js](../../test/tdd-flags.test.js) · [test/server-features.test.js](../../test/server-features.test.js) |

확인 방법: https://oocumu.github.io/teum-planner/?debug=1 (평가 결과 표시), `?ff=habit_parsing:on` (개별 override), `?uid=tester-01` (대상 사용자)

## 2. A/B 테스트 (2 variant)

| 항목 | 내용 |
|---|---|
| 실험 | `onboarding_examples`: `control` (입력창만) / `examples` (예시 칩 3개), 50:50 |
| 할당 일관성 | [src/experiment.js](../../src/experiment.js) FNV-1a 해시(실험 키 + 사용자 ID) → 같은 사용자는 항상 같은 variant |
| 이벤트 추적 | `exposure`, `example_click`, `plan_submit`, `plan_result` → localStorage + `POST /api/events` (JSONL) |
| 테스트 | [test/tdd-experiment.test.js](../../test/tdd-experiment.test.js) · [e2e/experiment.spec.js](../../e2e/experiment.spec.js) (새로고침 후 같은 variant, 이벤트 순서) |
| 실험 로그 | [experiments/data/onboarding_examples/events.jsonl](../../experiments/data/onboarding_examples/events.jsonl) · [분석 리포트](../experiments/onboarding-examples-report.md) |

## 3. (선택) Canary 1% → 10% → 50% → 100%와 자동 롤백

| 항목 | 링크 |
|---|---|
| 롤아웃 설정 | [config/rollout.json](../../config/rollout.json) (단계, 헬스체크 기준: 오류율 2%, p95 500ms) |
| 롤아웃 스크립트 | [scripts/canary.js](../../scripts/canary.js) |
| 워크플로우 | [canary-rollout.yml](../../.github/workflows/canary-rollout.yml) |
| 장애 주입 → 10%에서 자동 롤백 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118240549) · [롤백 이슈 #22](https://github.com/oocumu/teum-planner/issues/22) |
| 정상 → 100% 완료 | [실행 기록](https://github.com/oocumu/teum-planner/actions/runs/49118554439) |
| 롤아웃 로그 | [docs/canary/canary-log.md](../canary/canary-log.md) |
