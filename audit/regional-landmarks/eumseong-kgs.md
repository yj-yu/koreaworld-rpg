# 음성 한국가스안전공사 본사 / Korea Gas Safety Corporation Headquarters, Eumseong

![같은 자리에서 본 교체 전과 후 / Same view before and after](eumseong-kgs-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

## 위치와 자료 / Site and references

충북 음성군 맹동면 원중로 1390. 유리로 덮인 본관과 낮은 서쪽 동은 중정을 사이에 두고 이어진다. 주소와 건물 배치는 공사 안내도와 신사옥 자료를 대조했다.

At 1390 Wonjung-ro in Maengdong-myeon, the glazed main block and lower west wing meet around a courtyard. The site follows the directions to the current headquarters and the building shown in the corporation’s history.

- [본사 위치 / Headquarters directions](https://www.kgs.or.kr/kgs/adfa/view.do)
- [신사옥 사진 / Building in the corporate history](https://www.kgs.or.kr/kgs/adcb/view.do)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [680263895](https://www.openstreetmap.org/way/680263895), [680263271](https://www.openstreetmap.org/way/680263271).

모형 기준점에서 가장 높은 부분까지 32m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 32 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

거리에서 보면 위층의 반복되는 창과 현관 유리가 한 덩어리로 보이기 쉽다. 현관 앞쪽에 두 개의 경사 버팀대를 세우고 기둥 사이로 문 세 쌍을 들였다. 위쪽 지붕에 환기 틈을 내고 서쪽 회랑 옥상에는 좁은 자갈길을 둘렀다.

The repeated windows made the lobby hard to pick out from the street. Two inclined braces frame three pairs of recessed doors. A ventilation gap marks the roofline, and a gravel path runs around the garden on the west gallery roof.

낮은 해상도의 지형은 경사로 옆에서 더 빨리 낮아진다. 포장의 횡단 경사를 따라 옹벽과 두 줄의 난간을 이어 노면과의 틈을 가렸다. 화단 경계는 진입로를 따라 꺾고 동쪽 관리 도로와 운동장은 남겼다.

The coarse terrain falls away more quickly at the side of the ramp. A retaining wall and two rails follow the crossfall of the walk. The beds turn with the entrance lane, leaving the eastern service road and playing field in place.

![낮과 밤의 같은 장소 / The same views by day and at night](eumseong-kgs.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 5동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 22개 경로를 왕복했다. 총 70,224스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 4.11cm였다.

The site replaces 5 generic buildings. The game’s walking code followed 22 paths in both directions on detailed, fast and offline terrain. Across 70,224 steps the walker stayed grounded and within 2 mm of each line. The largest height change in one step was 4.11 cm.

출입구에서 카메라와 실제 모형 표면의 거리를 77회 검사했다. 막힌 방향에서 가장 가까운 간격은 약 16.0cm였다. 지형 높이를 바꾼 뒤에도 검사했다.

The camera checks compare the boom with the model triangles, including a repeat after changing ground height. The smallest gap on the 77 obstructed views was about 16.0 cm.

## 재생성 / Reproduction

GLB 1,230,536 bytes, 16,321 triangles, 2 draws.

```sh
node scripts/gen-eumseong-kgs.mjs
node tests/eumseong-kgs.mjs
node tests/museum-entrance-cameras.mjs
```
