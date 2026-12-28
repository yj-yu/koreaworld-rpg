# 청주 신영지웰시티 1차 / Shinyoung Gwell City I, Cheongju

[같은 게임 지형에서 본 낮과 밤 40쌍 / Forty paired views on the game terrain](cheongju-bokdae-west.jpg)

![위 여덟 쌍은 초안, 아래 여덟 쌍은 같은 위치에서 본 수정본 / Eight pairs before and after the changes](cheongju-bokdae-west-review.jpg)

## 배치와 근거 / Scale and sources

[신영의 단지 소개](https://www.shinyoung21.com/bp/details.aspx?per_seq=343), [북쪽에서 본 옥상과 외벽](https://www.shinyoung21.com/Upload/business/20230320_174659393.jpg), [반대쪽에서 본 단지](https://www.shinyoung21.com/Upload/business/20221007_085810200.jpg), [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)를 대조했다. 긴 벽의 중앙을 물리고 양쪽 창은 앞으로 내밀었다. 청록색 유리창 위아래의 흰 수평 띠와 구릿빛 세로 이음새가 아래 세 층에서는 적갈색으로 바뀐다. 옥탑의 H 표식과 보, 기계실, 냉방 설비는 각 동의 장축을 따라 돈다.

The plans follow [OpenStreetMap contributors](https://www.openstreetmap.org/way/474623739) (ODbL), ways 474623739, 474623740, 474623737, 474623730, 474623731, 475572774 and 474623733 to 474623735. [The city high-rise list](https://ko.wikipedia.org/wiki/청주시의_마천루_목록) reports five towers of 45 floors at 147 m, two of 42 at 137 m and two of 37 at 121 m. Their assignment to specific footprints follows the heights in the game and an interpretation of the views. Each height starts at its own ground. The ground varies by over 10 m. Floor spacing, lobby placement, wall and roof details, planting and lighting are estimates. No interiors, underground levels or source pictures are included.

## 수정 과정 / Review

1. 북서쪽 한 동의 모서리가 이웃 건물에 닿을 만큼 가까웠다. 해당 부분만 물려 간격을 약 1.9 m로 넓혔다. 남쪽 ㄴ자형 저층동은 원래 주거동과 약 79 ㎡ 겹쳐 접합부의 벽을 잘라 맞췄다. 주거동 아홉 채와 저층동 한 채만 교체한다. A narrow exclusion boundary keeps the nearby small buildings. The southern wing retains its green roof, two glazed entrances and grouped air intakes.
2. In the early render, the thirteenth row had lamps on in all 11 groups while three other rows were dark across the entire map. The revised light map selects two to four groups per row. The upper windows start on different rows across towers and wrap at the sills. Long mullions now stop above each entrance. Close views also showed the annex doors as plain rectangles. The new doors have tall sidelights, projecting frames and canopy supports.
3. 산책로를 따라가니 남동쪽 화단이 길을 막았다. 화단을 옮기고 가로등을 수관과 겹치지 않게 화단 안쪽에 뒀다. 교차로 두 방향의 중앙과 양옆을 따라 1,050곳에서 통행과 바닥 높이를 확인했다. 지형과 포장 높이 차이는 처음 최대 16.8 cm에서 경사를 조정한 뒤 2.6~9.7 cm가 됐다. WebGL views isolate the development for comparison. Collision checks also load the adjacent mall.

## 검사 / Checks

Run `node scripts/gen-cheongju-bokdae-west.mjs` and `node tests/cheongju-bokdae-west.mjs`. The loader checks the nine roof markings, door glass, canopy heights and supports, the annex, garden paving, surrounding routes, day and night states, load cancellation and repeat visits. One draw, 19,643 triangles and 1,107,504 bytes. Twenty simple boxes represent the development in the distance.
