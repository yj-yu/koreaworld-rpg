# Sangbong and Mangu (Mangu-ro, Bongujae-ro, Yongmasan-ro, Myeonmok-ro)

Made after Kakao road view, looked at on 2026-12-30. Most pictures are of June and July 2026, some of 2023 to 2025. Nothing of them is stored here.

| File | Content |
|---|---|
| `walls.json` | 3,906 buildings: colour, cladding and window pattern of the street side. 1,756 of them use a common shade and carry `wall` under `estimated` |
| `heights.json` | 73 raised buildings. Storeys were counted in the pictures, so a top can be off by about 1.5 m. All are estimates |
| `fronts.json` | 1,774 shop walls: 1,573 after the road view (509 of them plain or hidden, they keep the front of the game), 201 drafted from the name or trade of the shop (`estimate`) |
| `views.json` | views for `scripts/snu-station/look.mjs` |

Estimated also where the road view was used: exact shades, the limits of the bays, roofs, and what stands behind trees or parked cars.

Missing:
- Building sites behind hoardings still show the old buildings of the map.
- Buildings that no camera shows keep their ordinary walls.
- Roofs of the market lanes, outside stairs, glazed porches and paving.
- Not checked on a real phone or in the PC client.
