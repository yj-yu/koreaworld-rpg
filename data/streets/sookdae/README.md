# Sookmyung Women's University Station and Namyeong-dong

Made after Kakao road view, looked at on 2026-12-30. Nearly all pictures are of July 2026. Nothing of them is stored here.

| File | Content |
|---|---|
| `walls.json` | 1115 buildings: colour, cladding and window pattern of the street side |
| `heights.json` | 341 raised buildings. Storeys were counted in the pictures, 3.3 m each plus 0.8 m, so a top can be off by about 1.5 m. All are estimates |
| `fronts.json` | 798 shop walls: 723 after the road view, 75 drafted from the name or trade of the shop (`estimate`) |
| `views.json` | views for `scripts/snu-station/look.mjs` |

Estimated also where the road view was used: exact shades, the limits of the bays, roofs, and what stands behind trees or parked cars. Blue walls are drawn greyer than they are, since the shader gives strong blue its own cladding.

Missing:
- Plots behind hoardings and the retaining walls of the railway keep the look of the map.
- Buildings inside the blocks that no camera shows keep their ordinary walls.
- Pitched roofs, outside stairs and paving of the lanes.
- Not checked on a real phone or in the PC client.
