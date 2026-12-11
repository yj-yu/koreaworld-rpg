# Gilsang Pagoda of Haeinsa Temple, Hapcheon

## Selection

The regional worktree was clean at `e3e71ab4` after Gurye Hwaeomsa. Both tier-two entries already have committed GLBs, manifests and generators. The local hero, manifest, generator, audit and placement inventories and the regional branch tree showed no Hapcheon Haeinsa match. Wishlist #63 had no assignees or comments. The only open asset PR covered Busan Beomeosa, and Gyeongju Cheomseongdae had a dedicated branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and measurements

The Korea Heritage Service map pin is `[128.09653346803, 35.7991803988132]` in WGS84 longitude and latitude. The Haeinsa museum identifies the roadside site before Iljumun. The 2017 survey, printed p. 222, places it south of the gate on lower ground and shows its location on the site map. The model uses local +Z as the review face. The nominal south and east faces in the survey guide the review camera. Exact footing center, face azimuth and local grade remain open, so the model is unplaced. [Designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123812420000) [Haeinsa museum](https://haeinsamuseum.kr/relics/36?sca=%ED%95%B4%EC%9D%B8%EC%82%AC) [2017 survey, printed pp. 222 to 257](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8263&menuIdx=1046)

- **Published measurements.** The section on printed p. 246 gives 3.325 m from ground to crown tip. The survey prose gives approximately 3.327 m. The model uses the section datum. Table 3 records footing sides of 2.393 to 2.435 m. Table 4 records eave spans of 1.117 to 1.127 m, 0.902 to 0.910 m and 0.715 to 0.731 m from bottom to top. The survey identifies five soffit ledges and a drip groove on each roof. It describes the upper and lower plinth face and cap as one stone per course, with a shallow central pilaster on each face. [Survey, printed pp. 227 to 231 and 246](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8263&menuIdx=1046) [Academy construction description](https://encykorea.aks.ac.kr/Article/E0062709)
- **Model estimates.** The square footing uses a representative span of 2.420 m. The roof spans are regularized to 1.124, 0.905 and 0.728 m. Roof curves, weathering, individual foundation seams and the replacement crown profile are simplified. The associated fence, stone stele and worship slab are outside the exported geometry. Public images were used for visual comparison, and the model uses original mesh work and vertex colors.

## Verification

The [approach render](hapcheon-haeinsa-gilsang-pagoda-approach.jpg) shows the wide two-course plinth, tall first body, closely stacked upper roofs, lifted corners and narrow replacement crown visible in the 2017 survey's southeast and southwest plates. The approximate local approach is higher than the survey camera so the full footing is visible. The modeled surfaces and corner profiles are more regular than the photographed stone. [Survey photographs, printed pp. 234 to 236](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8263&menuIdx=1046)

The [low oblique render](hapcheon-haeinsa-gilsang-pagoda-soffits.jpg) exposes the five ledges and recessed drip grooves shown in the measured eave sections. Blender BVH rays on the reimported GLB confirmed the five ledge heights and outer eave on two opposite faces of each roof. Separate rays checked 10 mm and 5 mm of pilaster relief on the two plinth courses. [Survey roof details, printed pp. 256 to 257](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8263&menuIdx=1046)

The focused asset check passed with zero warnings. The file is 340,708 bytes with 5,996 triangles, one draw call and zero textures. Its Y-up bounds are 2.420 x 3.325 x 2.420 m with the base at Y=0.

## Next regional revision

Carry forward Changnyeong Suljeong-ri East Pagoda. The existing generator sweeps the upper pedestal cap as one continuous profile, while the 2018 survey's four-slab plan on printed p. 43 documents separate stones. Confirm which joints reach exposed edges in the elevations before adding visible seams. Review a close oblique and the full silhouette. Preserve the 5.75 m height, 561,944-byte and 11,092-triangle budget, one draw call, zero textures and unplaced status. [Gurye queue entry](gurye-hwaeomsa-east-pagoda.md) [Changnyeong baseline](changnyeong-suljeong-east-pagoda.md) [Measured survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)
