# Seoul Station on foot / 걸어서 만나는 서울역

## The walk

Come up from Toegye-ro and follow the blue light beside the planters. The glass rail on the left frames the copper dome of Culture Station Seoul 284. After crossing the tracks, take the southern fork to the roof garden. For the mirrored steps of Yoonseul, stay on the main walk down to Manri-dong Plaza.

The walk reuses the saved landmark ID `seoullo-7017` at the east end. `mallidong-plaza` holds the west fork, a patch of the existing station roof, and the paving around `yunseul-manridong`. The meshes meet at city coordinates (-716.3, 1085.7). Each half uses four draws. The light on the paving is baked into the same surface as the daytime finish. No downloaded photo is a game texture.

## 산책 경로

퇴계로에서 화분 아래 푸른빛을 따라 걸으면 왼쪽 유리 난간 너머로 문화역서울284의 구리 돔이 보입니다. 철길을 건너 남쪽 갈림길로 꺾으면 옥상정원으로 이어집니다. 윤슬의 거울과 계단을 보려면 본선을 따라 만리동광장까지 내려가세요.

동쪽은 기존 서울로의 위치와 저장 식별자를 유지합니다. 서쪽에는 만리동 쪽 갈림길과 서울역 지붕 일부, 윤슬 바깥의 광장 포장이 들어 있습니다. 두 모델은 게임 좌표 (-716.3, 1085.7)에서 맞닿고 각각 네 번에 그립니다. 바닥 조명은 미리 계산합니다. 현장 사진은 형태와 색을 비교할 때만 사용했습니다.

## Sources and limits / 참고 자료와 범위

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [Main path / 본선](https://www.openstreetmap.org/way/550625236), [north end / 북단](https://www.openstreetmap.org/way/183272683), [steps / 계단](https://www.openstreetmap.org/way/495003432), [south end / 남단](https://www.openstreetmap.org/way/495003434), [lookout / 전망대](https://www.openstreetmap.org/way/495003429), [roof bridge / 옥상 연결교](https://www.openstreetmap.org/way/1275296580), [plaza / 광장](https://www.openstreetmap.org/way/631259840) and [artwork / 윤슬](https://www.openstreetmap.org/way/1216346314).
- Wikimedia Commons. [Station and skyline / 역과 도심](https://commons.wikimedia.org/wiki/File:Cityscape_of_Jung-gu_Seoul_Station_Seoullo_7017_20240216.jpg), [deck / 상판](https://commons.wikimedia.org/wiki/File:Seoullo_7017_Overview_(2).jpg), [lighting / 야간 조명](https://commons.wikimedia.org/wiki/File:Night_View_in_Seoullo_7017_01.jpg).
- Site photographs. [Trellis and paving / 옥상 덩굴 구조물과 포장](https://blog.naver.com/secretnote89/222298981683), [lawn / 잔디밭](https://blog.naver.com/dogveloper/223585418673), [Metro Tower / 메트로타워 연결교](https://blog.naver.com/ohsm3/221849854317). The east passages end at the building exteriors. Only the west roof terrace is walkable. The game retains its existing towers and does not track current redevelopment closures.
- [Seoul Metropolitan Government / 서울시](https://news.seoul.go.kr/culture/archives/80059) gives a 25 m diameter and a 4 m depth for Yoonseul. [Steel / 차양](https://blog.naver.com/judy7173/223596348127), [floor / 계단](https://blog.naver.com/juo__0/223463497352), [after dark / 조명](https://blog.naver.com/239co2p/221009205193) and [plaque / 현판](https://blog.naver.com/bluesoso/224476237676). The perimeter is accessible, the recessed interior is closed in this model.

All elevations, grades, widths, lamp spacing, planted beds and pedestrian counts are estimates fitted to the game's terrain, buildings and street clearance. The measured 791 m is the playable main path between the two approaches. It excludes the branches and stairs.

높이와 경사, 폭, 조명 간격, 식재와 산책 인원은 게임의 지형, 건물, 차로에 맞춰 추정했습니다. 791m는 게임에서 갈림길과 계단을 빼고 잰 본선 길이입니다. 동쪽 연결교는 건물 외벽에서 끝나며 서쪽에서는 옥상정원 일부를 걸을 수 있습니다. 기존 건물의 재개발이나 현재 출입 통제 여부는 반영하지 않습니다. 서울시가 소개한 윤슬의 지름 25m와 깊이 4m를 참고했습니다. 작품 둘레를 걸을 수 있고 내부로 내려갈 수는 없습니다.

## Rebuild and verify / 생성과 검증

Use Node 22, the locked npm packages and Blender 4.3 with NumPy and Pillow available to its Python. Start at the project root. The two fitting scripts preserve road order and remove the older duplicate walking surfaces. Regenerate the models with `--write` in a clean checkout when changing the design, then refresh the asset watermark registry.

Node 22와 저장소에 고정된 npm 패키지를 사용합니다. Blender 4.3의 파이썬에서 NumPy와 Pillow를 불러올 수 있어야 합니다. 경로를 수정할 때는 기존 도로 순서를 유지하고 원래 상판과 중복되는 부분만 비웁니다. 모델을 갱신하려면 변경 사항이 없는 복사본에서 생성기의 `--write` 옵션을 사용하고 에셋 워터마크 목록을 갱신하세요.

```sh
node scripts/gen-seoullo.mjs --check
node scripts/gen-yunseul-manridong.mjs --check
node tests/seoullo-structures.mjs
node tests/seoullo-walks.mjs
node tests/seoullo-park.mjs
node tests/yunseul-manridong.mjs
node tests/npc-seoul-crossing.mjs --plaza
```

The tests walk the shipped platforms and stairs, check the matching mesh with rays from above and below, and exercise the road worker and NPC manager. Clearance is measured at sampled game lanes. These values cannot be used for navigation.

배포 모델의 발판과 계단, 위아래 양방향으로 잰 메시 높이, 도로 생성기와 시민 이동을 함께 검사합니다. 하부 여유고는 게임 속 차로를 표본으로 구한 값이며 실제 길 안내에는 쓸 수 없습니다.
