# Bukchon, Samcheong-dong and Anguk Station

Box x 100 to 1000, z -2150 to -1255. How the files work: `scripts/streets/README.md`. The hanok themselves are models of their own: `scripts/bukchon/README.md`.

## Looked at

By eye in the road view of Kakao Map, 2026-12-30. No picture is stored. Most pictures are from July 2026, some lanes from July 2025. Every entry names its month.

- `walls.json`: 747 of the 1,050 buildings that are not hanok models. Colour, cladding and window pattern.
- `fronts.json`: 434 shop walls after the street, 276 drafted from the shop names (`estimate`).
- `heights.json`: 29 houses the map had too low, mostly at 3.5 m. Read against the picture, right within about 1 m. Two storeys are counted as 7 m.

## Estimates

- Exact shades (dark and strong colours are softened, because the game draws them harder), roofs, accents, window spacing and the limits of bays.
- Where a sign of the map hangs on a wall that is blank or a garage in the picture (93 bays), the front got a window in the colour of that wall, so the shop can be seen into.
- Which bay a shop has when the map and the street differ. Chain shops have neutral colours.

## Missing

- 65 houses with tiled roofs are not in the hanok lists of `data/palaces/bukchon/`. They have the plaster colour here but still stand as plain boxes. Their `look` says `tiled house`.
- 303 buildings without a clear view: behind walls, trees or hanok, or in lanes the camera car did not enter.
- Buildings under scaffolding in July 2026 (1_-3/176, 0_-3/211) show what could be seen beside it, or the ordinary wall. Plots behind white hoardings on Samcheong-ro (0_-4/463, 0_-4/464) still have their old houses.
- The stone embankment and railing on the east side of Samcheong-ro, ivy on walls, and shapes such as folded or curved fronts.
- Not checked: `tests/scene-cost.mjs`, a real phone, the PC client.
