# Myeonmok-dong west

Key `myeonmokwest`, x 8200 to 9100, z -3150 to -2150. Made on 2027-01-01 after the road view of Kakao Map (mostly June 2026, some of 2023 to 2025). The pictures were only looked at. None is stored here.

| File | Content |
|---|---|
| `walls.json` | 1,286 buildings: colour, material and window pattern as seen. Roof, accent and bay width are estimates everywhere |
| `fronts.json` | 1,253 shop walls: 806 looked at in the road view (the plain or hidden ones keep the front of the game), 447 drafted from the name of the shop (note `estimate`). Shades and the limits between bays are estimates everywhere. 7 keepers stand before open shops |
| `boards.json` | 1,150 sign boards: shades of the board and of its letters. The words are those of the map |
| `heights.json` | 48 buildings whose number of storeys differs in the road view |
| `views.json` | places for `look.mjs` |

The map has a point called Dongbu Market (동부시장) at Mangu-ro. In June 2026 flats, tyre and tile shops stand there, so the arch the game drew by itself is gone.

## Missing

- Buildings no camera shows freely keep their ordinary walls.
- Blue walls and blue glass are drawn greyer than they are, since the shader gives strong blue its own cladding. The blue seen is kept as `accent`.
- Flats over a shopping block are one box in the map: the setback of the towers is missing.
- Some lots are empty in the map where low shops stand.
- Goods before the shops of the block-paved shopping street at x 8830, z -2640 to -2550 are not laid out one by one.
- Not checked on a real phone or in the PC client. Frame time was not measured.
