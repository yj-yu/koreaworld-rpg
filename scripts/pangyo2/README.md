# Pangyo 2nd Techno Valley

The district is built in nine areas. Each area is one GLB of 2 draws with a standard and a detailed version, and goes into main as its own pull request: the merge train allows up to 2 extra draws, 0.1 ms and 2 MB per PR. The mobile scene check measures triangles separately.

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

Commit only your own files: `areas/<area>.mjs`, `areas/<area>/*.mjs`, `areas/<area>.grade.json`, `out/<id>.json`, `public/models/heroes/<id>.glb`, `contributions/assets/<id>.json`. `build.mjs` also rewrites `world-static.json`, `landmarks-meta.json`, `landmark-tree-clear.json`, `korea-atlas.json` and `en.json`, which you need to look at the game. Do not commit those: they are rebuilt once, from `out/*.json`, after the areas are merged. `site.mjs`, `facades.mjs`, `build.mjs` and `look.mjs` are thin: the code is in `scripts/lib/district`, shared with `scripts/pangyo1`. A change there must leave the models of both districts as they are.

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

# Pangyo 3rd Techno Valley (Geumto district)

The third valley lies in the triangle between the Yongin-Seoul Expressway, the Gyeongbu Expressway and the second one, on the same ground file. Its areas are built with the same commands and rules, with ids that start with `pangyo3-`. Checked on 2026-12-25:

| What | State | Known | Position |
|---|---|---|---|
| Lots 1-1 to 1-3 and 2, the techno valley itself | **planned**: building work from late 2027, finished 2031 | 60,000 m2 of land, 440,000 m2 of floors. Lots 1-1 to 1-3: 3 below / 10 above, lot 2: 4 below / 12 above (GH, 2026-05-28) | read from the published bird's-eye view, see below |
| A-3, 317 homes | under construction, homes ready 2027-02 | 4 towers, 2 below / 20 above | site outline on OpenStreetMap, x 9547 to 9759, z 17537 to 17687 |
| A-2, 633 rental homes | under construction, homes ready 2027-01 | towers not published | taken to be the building site at x 9450 to 9660, z 17300 to 17395 (satellite, estimate) |
| A-4, 1,150 homes | under construction, homes ready 2027-11 | 11 towers with the 766 homes for sale, 9 to 20 above | OpenStreetMap, x 9217 to 9562, z 17516 to 17886 |
| Geumto elementary school | under construction | | OpenStreetMap, x 9107 to 9276, z 17640 to 17796 |
| A-6, 203 homes | sale planned, not started | up to 10 above, address Geumto-dong 384 ([listing](https://www.apply1st.co.kr/apt/11598)) | not known, no published plan with the lot was found |
| Lot 3, an office | contract of 2025-12, 32 months | 5 below / 11 above | not known |

- `areas/p3-core.mjs` holds the techno valley: `p3/north.mjs` (lot 1-3), `p3/west.mjs` (lots 1-1 and 1-2 and the footbridges) and `p3/lot2.mjs`. `p3/parts.mjs` sets the two street grids and the deck level of 80 m that all lots share. Which block carries which lot number is an estimate.
- The homes and the school are areas of their own: `p3-a4`, `p3-school`, `p3-a3` and `p3-a2` (which uses the walls of `p3-a3/homes.mjs`). They are drawn finished. Blocks stand where the 2026 Sentinel-2 images show roofs and shadows. Storeys of single blocks, walls, courts and levels are estimates unless the table gives them.
- `scripts/patch-pangyo3-site-vehicles.mjs` takes the game's construction vehicles out of the finished lots.
- Left open: two old houses of the map near (9551, 17279) and (9485, 17285), on cleared ground between A-2 and lot 2.
- Sources: [GH and the consortium](https://www.kyeonggi.com/article/20260528580182), [bird's-eye view](https://www.etoday.co.kr/news/view/2518863), [timetable of 2026-12](http://www.the-biz.co.kr/news/articleView.html?idxno=732771), [A-3](http://www.newstation.co.kr/news/articleView.html?idxno=3949), [A-2](https://www.newsis.com/view/NISX20241129_0002977395), [A-4](https://www.kgnews.co.kr/news/article.html?no=824755), [lot 3](https://www.asiatoday.co.kr/kn/view.php?key=20251209010004771).
- The camera of the bird's-eye view was fitted to both expressways and the vanishing point of the walls. The buildings then land on the cleared ground of the 2026 Sentinel-2 images, 30 to 60 m off, and were moved onto the lots between the new roads of the official road map. Expect 20 to 30 m.
- `scripts/patch-pangyo3-roads.mjs` takes the old lane out of the lots. The new Dallaenae-ro and the road beside the expressway were in the official road map already.
