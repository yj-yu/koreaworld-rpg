# 전북도립미술관 / Jeonbuk Museum of Art

![같은 자리에서 본 교체 전과 후 / Same view before and after](jeonbuk-art-museum-review.jpg)

왼쪽은 교체 전(`15cee3e50`), 오른쪽은 교체 후(`4dbe3a1a7`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`15cee3e50`, left) and after (`4dbe3a1a7`, right) from the same position, orientation and field of view.

맨 아래 전후 사진은 맑은 여름날 13시에 촬영했다. 위도와 경도는 35.7278043, 127.1078316, 방향은 -91.26°, 높이는 17.6442m, 상하 각도는 -1.49°, 시야각은 68°다.

The last pair above was captured at 13:00 in clear summer weather. Camera settings were 35.7278043, 127.1078316 (latitude, longitude), heading -91.26°, height 17.6442 m, pitch -1.49° and field of view 68°.

## 위치와 자료 / Site and references

완주군 구이면에 있는 본관은 2004년 10월 14일에 개관했다. 미술관의 시설 안내에는 부지 20,982.60㎡, 연면적 6,904.81㎡, 전시실 다섯 곳과 웰컴라운지가 나온다.

The main museum in Gui-myeon, Wanju, opened on 14 October 2004. Its facilities guide lists five exhibition rooms and a welcome lounge, with a floor area of 6,904.81 square metres on a 20,982.60 square metre site.

- [미술관의 시설과 전시실 / Museum facilities and galleries](https://www.jma.go.kr/web/page.php?pcode=EB0103)
- [디지털완주문화대전의 연혁 / Encyclopedia of Wanju Culture, history](https://www.grandculture.net/wanju/dir/GC07001006)
- [전북특별자치도 관광 안내의 외관 사진 / Provincial tourism guide, exterior views](https://tour.jb.go.kr/travel/info/view.do?menuCd=&contentsSid=31&ctnt_id=25203)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 108175508](https://www.openstreetmap.org/way/108175508).

모형 기준점에서 가장 높은 부분까지 23.964m로 잡았다. 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 23.964 m above its local origin. Height, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

잔디 비탈 위의 세 전시동과 낮은 회랑을 잇고 아래쪽에는 유리 라운지를 따로 세웠다. 양쪽 벽면의 색띠와 산 능선 그림, 잔디밭의 접힌 금속 조형물은 모형에 맞춰 새로 만들었다. 전시 작품이나 현수막을 옮기지 않았다.

A low arcade links three gallery blocks above the sloping lawn. A separate glass lounge stands below them. The coloured bands, ridge drawings on the end walls and folded metal sculpture on the lawn are original designs for this model.


라운지 모서리에서 계단 그림이 좌우로 뒤집히고 지붕 두 면이 겹쳐 보이던 부분을 고쳤다. 조형물은 잔디밭을 가로지르는 길에서 2.35m 더 떨어뜨렸다. 회랑은 기둥 사이를 끝까지 걸을 수 있다. 라운지 문 앞에서 시선을 들 때 유리와 겹쳐 보이던 문틀에는 별도 카메라 경계를 두었다.

The stair image along the side of the lounge was reversed, and two roof surfaces overlapped. Correcting both details and moving the sculpture 2.35 m away from the crossing leaves a clear view of the approach. The arcade stays open between the columns. The door frame has separate camera stops so that looking up at the glass from the threshold keeps the frame in view.

![낮과 밤의 같은 장소 / The same views by day and at night](jeonbuk-art-museum.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 한 동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 44개 경로를 각각 왕복했다. 총 154,890스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 6.55cm였다.

The model replaces one generic building. The walking code followed 44 routes in both directions on detailed, fast and offline terrain. Across 154,890 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 6.55 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 119회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 18.0cm였다.

We measured the gap between the camera and the model on 119 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 18.0 cm.

## 재생성 / Reproduction

GLB 860,628 bytes, 12,109 triangles, 2 draws.

```sh
node scripts/gen-jeonbuk-art-museum.mjs
node tests/jeonbuk-art-museum.mjs
node tests/museum-entrance-cameras.mjs
```
