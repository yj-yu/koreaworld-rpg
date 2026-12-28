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
| `masts.json.gz` | 3,933 | `scripts/bake-grounds-masts.mjs` |
| `standing.json.gz`, `standing-ways.json.gz` | 20,049 | `scripts/bake-grounds-standing.mjs` |
| `piers.json.gz`, `marinas.json.gz`, `shore.json.gz` (ground and sea round them) | 2,646 + 24 | `scripts/bake-grounds-shore.mjs` |
| `parks.json.gz`, `courses.json.gz`, `coasters.json.gz`, `ride-pools.json.gz`, `rides-places.json` (what each park is), `ride-profiles.json` (heights of the coasters), `rides-relief.json.gz` | 219 + 48 + 32 | `scripts/bake-grounds-rides.mjs`, `scripts/paint-rides-ground.mjs` |
| `points.json.gz`, `points-ways.json.gz` (ways beside them) | 37,504 | `scripts/bake-grounds-points.mjs` |
| `dams.json.gz`, `dam-waters.json.gz`, `dam-relief.json.gz` | 678 dams, the waters beside 634 of them, heights round 633 | `scripts/bake-grounds-dams.mjs` |
| `relief.json.gz` | heights under quarries, landfills and driving schools | `scripts/bake-grounds-pits.mjs`, `scripts/bake-grounds-training.mjs` |

## Rebuild / 다시 만들기

1. `python3 scripts/fetch-overture-grounds.py` and `python3 scripts/fetch-overture-barrier-areas.py` read the release from its public bucket. `scripts/fetch-overture-standing-ways.py` adds the ways beside standing things, `node scripts/fetch-grounds-relief.mjs` the heights, `node scripts/fetch-grounds-shore.mjs` those of the shore, `scripts/fetch-overture-points-ways.py` the ways beside points, from the public Terrarium tiles that the game uses too.
   For the dams `python3 scripts/fetch-dam-waters.py` adds lakes, shores and names, then `node scripts/fetch-dam-relief.mjs` the heights.
2. Bake pitches, playgrounds and golf, in any order, then barriers: they stay off pitches and playgrounds that have a fence. After them building sites, plots, pits, training grounds and masts, then standing things, shore, dams, rides, and points last. / 경기장, 놀이터, 골프장을 먼저, 그다음 담장, 이어서 공사장, 텃밭, 채석장, 교습장, 탑, 서 있는 시설, 방파제와 부두, 댐, 놀이공원, 마지막에 벤치와 안내판을 만듭니다.
3. `node scripts/paint-golf-ground.mjs`, then `node scripts/paint-pitch-ground.mjs` `node scripts/paint-construction-ground.mjs` and `node scripts/paint-rides-ground.mjs`, write fairways, rough, the ground under pitches and playgrounds and the bare earth of building sites into `public/korea/sg_*.bin`, so that no tree of the woods stands there. Run them again after `scripts/build-korea-school-grounds.py`, which writes the same files. / 학교 운동장 자료를 다시 만든 뒤에는 이 네 명령도 다시 실행합니다.

Every bake has `--check`, which only compares with what is written. / 모든 명령은 `--check`로 저장된 파일과 비교만 할 수 있습니다.

## Measured and estimated / 실측과 추정

- Measured: position, outline, and kind, surface, height or number of a hole where the map has them. / 실측: 위치, 윤곽, 지도에 적힌 종류, 바닥, 높이, 홀 번호.
- Estimated: the sport of pitches without one in the map (flag in the row), colours, floodlights, fences round pitches and playgrounds, the play equipment, pins, tee markers and distance stakes, the kind of most walls (72 %, flag in the row) and nearly all heights and gates. / 추정: 지도에 없는 종목(표시 있음), 색, 조명탑, 경기장과 놀이터 울타리, 놀이 기구, 깃발과 티 표시, 거리 말뚝, 담장 종류의 72%(표시 있음), 거의 모든 높이와 출입구.
