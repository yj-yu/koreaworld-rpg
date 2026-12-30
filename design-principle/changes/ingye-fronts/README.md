# 수원 인계동 나혜석거리 / Na Hye-seok Street, Suwon

건물 64동과 상가 벽 84면의 간판 있는 180칸을 구분했습니다. 위치는 37.264, 127.033 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다.

카카오맵 로드뷰(August 2026)를 참고해 상가 벽 3면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (August 2026, viewed 2026-12-30) to revise 3 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1214113360  이자카야잔잔의 미색 외벽과 좁고 긴 창, 짙은 녹색 간판과 검은 격자문.
- 1214113360  잔잔 옆면은 모서리에서 본 같은 건물의 마감을 연장해 추정.
- 1213943354  던킨과 케이찹사라다 쪽의 분홍빛 갈색 상층과 넓은 창, 회색 계열 점포 띠.

### 게임 화면 / In-game comparison

`west`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](west-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `49488d2d7b5a3e9ef1b7d309899127672a5d4723`. After = `62503a9f75`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| junction | ![Before](junction-before.jpg) | ![After](junction-after.jpg) |
| east | ![Before](east-before.jpg) | ![After](east-after.jpg) |
| alley | ![Before](alley-before.jpg) | ![After](alley-after.jpg) |
| west | ![Before](west-before.jpg) | ![After](west-after.jpg) |

![junction, night](junction-night.jpg)

![alley, night](alley-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.264&lon=127.033&touch=0' VIEWS=scripts/ingye/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
