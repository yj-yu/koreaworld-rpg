# 제주 넥슨뮤지엄 / Nexon Museum, Jeju

![같은 자리에서 본 교체 전과 후 / Same view before and after](jeju-nexon-museum-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

## 위치와 자료 / Site and references

제주시 1100로 3198-8. 큰 유리창이 난 직육면체와 어두운 저층부가 단차를 사이에 두고 만난다. 안내판은 시설 이름을 일반 글자로만 표시했다. 주출입구 앞마당과 건물 아래쪽 모서리의 경사로는 높이와 방향이 다르다.

At 3198-8, 1100-ro in Jeju, a tall block with a recessed window meets a lower, darker wing. The building name uses plain lettering. The entrance court and the ramp to the lower corner door lie at different levels and on different axes.

- [명칭과 주소 / Name and address](https://www.ktourmap.com/spotDetails.jsp?contentId=2472824)
- [이지제주 접근 사진 / Easy Jeju approach photos](https://easyjeju.net/pages.php?p=tourist&no=71)
- [외벽과 유리창 / Exterior elevation](https://commons.wikimedia.org/wiki/File:Nexon_Computer_Museum.jpg)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [375341085](https://www.openstreetmap.org/way/375341085), [714784742](https://www.openstreetmap.org/way/714784742), [714784743](https://www.openstreetmap.org/way/714784743), [714784744](https://www.openstreetmap.org/way/714784744).

모형 기준점에서 가장 높은 부분까지 19.78m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 19.78 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

안쪽 문에서 맞은편 벽까지는 카메라를 일곱 미터 뺄 공간이 없다. 정원의 통로를 가로막지 않도록 벽과 천장만 따라 경계를 나눴다. 아래층에서는 출입문이 벽 모서리와 45도를 이룬다. 테라스 아래 작은 조명과 문 위 돌출부를 포함해 위를 볼 때도 시선이 벽을 통과하지 않게 했다.

There is less than seven metres of space behind a visitor at the inner door. Separate wall and ceiling outlines keep the garden passage open. At the lower door the entrance cuts across the corner at 45 degrees. The camera limit follows the projecting lintel and the small lights under the terrace.

현무암 담은 줄마다 돌의 폭과 이음 위치를 달리했다. 길가에서는 느티나무 한 그루의 위치를 약 1.2m 조정해 경계석과 겹치지 않게 했다. 두 번 꺾이는 경사로에서는 포장 줄눈의 높이와 실제 발이 닿는 면을 맞췄다.

The basalt wall alternates stone widths and joints by course. Moving one zelkova about 1.2 m cleared the kerb. The ramp changes grade twice, and the paving joints follow the same planes as the walking surface.

![낮과 밤의 같은 장소 / The same views by day and at night](jeju-nexon-museum.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 1동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 14개 경로를 왕복했다. 총 22,686스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 아래쪽 경사로가 도로와 만나는 한 지점에 최대 25.56cm의 턱이 있다. 원래 도로에서 같은 구간을 걸었을 때와 높이 변화가 0.1mm 이내로 같았다.

The site replaces 1 generic building. The game’s walking code followed 14 paths in both directions on detailed, fast and offline terrain. Across 22,686 steps the walker stayed grounded and within 2 mm of each line. A kerb of up to 25.56 cm remains where the lower ramp reaches the road. Walking that segment without the new building gives the same rise to within 0.1 mm.

출입구에서 카메라와 실제 모형 표면의 거리를 48회 검사했다. 막힌 방향에서 가장 가까운 간격은 약 14.5cm였다. 지형 높이를 바꾼 뒤에도 검사했다.

The camera checks compare the boom with the model triangles, including a repeat after changing ground height. The smallest gap on the 48 obstructed views was about 14.5 cm.

## 재생성 / Reproduction

GLB 1,459,712 bytes, 18,804 triangles, 2 draws.

```sh
node scripts/gen-jeju-nexon-museum.mjs
node tests/jeju-nexon-museum.mjs
node tests/museum-entrance-cameras.mjs
```
