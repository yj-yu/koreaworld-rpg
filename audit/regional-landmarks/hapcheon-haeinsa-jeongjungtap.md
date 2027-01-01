# Jeongjungtap, Haeinsa Temple, Hapcheon

The worktree was clean after Boryeong Cheongso Station. The tier-two queue already had committed GLBs and manifests for Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu. The wishlist, regional worktrees, open PRs, hero assets, manifests and placement metadata showed no Jeongjungtap assignment or model. The existing Hapcheon asset represents Gilsangtap down by the temple approach. Jeongjungtap represents the distinct pagoda in the upper courtyard. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active Busan Beomeosa PR](https://github.com/yj-yu/koreaworld-rpg/pull/73) [Gilsangtap record](hapcheon-haeinsa-gilsang-pagoda.md)

## Present site and bearing

The KHS designation and the 7 October 2022 courtyard photograph identify the pagoda below Daejeokgwangjeon. The KHS map button gives [128.0974447, 35.8010408] in WGS84 longitude and latitude. That marker is about 67 m west-southwest of the modeled courtyard locator. The provisional manifest origin **[128.09813, 35.80127]** is estimated about 9 m out from the midpoint of the mapped hall's southwest edge. The Academy reports an approximately 2.5 m offset from the hall centerline, but the signed offset has not been resolved with a survey. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113802540000) [Dated courtyard photograph](https://commons.wikimedia.org/wiki/File:Haeinsa_Temple_01.jpg) [Academy site description](https://encykorea.aks.ac.kr/Article/E0062718)

The southwest edge from OSM node 3809292370 to 3809292373 runs approximately 150 degrees clockwise from true north after scaling longitude by cosine of latitude. Its outward normal is about **240 degrees true**, a proxy from the hall. Local +Z is the modeled outward face. The pagoda's own footing center, face azimuth and courtyard grade still need independent georeferenced evidence. The GLB remains unplaced. [OSM hall outline](https://www.openstreetmap.org/way/377549655) [OSM attribution](https://www.openstreetmap.org/copyright)

## Construction and dimensions

- **Source-backed dimension.** The Academy records a height of **6 m**. Its construction account records two intermediate pilasters per face on the lower pedestal and one on the upper pedestal, five soffit ledges and a drip groove on each roof, and bells at the corners. The contemporary footing detail and the courtyard views establish the expanded stack now visible on site. [Academy entry and photographs, media 17a3b8c0, f67404be and 3808f22a](https://encykorea.aks.ac.kr/Article/E0062718) [Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113802540000&ctptUid=13898859695258402521)
- **Visual estimates.** The broadest footing course is 3.48 m square. Roof spans from bottom to top are 2.12, 1.74 and 1.46 m. Thicknesses, drip groove depth, individual pedestal course heights, bell profiles and crown proportions are estimates. The mesh regularizes stone joints and weathering. The surrounding fence, worship slab, stone lantern and temporary offerings are outside the pagoda asset.

## Blender verification

- The [courtyard render](hapcheon-haeinsa-jeongjungtap-courtyard.jpg) shows the broad lower footing, raised paneled pedestal, taller first body, three narrowing roofs and stacked finial. Compare the Academy full view and footing oblique and the dated courtyard view. The Academy photo capture dates are unknown. [Academy photographs](https://encykorea.aks.ac.kr/Article/E0062718) [2022 courtyard photograph](https://commons.wikimedia.org/wiki/File:Haeinsa_Temple_01.jpg)
- The [low roof oblique](hapcheon-haeinsa-jeongjungtap-roof-soffits.jpg) shows five ledges per roof, shallow lift at the roof corners, the outer drip groove and suspended bells. Blender reimport checked all five soffit reaches on all four faces of each roof with 60 ray samples. It also checked the centered 3.48 x 6.00 x 3.48 m bounds and the ground origin. [Academy underside photograph, media 3808f22a](https://encykorea.aks.ac.kr/Article/E0062718)

Original Blender geometry and vertex colors yield **896,176 bytes, 16,876 triangles, one draw call and zero textures**. The focused validator passed without warnings. Reference images were consulted for comparison.

Rebuild and verify with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_hapcheon_haeinsa_jeongjungtap.py -- --review`. Run `npm run assets:check -- --file public/models/heroes/hapcheon-haeinsa-jeongjungtap.glb --kind landmark` for the focused asset check.

## Next regional revision

Queue the **Anguksa temple-site pagoda in Dangjin** for the next revision round. Compare the three seated figures in the 2017 measured elevations and Academy close-ups with the repeated relief geometry in the generator. Change the halo, torso or folded legs only where an individual face supports a different outline. Repeat the courtyard silhouette and a focused low-oblique relief check. Preserve the 3.30 m modeled height, the existing ceilings of 647,588 bytes and 8,660 triangles, one draw call, zero textures and the unplaced status. [Boryeong handoff](boryeong-cheongso-station.md#next-regional-revision) [Dangjin survey links and baseline](dangjin-anguksa-pagoda.md) [Academy close-ups](https://encykorea.aks.ac.kr/Article/E0034541)
