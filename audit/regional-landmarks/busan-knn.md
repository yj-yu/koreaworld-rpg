# 부산 KNN타워 / Busan KNN Tower

[낮과 밤 / Five paired views](busan-knn.jpg)

![초안 위, 수정 아래 / Draft above and revision below](busan-knn-review.jpg)

## 외관 검토 / Review

초안의 송신탑은 멀리서 가느다란 막대처럼 보였고 스튜디오 저층부는 일반 사무실과 구별되지 않았다. 송신탑에 점검대 세 곳과 난간을 넣고 옥상에는 설비와 모서리 등을 추가했다. 유리 위에는 두께가 다른 두 방향의 대각선을 배치했다. 저층부는 밝은 석재와 좁고 긴 창으로 나누고 남쪽 출입구에는 차양과 따뜻한 조명을 더했다.

The draft mast collapsed to a thin line from a distance. Three maintenance platforms, rails and roof equipment give it depth. A finer secondary diagonal crosses the darker braces. Pale studio walls and slit windows distinguish the base from the offices. A suspended canopy and warm light mark the south entrance. The paired views isolate the model in the game loader. Blender comparisons cover opposite angles.

## 근거와 추정 / Evidence and estimates

- [OpenStreetMap contributors](https://www.openstreetmap.org/way/421026817), ODbL. KR 379,531 #12. 지상 28층, 지붕 높이 124 m. [건물 자료 / Height reference](https://ko.wikipedia.org/wiki/KNN타워). The 141 m total includes the mast above the 124 m roof. Collision ends at the roof. The ground outline follows the eight map vertices.
- [수영강 쪽 / River view](https://commons.wikimedia.org/wiki/File:Centum_City,_Busan,_2014-12-28.jpg), [센텀시티 / Centum City](https://commons.wikimedia.org/wiki/File:Busan_Haeundae_Centum_City.jpg). 대각선 구조와 외벽 유리, 옥상 격자 및 송신탑의 비율을 참고했다. The photographs informed the facade braces, glazing, roof lattice and mast proportions. No photographic textures or logos.
- 기준 지형은 27.4 m이며 남측 지면은 약 4 m 낮다. 상층부 평면과 층간 간격, 출입구, 설비, 야간 점등은 추정이다. The southern approach drops about 4 m from the 27.4 m anchor. Upper footprint, floor spacing, doors, equipment and night lighting are estimates. Exterior only, without interiors or roof landings.

## 재생성 / Rebuild

Run `node scripts/gen-busan-knn.mjs` and `node tests/busan-knn.mjs`.
