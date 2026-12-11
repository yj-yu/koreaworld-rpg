# KO-OP digital twin layer

What makes KO-OP a digital twin and not only a game: the world is tied back to the real Korea in three ways,
and each one says plainly how good the tie is. Open it in game with `Shift+T`, the menu home tile, or the phone app.

Nothing here loads at start. The panel (`public/twin/`) is fetched the first time it is opened. Live feeds are
requested only while the panel is open, or every 15 minutes if the player turns on auto sync.

## 1. Live now (near real time)

| Signal | Source | Honest limit |
|---|---|---|
| Sunrise, sunset, sun altitude and azimuth | Computed in the browser (NOAA / SunCalc formulas) | About 1 minute; tested against the KASI almanac for Seoul |
| Temperature, humidity, wind, cloud, precipitation, sky | Open-Meteo forecast API, current hour (CC BY 4.0) | Model grid values, not KMA station observations |
| PM10, PM2.5, ozone, NO2 | Open-Meteo air quality API (Copernicus CAMS, CC BY 4.0) | About 10 km model grid, may differ from AirKorea stations; grades use the Ministry of Environment bands |

"Match game sky and weather to now" sets the closest of the four sky scenes (morning, day, sunset, night) and the
weather mode (rain, snow, haze when fine dust is grade 나쁨 or worse, wind, clear). The game has four sky scenes,
not a continuous sun, so the match is approximate.

Not connected yet: live traffic speeds, subway arrivals and bus positions need keyed APIs (Seoul Open Data, data.go.kr)
and a server side proxy to keep keys out of the client.

## 2. Provenance per object

Every Seoul building and road has a stable id `c_{tx}_{tz}#b{index}` / `#r{index}` (500 m chunk and position in it).
The panel shows, for the building in view: use, height and whether it is surveyed or estimated, footprint area,
footprint and height datasets, license and the date heights were last rebuilt. For the nearest road: class, width
(class default), bridge, one way, bus lane flags and source.

Known gap: chunks keep no per building source id, so a footprint is known to be V-World GIS buildings or the Overture
gap fill, not which one. Use `kind_default` and `height_estimated` flags before treating values as measured.

The dataset registry is `public/data/twin/sources.json` (name, publisher, license, version, what it feeds). Versions
that the repository never recorded are left empty on purpose.

## 3. Twin vs reality

`public/data/twin/validation.json` collects every model number the repository compares with an official statistic:
living population (held out cells), household sizes, population dynamics, household income and consumption, and
sleep hours from the Time Use Survey. Each row carries its type:

- held out, emergent: never fitted to that target, the real test
- calibrated, fitted: tuned to match, shown for completeness

Rebuild after any change to `docs/research/RESULTS.md`, `DEMOGRAPHY.md`, `ECONOMY.md`, the research kit baseline or the chunks:

```bash
node scripts/build-twin-validation.mjs          # rewrite
node scripts/build-twin-validation.mjs --check  # CI (tests/twin.mjs)
```

## 4. For researchers

In the browser console:

```js
await __game.twin.exportChunk()            // this 500 m block as GeoJSON (EPSG:4326) with provenance per feature
await __game.twin.exportChunk(-9, 9)       // any Seoul chunk by index
await __game.twin.live(37.5665, 126.978)   // live weather, air quality and sun for a point
__game.twin.sun(new Date(), 35.1, 129.04)  // sun position and times anywhere
await __game.twin.validation()             // the twin vs reality table
await __game.twin.sources()                // dataset registry
__game.twin.core                           // pure functions (also importable in Node from public/twin/twin-core.js)
```

Exported geometry derived from OpenStreetMap and Overture is ODbL-1.0; V-World and the road name address map are
KOGL Type 1. Keep the attribution in `metadata.attribution` when you share it.
