# 대전 은행동 으능정이거리 / Eunhaeng-dong, Daejeon

스카이로드와 성심당 골목의 건물 76동, 간판이 있는 벽 89면의 206칸을 다룬다. 건물 중심과 높이는 지역 타일에서, 벽 방향과 칸 폭은 게임에서 읽었다. 본점의 기존 벽돌 건물, 스카이로드 구조물과 충돌 윤곽은 유지한다. 본점과 같은 벽에 있는 게임의 ‘중앙’ 간판도 그대로 둔다.

## 로드뷰 대조 / Street references

카카오맵 2026년 10월 촬영분을 2026년 12월 30일에 확인했다. 아래 7면에서 실제로 보인 특징만 적었다. 각 벽의 `note`에 파노라마 번호와 방향을 남겼다. 다른 82면과 가려진 부분, 정확한 색, 층수, 창 간격은 추정이다.

| 지점 / Location | 확인한 부분 / Visible details |
|---|---|
| 성심당 본점 | 짙은 기둥, 낮은 진열창, 긴 검은 차양과 하향등 / Dark posts, low display windows, black canopy and downlights |
| 케익부띠끄 | 벽돌 상층부, 밝은 석재 사이 세 진열창과 개별 차양, 관목 / Brick above stone, three separately shaded windows and a hedge |
| 스카이로드 쿠보 | 민트색 벽과 분홍 테두리, 흰 안경점과 좁은 계단 입구 / Mint and pink surround, pale shop and narrow stair entry |
| 골드마트 | 붉은 모서리와 닫힌 셔터, 옆 카페의 노란 차양 / Red corner, closed shutter and yellow cafe awning |
| 골드젬 | 밝은 차양과 입간판 / Pale shade and pavement boards |
| 모노맨션과 토피코 | 흰 입구와 노란 외장, 하부는 트럭에 가림 / White entrance and yellow surround, lower part obscured |
| 타르타르 | 검은 창틀과 얕은 차양, 갈색 모서리 / Black frames, shallow shade and brown corner |

Seven of 89 walls were compared with October 2026 Kakao Map Roadview on 2026-12-30. See each wall's `note` for the panorama and heading. Unseen bays, exact colours, storey counts and spacing are estimates. The 206 bays use existing signs and game geometry. No street imagery is included. Views use world metres.

본점은 네 칸의 차양을 이어 붙이고 케익부띠끄는 세 진열창의 차양을 분리했다. 기존 간판과 출입구는 그대로 둔다. 40칸에 적용한 진열 상품과 세부 치수는 추정이다.

Four canopy sections meet at the bakery. Three individual shades sit between the cake shop piers. Stock and fine dimensions for the 40 updated bays are estimates.

```sh
node scripts/regional-streets/build.mjs eunhaeng
node scripts/snu-station/fronts.mjs
node tests/regional-streets.mjs
node tests/storefronts.mjs
# With Vite on port 5199
node scripts/regional-streets/walls.mjs eunhaeng /tmp/eunhaeng.json
VIEWS=scripts/eunhaeng/views.json node scripts/snu-station/look.mjs /tmp/eunhaeng-day
```
