# Contributing

Anyone can help, with or without code. Most useful of all is what only locals know: the real color of a building, the shop on its first floor, a market that is missing.

## Ways to help

| What | How | Needs git |
|---|---|---|
| Fix a building color or sign where you stand | Press `O` in the [game](https://yj-yu.github.io/koreaworld-rpg/) and send the form. It opens a GitHub issue. | No |
| Send a 3D model (GLB, OBJ, FBX) | Use the [upload page](https://yj-yu.github.io/koreaworld-rpg/contribute/) and attach the zip to the issue it opens | No |
| Add a place or building as one JSON file | `npm run contrib:new`, see [contributions/](contributions/README.md) | Yes |
| Add a campus, landmark or prop | Follow the [asset guide](docs/CONTRIBUTING-ASSETS.md) | Yes |
| Work on the engine or the citizen simulation | `npm install && npm run dev`, then `npm run check` before the pull request | Yes |

Small tasks are labeled [good first issue](https://github.com/yj-yu/koreaworld-rpg/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

## Before a pull request

```bash
npm run check        # contributions, assets, data contracts, text rules (under a minute)
npm run perf:quick   # production build and bundle size budget
```

Please keep signs and descriptions free of phone numbers, emails, ads, private homes and insults. `npm run contrib:check` blocks most of these. Assets must be your own work or CC0, CC BY or MIT, with no logos or brand designs.

Code is MIT. Map data and assets keep the license of their source, listed in [docs/ASSETS.md](docs/ASSETS.md).

---

# 기여 안내

코드를 몰라도 참여할 수 있습니다. 동네 건물의 실제 색, 1층 가게, 빠진 시장처럼 그 동네 사람만 아는 정보가 가장 큰 도움이 됩니다.

| 하고 싶은 일 | 방법 | git 필요 |
|---|---|---|
| 지금 서 있는 곳의 건물 색, 간판 고치기 | [게임](https://yj-yu.github.io/koreaworld-rpg/)에서 `O`를 눌러 양식을 보내면 GitHub 이슈가 열립니다 | 아니요 |
| 3D 모델 보내기 (GLB, OBJ, FBX) | [업로드 페이지](https://yj-yu.github.io/koreaworld-rpg/contribute/)에서 만든 zip을 이슈에 붙입니다 | 아니요 |
| 명소나 건물을 JSON 파일 하나로 추가 | `npm run contrib:new`, [contributions/](contributions/README.md) 참고 | 예 |
| 캠퍼스, 랜드마크, 소품 추가 | [에셋 기여 안내](docs/CONTRIBUTING-ASSETS.md#한국어) | 예 |
| 엔진, 시민 시뮬레이션 | `npm install && npm run dev`, PR 전에 `npm run check` | 예 |

PR 전에는 `npm run check`와 `npm run perf:quick`을 돌려 주세요. 간판과 설명에 전화번호, 이메일, 광고, 개인 주택, 비방을 넣지 말아 주세요. 에셋은 직접 만든 것이거나 CC0, CC BY, MIT여야 하고, 로고나 브랜드 디자인은 넣지 않습니다.
