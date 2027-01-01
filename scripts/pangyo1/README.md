# First Pangyo Techno Valley

판교테크노밸리 (Sampyeong-dong), built the way `scripts/pangyo2` was: twelve areas, each one GLB of 2 draws with a standard and a detailed version, each its own pull request. The merge train allows up to 2 extra draws, 0.1 ms and 2 MB per PR. The mobile scene check measures triangles separately.

| Area | Buildings |
|---|---|
| `northwest` | SK campus A and B, Soulbrain, DHK, I&C, Wonik, C's Tower |
| `west` | PharmaResearch (mapped as CrucialTec), Iconix, Ubiquoss, Top Engineering, Bridge Tower, Samsung Heavy Industries, Silicon Park |
| `innovalley` | Pangyo Inno Valley A to C, E and F, Woorim W-City, Mando Global R&D Center (Pangyo-ro 255beon-gil 21), POSCO DX (mapped as POSCO ICT) |
| `campus` | Global R&D Center, Institut Pasteur Korea, Startup Campus, Korea Bio Park, Atec |
| `seven` | Digital centre A and B, SK Planet, NS Home Shopping, Seven Venture Valley 1 (lot 625) |
| `southwest` | Seven Venture Valley 2 (lot 633: Midas IT, Elentec, Innowireless), NS annex, lot 631 A to C, GB1 Tower, Neowiz, Gyeonggi creative economy centre |
| `uspace` | Uspace 1 A and B, the five offices of lot 671, Twosun World, Medipost and the office beside it |
| `square` | H Square N and S, Samhwan Hipex A and B |
| `eastrow` | W Square, IDIS, Wemade, Dasan, Hancom, DTC |
| `avenue-south` | South side of Pangyo-ro: Hankook & Company Technoplex (Pangyo-ro 286), M Tower, Mirae Asset, Yura, SK Chemicals, Eco Hub (Pangyo-ro 332), KTNET (Pangyo-ro 338) |
| `avenue-north` | North side of Pangyo-ro: Samyang Discovery Center (Pangyo-ro 295), Hanwha Future Technology Institute, D-Terrace, Venture Forum, Areum Broadcasting, Seongnam Pangyo Happy House (not on the map, placed by eye after an aerial picture) |
| `avenue-hill` | East end of Pangyo-ro: Cha Bio Complex, Hanwha R&D, LIG, Smilegate Campus (Pangyo-ro 344). Split off because an area may be at most 600 m wide |

Already modelled and left alone: Nexon, NHN, AhnLab, Solidspace and the gate shaped R&D center (`scripts/pangyo-towers`), Uspace 2, the fire station, the parks. Streets, trees and shop signs come from the game. Not built yet: the arched footbridge over Pangyoyeok-ro between H Square and Hipex, which an aerial picture shows.

## Work on one area

```sh
npm ci && npm run shaders
npx vite --port 5199 --host 127.0.0.1 &
node scripts/pangyo1/build.mjs square           # area file -> GLB, out/<id>.json, then the shared catalogue
node scripts/pangyo1/look.mjs OUT square        # pictures in the running game (VIEWS=file.json for your own views)
node tests/pangyo1.mjs
```

