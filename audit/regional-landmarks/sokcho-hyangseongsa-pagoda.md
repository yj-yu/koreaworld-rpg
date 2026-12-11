# Sokcho Hyangseongsa three-story stone pagoda

The worktree was clean at `c1cb851d` after Boeun Palsangjeon. Jecheon Hanbyeongnu and Namwon Gwanghallu, in queue order, already had committed GLBs and manifests. The hero and manifest inventory, generator and placement searches, other art worktree branches, and live main, local-assets and regional branch trees showed no Sokcho Hyangseongsa model. The wishlist had zero comments and assignees, an open issue search found no Hyangseongsa match, and open art PR #73 covers Busan Beomeosa. Cheomseongdae has its own branch. Yangyang Jinjeonsa was considered and passed over because its October 2026 dismantling and conservation project leaves the standing condition uncertain. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73) [Jinjeonsa conservation reporting](https://www.yna.co.kr/amp/view/AKR20261015065300062)

## Dimensions and construction

| Feature | Source evidence | Export |
| --- | --- | --- |
| Overall and footing | The KHS record lists 4,330 mm height and a 3,600 mm footing dimension. The 2023 conservation report corroborates both. | 4.33 m height and 3.60 m footing span. The matching span on the other axis is estimated from the square plan form. |
| Pedestal | The Academy describes a two-tier granite pedestal with a sloping lower cover and a flat upper cover. Front and rear views show visible joints and a tall upper pedestal. | The two pedestal tiers and jointed facing stones are modeled. Upper pedestal body width of 2.44 m and cover top at 1.95 m are visual estimates. Joint widths and block layout are simplified. |
| Tower | The three roof and body pairs decrease in width. The first body is substantially taller than the two above. The Academy identifies five underside steps per roof and straight corner lines. | Estimated roof spans are 2.04, 1.77 and 1.52 m from bottom to top. The first body is 0.84 m high. Five horizontal steps under each roof terminate beneath a straight drip edge and shallow hip. Small corner bell holes and individual edge loss are omitted. |

