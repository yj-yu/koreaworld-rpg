# 경북도서관 / Gyeongbuk Library

![같은 자리에서 본 교체 전과 후 / Same view before and after](gyeongbuk-library-review.jpg)

왼쪽은 교체 전(`15cee3e50`), 오른쪽은 교체 후(`4dbe3a1a7`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`15cee3e50`, left) and after (`4dbe3a1a7`, right) from the same position, orientation and field of view.

맨 아래 전후 사진은 맑은 여름날 13시에 촬영했다. 위도와 경도는 36.5748221, 128.4878952, 방향은 159.22°, 높이는 1.72m, 상하 각도는 0.21°, 시야각은 66°다.

The last pair above was captured at 13:00 in clear summer weather. Camera settings were 36.5748221, 128.4878952 (latitude, longitude), heading 159.22°, height 1.72 m, pitch 0.21° and field of view 66°.

## 위치와 자료 / Site and references

예천군 호명읍의 경북도서관은 2019년 11월 13일 개관했다. 대지 9,500㎡에 지하 1층, 지상 4층, 연면적 8,273㎡다. 가운데를 비운 사각형 건물의 위층 열람실 아래로 계단과 두 높이의 출입구가 보인다.

Gyeongbuk Library opened in Homyeong, Yecheon, on 13 November 2019. It has 8,273 square metres of floor space on four levels and one basement on a 9,500 square metre site. The upper reading rooms bridge the stairs and entrances at two levels around an open court.

- [한국일보의 개관일과 대지 면적 / Hankook Ilbo, opening and site area](https://www.hankookilbo.com/news/article/A2023101910410001271)
- [국민일보의 개관 당시 외관과 규모 / Kookmin Ilbo, opening view and dimensions](https://www.kmib.co.kr/article/view.asp?arcid=0924107141)
- [대구일보의 전경과 공간 배치 / Daegu Ilbo, building and layout](https://www.idaegu.com/news/articleView.html?idxno=414958)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1480566655](https://www.openstreetmap.org/way/1480566655).

모형 기준점에서 가장 높은 부분까지 24.78m로 잡았다. 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 24.78 m above its local origin. Height, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

지붕의 네 면은 모서리에서 위로 휜다. 돌벽에서 29cm 들어간 창마다 옆면과 창턱을 냈다. 안뜰에는 낮은 가림벽과 녹지를 두었다. 책과 블라인드는 창 사이 돌기둥에서 끊기고 하늘의 반사광은 옆 창까지 이어진다.

The four roof sections rise at the corners. The panes sit 29 cm behind the stone face, with separate sills and reveals. Low screens edge the planted court. Books and blinds stop at the stone piers while the sky reflection continues across adjacent panes.


계단에서 올라오면 처음 시안에는 위층 옆문이 잘 보이지 않았다. 위쪽 두 입구에 문짝과 손잡이를 달고 계단참에서 문 앞까지 길을 열었다. 13단씩 두 번 오르는 계단의 디딤판 끝을 이어 보행면을 만들었다. 아래 통로는 위층과 따로 걸을 수 있다.

The upper side doors were hard to find from the stairs. Both entries now have separate leaves and handles with a clear path from the landing. The walking surface follows the nosings of two flights of 13 steps. The path underneath remains independent of the upper deck.

![낮과 밤의 같은 장소 / The same views by day and at night](gyeongbuk-library.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 한 동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 27개 경로를 각각 왕복했다. 총 89,574스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 도로 경계의 72스텝은 높이 차가 20cm 이상이었다. 최대 26.06cm로 건물 교체 전과 0.1mm 이내에서 같았다. 나머지 구간은 최대 17.74cm였다.

The model replaces one generic building. The walking code followed 27 routes in both directions on detailed, fast and offline terrain. Across 89,574 steps the walker stayed grounded and within 1 mm of the intended line. At the road edge, 72 steps changed height by at least 20 cm, up to 26.06 cm. Heights there matched the original road to within 0.1 mm. The largest step elsewhere was 17.74 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 123회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 13.8cm였다.

We measured the gap between the camera and the model on 123 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 13.8 cm.

## 재생성 / Reproduction

GLB 1,330,168 bytes, 19,334 triangles, 2 draws.

```sh
node scripts/gen-gyeongbuk-library.mjs
node tests/gyeongbuk-library.mjs
node tests/museum-entrance-cameras.mjs
```
