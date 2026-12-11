# Choose a source for the question

Write down a question whose answer changes the model or a route. Which side of the kindergarten carries the raised room? Which floor does the lower road reach? Count three reposts of the same photo as one viewpoint.

| Question | Sources to open | What to record | Common misreading |
| --- | --- | --- | --- |
| What is on the left or right from the road? Where are the door, rail, and sign? | Kakao Roadview and Naver Street View in Korea, or local street imagery and field photos elsewhere | Camera position, capture date, heading, pitch, and the road under the observer. Look from the opposite approach or around the corner. | A map pin, provider-specific zoom level, or center bearing alone cannot locate the object. An older winter view can reveal windows hidden in the latest summer capture. [Kakao Map](https://map.kakao.com/) / [Naver Map](https://map.naver.com/) / [Mapillary](https://www.mapillary.com/) |
| Where does a wall end? Is there a courtyard or open ground under an overhang? | Facility map building views, institutional archives, architects' completion photos, site plans, and sections | Match project name and building number. Distinguish completion, capture, and publication dates. Identify the same corner and slab in front, courtyard, and side views. | A rendering can depict a proposal. Interior corridor photos may establish windows and rails while leaving the exterior column count unknown. [SNU campus map](https://map.snu.ac.kr/) / [SNU photo archive](https://photosnu.snu.ac.kr/) / [Architect's kindergarten photographs](https://a-17.com/kindergarten-in-seoul-national-university/) |
| Which footprints and routes connect, and at what level? | Raw OSM ways, relations, and shared nodes, with an orthophoto for orientation | Exterior rings and courtyard holes, paths, stairs, ramps, crossings, and `bridge`, `tunnel`, and `layer` tags. Save source IDs, extract extent, and date. | Two lines can cross in plan at different heights. A building polygon may include upper floors. Use field photos to resolve missing road widths or doors. [OpenStreetMap](https://www.openstreetmap.org/) / [Geofabrik regional extracts](https://download.geofabrik.de/) |
| Where do wings and roof edges turn? Where does a passage end or a hillside road bend? | Public orthophotos or attributed aerial imagery | Capture year, resolution, true north, and distance to neighbors. Distinguish the edge of a pitched roof or eave from a corner at ground level. | An overhang or roof can hide columns and courtyard passages. Check them from the ground. |
| How many floors are there? What are the eaves height and building use? | Building register summaries, facility directories, and floor guides | Match address and building identifier. Record above-ground and basement floors and the height reference. Count visible floors from both sides of a slope. | A register may aggregate several buildings. Room 417 can support a fourth floor but sets no upper bound on floor count. [Seoul building register summaries](https://data.seoul.go.kr/dataList/OA-22424/S/1/datasetView.do) |
| What shapes the campus boundary, valley, or cut slope? | Local contours and spot heights, plus a regional DEM or Copernicus GLO-30 for gaps and distant terrain | Units, grid spacing, horizontal and vertical datums, and missing-data values. Compare elevations on stable ground where sources overlap. | GLO-30 is a surface model that includes buildings and trees. Stairs and retaining walls narrower than its 30 m grid need their own cross sections. [Gwanak contour and spot-height records](https://github.com/lastdefiance20/gwanak-rpg/blob/32023b401621df8ca0e084ddfca624f2c4d16430/terrain/README.md) / [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) |
| Where do forest, rock, and grass meet? What color is the distant terrain? | ESA WorldCover and low-cloud Sentinel-2 L2A natural-color imagery | Reproject land-cover classes with nearest-neighbor sampling and blend their boundaries in the final shader. Record season, tile, and acquisition date. | A forest cell does not locate individual trees. Baking a satellite shadow onto a wall leaves it fixed as game lighting changes. [WorldCover 2021 v200](https://esa-worldcover.org/en/data-access) / [Sentinel scene used at Gwanak](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_52SCG_20240829_0_L2A) |
| In what order do hikers reach forks, shelters, and decks? | OSM paths, trail guides, and published field GPX tracks | Compare the sequence from trailhead through junctions and saddles to summit. Sample long routes at intervals and locate large distances from GPX segments. | Shelters with the same name may stand on different outcrops. Averaging tracks that split and rejoin can put the path halfway up a bare slope. [Gwanak trail sources and track comparison](https://github.com/lastdefiance20/gwanak-rpg/blob/32023b401621df8ca0e084ddfca624f2c4d16430/terrain/trail-sources/README.md) |

## Extract a small area from OSM

Zoom to the site in Overpass Turbo and run this query. `{{bbox}}` uses the current map extent. Preview the result as GeoJSON. Keep the original OSM response to check node IDs and shared nodes. For large areas or repeated builds, use a regional extract pinned to a date. [Overpass Turbo](https://overpass-turbo.eu/) / [Overpass QL reference](https://wiki.openstreetmap.org/wiki/Overpass_API/Overpass_QL)

```overpass
[out:json][timeout:25];
(
  nwr["building"]({{bbox}});
  nwr["building:part"]({{bbox}});
  way["highway"]({{bbox}});
  node["entrance"]({{bbox}});
);
out body;
>;
out skel qt;
```

Check whether an annex is a separate outline or a `building:part`. For paths, read the `highway` tags for steps, footways, and paths, plus `surface`, `incline`, `width`, and links to entrance nodes. Record missing values in the site record. Calibrate image scale against an object of known length before taking measurements from a map image.

## Dates and permitted uses

Label a photo “capture date unknown” when its date is uncertain. If the latest street view shows construction hoarding, check recent institutional notices and completion or reopening photos. Distinguish the old building, current construction, and proposed design. Compare only the features the evidence shows for the period in scope.

For each source, record the original page, author or institution, observation date or data version, usage terms, and any permitted storage location. Check the intended use: viewing, retaining a working copy, making a texture, or republishing. Credit photographs cleared for publication. For other references, publish your own game capture alongside a link to the provider's photo. Replace URLs containing a key or session value with public share links. Attribute OSM data and check the applicable ODbL terms when distributing a derived database. [OSM attribution and license](https://www.openstreetmap.org/copyright)
