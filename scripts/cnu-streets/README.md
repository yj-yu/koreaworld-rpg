# 충남대 주변 거리 / Chungnam National University

대전 유성구의 게임 좌표 x 31300~33119.99, z 131100~133950 구역을 조사했다. 동 이름은 작업 구역을 가리키며 행정 경계와 다르다. 기존 지도의 도로, 지형, 건물 윤곽과 출입구를 유지한다. 별도 온라인 지도에서만 보이는 길은 집계하지 않는다.

The table counts the shipped regional tiles, including both directions of divided roads when mapped separately. Junctions have at least three incident segments. Buildings exclude 8 small or flagged records. Street names describe working areas within the rectangle, not official districts.

| 구역 / Area | 건물 / Buildings | 오프라인 점포 벽 / Faces | 칸 / Bays | 선분 / Segments |
|---|---:|---:|---:|---:|
| 북측 연구단지 cnunorth |75|16|102|163|
| 죽동 cnujuk |313|502|1292|214|
| 장대동 cnujang |556|690|1972|218|
| 정문과 대학로 cnugate |255|277|853|164|
| 궁동 cnugung |615|508|1353|187|
| 합계 / Total |1814|1993|5572|946|

[궁동 기존 조사](../gungdong/README.md)의 14면 중 오프라인 지도에서 매칭되지 않은 4면은 추가로 보존했다. 기존 건물 13동과 매장 장식은 cnugung으로 옮겼다. 전체 1,997면 중 35면은 사진에서 보이는 요소를 참고했다. 다른 면은 건물 용도, 높이, 상호 후보를 토대로 추정했다. 간판과 실제 입점 상호, 창 간격과 가로수 위치는 다를 수 있다.

Four additional previously surveyed faces are retained for matching geometry. Of 1,997 records, 35 have photo references. Other finishes use estimates from footprint, use, height and shop candidates. The game retains its own tenants. Tree positions, colours, openings and hidden sides are estimates. No panoramas are distributed.

## 카카오맵 로드뷰 / Kakao Map Roadview

2026-12-31 확인. 죽동 모서리 2025년 5월, 나머지는 2026년 9월. Reviewed on 2026-12-31. May 2025 for the Juk-dong corner, September 2026 elsewhere.

- [정문과 대학로 / Gate avenue](https://map.kakao.com/?panoid=1215132374&pan=185&map_attribute=ROADVIEW), [장대동 / Jang-dae](https://map.kakao.com/?panoid=1215341830&pan=120&map_attribute=ROADVIEW) 키가 다른 가로수와 유리 상가 / tree heights and glazed shops
- [궁동 / Gung-dong](https://map.kakao.com/?panoid=1215137212&pan=0&map_attribute=ROADVIEW) 회색 간판과 노란 띠 / charcoal fascia and yellow lip
- [죽동 / Juk-dong](https://map.kakao.com/?panoid=1215257743&pan=270&map_attribute=ROADVIEW) 벽돌 아치 / recessed brick arches
- [죽동 모서리 / Corner](https://map.kakao.com/?panoid=1200842053&pan=90&map_attribute=ROADVIEW) 분홍 차양과 석재 / pink shade and granite

## 재현 / Reproduction

```sh
node scripts/streets/build.mjs
node scripts/cnu-streets/check.mjs
node tests/storefronts.mjs
node tests/streets.mjs
# Vite on port 5199
VIEWS=scripts/cnu-streets/views.json node scripts/snu-station/look.mjs /tmp/cnu side lane corner
```
