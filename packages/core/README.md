# @oocumu/teum-core

틈 플래너의 핵심 모듈입니다. 의존성이 없고 Node.js와 브라우저에서 모두 동작합니다.

## 설치

GitHub Packages 레지스트리를 사용합니다. 프로젝트 루트의 `.npmrc`:

```
@oocumu:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
npm install @oocumu/teum-core
```

`GITHUB_TOKEN`에는 `read:packages` 권한이 있는 토큰을 넣습니다.

## 사용

```js
import { parse, buildSchedule } from '@oocumu/teum-core';

const tasks = parse('내일 3시 팀플 회의, 금요일까지 과제 2시간');
const { placed, unplaced } = buildSchedule(tasks, { bufferMin: 10 });
```

| 함수 | 설명 |
|---|---|
| `parse(text, now?, { habit })` | 자유 문장을 일정 항목으로 변환 |
| `buildSchedule(tasks, { now, days, dayStart, dayEnd, bufferMin })` | 빈 시간에 할 일 배치 |
| `evaluateFlags(config, { env, userId, overrides, envVars })` | Feature Flag 평가 |
| `assignVariant(experiment, userId)` | A/B variant 할당 |

## 변경 기록

[CHANGELOG.md](CHANGELOG.md)
