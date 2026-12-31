# 대전 대흥동 / Daeheung-dong, Daejeon

대흥동 14동의 벽 14면 중 37칸을 꾸몄다. 2026년 12월 31일 카카오맵 로드뷰 9월과 10월 촬영분을 대조했다. 사진에서 본 부분은 아래에, 각 파노라마 번호와 방위각은 [벽별 기록](../../data/daeheung/fronts/daeheung-culture.json)에 적었다. 도로에서 가려진 부분과 색상값, 층수, 간격은 추정이다. 가게가 바뀌었거나 간판 순서가 사진과 다른 곳도 게임의 상호, 출입구, 충돌 경계와 건물 높이를 유지한다.

The survey covers 14 buildings and 37 bays on 14 walls. Each wall has a street reference, sometimes only for part of the frontage. September and October 2026 Kakao Map road views were checked on 2026-12-31. No photographs or logos are distributed. Colours, spacing, storey counts and obscured portions are estimates. Game tenants, entrances, heights and collision remain unchanged.

| 기준점 / Site | 관찰한 부분 / Visible details |
|---|---|
| 하이쇼쿠 | 주황 타일, 위아래로 둥근 창과 계단 / Terracotta tile, round-ended timber panes and steps |
| 도프와 모텔 사이 | 계단 옆 흰 종이등 네 줄 / Four rows of paper lanterns beside the steps |
| 포차중문 | 녹색 차양과 입간판 / Green canopy and menus |
| 달밤포차와 가챠앤샵 | 회색 벽돌 기둥, 검은 띠와 자주색 게임점 / Grey brick piers, dark fascia and purple arcade |
| 케이찹사라다 옆 | 갈색 접이문과 밝은 벽돌 / Brown folding doors and cream brick |
| 나무오향족발 쪽 | 적벽돌, 붉은 차양, 옆 목재 창틀 / Red brick and shade beside honey-coloured frames |
| 헌터독 쪽 모서리 | 흰 타일, 분홍 간판과 셔터 / White tile, pink fascia and shutter |
| 노군꼬치 쪽 사진관 | 흰 벽과 검은 차양 / White surround and black shade |
| 마요네즈 | 골판과 회색 기둥, 목재 문턱 / Ribbed panels, grey surround and wood threshold |
| 이립 쪽 | 초록 차양과 작은 주문창 / Green awning and service window |
| 땡큐베리머치 | 긴 가로창과 어두운 계단 입구 / Horizontal opening and dark stair entry |
| 라탄커피 쪽 | 분홍 간판 아래 회색 격자창 / Grey window below a pink sign |
| 탄현 쪽 | 높은 석재 하부와 검은 차양 / High stone sill and black awning |
| 진미오겹살 | 노란 외장과 검은 창틀 / Yellow surround and black frames |

도프는 1215712170의 오른쪽 등과 1215712165의 왼쪽 등이 이어진다. 1215712159의 중문까지 세 지점을 비교해 남쪽 옆 골목과 구분했다. 달밤포차 쪽은 1215712410을 31도, 66도, 101도 방향으로 확인했다. 상층 볼링장 창문 광고와 입체 간판은 재현하지 않았다.

The lantern rack links the motel view (1215712170) to the entrance in 1215712165, with Jungmun next in 1215712159. This locates the rack on the longer street face instead of the next lane south. The bowling hall corner was checked at headings 31, 66 and 101 in 1215712410. Its upper advertising and bowling sign are omitted.

## 확인 / Reproduction

```sh
node scripts/regional-streets/build.mjs daeheung
node scripts/snu-station/fronts.mjs
node tests/regional-streets.mjs
node tests/storefronts.mjs
# With Vite running on port 5199
VIEWS=scripts/daeheung/views.json node scripts/snu-station/look.mjs /tmp/daeheung-views
```
