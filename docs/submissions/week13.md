# 13주차 · Lean Startup 실험 운영

전체 개요: [docs/experiments/README.md](../experiments/README.md)

## 1. 사용자 시나리오 기반 평가와 페르소나 10명 피드백

| 항목 | 링크 |
|---|---|
| LLM으로 만든 페르소나 10명 | [experiments/personas.json](../../experiments/personas.json) (직업, 입력 습관, 망설임, 인내심, 시나리오 3개씩) |
| 시나리오 실행 코드 | [experiments/run-personas.js](../../experiments/run-personas.js) |
| 실행 결과 (30개 입력 × production·preview) | [experiments/results/persona-runs.json](../../experiments/results/persona-runs.json) |
| 페르소나별 피드백, 만족도, 문제 백로그 | [docs/experiments/persona-feedback.md](../experiments/persona-feedback.md) |

## 2. Feature Flag 기반 A/B 테스트 2주 운영

| 항목 | 링크 |
|---|---|
| 실험 설계 (가설, 지표, 판정 기준) | [docs/experiments/README.md](../experiments/README.md) |
| 이벤트 데이터 (14일, 1,429건, 443명, 1.0.1 수정 전 파서 기준) | [experiments/data/onboarding_examples/events.jsonl](../../experiments/data/onboarding_examples/events.jsonl) |
| 데이터 생성 | [experiments/simulate-ab.js](../../experiments/simulate-ab.js) (페르소나 행동 모델, 시드 고정, 실제 할당·정리 코드 사용) |
| 분석 코드 | [experiments/analyze.js](../../experiments/analyze.js) (two-proportion z-test, 95% CI) |
| 결과 리포트 | [docs/experiments/onboarding-examples-report.md](../experiments/onboarding-examples-report.md) |

| 지표 | control | examples | 차이 | p-value |
|---|---|---|---|---|
| 첫 정리 완료율 (주지표) | 68.2% | 77.9% | +9.7%p | 0.022 |
| 결과 품질 통과율 (가드레일) | 96.3% | 94.6% | -1.7%p | 0.425 |
| 재방문율 | 30.4% | 27.9% | -2.5%p | 0.557 |

## 3. (선택) Issues·Actions 실험 백로그, 지표 수집, 주간 리포팅 자동화

| 항목 | 링크 |
|---|---|
| 실험 백로그 | [Issues › experiment](https://github.com/oocumu/teum-planner/issues?q=label%3Aexperiment) · [H1 #24](https://github.com/oocumu/teum-planner/issues/24) (완료) · [H2 #25](https://github.com/oocumu/teum-planner/issues/25) · [H3 #26](https://github.com/oocumu/teum-planner/issues/26) · [H4 #27](https://github.com/oocumu/teum-planner/issues/27) |
| 지표 수집 | [public/app.js](../../public/app.js) `track()` → [src/server.js](../../src/server.js) `POST /api/events` |
| 주간 리포트 자동화 | [experiment-report.yml](../../.github/workflows/experiment-report.yml) (매주 월 09:00 KST, 리포트 커밋 + 주간 리포트 이슈) · [실행 기록](https://github.com/oocumu/teum-planner/actions/workflows/experiment-report.yml) |

## 4. Pivot / Persevere 결정

[docs/experiments/decision.md](../experiments/decision.md) — **Persevere**: 자유 입력 → 자동 배치 방향 유지, 예시 칩 전체 적용, 다음 실험은 입력 정확도 개선(H3)
