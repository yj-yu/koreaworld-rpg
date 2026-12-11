# Busan Tower (부산타워)

One exterior landmark in Yongdusan Park, Jung-gu, Busan. Baseline `6869f5e4` contained no dedicated tower GLB, contribution manifest or hero placement under the searched names and IDs. The regional worktree had no pending edits in the contribution directories. The asset wishlist and its comments, open proposals and pull requests, and local and tracked asset trees showed no competing Busan Tower contribution. PR #71 covers Cheomseongdae in a separate worktree. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open landmark PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Evidence

- **Reported overall height: 120 m.** Busan Metropolitan City and the Korea Tourism Organization give the same figure. Jung-gu also reports a site altitude of 69 m above sea level. Its vertical datum and correspondence to the tower threshold are unspecified, so the GLB uses a local ground plane. [Busan Metropolitan City](https://www.busan.go.kr/eng/park09) [VisitKorea](https://english.visitkorea.or.kr/svc/contents/rmsCsulView.do?menuSn=958&vcontsId=219689) [Jung-gu](https://www.bsjunggu.go.kr/eng/index.junggu?menuCd=DOM_000001202002001000)
- **Provisional origin: 129.03223 E, 35.10129 N (WGS84).** The point is a rounded visual center of the main curved portion of OpenStreetMap way 480601129, version 33 (2025-12-06). The named shape includes irregular extensions. The Wikidata point sits about 10 m southeast, so the site anchor needs confirmation against a georeferenced overhead view or survey. Only the provisional point is carried into the manifest. [Way history](https://www.openstreetmap.org/way/480601129/history) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright) [Wikidata Q490777](https://www.wikidata.org/wiki/Q490777)
- **Qualitative exterior references.** The VisitKorea overview photo (capture date and camera pose unknown) shows the slim shaft, wider observation deck, eaves and finial together with neighboring park buildings. The 2018-10-13 park photo by bryan... (CC BY-SA 2.0) looks northwest from southeast of the shaft and shows the crown above the separate bell pavilion. Yeong-Nam's 2016-08-30 street photo (CC BY-SA 2.0) shows the shaft taper and crown from below, with the lower approach partly obscured. The photos were viewed for architectural reference. The geometry and materials were authored from scratch in Blender. [VisitKorea overview photo](https://tong.visitkorea.or.kr/cms/resource/29/3456129_image2_1.jpg) [Park approach](https://commons.wikimedia.org/wiki/File:Busan_Tower_Busan_(45023979954).jpg) [Street approach](https://commons.wikimedia.org/wiki/File:In_late_summer_(29385325145).jpg)

## Modeled estimates

| Component | Model dimensions or interpretation |
| --- | --- |
| Podium | 21.58 m across X and Z at the broadest tier, 6.3 m high. Simplified as a compact stepped volume. |
| Shaft | Approx. 8.5 m diameter at the lower shaft and 7.6 m at the upper shaft. The collar begins 96 m above local ground. |
| Observation deck and roof | Octagonal interpretation. Eaves span 20.9 m corner to corner. The 120 m envelope includes the finial. |
| Finishes | Estimated warm white concrete, muted glazing and reddish spandrels. Bay count, jointing, roof profile and exact finishes are approximate. |

## Verification and placement

- Blender 5.3 exported one mesh with five material primitives. The GLB is 121 KiB, has 2,420 triangles and zero images, and spans 21.58 × 120 × 21.58 m with its base centered at local Y=0. Local +Z is a flat crown face for preview. No geographic bearing is assigned.
- The landmark-only validator and manifest checker both passed with zero warnings. Two CPU Cycles previews of the reimported GLB checked the low-view silhouette and the crown close-up against the source views qualitatively. Camera poses were illustrative. The elevation coverage is partial at podium level.
- The asset remains unplaced. A dated overhead source and clear podium-level views are needed to verify the tower center, podium limits, elevation and crown orientation. Check the public approach from the park plaza for terrain seating and clearance before adding any placement or collision. The separate park structures and interior are outside this model's scope.