- One area file, `areas/<area>.mjs`, with one file a building in `areas/<area>/`. The id of an area is `pangyo1-<area>`, ids of its buildings are `pangyo1-<building>`. `areas/square.mjs` is the pattern.
- Commit only your own files: `areas/<area>.mjs`, `areas/<area>/`, `out/pangyo1-<area>.json`, `public/models/heroes/pangyo1-<area>.glb`, `contributions/assets/pangyo1-<area>.json`. `build.mjs` also rewrites `world-static.json`, `landmarks-meta.json`, `landmark-tree-clear.json` and `en.json`, which you need to look at the game. Do not commit those: they are rebuilt once an area is merged.
- `scripts/lib/district` is shared with Pangyo 2: `site.mjs` places things in world metres and metres above sea level, `facades.mjs` holds walls (`lattice`, `louvres`, `finned`, `shopfront`), decks, stairs, columns, planters and roof parts, `offices.mjs` a whole office tower (`office` with the skins `ribbons`, `uprights`, `punched`) and roofs. A wall that only you need goes in your own folder. Changes to the shared files go through the lead thread and must leave Pangyo 2 as it is, byte for byte.
- `lot` is the outline kept free of the plain map block, parked cars and street furniture. Give every mapped block you replace a lot that covers it, its low annexes included. A lot must not reach over a street.
- Limits an area: 12,000 triangles standard, 20,000 detailed, 2 MB, 2 draws. Spend them on what the street sees. An area that cannot fit is split into two area files with ids of their own.
- Sources that helped: the architects' own pages (junglim.com, m.haeahn.com), listings with a photograph and the building register (officefind.co.kr), and for roofs the public Esri World Imagery tiles, where the roof of a 45 m block leans about 5 m east and 10 m south of its outline.
- Photographs are looked at, never stored or used as textures. No logos, no tenant signs, no brand names on walls. Say in `notes` and in the building's file what follows a photograph or a record and what is an estimate.
- Text shown in the game needs Korean and English: `name` and `title` of each building do that.

## Ground

`ground.json` is the ground of the game, read out of the running game. This folder does not reshape the terrain. The elevation tiles are older than the district and kept the hill that was cut away for it: Pangyo-ro climbed to 72 m at the crossing with Pangyoyeok-ro. `scripts/pangyo-towers/fit-north.py` levels x 11000 to 12150, z 17680 to 18330 after the Copernicus GLO-30 model of 2011 to 2015 (about 3 m either way, an estimate). The offices on the north side of Pangyo-ro still stand against a real slope: walls and collision reach below the lowest ground (`groundSpan`).

## What is known

`outlines.json` is written by `outlines.py`: outlines, names, heights and storeys as mapped (OpenStreetMap contributors, ODbL, by way of Overture Maps). Names may be out of date; the table of areas above has the corrected ones. The last column holds wall notes made earlier from photographs. Everything it does not mention still has to be looked up.

