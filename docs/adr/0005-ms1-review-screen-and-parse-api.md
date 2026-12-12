# ADR-0005: 정리 API와 배치를 나누고, 확인·수정 화면을 둔다 (MS1)

- 상태: Accepted
- 날짜: 2026-12-12
- 관련: Lean PRD(github.com/oocumu/teum-lean-prd) MS1 — H2 정리 무수정 수락률(M2)

## 배경

M2를 재려면 사용자가 정리 결과를 고칠 수 있어야 하고, 고친 값으로 배치해야 한다. 기존 `/api/plan`은 정리와 배치를 한 번에 해서 그 사이에 끼어들 수 없었다. 또 정적 배포본이 `api/plan`으로 입력을 먼저 보냈다가 실패하는 구조라, 서버가 없는데도 입력 문장이 네트워크로 나갔다.

## 결정

- `POST /api/parse`(로컬 `src/server.js`, Vercel `api/parse.js`)는 문장 → 항목만 돌려준다. 배치는 브라우저에서 `scheduler.js`로 한다 (결정적 알고리즘, ADR-0002 원칙 유지).
- 정리 결과를 표로 보여 주고 수정 후 "배치하기". 바뀐 필드는 `src/edits.js` `diffFields`로 계산해 `item_edited`로 기록.
- 이벤트(`plan_submitted`, `item_edited`, `schedule_generated`)는 PostHog 캡처 API로 보낸다. `public/config.js`에 키가 없으면 보내지 않는다.
- GitHub Pages(`*.github.io`)에서는 네트워크 호출 없이 규칙 파서만 쓴다.
- Gemini 기본 모델을 `gemini-2.5-flash-lite`로 바꾼다 (무료 티어 확인: https://aistudio.google.com/docs/pricing, 2026-12-12).

## 결과

키 없이도 동작은 그대로이고, Vercel에 배포하고 `GEMINI_API_KEY` 환경 변수와 PostHog 키만 넣으면 MS1 실험을 할 수 있다. `/api/plan`은 하위 호환을 위해 남긴다.
