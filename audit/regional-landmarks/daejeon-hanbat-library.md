# 대전 한밭도서관 / Hanbat Library, Daejeon

![같은 자리에서 본 교체 전과 후 / Same view before and after](daejeon-hanbat-library-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

## 위치와 자료 / Site and references

대전 중구 문화동의 본관과 별관 강당을 함께 모델링했다. 본관의 깊은 세로 차양과 가운데 유리창, 별관의 둥근 지붕이 광장 양쪽에서 보인다. 태양광 설비 배치는 공개된 개선 계획과 외관 사진을 참고한 추정이다.

The main library and adjoining auditorium in Munhwa-dong face a shared square. Deep vertical shades flank a central glass bay. A barrel canopy identifies the auditorium. The solar layout is an estimate informed by the published renovation plan and exterior views.

- [한국관광공사 접근 안내 / Korea Tourism Organization access guide](https://access.visitkorea.or.kr/ms/detail.do?cotId=d9838aee-45b7-433d-935e-a2a1d9696fa3)
- [리모델링 계획 / Renovation plan](https://m.news.nate.com/view/20250305n07362)
- [공사 후 방문 사진 / Photos after renovation](https://brunch.co.kr/@coolnpeace/68)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [754192706](https://www.openstreetmap.org/way/754192706), [754192705](https://www.openstreetmap.org/way/754192705).

모형 기준점에서 가장 높은 부분까지 24.56m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 24.56 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

광장 끝에서 두 입구로 향하는 길을 구분하기 쉽게 했다. 붉은 벽돌 테두리 안에 사선으로 바닥을 깔고 본관 계단 양옆의 경사로를 한 참에서 만나게 했다. 강당 쪽에는 별도의 여섯 단과 난간을 따라 돌아가는 길을 뒀다.

The two approaches need to read clearly from the far end of the square. Diagonal paving now sits inside a red brick grid. Both ramps meet the library stair at a common landing. Six steps and a path around a low rail lead to the auditorium.

광장과 강당을 한 높이로 맞추면 언덕 아래로 갈수록 포장 아래가 드러난다. 두 건물 앞의 바닥을 따로 기울이고 서쪽 정원 길과 계단 아래에서 보행 높이가 이어지는지 검사했다.

A single level across the square and hall would expose the paving on the downhill side. The two forecourts now have separate grades. Walking tests cross the bottom of the stairs and continue along the western garden path.

![낮과 밤의 같은 장소 / The same views by day and at night](daejeon-hanbat-library.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 2동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 15개 경로를 왕복했다. 총 58,770스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 16.59cm였다.

The site replaces 2 generic buildings. The game’s walking code followed 15 paths in both directions on detailed, fast and offline terrain. Across 58,770 steps the walker stayed grounded and within 2 mm of each line. The largest height change in one step was 16.59 cm.

출입구에서 카메라와 실제 모형 표면의 거리를 53회 검사했다. 막힌 방향에서 가장 가까운 간격은 약 15.1cm였다. 지형 높이를 바꾼 뒤에도 검사했다.

The camera checks compare the boom with the model triangles, including a repeat after changing ground height. The smallest gap on the 53 obstructed views was about 15.1 cm.

## 재생성 / Reproduction

GLB 1,387,228 bytes, 19,279 triangles, 2 draws.

```sh
node scripts/gen-daejeon-hanbat-library.mjs
node tests/daejeon-hanbat-library.mjs
node tests/museum-entrance-cameras.mjs
```
