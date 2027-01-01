# 익선동 간판 / Signs of Ikseon-dong

실제로 걸린 간판의 글, 글자 모양, 색, 크기와 자리입니다. 형식은 명동 PR의 `scripts/street-signs/`를 따릅니다.
What really hangs there: wording, lettering, colours, size and place. Format: see `scripts/street-signs/`.

| 파일 File | 곳 Where | 본 것 Seen in |
|---|---|---|
| `main.json` | 삼일대로30길, 돈화문로11길 등 바깥 길 (streets round the quarter) | Kakao 로드뷰 2026-07-27, 눈으로 읽음 |
| `back.json` | 돈화문로 서쪽 (west side of Donhwamun-ro) | Kakao 로드뷰 2026-07-27 |
| `lanes.json` | 한옥 골목과 고기 골목 (hanok lanes and the grill alley) | 방문자 사진 2017~2026, 보기만 함 |

- 골목 안 로드뷰는 2013년 것뿐입니다. 그래서 `lanes.json`은 사진의 간판을 게임 가게 목록의 자리에 가장 가까운 한옥 벽에 걸었습니다. 글과 모양은 사진에서, 벽의 위치와 높이는 추정입니다 (`est`). 사진이 오래된 가게는 그 사이 바뀌었을 수 있습니다.
- The road view inside the lanes is of 2013. Signs there follow visitors' photographs. The wall and the height are estimates (`est`), and shops seen only in older photographs may have changed.
- 골목의 `at`, `face`, `len`은 `scripts/bukchon/plan.mjs`가 그리는 한옥 나무벽입니다. 한옥을 다시 배치하면 함께 고칩니다.
- `at`, `face`, `len` in the lanes are the timber walls of `scripts/bukchon/plan.mjs`. Update them when the hanok move.
- 사진, 로고, 전화번호, 가격은 넣지 않았습니다. No pictures, logos, telephone numbers or prices.
- 게임의 간판 계산이 빼놓는 벽 네 곳은 `len`을 적어 그 자리에 바로 겁니다. Four walls that the game's own planner leaves out carry `len`.
- 익선동 골목 꾸밈(`public/visit/ikseon.js`)이 지어낸 간판과 천은 여기 적힌 벽에는 달지 않습니다. The made up boards and cloths of the lanes stay off every wall listed here.