| Area | At x, z | Mapped name | m2 | Height m / storeys | Seen in a photograph (data/pangyo-lots.json) |
|---|---|---|---|---|---|
| `northwest` | 10612, 17820 | SKC&C판교캠퍼스A동 | 6317 | 24.0 / 6 |  |
| `northwest` | 10754, 17821 | SKC&C판교캠퍼스B동 | 1277 | 36.0 / 9 |  |
| `northwest` | 10788, 17850 | 솔브레인 | 1382 | 41.0 / 9 |  |
| `northwest` | 10816, 17871 | DHK솔루션빌딩 | 950 | 42.0 / 9 |  |
| `northwest` | 10860, 17893 | 아이앤씨테크놀로지 | 917 | 42.0 / 9 |  |
| `northwest` | 10889, 17925 | 원익로보틱스 | 927 | 42.0 / 9 |  |
| `northwest` | 10561, 17896 | 씨즈타워 | 2382 | 32.0 / 8 |  |
| `west` | 10540, 17962 | CrucialTec | 1063 | 40.0 / 10 |  |
| `west` | 10564, 18005 | ICONIX판교사옥 | 757 | 43.0 / 10 |  |
| `west` | 10597, 18041 | 유비쿼스 | 1310 | 32.0 / 8 |  |
| `west` | 10631, 18066 | 탑엔지니어링 | 1168 | 43.0 / 10 |  |
| `west` | 10698, 18138 | 브릿지타워오피스텔 | 1826 | 32.0 / 8 |  |
| `west` | 10701, 18135 |  | 3945 | 20.0 / 5 |  |
| `west` | 10671, 17980 | 삼성중공업판교R&D센터 | 4349 | ? / 8 |  |
| `west` | 10718, 17907 |  | 4488 | 42.0 / 9 |  |
| `innovalley` | 10773, 18134 |  | 1032 | 44.0 / 10 |  |
| `innovalley` | 10800, 18135 |  | 230 | 40.0 / 10 |  |
| `innovalley` | 10832, 18112 | 판교이노밸리 클러스터 | 1949 | 45.0 / 10 |  |
| `innovalley` | 10876, 18103 |  | 536 | 20.0 / 5 |  |
| `innovalley` | 10913, 18082 |  | 1996 | 45.0 / 10 |  |
| `innovalley` | 10984, 17990 | 판교이노밸리클러스터 E동 | 1909 | 44.0 / 10 | blue glass in a white frame |
| `innovalley` | 10934, 17955 | 판교이노밸리클러스터 F동 | 1063 | 43.0 / 9 | blue glass in a white frame |
| `innovalley` | 10960, 17960 |  | 261 | 4.0 / 1 |  |
| `innovalley` | 10825, 17961 |  | 2170 | 44.0 / 9 |  |
| `innovalley` | 10801, 17995 |  | 2146 | 44.0 / 9 |  |
| `innovalley` | 10813, 17979 |  | 603 | 12.0 / 3 |  |
| `innovalley` | 10740, 18057 | 우림WCITY | 1727 | 32.0 / 8 |  |
| `innovalley` | 10739, 18062 |  | 2453 | 8.0 / 2 |  |
| `innovalley` | 10752, 18041 |  | 828 | 16.0 / 4 |  |
| `innovalley` | 10771, 18030 | 우림WCITY | 2224 | 45.0 / 9 |  |
| `innovalley` | 11032, 18055 | 포스코ICT | 2896 | 48.0 / 10 |  |
| `innovalley` | 11034, 18023 |  | 722 | 4.0 / 1 |  |
| `campus` | 10928, 17737 | 판교테크노밸리글로벌R&D센터 | 3641 | 28.0 / 7 |  |
| `campus` | 10941, 17734 |  | 564 | 24.0 / 6 |  |
| `campus` | 10888, 17743 |  | 452 | 8.0 / 2 |  |
| `campus` | 10953, 17785 |  | 310 | 24.0 / 6 |  |
| `campus` | 10988, 17796 |  | 1702 | 28.0 / 7 |  |
| `campus` | 11059, 17720 |  | 1830 | ? / ? |  |
| `campus` | 11070, 17752 |  | 623 | ? / ? |  |
| `campus` | 11045, 17829 |  | 1303 | ? / ? | traced outline.  |
| `campus` | 11069, 17852 |  | 264 | ? / ? | traced outline.  |
| `campus` | 11287, 17928 | IoT혁신센터 | 4125 | 32.0 / 8 |  |
| `campus` | 11301, 17964 |  | 1702 | 12.0 / 3 |  |
| `campus` | 11352, 17995 | 스타트업캠퍼스 | 1684 | 20.0 / 5 |  |
| `campus` | 11408, 18009 | 어린이집 | 278 | 8.0 / 2 |  |
| `campus` | 11183, 17967 |  | 1463 | 44.0 / 9 |  |
| `campus` | 11220, 17982 |  | 216 | 8.0 / 2 |  |
| `campus` | 11224, 18008 |  | 1649 | 44.0 / 9 |  |
| `campus` | 11244, 18074 |  | 1451 | 44.0 / 9 |  |
| `campus` | 11303, 18080 | (주)에이텍시스템 | 1016 | 45.0 / 10 | warm grey panels, separate tall windows |
| `seven` | 10801, 18229 | A동 | 2366 | 51.0 / 10 |  |
| `seven` | 10790, 18214 |  | 278 | 8.0 / 2 |  |
| `seven` | 10823, 18198 |  | 167 | 28.0 / 7 |  |
| `seven` | 10906, 18189 | B동 | 3919 | 51.0 / 10 |  |
| `seven` | 11054, 18169 | SK플래닛 | 3360 | 49.0 / 10 |  |
| `seven` | 11106, 18177 |  | 278 | 16.0 / 4 |  |
| `seven` | 10907, 18274 | NS홈쇼핑 | 1880 | 46.0 / 10 | warm grey panels, shallow grid |
| `seven` | 10884, 18259 |  | 161 | 16.0 / 4 |  |
| `seven` | 10842, 18287 | 공간정보기술(주) | 941 | 46.0 / 10 |  |
| `seven` | 10883, 18310 |  | 2169 | 8.0 / 2 |  |
| `seven` | 10860, 18340 | 판교7벤처밸리2(아프리카TV) | 1259 | 46.0 / 10 |  |
| `seven` | 10915, 18336 | 판교7벤처밸리2(CS건물) | 880 | 46.0 / 10 |  |
| `seven` | 10864, 18357 |  | 255 | 12.0 / 3 |  |
| `seven` | 10915, 18357 |  | 179 | 12.0 / 3 |  |
| `southwest` | 10878, 18410 | 마이다스아이티 | 640 | 46.0 / 10 |  |
| `southwest` | 10878, 18394 |  | 166 | 12.0 / 3 |  |
| `southwest` | 10901, 18422 |  | 981 | 4.0 / 1 |  |
| `southwest` | 10914, 18400 | 이랜텍 | 656 | 46.0 / 10 |  |
| `southwest` | 10904, 18453 | 이노와이어리스 판교사옥 | 1267 | 46.0 / 10 | silver bands, dark glass |
| `southwest` | 10950, 18419 | NSホームショッピング 別館 | 2056 | 24.0 / 6 |  |
| `southwest` | 10946, 18461 |  | 991 | ? / ? |  |
| `southwest` | 11045, 18393 | A | 868 | 28.0 / 7 |  |
| `southwest` | 11024, 18446 | B | 1521 | 32.0 / 8 |  |
| `southwest` | 11069, 18446 | C | 1142 | 42.0 / 9 |  |
| `southwest` | 11053, 18336 | GB1타워 | 2145 | 48.0 / 11 |  |
| `southwest` | 11024, 18315 |  | 212 | 12.0 / 3 |  |
| `southwest` | 11055, 18310 |  | 184 | 8.0 / 2 |  |
| `southwest` | 11023, 18350 |  | 202 | 12.0 / 3 |  |
| `southwest` | 11134, 18449 | 네오위즈판교타워 | 2984 | 57.0 / 10 | even grid of grey frames, deep windows |
| `southwest` | 11192, 18438 | 경기창조경제혁신센터 | 1766 | 57.0 / 11 | blue glass slab |
| `uspace` | 11366, 18425 | 유스페이스1 A동 | 4620 | 53.0 / 12 |  |
| `uspace` | 11384, 18411 |  | 558 | 8.0 / 2 |  |
| `uspace` | 11388, 18426 |  | 281 | 12.0 / 3 |  |
| `uspace` | 11422, 18457 |  | 185 | 40.0 / 10 |  |
| `uspace` | 11329, 18360 |  | 384 | 12.0 / 3 |  |
| `uspace` | 11379, 18353 |  | 720 | 12.0 / 3 |  |
| `uspace` | 11412, 18360 | 유스페이스1 B동 | 2157 | 53.0 / 12 | silver frames and grey blue glass |
| `uspace` | 11473, 18379 |  | 653 | 40.0 / 10 |  |
| `uspace` | 11472, 18404 |  | 693 | 49.0 / 10 |  |
| `uspace` | 11476, 18431 |  | 576 | 39.0 / 9 |  |
| `uspace` | 11477, 18466 |  | 720 | 43.0 / 10 |  |
| `uspace` | 11567, 18395 | 투썬월드빌딩 | 1889 | 53.0 / 10 | deep blue glass |
| `uspace` | 11537, 18430 |  | 448 | 39.0 / 8 |  |
| `uspace` | 11559, 18455 |  | 1068 | 56.0 / 10 | pale frames round tall dark windows |
| `square` | 11527, 18249 | H 스퀘어 N동 | 4976 | 45.0 / 10 | clear blue glass box, dark lower floors |
| `square` | 11528, 18327 | H 스퀘어 S동 | 4945 | 45.0 / 10 | clear blue glass box, dark lower floors |
| `square` | 11690, 18236 | 삼환하이펙스 A동 | 3437 | 43.0 / 10 |  |
| `square` | 11719, 18262 |  | 405 | 12.0 / 3 |  |
| `square` | 11690, 18339 | 삼환하이펙스 B동 | 3515 | 43.0 / 10 | blue glass |
| `eastrow` | 11776, 18418 | 더블유스퀘어 | 2171 | 32.0 / 8 | brown screen of small openings |
| `eastrow` | 11848, 18264 | 아이디스 타워 | 1707 | 43.0 / 9 | dark blue glass |
| `eastrow` | 11850, 18318 | 위메이드타워 | 1443 | 48.0 / 10 |  |
| `eastrow` | 11850, 18366 | 다산타워 | 1480 | 48.0 / 10 |  |
| `eastrow` | 11851, 18408 | 한컴타워 | 1331 | 48.0 / 11 |  |
| `eastrow` | 11850, 18455 | DTC타워 | 1423 | 48.0 / 11 |  |
| `avenue-south` | 11295, 18169 |  | 2887 | 48.0 / 10 |  |
| `avenue-south` | 11364, 18172 |  | 1174 | 32.0 / 8 |  |
| `avenue-south` | 11366, 18171 | 판교M타워 오피스텔 | 2095 | 20.0 / 5 |  |
| `avenue-south` | 11407, 18167 | 미래에셋벤처타워 | 1501 | 46.0 / 10 | pale mirror glass |
| `avenue-south` | 11476, 18162 | 유라미래형자동차 R&D센터 | 1154 | 45.0 / 9 |  |
| `avenue-south` | 11476, 18184 |  | 315 | 20.0 / 4 |  |
| `avenue-south` | 11550, 18166 | SK 케미컬 | 3703 | 42.0 / 9 | clear blue glass, pale screen on the west part left out |
| `avenue-south` | 11685, 18165 |  | 3500 | 42.0 / 9 |  |
| `avenue-south` | 11780, 18161 |  | 1659 | 43.0 / 9 |  |
| `avenue-hill` | 11843, 18191 |  | 3528 | 39.0 / 10 |  |
| `avenue-hill` | 11865, 18194 |  | 257 | 8.0 / 2 |  |
| `avenue-north` | 11381, 18070 |  | 3001 | 40.0 / 9 |  |
| `avenue-north` | 11494, 18072 |  | 2737 | 28.0 / 7 |  |
| `avenue-north` | 11562, 18062 | 디테라스오피스텔 | 1609 | 24.0 / 6 |  |
| `avenue-north` | 11566, 18063 |  | 2753 | 16.0 / 4 |  |
| `avenue-north` | 11652, 18068 | V forum | 1179 | 32.0 / 8 | blue glass |
| `avenue-north` | 11684, 18071 |  | 773 | 28.0 / 7 |  |
| `avenue-north` | 11701, 18064 |  | 1114 | 32.0 / 8 |  |
| `avenue-hill` | 11777, 18079 |  | 1169 | ? / ? |  |
| `avenue-hill` | 11783, 18026 |  | 1365 | ? / ? |  |
| `avenue-hill` | 11799, 18052 | 차바이오컴플렉스 | 5116 | ? / ? |  |
| `avenue-hill` | 11832, 18055 |  | 1316 | ? / ? |  |
| `avenue-north` | 11523, 17978 |  | 713 | ? / ? | traced outline.  |
| `avenue-north` | 11530, 18009 |  | 396 | ? / ? | traced outline.  |
| `avenue-north` | 11563, 17984 |  | 739 | ? / ? | traced outline.  |
| `avenue-hill` | 11635, 17972 | 한화테크윈 R&D센터 | 4367 | 24.0 / 6 |  |
| `avenue-hill` | 11649, 17937 |  | 1083 | 20.0 / 5 |  |
| `avenue-hill` | 11633, 17979 |  | 248 | 8.0 / 2 |  |
| `avenue-hill` | 11763, 17928 | LIG 디펜스 & 에어로스페이스 | 6018 | ? / ? |  |
| `avenue-hill` | 11726, 17955 |  | 166 | ? / ? |  |
| `avenue-hill` | 11784, 17963 |  | 306 | ? / ? |  |
