# Hongdae: real walls and shop fronts

| What | Where |
|---|---|
| Outer walls, storeys, windows | `data/hongdae/walls/<area>.json`, written into `public/data/building-colors.json` by `node scripts/hongdae/build.mjs` |
| Buildings the city tiles made too low, or that no longer stand | `data/hongdae/heights.json`, applied by `node scripts/hongdae/heights.mjs` |
| Shop fronts | `data/hongdae/fronts/*.json`, see [FRONTS.md](../snu-station/FRONTS.md) |
| Shop signs, one by one | `data/street-signs/hongdae/` (`station` north of z 1330, `red-road` to 1610, `sangsu` south of it), see [street-signs](../street-signs/README.md) |

Areas of the walls: `plaza` (Red Road from the station to Hongik-ro), `fashion` (R3 to R5), `club` (R5 to R7), `campus` (Hongik-ro and the east side of Wausan-ro), `wausan` (west side of Wausan-ro), `side` (Janda-ri and the lanes between), `yanghwa` (Yanghwa-ro), `alleys` (all other lanes of the box, second round). Sinchon Station and Yonsei-ro are not part of it. The fields are those of [snu-station](../snu-station/README.md).

## What is real and what is an estimate

- Each listed building was looked at in Kakao road view (pictures of June 2026, seen on 2026-12-28) and matched to its outline by the direction of view. Its main material, colour, kind of windows and number of storeys follow what stands there. The exact colour was read by eye, so `wall` stays in `estimated`. No picture is stored.
- Storeys come from OpenStreetMap where it has them and they agree with the height on the map. Otherwise they were counted, and stand in `estimated`.
- Fronts with a note that starts with `road view of June 2026` have the colour, canopy and window kind of the real building. Which of its fronts stands left or right, and pots, boards and lamps, are estimates. Fronts with the note `estimate` were chosen from the shop's name alone.
- Two buildings at 136-3 and 138 Eoulmadang-ro were behind hoardings in June 2026 and are shown that way.
- Second round (2026-12-30, list `alleys`): 1,065 more buildings in all lanes of the box x -5300 to -4400, z 850 to 2250, and fronts for every named shop wall there. Only pictures with a clear line from the camera to the wall were used (outlines of the map in between were tested): 102 buildings that turned out to be hidden behind another house, a tree or a scaffold were left out again.
- 39 low buildings were raised. The new height is an estimate from the storeys and the roofline, within about 2 m.
- Walls noted `plain wall or hidden from the street` were looked at but show no shop. They keep the front of the game.
- Not listed: buildings no picture shows freely, and building sites. They keep the general rules of the game.

## Signs (2027-01-01)

- 1,473 shop walls of the same box, 4,778 signs: wording, kind of lettering, colours, size and place, material, side signs, awnings and window letters were written down by eye from Kakao road view of June and July 2026. No picture is stored.
- Sizes and heights are good to about 0.3 m, colours are read from sunlit pictures. Emblems are a plain disc. Telephone numbers, prices and banners with names of persons are left out.
- The letter sheet of the game holds 4,096 letters and the street with its surroundings asked for 4,907. 538 of 3,940 lines of lettering, nearly all small (at most 1.1 m, mostly under 0.6 m), take the bold gothic that most signs share, so the large names keep their own lettering.
- 58 more walls could not be seen and keep the signs of the game, and so do some 310 walls no panorama shows freely.
- A shop of the list whose wall was seen without its sign gets none. 122 places had another shop than the list says: the sign there is the one that hangs.
- 76 signs that hang higher than the roof the map has there were left out. 22 houses that were clearly too low for their signs were raised, top estimated within about 2 m.
- 15 wall colours and 65 ground floors that had been guessed from the shop's name were corrected beside the same pictures.

## Traps

- A wall whose blue is clearly above its red is taken for metal cladding by the wall shader and changes colour. Use `style: glass`, or keep blue close to red.
- `windows: frames`, `columns` and `stripe` belong to new apartment towers: the shader paints two-tone columns over the wall colour. Shops and offices take `bays`, `grid`, `piers`, `punched`, `ribbon`, `panel` or `balcony`.
- After changing walls: `node scripts/recolor-hlod.mjs --area hongdae`, never without `--area`.
- `node tests/hongdae-walls.mjs` checks all of this.