[KHS dimension record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123204430000&ctptUid=13898859669935200355) [Academy construction and photographs](https://encykorea.aks.ac.kr/Article/E0062934) [April 2023 conservation report and photograph](https://www.jeonmae.co.kr/news/articleView.html?idxno=952308)

## Site and bearing

The KHS designation locates the pagoda in Sokcho's Seorak-dong, san 24-2, on the approach toward Sinheungsa. The KHS map control supplies the provisional WGS84 pin `[128.499526, 38.172003]`. The Academy reports that the front is about 10 degrees west of due south, or approximately 190 degrees true. The 2023 photograph identifies the pagoda on the roadside terrace. Confirm the pin against the footing center and corroborate the face bearing and grade against the 2018 site plan or an on-site survey before placement. The GLB uses meters, a centered Y=0 footing and local +Z as the nominal front. The asset remains unplaced. Scope covers the pagoda and footing. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123204430000) [2018 survey archive, sheets A-02 and A-03](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748267362900518&ctptNo=1123204430000&ctptUid=13898859669935200355)

## Verification

- The [approach render](sokcho-hyangseongsa-pagoda-approach.jpg) was compared with the Academy front photograph and the dated 2023 oblique. It shows the wide, low lower pedestal, narrower tall upper pedestal, tall first body, and three successively smaller roofs ending at a low central seat. The orthographic review camera approximates the reference approach.
- The [low oblique eave render](sokcho-hyangseongsa-pagoda-eaves.jpg) was checked against the underside shapes in the Academy rear view and the April 2023 oblique. It shows five stepped support bands beneath each straight eave, with continuous horizontal edges meeting at the corner. The granite color and tool wear are simplified. [Academy front and rear photographs](https://encykorea.aks.ac.kr/Article/E0062934) [April 2023 oblique](https://www.jeonmae.co.kr/news/articleView.html?idxno=952308)

Blender 5.3 Cycles rendered both views from the reimported GLB. The focused landmark validator passed with 709,180 bytes, 15,468 triangles, one draw call, no textures and a 3.60 x 4.33 x 3.60 m envelope at Y=0.

## Next revision round

Queue Namwon Gwanghallu for a ridge review. The current quartic profile concentrates lift near the tips. Compare the south render against the 2015 pond-side photograph and survey elevation A-06 to establish whether the visible sag extends farther toward the center. If supported, revise the ridge and recheck the complete silhouette and the east wing connection from south and southwest. Keep the existing envelope of 1,540,380 bytes, 37,301 triangles and one draw call, and retain the unplaced status. [Namwon baseline](namwon-gwanghallu.md) [2015 KHS photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS survey archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274)

## Survey-based roof span revision

The round started clean at `4b52af3b` after the committed Pohang Bogyeongsa asset. Jecheon and Namwon both have committed tier-two models. The local and remote art branch inventory shows one Sokcho contribution, the asset wishlist has zero comments or assignees, and the open regional PR covers Busan Beomeosa. This round follows the Sokcho handoff in the Pohang audit. [Pohang handoff](pohang-bogyeongsa-pagoda.md) [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The 2018 upward-view survey sheets give each roof's width on four sides. The baseline model exceeded even the largest surveyed span on each tier. I used a representative square width per tier, keeping the straight corner profile visible in the Academy photographs.

| Roof | Survey edge spans | Baseline | Revised square span |
| --- | --- | --- | --- |
| First | 1.825 to 1.848 m | 2.04 m | 1.84 m |
| Second | 1.626 to 1.633 m | 1.77 m | 1.63 m |
| Third | 1.394 to 1.415 m | 1.52 m | 1.40 m |

[November 2018 A-14 first-roof underside](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952375222676&type=T) [A-15 second-roof underside](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952389222677&type=T) [A-16 third-roof underside](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952402222678&type=T) [Academy photographs](https://encykorea.aks.ac.kr/Article/E0062934)

The roof plans and elevations reviewed do not identify the bell holes individually. The published photos do not clearly resolve their bore direction, diameter, or positions by tier. The revision leaves them unmodeled. The survey elevation A-18 places the crown about 5.26 m above the marked grade, and A-07 shows footing spans of about 3.27 to 3.34 m. Those dimensions conflict with the designation figures used for the model. Pending reconciliation, the modeled height remains 4.33 m and the footing remains a nominal 3.60 m square. Course heights, taper, and edge wear remain approximations. The provisional WGS84 origin is [128.499526, 38.172003]. The nominal front is local +Z, and the published orientation estimate is about 190 degrees true. The model is unplaced pending independent verification of footing center, true bearing, and terrace grade. [Survey A-18 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952435222680&type=T) [Survey A-07 plan](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952162222659&type=T) [KHS designation](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123204430000&ctptUid=13898859669935200355)

### Verification

- Matched Blender Cycles renders of the reimported GLBs show the narrower overhang on all three storeys above the two-tier pedestal. The approach approximates the Academy's oblique photograph. The low view shows all five soffit steps turning the straight corners, consistent with the Academy account, survey underside plans and first-roof section. [Baseline approach](sokcho-hyangseongsa-pagoda-span-baseline.jpg) [Revised approach](sokcho-hyangseongsa-pagoda-span-approach.jpg) [Revised soffits](sokcho-hyangseongsa-pagoda-span-soffits.jpg) [Survey A-42 first-roof sections](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952760222704&type=T)
- Reimported geometry matched the three rim spans on both axes. Sixty Blender BVH rays per export sampled the five outward step risers on each of the four faces of each roof stone. The focused asset check passed with zero warnings at 709,180 bytes, 15,468 triangles, one draw call and zero textures. Bounds are 3.60 x 4.33 x 3.60 m with the base at Y=0.

## Next regional revision

Queue Beopjusa Palsangjeon in Boeun for a finial support review. The Boeun audit records omitted guy wires visible in the dated oblique photographs. Compare the April 2006 and March 2013 views with a focused Blender roof render. Establish the wire count, paths, and attachment points before adding any geometry, then check that the thin supports read without obscuring the fifth roof and finial silhouette. Preserve the current 1,231,760-byte, 41,876-triangle, one-draw-call budget and keep the asset unplaced. [Boeun baseline audit](boeun-beopjusa-palsangjeon.md) [April 2006 daylight oblique](https://commons.wikimedia.org/wiki/File:Korea-Boeun-Beopjusa_Palsangjeon_1761-06.JPG) [March 2013 night oblique](https://commons.wikimedia.org/wiki/File:%EB%B2%95%EC%A3%BC%EC%82%AC_%ED%8C%94%EC%83%81%EC%A0%84.jpg)
