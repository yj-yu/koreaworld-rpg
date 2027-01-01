# 부산아시아드주경기장과 울산 문수축구경기장 / Busan Asiad and Ulsan Munsu

[부산의 2025년 사진](https://v.daum.net/v/20251014192348044)에서 파란 트랙의 곡선과 회색 끝 구역, 관중석의 남색과 노란색, 위층의 여러 색 구획을 확인했다. 이전 모델은 트랙 직선에만 선이 있고 골대 높이가 잔디 위에서 1.84m였다. 이번에는 직선과 곡선을 한 경로로 연결하고 잔디 면을 기준으로 크로스바 중심을 2.44m에 맞췄다.

The [Busan view from 2025](https://v.daum.net/v/20251014192348044) shows a blue track and pale end zones, navy and yellow seating and several colours above. The former lane lines stopped at the bends. The crossbar stood 1.84 m above the raised pitch. The new lines follow both straights and bends and the bar centre sits 2.44 m above the grass.

[울산 관중석 시점](https://evergreenjb.me/view/14243646)을 참고해 청록색 경계와 파란 좌석, 통로를 표현했다. 두 선수석의 지붕 곡률, 조명, 좌석 수와 두 경기장의 좌석 구획, 그물 간격은 추정했다. 좌석은 직접 만든 128픽셀 정사각형 무늬를 경사면에 반복했다. 참고 사진은 파일에 넣지 않았다.

The [view from the Ulsan stands](https://evergreenjb.me/view/14243646) informed the turquoise edge, blue seats and aisles. Dugout roof curves, lights, chair counts, seating sections and net spacing are estimates. Each bowl uses an original repeating 128 px square tile on sloping surfaces. No source photograph is embedded.

| 경기장 / Stadium | 기본 삼각형 / Standard triangles | 근접 삼각형 / Close triangles | 바이트 / Bytes | 그리기 / Draws |
| --- | ---: | ---: | ---: | ---: |
| 부산 / Busan | 8584 → 9016 | 10596 → 14166 | 338944 → 489340 | 2 → 3 |
| 울산 / Ulsan | 6988 → 7258 | 13096 → 15460 | 416236 → 584916 | 2 → 3 |

두 방향에서 Blender로 비교하고 WebGL에서 낮과 밤을 확인했다. 두 모델의 경계 상자와 월드 배치, 충돌 데이터는 그대로다. 아래 명령은 모델을 만들고 배포용 파일의 골대 높이와 트랙 경계를 검사한다.

Checked two Blender angles and day and night in WebGL. Both bounding boxes, placements and collision data are unchanged. These commands regenerate the files and test goal heights and lane markings in the exported meshes.

```sh
node scripts/gen-seomyeon-details.mjs busan-asiad-stadium
node scripts/gen-ulsan-details.mjs ulsan-munsu-stadium
node scripts/watermark-assets.mjs --register public/models/heroes/busan-asiad-stadium.glb public/models/heroes/ulsan-munsu-stadium.glb
node scripts/bake-grounds.mjs
node tests/grounds-data.mjs
node tests/football-grounds.mjs
```

평평한 좌석 단을 경사면 사이에 넣어 두 곳 모두 관중 배치 기준점 260개를 유지했다. 부산의 직선 구간은 84.39m이며 기존 달리기 경로 탐색기가 트랙을 인식한다.

Level landings between the inclined rows preserve 260 crowd samples per venue. The 84.39 m straights in Busan let the existing running path detector recognise the track.
