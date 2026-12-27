# 원주 국민건강보험공단 본부 / National Health Insurance Service Headquarters, Wonju

![같은 자리에서 본 기존 건물과 새 청사 / Same camera before and after](wonju-nhis-review.jpg)

## 건강로에서 보이는 모습 / From Geongang-ro

[공단 안내도](https://www.nhis.or.kr/nhis/about/retrieveBranchInfoCenter.do)에서 건강로 32의 본부와 남동쪽 제2청사를 구분했다. [개청 당시 전경](https://www.etoday.co.kr/news/view/1300401)에서 본동을 감싼 흰 차양, 왼쪽의 낮아지는 지붕, 오른쪽 짙은 띠 사이로 열린 창을 읽을 수 있다. [준공 전 보도](https://www.dailymedi.com/news/news_view.php?wr_id=765770)와 개청 보도를 바탕으로 지상 27개 층을 로비 2개 층, 업무층 24개 층, 한 층 물린 라운지로 나눴다.

The [NHIS map](https://www.nhis.or.kr/nhis/about/retrieveBranchInfoCenter.do) distinguishes the headquarters at 32 Geongang-ro from the second building to the southeast. The [opening photograph](https://www.etoday.co.kr/news/view/1300401) shows wraparound white shades, a falling roof to the left and an opening in the dark fascia on the right. The [construction report](https://www.dailymedi.com/news/news_view.php?wr_id=765770) and opening coverage identify 27 above-ground floors. The model interprets them as two lobby levels, 24 office levels and a recessed lounge.

![초안과 수정안의 정문 / Gate in the draft and revision](wonju-nhis-gate.jpg)

초안에서는 짙은 유리가 한 덩어리로 보였고 경비실에서 로비로 이어지는 길이 끊겨 보였다. [2023년 정문 사진](https://commons.wikimedia.org/wiki/File:231226_국민건강보험공단_본부.jpg)을 참고해 유리의 청록색을 밝히고, 경비실 처마가 옆으로 휘어지는 모양과 모서리를 깎은 표지석을 만들었다. 보행 유도선과 낮은 조명은 차가 다니는 공간을 비켜 간다. 사진은 관찰에만 사용했다. 글자는 획으로 만들고 창과 야간 불빛은 코드로 그렸다.

From the gate, the first draft's dark glass merged into a single surface and the route to the entrance was hard to follow. The revision uses lighter blue-green panes, a turned canopy and a faceted stone marker, informed by the [2023 street photograph](https://commons.wikimedia.org/wiki/File:231226_국민건강보험공단_본부.jpg). Paving and low lights mark the walk and keep the drives clear. The photographs served as visual references only. The lettering consists of geometric strokes. Code generates both the glazing and the illuminated rooms.

![낮과 밤의 청사 / Day and night in the game](wonju-nhis.jpg)

## 지면과 통행 / Ground and access

- [OpenStreetMap 기여자, ODbL, way 469930255](https://www.openstreetmap.org/way/469930255)의 윤곽을 사용했다. 북쪽 끝은 실제 모델의 벽선에 맞춰 좁혔다. 반경 약 142m의 지역 타일 검색 범위에서 115m짜리 한 동과 내부의 작은 두 동을 교체하고, 북쪽 작은 건물 등 나머지 17동을 유지한다.
- 지형이 바뀌면 본동, 경비실, 연결부 아래 통행 높이와 광장 보행면이 함께 이동한다. 부지 중앙의 상세 지형 높이는 176m, 오프라인 개략 지형 높이는 190.44m다. 정문 쪽 바닥은 약 1.8% 경사로 만들었다. 건물과 소품의 충돌선에서 차도 가장자리까지 최소 약 18.5m, 보행면에서 차도 가장자리까지 약 14.3m가 남는다.
- 115m는 게임의 기존 추정 높이다. 층별 높이, 외장, 배면, 경비실 위치, 조경과 조명은 추정이다. 실내는 모델링하지 않았다.

- The footprint follows [OpenStreetMap contributors, ODbL, way 469930255](https://www.openstreetmap.org/way/469930255). Trimming its north return to the model wall preserves a small adjacent structure. Of 20 footprints returned by the local tile search, the model replaces the tall proxy and two small footprints inside the complex. It retains 17.
- The tower, gatehouse, clearances below the link and plaza platforms follow the same terrain update. The high-detail ground is 176 m at the origin, compared with 190.44 m on the offline overview. The apron rises about 1.8% toward the gate. Sampled collision edges, including the lights, stay at least 18.5 m from the carriageways. The edge of the walk is about 14.3 m from the nearest carriageway.
- The 115 m height comes from the existing game estimate. Floor dimensions, facade, rear elevations, gatehouse position, planting and lighting are interpretations. This is an exterior model.

| 재현 / Reproduce | 명령 / Command |
| --- | --- |
| 모델과 배치 / Model and placement | `node scripts/gen-wonju-nhis.mjs` |
| 지형 교체, 충돌, 접근과 이탈 / Terrain update, collision, approach and departure | `node tests/wonju-nhis.mjs` |
