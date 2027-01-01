# Visiting the regional station and heritage models

The original asset notes describe the models when contributed. The 16 IDs in
[the placement test](../../tests/station-heritage-sites.mjs) now have provisional
world positions. Their source coordinates and reference links remain in
`contributions/assets/<id>.json`. The former station houses are sightseeing
destinations. They do not create active passenger stops.

## Placement

* Keep the recorded WGS84 point for the model. Use the regional building outline,
  roads and track alignment to estimate orientation. Geungnakgang's model faces
  the tracks on local +Z, so visitors approach on the opposite side.
* Elevations use the Terrarium DEM. The model center and rotated corners were
  sampled separately. Gyeongpodae spans about 4.4 m of relief and has a deep
  foundation. Its lowest approach steps meet the slope. Partial burial varies
  with terrain resolution.
* Map pins are outside each building. Dongchon and Sanhae-ri originally had
  too little space between their suggested arrival points and the road.
  Their approach offsets are now 8.25 m and 6.9 m along local +Z. Gyeongpodae
  and Gyeongpo Beach have separate destinations about 1 km apart.

## Reproduction

Run `node tests/station-heritage-sites.mjs` to build the regional chunks offline,
check origins, test the oriented model bounds against road widths and track
segments and check arrival clearance against roads, tracks and generic buildings.
Run `node tests/city-discovery.mjs` to verify the generated travel list.
The fixtures cover bundled data. Online map overlays, the final camera view,
exact facade bearings, threshold heights and real surveying accuracy are outside
these checks. The world registry flags the placements and dimensions as estimates.
