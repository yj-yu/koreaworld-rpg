# Former Udo Lighthouse, Jeju

The worktree was clean at `d6f64d0c` following the Gwangju Geungnakgang Station contribution. Both tier-two entries, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had committed hero GLBs and manifests. The checked hero inventory, manifests, generators, placement metadata and art branch histories showed no Udo Island lighthouse. Jeju already has Bultapsa on the main island. Wishlist #63 had no assignments or comments, the Udo issue search returned no open assignment, and the only open art PR covered Busan Beomeosa. Cheomseongdae has its own branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and orientation

The Ministry of Oceans and Fisheries nomination identifies the preserved 1919 brick tower at 105 Udobong-gil, Udo-myeon. Its hilltop setting is visible in the Visit Jeju ridge overview, where the short white tower stands at the lower end of the path beyond the restored beacon and the 2003 red-domed tower. The model covers the 1919 tower exterior. The ridge path, public rail around the viewing pad, exhibit fixtures, other towers and terrain stay outside the asset. [2025 nomination](https://heritage.iala.int/lighthouses/udo-lighthouse/) [Visit Jeju ridge overview](https://api.cdn.visitjeju.net/photomng/imgpath/201804/30/14cee300-80d6-4a7c-814e-efd942a0b728.webp)

The provisional origin **[126.96579, 33.49251]** estimates the lower, southeast end of OSM way 1300180850, version 1, using the relative order of the structures in the ridge overview. The elongated mapped way spans about 28 m along the ridge and cannot resolve the circular footing. The nearby seamark node identifies the operational light and has a different position. Local +Z points through the entrance toward the path shown by the nomination. A georeferenced overhead with the individual tower pads and an identifiable approach point is needed to validate the footing, true entrance azimuth and contact grade. The GLB is unplaced. [OSM historic outline](https://www.openstreetmap.org/way/1300180850/history/1) [OSM active light](https://www.openstreetmap.org/node/1271043862) [OSM data and attribution](https://www.openstreetmap.org/copyright) [Nomination approach photograph](https://heritage.iala.int/content/uploads/2025/10/Screenshot-2025-10-04-233940.png)

## Dimensions and construction

| Feature | Published or photographed evidence | Model interpretation |
| --- | --- | --- |
| Tower and cap | The 2025 nomination reports a 6.9 m cylindrical brick tower. The Lighthouse Directory gives 7.5 m. Neither specifies a common upper datum. The April 2023 photograph shows a short vane above the white lantern cap. | The cap and finial reach 6.90 m. An estimated 0.57 m vane brings the export to 7.47 m. That split is provisional. The shaft is 2.34 m across above the foot, and the slightly tapered sides and cap profile are visual estimates. |
| Gallery and lantern | The ridge oblique and April 2023 entrance photograph show a projecting circular gallery with corbels below, an open rail and a glazed lantern beneath a bell-shaped white cap. | The nominal gallery diameter is 3.18 m. Cornice section, number and spacing of corbels and uprights, glazing and vane shapes are photo-based approximations. |
| Entrance | The nomination describes the semicircular molding and keystone. Its frontal image and the dated photograph show the blind lunette over a projecting cornice, pilasters and rectangular transom. | Separate nested moldings and an exposed keystone sit forward of the shaft. The door leaf is recessed behind the pilasters. Widths, projections, trim sections, color and panel layout are estimated. |

The model uses original geometry and plain materials. Reference photographs were consulted visually. [Ministry nomination and photos](https://heritage.iala.int/lighthouses/udo-lighthouse/) [Lighthouse Directory and April 2023 photograph](https://ibiblio.org/lighthouse/krjeju.htm) [April 2023 entrance photograph by Youngseok Lim](https://ibiblio.org/lighthouse/photos/Korea2/UdoOLd_KRJEJU.jpg)

## Blender verification

- The [approach render](jeju-udo-old-lighthouse-approach.jpg) shows the upright cylinder, prominent gallery, narrower lantern and white cap beneath the vane in the same order and approximate proportions as the nomination approach and April 2023 photograph. The camera is illustrative. Three rays on the reimported GLB checked the shaft radius, gallery overhang and lantern radius.
- The [entrance render](jeju-udo-old-lighthouse-entrance.jpg) shows the transom above the recessed door, the projecting cornice and the blind lunette with its crown block. Five rays checked the door inset, pilaster, cornice, arch band and keystone. The modeled paint and trim are more uniform than the photographed surfaces. Blender also checked the zero footing and 7.47 m top.
- Focused validation passed at 209,720 bytes, 5,320 triangles, four draw calls, zero textures and zero warnings. The centered Y-up envelope is 3.17 x 7.47 x 3.17 m in X/Y/Z.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jeju_udo_old_lighthouse.py -- --review`.

## Next regional revision

Carry forward Taebaek's Bonjeoksa Three-story Stone Pagoda. The May 2017 site photograph identifies a first-roof drip groove. The 2023 survey catalogue indexes comparison figure 2-37 on p. 85 and the first-roof underside and section on pp. 121 and 123. The catalogue still provides the index only. Obtain the sheets or a clear low oblique that resolves the cross-section and corner returns before cutting the groove. Check the revised soffit and hill-backed approach, preserving the finial socket, 2.97 m height and existing ceiling of 341,164 bytes, 6,332 triangles, one draw call and zero textures. Keep the asset unplaced pending footing and bearing validation. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 field account](https://12977705.tistory.com/8725416) [Survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
