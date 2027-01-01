# Former Sillim Station House, Wonju

The worktree was clean at `4fe1fad7` after the former Bulguksa Station contribution in Gyeongju. Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed hero GLBs, manifests and generators, in tier-two order. Hero files, manifests, generators, placement metadata and the checked main and regional art trees showed no Sillim Station asset. Wonju has a Bangok Station asset at a separate site. The wishlist calls for small rural station houses and had no assignees or comments. Searches for 신림역 and Sillim Station found no open issue. The open regional PR concerns Busan Beomeosa, and Cheomseongdae has a separate worktree. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and evidence

The model covers the surviving station house, its low service addition and the forecourt approach to the door. The detached buildings and platform are site context. The 2023 visit shows the house at the road crossing with the old rail alignment behind it. Local reporting documents use of the station rooms and platform in 2025. The address is 12 Jeongam-gil, Sillim-myeon, with provisional WGS84 station locator [128.09167, 37.21750]. Placement awaits a building footprint center, ground grade and an absolute forecourt bearing. The model uses meters, a Y-up ground origin and local +Z toward the forecourt. [October 2023 ground and drone photographs](https://geotv.tistory.com/722) [December 2023 forecourt photograph](https://commons.wikimedia.org/wiki/File:Wonju_Sillim_Station.jpg) [2025 local reporting](https://www.iwjnews.com/news/articleView.html?idxno=67065) [Station locator](https://ko.wikipedia.org/wiki/신림역_(원주))

| Feature | Source evidence | Model interpretation |
| --- | --- | --- |
| Scale | The October 2023 field report describes a roughly 90 m² single-story brick station house. | The main rectangle and gable projection are estimated at 14.2 × 6.0 m and 5.4 × 0.9 m, approximately 90 m² together. The addition and ramp sit outside that area. |
| Roof silhouette | The December forecourt frame shows the lower lengthwise eave continuing left of the raised entrance gable. The October aerial views distinguish the main ridge, short cross ridge and low addition. | The main ridge is estimated at 3.91 m and the cross ridge at 4.61 m. Roof pitch, overhangs and the rear intersection are estimated. |
| Entrance | Both dated ground views show the narrow red hood above the glazed doors, two tall sidelights, a shallow stepped landing and a sloped side ramp with two horizontal rails. | The original geometry includes a 2.38 m wide projecting hood and an estimated 0.26 m landing rise. Rail spacing and frame sections are approximate. |

The model uses untextured materials and a plain arched plaque. The mural, lettering, interior and exact platform-side opening positions were outside the verified detail. The December photograph and opposite-side October aerials were used for visual comparison.

## Verification

- The [forecourt render](wonju-sillim-station-forecourt.jpg) checks the low eave and offset cross gable against the December photograph. The [elevated platform view](wonju-sillim-station-platform.jpg) checks the cross-ridge termination above the rear slope and the low addition against the October drone views. Camera positions approximate the approaches.
- The [entrance render](wonju-sillim-station-entry-detail.jpg) checks the thin hood, tall sidelights and ramp against both ground photographs. Blender cast five vertical rays on the reimported GLB to verify the two ridges, the projecting hood and two points on the slope. Reimport also verified the zero ground base and crest height.
- Focused asset validation passed at **147,496 bytes, 2,036 triangles, seven draw calls and zero textures**, with an envelope of 19.10 × 4.61 × 8.26 m in X/Y/Z. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_wonju_sillim_station.py -- --review`.

## Next regional revision

Keep the **Bonjeoksa Three-story Stone Pagoda in Taebaek** queued for the first-roof drip groove. The May 2017 field account identifies the groove. The public survey catalogue indexes the underside plan on p. 121 and section on p. 123. Obtain the pages or dated soffit views that resolve the section and corner returns before changing geometry. Compare a low oblique and the hill-backed approach after any supported correction. Retain the existing 2.97 m height, 341,164-byte and 6,332-triangle ceilings, one draw call, zero textures and unplaced status. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [2017 field account](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
