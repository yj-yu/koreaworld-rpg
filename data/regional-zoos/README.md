# Zoos outside Seoul

`zoos.json` holds five zoos: Jeonju Zoo, Uchi Zoo (Gwangju), Dalseong Park (Daegu), Jinyangho Zoo (Jinju) and the Tiger Forest of the Baekdudaegan National
Arboretum (Bonghwa). `node scripts/bake-regional-zoos.mjs` turns it into `public/data/country/zoos.json`.

| Fact | Source |
| --- | --- |
| Outlines of pens, their names, paths beside them | OpenStreetMap, ODbL, read on 28 December 2026; `osm` is the way or node |
| Hours of Jeonju, Uchi and Jinyangho | Korean tourism data as shown by ktriptips.com and info.koreacharts.com |
| Closed day of Jinyangho | ktriptips.com, 22 September 2025: Tuesday. Older pages say Monday |
| Species of Dalseong Park | daegu.go.kr, page of the park |
| Species of Jinyangho | mom-mom.net, page of the zoo |
| Elephants, giraffes, camels and bison of Uchi | Herald Economy, 26 March 2026 |
| Tiger Forest: six tigers, 3.8 ha, a large and a small run, closed on Mondays | Seoul Shinmun, 22 June 2026 |

## Estimated

- How many animals a pen shows, and which of them where a pen has no species on the map or a zoo has changed since.
- The kind of every enclosure, its height, and everything inside: houses, pools, frames, racks, logs. No plan or photograph was traced.
- Jinyangho: only points are mapped, so the pens are round and of an estimated size. The Tiger Forest: only the outline of the whole forest is mapped; the two
  runs inside it are estimated.
- When animals of Dalseong Park are out (9 to 18), that they come out half an hour before opening, and that elephants and giraffes stay in between 15 and 11 in
  winter.

## Left out

- Pens whose animals the game has no shape for have a board and no animal: seals, otters, rabbits, wallabies, peafowl.
- Houses of the map inside a pen stay as they are. Snake, crocodile and lion houses are such houses and get no fence.
- O-World in Daejeon, Alpaca World in Hongcheon, the zoos of Cheongju and Ulsan: their pens were not read or are not mapped.
