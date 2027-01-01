# Gangseo-gu Office and Deungchon (`gangseogu`)

Box x -11600 to -9500, z 1050 to 2350: 공항대로, 화곡로, 등촌로, 목동중앙북로, 까치산로 and the lanes between them.

- Seen: road view of Kakao Map, mostly summer 2026 (each row gives its month), looked at 2026-12-30 by eye. No picture is stored.
- `walls.json`: 3,343 buildings with wall colour, material and window pattern. 1,243 of them use a common shade or one judged by eye, marked `estimated: wall`.
- `heights.json`: 49 buildings, tops read in the pictures within about 3 m, all marked `est`.
- `fronts.json`: 2,209 shop walls, 1,518 after the road view (546 of these are plain or hidden and keep the game's own front). The other 709 are drafted from the shop's name and marked `estimate`.
- `views.json`: ten places to compare with `scripts/snu-station/look.mjs`.

Missing: 1,076 of the 4,424 buildings in the box have no wall here, 743 of them because no camera shows them. Trees hide several apartment blocks. Outside stairs, balconies as shapes and paving are not made.

Hillstate Deungchon Station (Deungchon 1, moved into from October 2026) stands in tiles -21_3, -21_4 and -22_3. Its low blocks, the shop row under block 102 (two shop walls, no tenant seen yet) and the new public building beside it have rows here. Towers, ground and the stone and glass on the walls: `scripts/deungchon-estate/`, `public/nature/deungchon-walls.js`.
