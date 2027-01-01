# Former Hogye Station House, Buk-gu, Ulsan

## Selection and site

The worktree was clean. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both had committed GLBs and manifests, so the tier-two queue had no eligible new asset. Hogye fills the wishlist's small railway station category and adds coverage in Buk-gu. The existing Ulsan area station house is at Namchang in Ulju-gun. The GLB and manifest inventory, local worktrees, and open regional PR #73 showed no Hogye asset or assignment. [Asset wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The station house stands at 30 Hogye 6-gil. Ulsan's May 2020 webzine documents the 1958 rebuilding, the 2002 alteration and the gabled form. The February 2025 report distinguishes outbuilding removal from the main house. December 2026 reporting shows the main entrance still standing and records a residents' preference for reconstruction amid redevelopment discussions. The modeled exterior represents the standing station house shown in those references. [Ulsan municipal webzine](https://webzine.ulsan.go.kr/contents/view.do?bbsId=BBSMSTR_000000000180&nttId=12947) [February 2025 site report](https://www.yna.co.kr/view/AKR20250221004400057) [December 2026 site report](https://www.ulsanpress.net/news/articleView.html?idxno=588749)

## Dimensions and orientation

| Evidence | Value |
|---|---|
| Mapped plan estimate from OSM way 206346536 v11 | Approximately 36 m along the main ridge axis and 7 to 9 m across the shell, including the jog on the old railway side |
| Provisional model origin | [129.35428, 35.62234] in WGS84 longitude, latitude source order, rounded near the mapped plan center |
| Map-derived orientation | The long forecourt edge runs approximately 330 degrees true from south to north. Its outward normal is approximately 60 degrees true, consistent with the old rail alignment on the opposite side |
| Modeled dimensions | 36 m nominal wall span, 4.98 m main ridge, 5.10 m entrance ridge, 5.38 m chimney cap, 7.30 m entrance gable span. Heights, eave and opening dimensions are visual estimates |

No dimensioned architectural survey was located. The builder regularizes the long wall edges and simplifies the platform elevation and the obscured end-wall openings. Geometry uses meters, glTF +Y up, base Y=0, and +Z toward the forecourt. The model stays unplaced pending independent confirmation of the plan center, true bearing, grade and redevelopment status. [OSM way 206346536 v11](https://www.openstreetmap.org/way/206346536/history/11) [Mapped building locator](https://mapcarta.com/28149708)

## Reference comparison and verification

- The [forecourt render](ulsan-old-hogye-station-forecourt.jpg) shows the long, single-story gabled roof, the smaller cross gable offset north of center, and the chimney just to its left when seen from the forecourt. The 2020 municipal frontal photograph shows this roof hierarchy. The city archive's oblique also shows the shallower roof line and eave on the opposite long face. The cameras are illustrative and the exact roof pitch and rear gable junction are estimates. [Municipal frontal photograph](https://webzine.ulsan.go.kr/images/front/contents/200519_01_03_3.jpg) [Municipal oblique](https://webzine.ulsan.go.kr/images/front/contents/200519_01_02.jpg)
- The [entrance render](ulsan-old-hogye-station-entrance.jpg) shows the projecting horizontal lintel below pale gable fascia, recessed double doors, paired flanking window bays and the rectangular chimney with two dark vent openings. The December 2026 entrance close-up establishes their arrangement. Joint depths and the chimney vent treatment are simplified. Photographs served as visual references for original geometry. The station nameboard is represented by its plain backing. [December 2026 entrance photograph](https://cdn.ulsanpress.net/news/photo/202612/588749_285557_852.jpg)

Both renders use the reimported GLB. Nine Blender ray checks cover the main ridge on both sides of the cross gable, cross ridge, chimney cap, long wall, door recess, vestibule wall, lintel and gable face. The focused asset check passed with 218,776 bytes, 2,788 triangles, one draw call, zero textures and no warnings. glTF bounds are 37.12 x 5.38 x 9.53 m with a ground-level base. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_ulsan_old_hogye_station.py -- --review`.

## Next regional revision

Queue the underside drip groove on Buan's Naesosa Three-story Stone Pagoda for the next revision round. The Academy records a drip groove and the current generator uses a continuous estimated 12 mm cut. Check a Naesosa-specific survey section against the January 2024 low and reverse views to establish whether the cut carries through the corners. If the evidence resolves the profile, compare the reimported courtyard silhouette and low oblique. Preserve the 3.46 m total height, 1.43 m footing span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan audit](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0012490) [NRICH survey catalogue](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [January 2024 low and reverse views](https://dapsa.kr/blog/?p=127000)
