# Former Bulguksa Station House, Gyeongju

The regional worktree was clean at `dd758f58` after the committed Samcheok Dogye tower round. I checked Jecheon Hanbyeongnu and then Namwon Gwanghallu. Both tier-two entries already had committed GLBs, manifests and generators. The hero and manifest inventories, placement registry, tracked art and main trees and live local-assets tree showed a Bulguksa temple asset and no station-house counterpart. The wishlist requests small railway stations and had no assignee or comments. Open issue searches for Bulguksa and 불국사역 showed no assignment. PR #73 covers Busan Beomeosa and Cheomseongdae has a separate branch and worktree. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Present site and bearing

This asset covers the surviving 1936 station house in Gujeong-dong, including both attached canopies. The railway closed here in December 2021. The July 2025 published forecourt photo shows the house after closure, and a 2026 planning notice covers the former station district. The forecourt, track bed, detached shelter and other outbuildings provide approach context. The modeled doors represent the closed exterior condition. [Gyeongju Sinmun architectural account and paired views](https://www.gjnews.com/news/view.php?idx=26155) [Municipal closure account](https://www.gyeongju.go.kr/mayor/page.do?mnu_uid=1394&pageNo=59&pageOrder=0&pagePrvNxt=1&pageRef=0&parm_bod_uid=227718&parm_mnu_uid=0&srchBgpUid=-1&srchColumn=&srchEDate=9999-12-31&srchEnable=1&srchKeyword=&srchSDate=1960-01-01&srchVoteType=-1&step=258) [July 2025 visit](https://kbmaeil.com/article/20250729500062) [2026 district notice](https://www.eum.go.kr/web/gs/gv/gvGosiDet.jsp?seq=628501)

The four outer OSM way corners give a provisional center of **[129.2968141, 35.7764387]**. The long sides run about 128 degrees true. Their outward northeast normal is about 38 degrees. The geotagged forecourt photograph was taken north-northeast of the mapped center, consistent with the northeast face. The game building in Korea tile 409,397 (index 55) gives a long edge vector of (17.95, 14.37) m in world X/Z. Its northeast normal is 38.68 degrees true, consistent with the photograph. The game footprint confirms the match to the building being replaced. Its original source may overlap with the OSM data, so this is an estimate and does not establish survey accuracy. The GLB uses meters, Y-up and +Z toward the forecourt. [OSM way 535912216](https://www.openstreetmap.org/way/535912216) [Geotagged forecourt view](https://commons.wikimedia.org/wiki/File:Bulguksa_Station.jpg)

## Dimensions and geometry

| Feature | Source-backed observation | Modeled estimate |
| --- | --- | --- |
| Plan | OSM corner distances give an approximate 25.1 m long side and 14.4 m short side. The map tag supplies no survey accuracy or roof-versus-wall convention. | The exported roof and canopies span 25.51 x 14.14 m horizontally. The wall shell is 21.65 x 9.72 m. |
| Silhouette | The 2025 forecourt view shows a long main ridge with raised ends, broad hipped tile slopes and an offset entry cover below the main eave. The earlier platform oblique shows the separate long lower canopy. | The 6.94 m crest, 4.12 m main eave datum and 10.0 m main ridge length are visual estimates. The roof loft uses original geometry and simplified tile rolls, ridge caps and rafter ends. |
| Entrance construction | The architectural account identifies gently tapering columns on round stone footings and an attached secondary roof. The current forecourt view shows two posts, the low canopy beam and exposed round rafter ends. | The post radii taper from 0.191 m to 0.153 m. Their 4.56 m spacing, footing heights, rafter spacing and canopy joinery are estimated. |

The source photos informed visual proportions. All geometry and untextured materials are original. No surveyed elevation was available. Window divisions on the ends and platform, tile section, hidden joints and the exact geometry behind the present closure remain approximate. [Gyeongju Sinmun forecourt and platform photographs](https://www.gjnews.com/news/view.php?idx=26155) [July 2025 forecourt photograph](https://kbmaeil.com/article/20250729500062)

## Placement and verification

The [forecourt](gyeongju-old-bulguksa-station-forecourt.jpg), [platform](gyeongju-old-bulguksa-station-platform.jpg) and [entrance detail](gyeongju-old-bulguksa-station-entrance-detail.jpg) show the initial standalone model. The placed version keeps the silhouette and the offset entrance. It gives the covered doors a recessed frame and separates the lighter upper glass from the lower panes. One opaque vertex-color mesh replaces eight material draws.

The Terrarium zoom 14 tile 14076/6446 sampled by `scripts/palaces/sample-dem.mjs` gives 96.46 m at the center. The game’s 10 m grid interpolated from this source gives about 96.53 m before any terrain adjustments. Across the platform the gridded ground falls roughly 0.23 to 0.38 m below the center, while the forecourt post bases lie on ground about 0.5 m higher. The foundation extends 0.68 m below the center datum. The rear landing is 0.22 m below it with two shallow steps to the closed doorway. These offsets are terrain accommodations, with no claim of surveyed heights. On a coarser terrain fallback small differences can remain.

The eave clears the adjacent mapped outbuilding by about 0.25 m. The closest mapped street centerline in road tile 409,397 lies approximately 26.8 m from the station center. Its 7.9 m half width leaves over 11 m from the front edge of the modeled canopy. The two forecourt posts and three platform posts have individual collision boxes so the canopy spaces stay walkable.

Rebuild and check both the exported geometry and the game placement with

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/blender/gen_hero_gyeongju_old_bulguksa_station.py -- --verify
node tests/old-bulguksa-station.mjs
```

The shipped GLB has **1,091,428 bytes, 15,008 triangles, one draw call and zero textures**. The initial model had 1,399,808 bytes and 28,364 triangles. Both counts refer to uncompressed GLBs.

## Next regional revision

Queue the first-roof drip groove at **Taebaek's Bonjeoksa Three-story Stone Pagoda**, carrying forward the Samcheok handoff. The May 2017 field record identifies the groove. The public survey catalogue indexes the underside plan on p. 121 and section on p. 123, but the catalogue and the 2024 monitoring plan do not resolve the groove section or its corner return. Obtain the two sheets or dated low views that show both before editing. Compare the hill-backed silhouette and inspect the soffit at a low oblique after any supported change. Retain the 2.97 m height and current ceilings of 341,164 bytes, 6,332 triangles, one draw call and zero textures. The Taebaek asset stays unplaced. [Samcheok handoff](samcheok-dogye-water-tower.md#next-regional-revision) [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [2017 field record](https://12977705.tistory.com/8725416) [Survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701) [2024 monitoring plan](https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=20240811776&bidPbancOrd=000&fileSeq=125&fileType=&prcmBsneSeCd=05#page=23)
