# 영덕 장사상륙작전 전승기념관 / Jangsa Landing Memorial

공원 쪽 입구 36.27960972, 129.37784777에서 바다 쪽의 붉은 보행교로 들어갑니다. 처음에는 목재를 따라 완만하게 올라가고, 선수 앞에서 폭이 넓어집니다. 닫힌 유리문은 통과할 수 없습니다. 선미의 외부 계단은 각각 주갑판, 중간 갑판, 상부를 잇습니다. 전시실 내부와 관람 프로그램은 포함하지 않습니다.

[영덕군 안내](https://stay.yd.go.kr/jangsa/pages/sub.htm?nav_code=jan1585536367), [한국관광공사 사진](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=faac4c66-758e-46ed-9b87-b61e007e53d4), [선수 정면](https://www.yeongnam.com/web/view.php?key=20200606000843132), [뒷면과 동해 쪽 선체](https://mobile.newsis.com/view/NISX20220309_0001787308)를 확인했습니다. [항공사진](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/51127/18/102687/225281)과 [전시함 부근 지도](https://www.openstreetmap.org/#map=19/36.280059/129.378832)를 대조해 선체 축과 연결부를 놓았습니다. 사진과 지도에서 추정한 값은 보행교 투영 길이 61.53m, 상판 끝 높이 6.25m, 주갑판 높이 14.40m, 마스트 끝 높이 32.35m입니다.

선체 내부 한 점으로 주소 건물과 그 아래 만들어지던 육지를 함께 거릅니다. 해변과 목재가 만나는 곳에서는 두 선이 약 1.13m 겹칩니다. 수영하는 사람과 경사로 위에 있는 사람을 나눠 판정합니다. 지도 교체 직전 발이 실제 상판 위에 있었으면 같은 자리에 있는 새 경사로를 따라갑니다. 발아래 다른 층이 있으면 가장 높은 갑판으로 올리지 않습니다.

장사해변의 도로 구역 (423, 285)에서만 보행교 정리 코드를 불러옵니다. 선체와 보행교는 입구에서 480m 안으로 접근할 때 한 메시로 만들고, 605m를 벗어나면 보행면과 함께 회수합니다. 정박한 배의 그림자는 근거리 햇빛이 비추는 영역에서 계산해 재사용합니다. 지형 교체로 높이가 바뀌면 새 메시의 그림자를 계산합니다.

## Following the shore

The museum is a reconstruction of the LST Munsan. Walk the ramp from the beach to the closed entrance. The hull centre is at 36.28005878, 129.37883154 and the bow is at 36.27982030, 129.37841903. The doors, rails, external flights and lettering are simplified from the photographs above. Deck levels are estimates. No indoor visit is simulated.

The entry point is on the park side. The approach keeps the inland part of the existing footpath and replaces its bridge markings with the wooden ramp. Water remains under the hull in terrain tile (211, 142). Check with the local map and the [public elevation sample](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/14080/6417.png). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

The visitor loads one mesh on approach within 480 m. A terrain replacement can move the ends of a ramp different distances. The replacement follows feet on a single surface, with separate checks for stacked decks. Departure beyond 605 m, the metro and a late worker reply use the existing local cleanup.

The footbridge adjustment loads in road tile (423, 285) only. One mesh casts into the nearby sun map. Turning in place reuses its static shadow. Replacing the model after a terrain update or leaving the site invalidates that entry.

```sh
node tests/coast-jangsa.mjs
node tests/coast-gohado-transfer.mjs
node tests/coast-live.mjs
node tests/still-shadow.mjs
node tests/app-ext-modules.mjs
```
