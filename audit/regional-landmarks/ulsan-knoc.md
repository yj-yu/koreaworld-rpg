# 울산 한국석유공사 본사 / Korea National Oil Corporation Headquarters, Ulsan

![종가로에서 같은 시점으로 본 교체 전과 후 / Same camera from Jongga-ro, before and after](ulsan-knoc-review.jpg)

## 형태와 자료 / Form and sources

울산 중구 종가로 305에 있는 본사다. [건원엔지니어링 준공 자료](https://www.kunwoneng.com/ko/project/316/한국석유공사-신사옥)와 [경상일보 보도](https://www.ksilbo.co.kr/news/articleView.html?idxno=558029)의 지상 23층을 적용했다. [한국석유공사 홍보실의 2015년 사진](https://www.knoc.co.kr/sub11/sub11_4.jsp?num=41&mode=view&bid=HONGBOPT&field=&text=&page=1)을 참고했다. 다섯 층 높이의 저층부는 청록빛으로, 위의 업무층은 더 짙은 파란색으로 표현했다. 위로 갈수록 높아지는 모서리에는 설비를 가리는 가로 날개를 붙였다. 사진에서 색을 따서 덮지 않고 유리와 불이 켜진 사무실, 현관 글자를 직접 그렸다.

The headquarters stands at 305 Jongga-ro, Jung-gu, Ulsan. The [project record](https://www.kunwoneng.com/ko/project/316/한국석유공사-신사옥) and [local reporting](https://www.ksilbo.co.kr/news/articleView.html?idxno=558029) document 23 above-ground floors. The model uses the [2015 KNOC photograph](https://www.knoc.co.kr/sub11/sub11_4.jsp?num=41&mode=view&bid=HONGBOPT&field=&text=&page=1) as a visual reference. Five levels of green glazing support the blue office tower. Horizontal louvres rise to meet the sloping crown. Geometry, window maps, lighting and Korean lettering are original.

![서쪽 옹벽의 수정 전후와 정문으로 걷는 길 / West retaining wall revision and entrance walk](ulsan-knoc-garden.jpg)

## 경사지와 보행 / Terrain and access

- [OpenStreetMap 기여자, ODbL, way 886670381](https://www.openstreetmap.org/way/886670381)의 14개 모서리를 따라 청사 한 동을 교체한다. 주변에서 확인한 다른 다섯 동은 유지한다. 차도 가장자리까지 가장 짧은 거리는 건물과 정원 충돌선에서 약 53m, 경사로에서 약 48.7m다.
- 상세 지형에서 본체 중앙은 53.42m, 현관은 51.08m, 동쪽 기둥 부근은 약 63m다. 현관을 기준으로 높이를 정했다. 저해상도 지형과 상세 지형이 바뀌면 경사로, 캐노피, 옹벽의 충돌선도 같은 양만큼 이동한다.
- 정문에서 0.5m 앞까지 약 52m를 0.5m 간격으로 검사했다. 게임의 상세 지형과 발판을 합친 결과 인접한 두 지점의 최대 높이 차는 0.067m였다. 서쪽 화단 아래에서는 옹벽이 시야를 채워 배수구와 세로 이음, 조명을 덧붙였다. 동쪽 기둥 사이와 서쪽 지붕 아래는 보행 공간이다.
- 탑의 116.3m 높이와 층별 치수, 외장, 배면, 식재, 설비, 조명은 추정이다. 건물 내부는 구현하지 않았다.

- The 14 corners of [OpenStreetMap contributors, ODbL, way 886670381](https://www.openstreetmap.org/way/886670381) replace one generic building. The other five nearby buildings remain. The nearest carriageway is about 53 m from the sampled collision edges and 48.7 m from the approach ramp.
- Detailed terrain places the tower origin at 53.42 m, the doors at 51.08 m and the eastern pier near 63 m. The entrance sets the vertical reference. Ramp platforms and collisions under the canopy and alongside the garden move with the building when terrain updates.
- The game surface and collision checks covered 104 points at half-metre intervals ending half a metre from the doors. The biggest change in the combined terrain and platform surface was 0.067 m. The west wall gained grilles, seams and lights where it fills the view from the lower path. Pedestrians can pass between the east piers and under the west overhang.
- The 116.3 m height, storey dimensions, cladding, rear elevation, planting, equipment and lighting are estimates. This is an exterior model.

![게임에서 확인한 낮과 밤 / Day and night in the game](ulsan-knoc.jpg)

| 재현 / Reproduce | 명령 / Command |
| --- | --- |
| 모델과 배치 / Model and placement | `node scripts/gen-ulsan-knoc.mjs` |
| 지면, 정원, 통로, 접근과 이탈 / Ground, garden, passages, approach and departure | `node tests/ulsan-knoc.mjs` |
| 사찰로 잘못 분류되지 않는지 확인 / Check that the office stays out of the temple list | `node tests/temple-bell.mjs` |
