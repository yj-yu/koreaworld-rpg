# Regional bike outings

Open the bike app outside Seoul and choose **자전거 나들이와 버스 정류장**.
From Gangjin, search for 거창군청, open its outing and tap a stop or landmark
to set a map pin. When a navigation target exists, the list can also sort
from that point. Search uses the original station names and ignores spaces.
A distant pin never authorizes a rental. The bike app still checks proximity
and the wallet at the point of use.

## Inputs and limitations

- The ordered regional-docks.json table comes from the [public bike station
  standard dataset](https://www.data.go.kr/data/15017319/standard.do).
  Its dated registrations do not establish present availability.
- dock-outings.mjs searches the game's regional place pages for nearby
  landmarks 250 to 5,000 game metres away. Both the landmark and the nearest
  eligible return dock must belong to the starting district. The return
  dock can be the starting point. Two proposals must be at least 200 m
  apart and have distinct names. Different place types take priority.
- dock-links.mjs reads local game bus tiles. It skips estimated stop orders,
  terminal stops and ambiguous onward directions. A boarding point must be
  within 400 m of the dock in the same district. The three day flags denote
  game departures on weekdays, Saturday and Sunday. Estimated service is
  marked separately. Missing matches say nothing about real bus availability.
- All gaps are straight lines. Land checks apply at the endpoints. They do
  not establish cycling access, bridge crossings or a safe path.

## Rebuild after changes to stations, regional pages or bus tiles

Run these commands from the repository root with the source assets present.

```sh
node scripts/journey/dock-bake.mjs
node scripts/journey/dock-bake.mjs --check
node tests/dock-trips.mjs
node tests/phone-docks.mjs
```

Commit the page manifest and data together. One request covers at most 32
stations. The station ordinal selects its page and the row must match both
coordinates before rendering. Return coordinates must match a registered
dock. Back, close and phone teardown cancel obsolete requests. The lookup
shares the existing regional table and retains no decoded page cache.
