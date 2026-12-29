# Open grounds outside Seoul / 서울 밖 야외 시설

Pitches, running tracks, playgrounds, golf courses, walls and fences, building sites, allotments and nurseries, quarries and landfills, masts, driving schools, dog parks and small standing things outside 13 km round Seoul City Hall and south of the border, from [Overture Maps](https://overturemaps.org) release 2026-12-16.0 (OpenStreetMap contributors, ODbL 1.0).
서울시청 13 km 밖, 휴전선 남쪽의 경기장, 달리기 트랙, 놀이터, 골프장, 담장과 울타리입니다. 출처는 Overture Maps 2026-12-16.0 (OpenStreetMap 기여자, ODbL 1.0)입니다.

| File | Rows | Read by |
|---|---:|---|
| `pitches.json.gz`, `tracks.json.gz` | 19,920 + 1,369 | `scripts/bake-grounds-pitches.mjs` |
| `playgrounds.json.gz` | 8,545 | `scripts/bake-grounds-playgrounds.mjs` |
| `golf.json.gz` | 8,220 | `scripts/bake-grounds-golf.mjs`, `scripts/paint-golf-ground.mjs` |
| `barriers.json.gz`, `barrier-areas.json` | 18,178 | `scripts/bake-grounds-barriers.mjs` |
| `construction.json.gz` | 2,578 | `scripts/bake-grounds-construction.mjs`, `scripts/paint-construction-ground.mjs` |
| `plots.json.gz` | 5,020 | `scripts/bake-grounds-plots.mjs` |
| `pits.json.gz` | 573 | `scripts/bake-grounds-pits.mjs` |
| `yards.json.gz` | 125 | `scripts/bake-grounds-training.mjs` |
| `factories.json.gz` | 9,921 | `scripts/bake-grounds-factories.mjs` |
| `masts.json.gz` | 3,933 | `scripts/bake-grounds-masts.mjs` |
| `standing.json.gz`, `standing-ways.json.gz` | 20,049 | `scripts/bake-grounds-standing.mjs` |
| `piers.json.gz`, `marinas.json.gz`, `shore.json.gz` (ground and sea round them) | 2,646 + 24 | `scripts/bake-grounds-shore.mjs` |
| `parks.json.gz`, `courses.json.gz`, `coasters.json.gz`, `ride-pools.json.gz`, `rides-places.json` (what each park is), `ride-profiles.json` (heights of the coasters), `rides-relief.json.gz` | 219 + 48 + 32 | `scripts/bake-grounds-rides.mjs`, `scripts/paint-rides-ground.mjs` |
| `points.json.gz`, `points-ways.json.gz` (ways beside them) | 37,504 | `scripts/bake-grounds-points.mjs` |
| `campuses.json.gz` | 13,092 | `scripts/bake-grounds-campuses.mjs` |
| `dams.json.gz`, `dam-waters.json.gz`, `dam-relief.json.gz` | 678 dams, the waters beside 634 of them, heights round 633 | `scripts/bake-grounds-dams.mjs` |
| `orchards.json.gz` | 4,830 orchards, 4,094 meadows (and one place for animals, not used) | `scripts/bake-grounds-orchards.mjs`, `scripts/paint-orchards-ground.mjs` |
| `farms.json.gz` (greenhouse parks, farmyards, fish farms), `farms-relief.json.gz` (heights) | 4,265 | `scripts/bake-grounds-farms.mjs`, `scripts/paint-farms-ground.mjs` |
| `relief.json.gz` | heights under quarries, landfills and driving schools | `scripts/bake-grounds-pits.mjs`, `scripts/bake-grounds-training.mjs` |

## Rebuild / 다시 만들기

1. `python3 scripts/fetch-overture-grounds.py` and `python3 scripts/fetch-overture-barrier-areas.py` read the release from its public bucket. `scripts/fetch-overture-standing-ways.py` adds the ways beside standing things, `node scripts/fetch-grounds-relief.mjs` the heights, `node scripts/fetch-grounds-shore.mjs` those of the shore, `scripts/fetch-overture-points-ways.py` the ways beside points, from the public Terrarium tiles that the game uses too.
   `node scripts/fetch-farms-relief.mjs` adds the heights of the farms.
   For the dams `python3 scripts/fetch-dam-waters.py` adds lakes, shores and names, then `node scripts/fetch-dam-relief.mjs` the heights.
2. Bake pitches, playgrounds and golf, in any order, then barriers: they stay off pitches and playgrounds that have a fence. After them building sites, plots, pits, training grounds and masts, then standing things, shore, dams, rides, points, orchards, farms, factories and campuses last. / 경기장, 놀이터, 골프장을 먼저, 그다음 담장, 이어서 공사장, 텃밭, 채석장, 교습장, 탑, 서 있는 시설, 방파제와 부두, 댐, 놀이공원, 벤치와 안내판, 마지막에 과수원과 풀밭을 만듭니다.
3. `node scripts/paint-golf-ground.mjs`, then `node scripts/paint-pitch-ground.mjs`, `node scripts/paint-construction-ground.mjs` and `node scripts/paint-rides-ground.mjs`, write fairways, rough, the ground under pitches and playgrounds and the bare earth of building sites into `public/korea/sg_*.bin`, so that no tree of the woods stands there. Run them again after `scripts/build-korea-school-grounds.py`, which writes the same files. / 학교 운동장 자료를 다시 만든 뒤에는 이 네 명령도 다시 실행합니다.
   After all of them `node scripts/paint-orchards-ground.mjs` writes grass under orchards and meadows. That ground is no farmland any more, so the farms, paddies and groves that the game only guesses give way. / 마지막으로 이 명령이 과수원과 풀밭 아래를 풀로 바꿉니다. 게임이 추정해 놓던 논밭과 과수원은 그 자리에서 물러납니다. `node scripts/paint-farms-ground.mjs` then writes the bare earth of the farms. / 이어서 농가 마당의 맨땅을 칠합니다.

Every bake has `--check`, which only compares with what is written. / 모든 명령은 `--check`로 저장된 파일과 비교만 할 수 있습니다.

## Measured and estimated / 실측과 추정

- Measured: position, outline, and kind, surface, height or number of a hole where the map has them. / 실측: 위치, 윤곽, 지도에 적힌 종류, 바닥, 높이, 홀 번호.
- Estimated: the sport of pitches without one in the map (flag in the row), colours, floodlights, fences round pitches and playgrounds, the play equipment, pins, tee markers and distance stakes, the kind of most walls (72 %, flag in the row) and nearly all heights and gates. At the farms all but the outlines: kinds and rows of greenhouses, crops, sheds, stores, machines, banks and wheels of ponds. / 추정: 지도에 없는 종목(표시 있음), 색, 조명탑, 경기장과 놀이터 울타리, 놀이 기구, 깃발과 티 표시, 거리 말뚝, 담장 종류의 72%(표시 있음), 거의 모든 높이와 출입구. 농장은 윤곽만 실측이고 온실 종류와 줄, 작물, 축사, 창고, 농기계, 못의 둑과 수차는 모두 추정입니다.
- Orchards and meadows: the outlines are measured, and the trees where the map names them (23 orchards). For 98 % of the patches of trees the fruit is estimated from what the county is known for (flag in the row, sources in `scripts/lib/grounds/orchards/kinds.mjs`); so are every tree, hut and machine, the days of the year that `public/grounds/orchards/calendar.js` does not name a source for, and which meadows are cut or grazed. Tea stays with the dry fields of the game. / 과수원과 풀밭: 윤곽과 지도에 적힌 나무만 실측이고, 나무 묶음의 98%는 시군 주산 작물로 과일을 추정했습니다(표시 있음). 나무 한 그루 한 그루, 창고와 기계, 출처를 적지 않은 날짜도 추정입니다.
- Estimated: everything in the yards of factories, and what is made there for all but some 630 of them. / 추정: 공장 마당에 놓인 모든 것, 약 630곳을 뺀 나머지의 업종.
