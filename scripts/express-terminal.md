# Seoul Express Bus Terminal: yards and halls

The buildings themselves are the landmark `express-bus-terminal` (scripts/blender/gen_a72_express_bus_terminal.py). This note is about
what lies behind them: the coach yards, and the two waiting halls one can walk into.

| File | What |
|---|---|
| public/places/express-terminal-plan.js | bays, destinations, lanes, the way a coach turns. No drawing, used by the tests too |
| public/places/express-terminal-yard.js | platforms, roofs, signs, parking deck, Honam concourse, simple coach |
| public/places/express-terminal-batch.js | one multi-draw for both yards and all coaches |
| public/places/express-terminal.js | coaches that come and go, people at the gates, doors |
| public/places/express-terminal-hall.js | the two halls |
| scripts/fit-express-terminal.mjs | levels the ground, removes what the map had drawn in the yards (`--write`) |
| data/express-terminal/old-blocks.json | what was removed or shortened, with keys and the ground before |

## Sources

- Bays 1 to 51 of the Gyeongbu and Yeongdong building, lanes, outlines: OpenStreetMap contributors, ODbL.
- Destinations by bay (in force from 2026-03-01): Korean Wikipedia, 서울고속버스터미널 (경부 영동선) and 센트럴시티터미널, CC BY-SA 4.0.
- Look of the Honam hall: photographs of 2009 and 2010 on Wikimedia Commons, looked at only, not stored.

## Estimates

- Ground levels (Honam 18.6 m; Gyeongbu 15.85 m, falling to 13.4 m to the east), roof and deck heights, columns, sign colours.
- Honam bays: 39 on the known edge of the concourse at an even 3.9 m, numbered from the south.
- One-way lanes and how coaches turn. Dwell times are shortened so that something happens while one watches.
- Share of bays with a coach by hour: the curve that terminal lots in src/traffic use.
- Timetable on the boards: first coach about 06:00, last 23:40; intervals known for some destinations, 60 minutes for the others.
- The inside of the Gyeongbu hall (no photograph was at hand), all shops, both ceiling heights. The Honam room is higher than the roof
  outside allows.

## Left out

Riding a coach to another city, the arrivals hall south of the Honam concourse, the third ticket office in the east arm, upper floors.
Bays whose coach would be touched by a turning neighbour stay empty (worked out from the plan when the place opens).

After changing chunk tiles or road links rerun: bake-real-shops, gen-worker-tables, build-playgrounds, build-twin-validation, build-roundabouts.
