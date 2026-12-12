# Deungnyang Station, Boseong

## Selection

The worktree was clean at `002a5b2d`, following Daejeon Dongchundang. Both tier-two candidates already have committed GLBs and manifests. Jecheon's latest manifest commit is `842feba9` and Namwon's is `14161569`. Boseong and Deungnyang had no match in the local hero, manifest, generator or placement inventories or in the live main and asset-sync trees. Wishlist #63 requests small rural railway stations and has no assignees or comments. The active regional pull request covers Busan Beomeosa. Issue and pull request searches found no Boseong or Deungnyang assignment. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

Boseong County identifies the station at 28 Yeokjeon-gil, Deungnyang-myeon. The provisional WGS84 origin is **[127.170149, 34.761478]** in longitude/latitude order, from the public-data mirror. A separately published rail-directory pin [127.17199, 34.76083] lies roughly 180 m away. The forecourt and trackside photos distinguish the two approaches, but the conflicting points require an independently confirmed wall footprint before using an absolute azimuth or the exact center. The GLB base center is at Y=0 and local +Z faces the forecourt. The model remains unplaced pending the center, bearing and contact-grade checks. [County guide, PDF page 35](https://www.boseong.go.kr/download/tour/tour_guide_min.pdf#page=35) [Public-data locator](https://qbh.purpleo.kr/article/277987) [Rail-directory locator](https://k-raildex.com/stations/stn-deungnyang/)

| Feature | Public reference evidence | Estimated model dimensions and interpretation |
| --- | --- | --- |
| Roof silhouette | The 6 April 2024 forecourt image shows a long red-brown main ridge and sloped end returns above lower side wings. The May 2017 trackside view confirms the tall central block, and the entry and wing obliques show stepped cream fascia. | The main eave is 17.80 m wide, the main ridge is 6.79 m high and the wing ridges are 4.00 m high. The blank half-round roof marker brings the overall height to 7.93 m. |
| Projecting blue canopies | The county guide and dated views show broad ribbed blue roofs with a trapezoidal front slope, short hipped ends, pale fascia and a recessed timber entry with side lights. | Each canopy is 8.65 m wide and 2.60 m deep. The timber surrounds, posts and glazed doors are simplified. The full canopy section and wing depths are estimated from the photos. |
| Masonry and openings | The forecourt photo shows six visible upper window groups, compared with three wider groups on the trackside view. Both have light block walls. | Recessed windows and staggered joints follow those visible patterns. Exact opening sizes, relief, and the end-wall fenestration remain uncertain. |

No measured building dimensions were found. The exported envelope of **26.99 x 7.93 x 11.80 m** in X/Y/Z and all component sizes are estimates. Photo references informed original geometry and vertex colors. Murals, lettering, furnishings, detached platform shelters, tracks and surrounding grounds are outside the asset scope. [YanggoK forecourt, 6 April 2024](https://commons.wikimedia.org/wiki/File:%EB%93%9D%EB%9F%89%EC%97%AD_%EC%97%AD%EC%82%AC.png) [Trackside and wing views, published 23 May 2017](https://live112.tistory.com/4791)

## Blender verification

- The [forecourt render](boseong-deungnyang-station-forecourt.jpg) shows the two-story block above both low wings, the long hipped roof and the central half-round marker. The dated forecourt image supports those relative heights and the position of the blue canopy below the upper window row.
- The [trackside oblique](boseong-deungnyang-station-trackside-canopy.jpg) shows the canopy ribs, hip and fascia in front of the timber surround and recessed entry. The 2017 trackside photograph supports the blue projecting roof and three-group upper window rhythm. The exact framing section remains approximate.
- Blender reimport checked the envelope and ground origin, then probed the main ridge, both wing ridges, both canopy slopes, and the setback from the posts to the door glazing. The focused validator passed with **835,384 bytes, 10,834 triangles, one draw call and zero textures**.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_boseong_deungnyang_station.py -- --review`.

## Next regional revision

Queue Buan's Naesosa Three-story Stone Pagoda, following the Daejeon handoff. The current generator applies a continuous 12 mm drip recess and procedural wear at the roof edges. Compare the same eave corners in the January 2024 front, underside and reverse photos and cross-check the reported water-break groove before changing any local edge loss. Repeat the courtyard silhouette and low-oblique soffit views. Preserve the published 3.46 m height and 1.43 m lower-pedestal span, the current ceilings of 442,820 bytes and 8,588 triangles, one draw call, zero textures and unplaced status. [Daejeon handoff](daejeon-dongchundang.md#next-regional-revision) [Buan baseline](buan-naesosa-pagoda.md) [January 2024 approaches](https://dapsa.kr/blog/?p=127000) [Academy construction description](https://encykorea.aks.ac.kr/Article/E0012490)
