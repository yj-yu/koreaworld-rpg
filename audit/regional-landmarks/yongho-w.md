# 부산 용호동 W와 W스퀘어 / The W and W Square in Busan

[다섯 방향에서 본 낮과 밤 / Five paired views](yongho-w.jpg)

![초안 위, 수정본 아래 / Draft above, revision below](yongho-w-review.jpg)

## 외관 검토 / Review

[광안대교와 네 동](https://commons.wikimedia.org/wiki/File:Gwangan_Bridge_20200522_001.jpg)을 보면 바다 쪽 유리면을 흰 띠 두 줄이 가로지른다. 옆 날개는 발코니마다 밝은 선이 보인다. [밤 사진](https://commons.wikimedia.org/wiki/File:Gwangan_Bridge_seen_Marine_City_at_Night_01.jpg)에서는 같은 방향으로 긴 수직등이 보인다. 초안에서 가늘어 끊겨 보이던 조명을 넓히고 유리면을 세로로 나눴다. 비어 있던 옥상에는 설비와 통풍구를, 상가 정면에는 차양과 현관을 넣었다.

The first render lost the thin light strips at distance and left blank roof boxes. The revision widens the strips, divides the crown panels and recesses rooftop equipment behind the parapets. Web loader comparisons isolate the building on level ground. Blender checks cover opposite sides.

## 배치와 추정 / Siting and estimates

OpenStreetMap contributors (ODbL). [W Square](https://www.openstreetmap.org/way/1239088448) provides the three-storey podium and its concave boundary. It replaces four 245 m proxies on regional tiles 376,539 and 376,540. The neighbouring blocks outside the mall stay in place.

| 동 / Way | 높이 / Height in metres |
| --- | ---: |
| [A](https://www.openstreetmap.org/way/783628296) | [246.8](https://skyscraperpage.com/cities/?buildingID=100765) |
| [B](https://www.openstreetmap.org/way/783628293) | [246.8](https://skyscraperpage.com/cities/?buildingID=100766) |
| [C](https://www.openstreetmap.org/way/783628294) | [246.8](https://skyscraperpage.com/cities/?buildingID=100767) |
| [D](https://www.openstreetmap.org/way/783628295) | [246.8](https://skyscraperpage.com/cities/?buildingID=100768) |

지상 69층이며 상가 세 층 위에 주거부 66개 층을 표현했다. 현관 위치, 층 간격, 옥상 설비, 야경 색과 밝기는 추정이다. 외관 전용이며 내부나 실제 옥상 출입은 구현하지 않았다.

Each tower has 66 rows above the three retail levels. Entrances, storey spacing, rooftop equipment and night lighting are estimates. Exterior only. No logos, photos or borrowed textures in the model.

Run `node scripts/gen-yongho-w.mjs` and `node tests/yongho-w.mjs`.
