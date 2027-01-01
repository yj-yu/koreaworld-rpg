# 울산도서관 / Ulsan Metropolitan Library

![같은 자리에서 본 교체 전과 후 / Same view before and after](ulsan-library-review.jpg)

왼쪽은 교체 전(`15cee3e50`), 오른쪽은 교체 후(`4dbe3a1a7`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`15cee3e50`, left) and after (`4dbe3a1a7`, right) from the same position, orientation and field of view.

맨 아래 전후 사진은 맑은 여름날 13시에 촬영했다. 위도와 경도는 35.5320820, 129.3446217, 방향은 -9.05°, 높이는 1.65m, 상하 각도는 13.49°, 시야각은 54°다.

The last pair above was captured at 13:00 in clear summer weather. Camera settings were 35.5320820, 129.3446217 (latitude, longitude), heading -9.05°, height 1.65 m, pitch 13.49° and field of view 54°.

## 위치와 자료 / Site and references

울산 남구 여천동에 2018년 4월 문을 열었다. 도서관 시설 안내에는 대지 32,680.7㎡, 연면적 15,176.65㎡, 지하 1층과 지상 3층으로 나와 있다. 고래 모양으로 휜 은빛 외벽 아래 두 열람실이 서로 다른 방향으로 뻗는다.

The library opened in Yeocheon-dong, Ulsan, in April 2018. It lists a site of 32,680.7 square metres and a floor area of 15,176.65 square metres on three floors and one basement. Two reading rooms project at different angles below the silver curve of a whale.

- [울산도서관 시설 현황 / Library facilities and floor plan](https://library.ulsan.go.kr/lib/lib/contents.do?mId=001005007001000000)
- [울산도서관 개관 안내 / Opening and role of the library](https://library.ulsan.go.kr/lib/lib/contents.do?mId=001005001000000000)
- [금속 외장재와 고래 형상의 설계 / Metal cladding and whale profile](https://novelis.com/case-studies/the-ulsan-metropolitan-library/)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 821853010](https://www.openstreetmap.org/way/821853010).

모형 기준점에서 가장 높은 부분까지 21.44m로 잡았다. 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 21.44 m above its local origin. Height, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

은색 띠가 현관 위에서 들리고 하천 쪽에서 꺾이는 모양을 살렸다. 사선을 따라 낸 작은 창은 비스듬히 볼 때 창 안쪽까지 보인다. 로비에는 세 층 높이의 서가를 그려 넣었다. 밤에는 선반 사이 불빛이 계단을 따라 끊어진다.

The aluminium band rises over the doors and folds back towards the stream. Small openings follow the slope, with deep reveals visible from the side. A new drawing of the book wall spans three levels in the lobby. At night gaps in the shelf lights trace the stair.


왼쪽 문틀에 카메라가 1.2cm까지 접근했고 오른쪽 문 앞에서는 시야가 갑자기 짧아졌다. 동쪽 열람실 모서리를 80cm 옮기고 문틀과 차양 밑의 조명도 카메라가 피하도록 했다. 현관 바닥은 세 방향으로 낮아지고 모서리의 삼각형 두 장은 보행면과 같은 대각선에서 만난다. 좌측 문틀 앞에서 직진하면 화단에 막혀 84cm까지 옆으로 밀리던 구간은 화단과 벤치를 함께 옮겨 통로를 확보했다.

The camera came within 1.2 cm of the left jamb and pulled in abruptly outside the right door. Moving the east corner by 80 cm cleared the view. The camera now also stops short of the door trim and the light strips below the canopy. The apron falls away in three directions. At each corner the triangles share their diagonal with the walking surface. The planter in line with the left jamb pushed the walker sideways by up to 84 cm. Shifting the planters and seats together cleared the path.

![낮과 밤의 같은 장소 / The same views by day and at night](ulsan-library.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 한 동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 29개 경로를 각각 왕복했다. 총 84,936스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 2.29cm였다.

The model replaces one generic building. The walking code followed 29 routes in both directions on detailed, fast and offline terrain. Across 84,936 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 2.29 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 169회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 18.0cm였다.

We measured the gap between the camera and the model on 169 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 18.0 cm.

## 재생성 / Reproduction

GLB 1,375,316 bytes, 16,760 triangles, 2 draws.

```sh
node scripts/gen-ulsan-library.mjs
node tests/ulsan-library.mjs
node tests/museum-entrance-cameras.mjs
```
