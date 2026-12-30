# Arboretums, garden parks and public zoos outside Seoul

Lists behind `public/gardens/`. `node scripts/bake-gardens.mjs` finds free ground for every theme garden, glasshouse and enclosure on the map of the game and writes
`public/data/country/gardens.json`. All rows were read on 28 December 2026.

`gardens.csv`: 17 places. `themes`: names of theme gardens as the place or the map has them, a choice of up to thirteen. `zoos.csv`: 7 places. `animals`: species of
`public/gardens/zoo/species.js`, each named by a source. `hours` and `winterhours` in hours, `winter` the months of the winter hours, `closed` the words of
`public/gardens/calendar.js`, `fee` in won for an adult. What no source says stays empty: the board in the game then does not say it either.

## Sources (column `source`)

| Key | Page |
|---|---|
| `K` and a number | Korea Tourism Organization, tourism information service (KOGL Type 1), content of that number, read on ktriptips.com, koreatriptips.com and info.koreacharts.com |
| `yeogiyu` and a number | travel guide 여기유, place of that number, which quotes the Korea Tourism Organization and the places themselves |
| `daegu.go.kr` | Daegu Metropolitan City: guide of the arboretum, facilities of Dalseong Park |
| `aksE` | Encyclopedia of Korean Culture |
| `sisul.or.kr` | winter rules of the children's zoo of Seoul, for the temperatures in `species.js` |
| others | newspapers and guides by name with the number of the article: imaeil.com, knnews.co.kr, news-wa.com, bizhankook.com, jjan.kr, newsis.com, heraldk.com, metroseoul.co.kr, dailyvet.co.kr, mt.co.kr, seoul.co.kr, insight.co.kr, ytn.co.kr, and nate.com, foxcg.com, tali.kr, yanolja.com, mytripkorea.com, mom-mom.net, gusle.kr |

## Positions

`osm.json` (`node scripts/fetch-garden-maps.mjs`, release in the file): what OpenStreetMap (ODbL), through the vector tiles of OpenFreeMap that the game itself draws,
knows within 460 m of each place. Places are at their name or outline there. Midongsan and Solhyang have no name in the tiles: they are where the local lists of the game have
them (`public/data/connection-local/chungbuk.json` and the bus stop 강릉솔향수목원).

26 theme gardens stand where the map names them (Korea National Arboretum, Jeonju and Halla, as near as paths and buildings allow). The enclosures of Daejeon, Jeonju, Cheongju, Jinyangho and
the tiger forest are inside the mapped outline of the zoo. All other spots are estimates. The tiles give neither widths of paths nor outlines of car parks: usual widths by class and 42 m
round the mark of a car park are kept free. The bake writes a clearing for every bed, glasshouse and enclosure into `public/data/landmark-tree-clear.json`, because the woods and
parks that the live map plants are not known to it.

## Doubts

- Suncheon: sources differ about the hours (08:30 to 18:00 in winter here; a ticket shop says 09:00 to 20:00 all year). The closing day, the last Monday, is the same.
- Admission of Mulhyanggi, Cheollipo, Baekdudaegan, Hwanghaksan and the zoos of Daejeon and Jinju: not found, or sources differ. Hours of the zoos of Daejeon and of Dalseong Park: only those
  of the park itself were found.
- Species of Daejeon from two guides, of Jeonju from the Korea Tourism Organization; animals die and move, so a kind may be gone.

## Left out

Taehwagang National Garden in Ulsan (its beds and bamboo are drawn by `public/props/gardens.js`), private gardens, Everland and the indoor zoos (drawn elsewhere or private), the great glasshouses
(they are models of their own), and animals the game has no shape for: apes, monkeys, seals, otters, hippopotamus and birds other than the ostrich.

## Estimated

Every spot that the map does not name. One bed of 13 by 9 m stands for a whole theme garden. The kinds of plant follow from the name of the garden unless `themes.js` names a source. Sizes,
numbers of plants, animals and gardeners, plans of the enclosures, and the flowering days except those tested in `tests/gardens-bloom.mjs`.
