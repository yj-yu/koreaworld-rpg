# 경남도립미술관 / Gyeongnam Art Museum

![같은 자리에서 본 교체 전과 후 / Same view before and after](gyeongnam-art-museum-review.jpg)

왼쪽은 교체 전(`15cee3e50`), 오른쪽은 교체 후(`4dbe3a1a7`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`15cee3e50`, left) and after (`4dbe3a1a7`, right) from the same position, orientation and field of view.

맨 아래 전후 사진은 맑은 여름날 13시에 촬영했다. 위도와 경도는 35.2388815, 128.6903943, 방향은 33.11°, 높이는 18.4185m, 상하 각도는 0.31°, 시야각은 64°다.

The last pair above was captured at 13:00 in clear summer weather. Camera settings were 35.2388815, 128.6903943 (latitude, longitude), heading 33.11°, height 18.4185 m, pitch 0.31° and field of view 64°.

## 위치와 자료 / Site and references

창원시 의창구 용지로 언덕에 2004년 6월 23일 개관했다. 두 백과사전 모두 대지 15,672㎡에 지하 1층, 지상 4층으로 기록했다. 연면적은 창원문화대전에 8,888㎡, 한국민족문화대백과사전에 8,887㎡로 나온다.

The museum opened on the hill above Yongji-ro in Changwon on 23 June 2004. Both encyclopedias describe four floors and one basement on a 15,672 square metre site. Their floor areas differ slightly, at 8,888 square metres in the Changwon entry and 8,887 in the national one.

- [디지털창원문화대전의 연혁과 시설 / Encyclopedia of Changwon Culture, history and building](https://changwon.grandculture.net/changwon/search/GC02201545)
- [한국민족문화대백과사전의 건물과 전시실 / Encyclopedia of Korean Culture, building and galleries](https://encykorea.aks.ac.kr/Article/E0069234)
- [한국관광공사의 전경 사진 / Korea Tourism Organization, exterior](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=77602)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 472051909](https://www.openstreetmap.org/way/472051909).

모형 기준점에서 가장 높은 부분까지 26.13m로 잡았다. 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 26.13 m above its local origin. Height, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

정면 유리탑 옆에 현관이 있고 반대편 전시동 위로 흰 문틀 모양의 구조물이 뻗는다. 아래로 걸어갈 수 있도록 기둥 사이를 비웠다. 서쪽 석벽에는 접힌 판을 번갈아 돌려 비스듬한 빛에 작은 삼각형 그림자가 생기게 했다.

The doors sit beside a glass tower. A white frame extends beyond the gallery at the other end, with an open passage between its supports. Folded plates on the west wall alternate in direction to cast small triangular shadows in raking light.


경사진 부지에서 계단이 묻히는 구간을 확인하고 계단 위치를 1.7m 조정했다. 13단씩 네 구간이 있고, 지형이 높으면 맨 아래 디딤판 일부가 땅속으로 들어간다. 각 계단참을 평평하게 두고 양쪽 화단을 따라 난간이 이어지게 했다.

The first stair met the hillside too early. Moving it by 1.7 m left four flights of 13 steps with level landings. Higher terrain covers some of the lowest treads. Handrails follow the planting beds on either side.

![낮과 밤의 같은 장소 / The same views by day and at night](gyeongnam-art-museum.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 한 동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 46개 경로를 각각 왕복했다. 총 121,440스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 4.78cm였다.

The model replaces one generic building. The walking code followed 46 routes in both directions on detailed, fast and offline terrain. Across 121,440 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 4.78 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 86회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 22.0cm였다.

We measured the gap between the camera and the model on 86 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 22.0 cm.

## 재생성 / Reproduction

GLB 1,090,520 bytes, 13,663 triangles, 2 draws.

```sh
node scripts/gen-gyeongnam-art-museum.mjs
node tests/gyeongnam-art-museum.mjs
node tests/museum-entrance-cameras.mjs
```
