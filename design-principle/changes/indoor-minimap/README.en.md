# Indoor map

[한국어](README.md)

The minimap used to vanish inside a station or a shop. It now shows the floor plan of the place you are in. At home it shows the plan of the home instead of the streets outside.

![Before and after in a shop, a concourse and on a platform, with phone screens at the bottom](in-game.jpg)

| Place | On the map |
| --- | --- |
| Metro and railway stations | Current level (entrance, concourse, stairs, platform, transfer passage), walls, numbered exits, fare gates, stairs, lift, transfers and the train at the platform |
| Shops | Walls, door, furniture and checkout |
| Home | Room walls, front door and furniture |
| On a moving train | Street map with the line you are riding |

Walls, stairs and furniture come from the values the game already uses for walking and collision. There is no separate drawing, so the map follows any change to a station or a shop. Parts of the station layouts and shop interiors are estimates, so this is not a guide to the real buildings. Shop interiors are built without regard to the street bearing and carry no north mark.

Capture: a cafe and a home in Bongcheon-dong and Seoul Station Line 1. PC 1280 × 720, phone 390 × 844. The comparison images (`*-before.png`, `*-after.png`, `*-diff.png`) hide the 3D view, clock, notices and the station message that changes every second. Before is `main` b593849a.
