# Junghwa station, Taereung Market and the east bank of Jungnangcheon

Key `junghwa`, x 8200 to 9100, z -4250 to -3150. Made on 2027-01-01 after the road view of Kakao Map (mostly June 2026, some of 2023 to 2025). The pictures were only looked at. None is stored here.

| File | Content |
|---|---|
| `walls.json` | 1,738 buildings: colour, material and window pattern as seen. Roof, accent and bay width are estimates everywhere |
| `fronts.json` | 1,082 shop walls: 616 looked at in the road view (the plain or hidden ones keep the front of the game), 466 drafted from the name of the shop (note `estimate`). Shades and the limits between bays are estimates everywhere. 11 keepers stand before open shops |
| `boards.json` | 862 sign boards: shades of the board and of its letters. The words are those of the map |
| `heights.json` | 94 buildings whose number of storeys differs in the road view |
| `views.json` | places for `look.mjs` |

The market itself is `public/markets/taereung.js`: 71 steel booths, read one by one. The estate east of the station (Riversen SK View Lotte Castle, in use since November 2025) is in `scripts/lib/seoul-new-estates.json`, the pit of the public car park in `data/seoul-sites/sites.json`.

## Missing

- Buildings no camera shows freely keep their ordinary walls.
- The booths show their backs to the cameras. Goods, hours and merchants on the side of the shops are estimates from the words on the bands.
- Places and heights of the eight towers are read off aerial pictures and floor numbers, not surveyed.
- Blue walls and blue glass are drawn greyer than they are, since the shader gives strong blue its own cladding. The blue seen is kept as `accent`.
- Curved and slanted walls, coloured lanes and the trees of the real streets differ.
- Not checked on a real phone or in the PC client. Frame time was not measured.
