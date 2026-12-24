# Pangyo 2nd Techno Valley

The district is built in nine areas. Each area is one GLB of 2 draws with a standard and a detailed version, and goes into main as its own pull request: the merge train takes at most 2 draws, 20,000 triangles and 2 MB from one.

| Area | World metres (x east, z south) | Buildings |
|---|---|---|
| `loop` | x 10080 to 10450, z 16990 to 17290, west of the centre line of Changeop-ro | LH growth center, Gyeonggi growth center, startup housing, SW Dream Center |
| `south` | x 10200 to 10480, z 17130 to 17540 | Global Biz Center, Seongnam Global Convergence Center, the R&D buildings along Changeop-ro 57beon-gil |
| `east-hub` | x 10450 to 10900, z 16830 to 17230 for the three east areas | Business support hub |
| `east-c1` | | I-Square C1 and the footbridges. They end at C2, so merge the two close together |
| `east-c2` | | I-Square C2 and the pond court |
| `innovation` | x 9440 to 9530, z 17780 to 17900 | Innovation Lab |
| `west` | x 9500 to 10060, z 17480 to 18000 for the three west areas, west of the Gyeongbu Expressway | With Tower, Semiflex Tower, BC World Pharm and neighbours. `areas/west/parts.mjs` also serves the next two |
| `west-row` | | The office row on Geumto-ro |
| `west-park` | | The offices by the south-west park |

Left open: the two lots beside Software Dream Center, where the satellite images of 2026 show bare ground, and the Kyochon building (Geumto-ro 80beon-gil 15-3, 4 below / 11 above). No building has an interior.

## Work on one area

```sh
npx vite --port 5199 --host 127.0.0.1 &
node scripts/pangyo2/build.mjs loop          # area file -> GLB, out/<id>.json, then the shared catalogue
node scripts/pangyo2/look.mjs OUT hub isq    # pictures in the running game (VIEWS=file.json for your own views)
```

Commit only your own files: `areas/<area>.mjs`, `areas/<area>/*.mjs`, `areas/<area>.grade.json`, `out/<id>.json`, `public/models/heroes/<id>.glb`, `contributions/assets/<id>.json`. `build.mjs` also rewrites `world-static.json`, `landmarks-meta.json`, `landmark-tree-clear.json`, `korea-atlas.json` and `en.json`, which you need to look at the game. Do not commit those: they are rebuilt once, from `out/*.json`, after the areas are merged. Changes to `site.mjs`, `facades.mjs` or `build.mjs` go through the loop area.

- `areas/loop/lh-growth-center.mjs` is the pattern to follow. `site.mjs` places things in world metres and metres above sea level. `facades.mjs` holds walls (`lattice`, `louvres`, `finned`, `shopfront`), decks, stairs, columns, planters and roof parts.
- `lot` is the outline kept free of the plain map block, parked cars and street furniture. Give every mapped block you replace a lot that covers it.
- `ground(x, z)` is the ground of the game. The terrain data is older than the district, so some lots still lie on the old hill. `areas/<area>.grade.json` levels a road or a lot, south of z 17010 only. Keep changes to what a photograph or the storey count supports.
- The ground falls by up to 20 m along one building. Walls and collision reach below the lowest ground (`groundSpan`).
- Limits an area: 12,000 triangles standard, 20,000 detailed, 2 MB. Spend them on the large buildings and on what the street sees. An area that cannot fit is split into two area files with ids of their own.
- `outline(name)` or `outline([x, z])` gives the plan. `outlines.json` is mapped (OpenStreetMap contributors, ODbL). `outlines-estimated.json` was read by eye and by program from the official layout map of the district, laid over the mapped outlines (3 to 10 m off). A building on it is an estimate.
- Photographs and renderings are looked at, never stored or used as textures. No logos, no tenant signs, no brand names on walls. Say in the notes what is estimated.
- Text shown in the game needs Korean and English: `name` and `title` of each building do that.

## What is known

Storeys are below / above ground.

| Building | Address | Storeys | Floor area | Seen in |
|---|---|---|---|---|
| LH growth center | Changeop-ro 54 | 2 / 9 | 53,053 m2 | m.haeahn.com photographs, pangyo2tv.or.kr |
| Gyeonggi growth center | Changeop-ro 42 | 3 / 9 | 70,628 m2 | pangyo2tv.or.kr renderings |
| Startup housing (281 homes) | Changeop-ro 40beon-gil 6 | 3 / 10 | | pangyo2tv.or.kr, img.etoday.co.kr |
| SW Dream Center | Changeop-ro 40beon-gil 20 | unknown | | layout map only |
| Business support hub | Daewangpangyo-ro 815 | 2 / 8 | 78,802 m2 | pangyo2tv.or.kr, img.etoday.co.kr |
| I-Square C1 | Changeop-ro 18 | 6 / 10 | | cdn.a-news.kr article 12980 (site plan, elevations) |
| I-Square C2 | Changeop-ro 17 | 5 / 10 | | same |
| Global Biz Center | Changeop-ro 43 | 4 / 10 | 95,588 m2 | m.haeahn.com photographs of 2024 |
| Innovation Lab | Geumto-ro 80beon-gil 7 | 3 / 14 | 57,668 m2 | m.haeahn.com, pangyo2tv.or.kr |
| Global Convergence Center | Dallaenae-ro 46 | 3 / 8 | 36,617 m2 | m.haeahn.com project 2892 |
| Daehan New Pharm | Changeop-ro 57beon-gil | 5 / 10 | | dealsite.co.kr article 20369 (storeys) |
| With Tower | Geumto-ro | 5 / 13 | | m.haeahn.com |
| Semiflex Tower (ISC, lot E8-4) | Geumto-ro 40beon-gil 26 | 6 / 12 | | www.han-guk.co.kr |
| BC World Pharm | Geumto-dong | unknown / 12 | | cdn.medipana.com |
