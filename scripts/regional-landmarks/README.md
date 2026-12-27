# 실제 건물 모형 / Models of real buildings

[한국어](#한국어) | [English](#english)

## 한국어

공용 모형(`shared-kr-*`)을 돌려 쓰던 자리를 그 건물의 모형으로 바꾸는 순서입니다. 장소 id는 그대로 둡니다.

1. `node scripts/regional-landmarks/survey.mjs 위도 경도 [반경] [ry]`로 지도에 있는 건물 외곽선, 방향, 도로, 지반을 봅니다. 외곽선이 없으면 공개 자료의 크기를 쓰고 추정이라고 적습니다.
2. `scripts/lib/modern-kit.mjs`(창, 커튼월, 돔, 철골, 한글 글자)와 `scripts/lib/heritage-park-kit.mjs`(한옥 지붕, 담, 석등)로 만듭니다. 정면은 +z, 바닥은 y 0, 벽과 기단은 땅 아래까지 내립니다.
3. `finishSite`가 크기, 지반, 도로, 겹치는 건물을 검사하고 GLB, 기여 명세, `bespoke/<묶음>.json`을 씁니다.
4. `node scripts/regional-landmarks/preview.mjs <id> [--night]`로 여섯 방향을 봅니다. 빨간 선은 지도 외곽, 파란 선은 충돌 범위입니다.
5. `node scripts/regional-landmarks/floors/add-floors.mjs [--write] <id>`로 사람이 빠지는 바닥을 찾아 채웁니다. 포장 마당, 단, 데크처럼 부드러운 지형보다 높은데 게임이 모르는 평평한 면을 모델에서 찾습니다.
6. `node scripts/regional-landmarks/register-bespoke.mjs`로 공용 표에 넣고 `node tests/bespoke-landmarks.mjs`로 확인합니다. 병합하다 공용 표가 부딪히면 main 쪽을 고른 뒤 등록을 다시 돌립니다.


## English

How to replace a shared archetype (`shared-kr-*`) with a model of the actual building. The place keeps its id.

1. `node scripts/regional-landmarks/survey.mjs lat lon [radius] [ry]` prints the mapped outlines, headings, roads and ground. Without an outline use published dimensions and say that they are estimates.
2. Build with `scripts/lib/modern-kit.mjs` (windows, curtain walls, domes, steel, Korean lettering) and `scripts/lib/heritage-park-kit.mjs` (hanok roofs, walls, lanterns). The front faces +z, the ground is y 0, and walls and bases continue below it.
3. `finishSite` checks size, ground, roads and overlapping buildings, then writes the GLB, its manifest and `bespoke/<id>.json`.
4. `node scripts/regional-landmarks/preview.mjs <id> [--night]` renders six views. Red lines are mapped outlines, blue lines are collision.
5. `node scripts/regional-landmarks/floors/add-floors.mjs [--write] <id>` finds floors people would sink through and adds them: paved yards, terraces and decks in the model that lie above the smooth terrain and that the game does not know.
6. `node scripts/regional-landmarks/register-bespoke.mjs` updates the shared tables and `node tests/bespoke-landmarks.mjs` checks them. If the tables conflict in a merge take main's version and register again.

