# 동탄 메타폴리스 / Dongtan Metapolis

[네 동의 낮과 밤 / Five paired views](dongtan-metapolis.jpg)

![초안 위, 수정 아래 / Draft above and revision below](dongtan-metapolis-review.jpg)

## 외관 검토 / Review

초안의 야경에서는 개별 창이 너무 자주 켜지고 옥상 기둥이 하늘에 묻혔다. 수정본은 창 세 칸씩 점등 여부를 묶고 밝기와 색온도를 달리했다. 옥상 돌출 지붕의 받침과 테두리에 약한 빛을 주고 모서리에는 붉은 항공장애등을 더했다. 상가에는 출입구, 차양과 돌출 기둥을 배치했다.

The initial night view scattered bright windows across the whole facade. The revision groups adjacent panes, varies their brightness and picks out the roof supports and rim against the sky. Red warning lights mark corners at several heights. Street entrances now have projecting canopies and glazed doors. Views isolate the models in the game loader. Blender comparisons cover the north block from opposite directions.

## 자료와 추정 / Evidence and estimates

- [건물 자료 / Building data](https://ko.wikipedia.org/wiki/메타폴리스). A, B, C, D 순으로 66, 60, 55, 66층이다. 지도 높이 249, 226, 207, 249 m와 차이가 있어 국내 자료의 249, 224, 203, 247 m를 사용했다. Heights follow the Korean table in building order. Floor counts agree with the map.
- [주간 / Day](https://commons.wikimedia.org/wiki/File:Dongtanskyline.jpg), [야경 / Night](https://commons.wikimedia.org/wiki/File:Metapolis_Towers.jpg). 밝은 수평 띠, 꺾이는 유리창, 지붕과 점등 밀도를 참고했다. The photographs informed the pale floor bands, faceted bays, crowns and lighting density. No photo textures or logos.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [A](https://www.openstreetmap.org/way/464949014), [B](https://www.openstreetmap.org/way/464949012), [C](https://www.openstreetmap.org/way/464949013), [D](https://www.openstreetmap.org/way/464949011). 저층부는 1159860284, 1097964411 및 1159860283, 1097964412의 윤곽을 합쳐 단순화했다. 동탄중앙로 양쪽의 지형 기준 높이는 52.52 m, 53.31 m다. Simplified combined bases on either side of Dongtanjungang-ro use separate terrain elevations. The 20 m retail roofs, entrances, floor spacing, equipment, roof structures and lights are estimates. 상가 높이와 출입구, 층간 간격, 옥상 설비와 조명은 추정이다.

## 재생성 / Rebuild

Run `node scripts/gen-dongtan-metapolis.mjs` and `node tests/dongtan-metapolis.mjs`.
