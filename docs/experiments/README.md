# Lean Startup 실험

틈 플래너의 핵심 가정을 Build → Measure → Learn 순서로 검증한 기록입니다.

| 문서 | 내용 |
|---|---|
| [persona-feedback.md](persona-feedback.md) | LLM 페르소나 10명의 시나리오 실행 결과와 피드백 |
| [onboarding-examples-report.md](onboarding-examples-report.md) | A/B 실험 `onboarding_examples` 2주 결과 (매주 자동 갱신) |
| [decision.md](decision.md) | Pivot / Persevere 결정 |

## 실험 설계: onboarding_examples

| 항목 | 내용 |
|---|---|
| 가설 | 예시 문장 칩을 보여 주면 첫 정리 완료율이 10%p 이상 오른다 |
| 근거 | 페르소나 피드백에서 p08·p09가 무엇을 적을지 망설임 |
| variant | `control` (입력창만) / `examples` (예시 칩 3개) |
| 할당 | `src/experiment.js` FNV-1a 해시, 사용자 ID 기준 50:50 고정 |
| 주지표 | 첫 정리 완료율 = `plan_submit`이 1회 이상인 사용자 / `exposure` 사용자 |
| 가드레일 | 결과 품질 통과율 (`experiments/quality.js`) 하락 5%p 이내 |
| 보조 지표 | 재방문율 (2일 이상 `exposure`) |
| 기간 | 2026-11-29 ~ 2026-12-12 (14일) |
| 판정 기준 (사전 등록) | 주지표 +10%p 이상, p < 0.05, 가드레일 통과 |

## 데이터 수집 경로

```
브라우저 (public/app.js)
  └─ track(exposure | example_click | plan_submit | plan_result)
       ├─ localStorage 'teum.events' (최근 500건)
       └─ POST /api/events ─▶ 서버 data/events.jsonl

페르소나 시뮬레이션 (experiments/simulate-ab.js)
  └─ 같은 이벤트 형식 ─▶ experiments/data/onboarding_examples/events.jsonl

Experiment Report 워크플로우 (매주 월 09:00 KST)
  └─ experiments/analyze.js ─▶ 리포트 커밋 + 주간 리포트 이슈
```

실제 사용자가 없는 개인 프로젝트이므로, 2주치 데이터는 LLM 페르소나 10명의 행동 특성(입력 망설임 정도, 인내심)을 확률 모델로 만든 시뮬레이션입니다. 사용자 할당, 일정 정리, 결과 품질 판정은 실제 앱 코드로 계산했고, 시드가 고정되어 있어 누구나 같은 결과를 재현할 수 있습니다.

```bash
npm run experiment:personas
npm run experiment:simulate
npm run experiment:report
```

## 실험 백로그

[Issues › experiment 라벨](https://github.com/oocumu/teum-planner/issues?q=label%3Aexperiment)에서 관리합니다.
