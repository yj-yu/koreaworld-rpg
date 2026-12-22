# 수성 SK리더스뷰 / Suseong SK Leaders View

[같은 각도에서 본 낮과 밤 / Six paired views](suseong-view.jpg)

![초안 위, 수정본 아래 / Draft above, revision below](suseong-view-review.jpg)

## 외관 검토 / Review

[수성못 낮 사진](https://commons.wikimedia.org/wiki/File:수성못.jpg)에서는 옥탑이 위로 갈수록 좁아지고 그 위에 넓은 판이 얹혀 있다. [야경](https://commons.wikimedia.org/wiki/File:5경_수성못.jpg)에서는 두 높은 동의 푸른빛이 주변의 금빛과 구별된다. 초안은 기둥이 불빛을 가렸다. 기둥 사이로 발광판을 옮기고 지붕 가장자리에 조명과 경고등을 넣었다. 평평하던 지붕과 현관에는 착륙장 표시, 난간, 문틀과 통풍구를 추가했다.

The first version hid its lighting behind the rooftop ribs. The revision exposes blue and amber light between them and outlines the landing decks. The game loader comparison isolates the buildings on level ground. The last pair includes selected towers in Beomeo. Blender comparisons cover both sides of 103.

## 근거와 추정 / Evidence and estimates

OpenStreetMap contributors (ODbL). Floor counts follow the individual building outlines. Heights in metres include the rooftop structures.

| 동 / Way | 층 / Levels | 높이 / Height |
| --- | ---: | ---: |
| [101](https://www.openstreetmap.org/way/1158752286) | 43 | [143](https://skyscraperpage.com/cities/?buildingID=86353) |
| [102](https://www.openstreetmap.org/way/1158752290) | 43 | [143](https://skyscraperpage.com/cities/?buildingID=86354) |
| [103](https://www.openstreetmap.org/way/1158752292) | 56 | [186](https://skyscraperpage.com/cities/?buildingID=86352) |
| [104](https://www.openstreetmap.org/way/1158752288) | 43 | [143](https://skyscraperpage.com/cities/?buildingID=121498) |
| [105](https://www.openstreetmap.org/way/1158752293) | 56 | [186](https://skyscraperpage.com/cities/?buildingID=84357) |
| [106](https://www.openstreetmap.org/way/1158752294) | 40 | [133](https://skyscraperpage.com/cities/?buildingID=86355) |
| [107](https://www.openstreetmap.org/way/1158752296) | 36 | [120](https://ko.wikipedia.org/wiki/수성_SK_리더스_뷰) |

[단지 소개](https://ko.wikipedia.org/wiki/수성_SK_리더스_뷰)의 103동과 105동은 225 m, 57층으로 표기되어 있다. 여기서는 건축물대장을 인용한 동별 지붕 높이 186 m와 지도에 표시된 56개 층을 사용했다. 나머지 높이는 추정치다. 저층 상업시설은 별도이며 창호, 현관 위치, 옥상 구조와 야간 조도는 사진과 지도에 기반한 근사치다.

The register cited by SkyscraperPage gives a roof height of 186 m for 103 and 105. The other heights are unconfirmed. The separate commercial podium is outside this set. Entrances, window spacing, pads and lighting are illustrative. No logos or photo textures.

## 재생성 / Rebuild

Run `node scripts/gen-suseong-view.mjs` and `node tests/suseong-view.mjs`.
