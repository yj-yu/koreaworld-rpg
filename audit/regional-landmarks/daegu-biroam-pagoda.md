# Three-story Stone Pagoda at Biroam Hermitage, Daegu

The asset covers the stone pagoda in the courtyard of Daejeokgwangjeon at Donghwasa's Biroam Hermitage. The first export at `978b1d31` was absent from the published regional branch at `9b2552e8`. This pass finishes that contribution. The existing hero GLBs and manifests, regional and Cheomseongdae branches, asset wishlist, open issues and open pull requests showed no competing Biroam asset. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae pull request](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Published measurements

The National Research Institute of Cultural Heritage measured the pagoda in 2009 and published the results in *Stone Pagodas of Gyeongsangbuk-do IV* (2010, printed pp. 14-18, tables 2 and 3). The revision uses the report's ground-to-tip datum and representative dimensions within the measured ranges. [Survey publication and PDF](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=350&menuIdx=1046)

| Feature | Published measurement | Model |
| --- | --- | --- |
| Height from ground to finial tip | About 3.849 m, including about 0.15 m of exposed footing | 3.849 m |
| Footing | North and south faces 2.352 and 2.329 m. East and west faces 2.378 and 2.337 m. | Centered 2.34 m wide by 2.36 m deep |
| Lower and upper platform faces | 1.912 to 1.945 m and 1.193 to 1.226 m wide | 1.93 m and 1.205 m |
| Lower and upper platform capstones | 1.990 to 2.032 m and 1.414 to 1.435 m wide | 2.00 m and 1.42 m |
| Roof spans, lowest to highest | 1.092 to 1.108 m, 0.935 to 0.948 m and 0.800 to 0.822 m | 1.10 m, 0.942 m and 0.809 m |
| Finial | 0.451 m overall. Bowl diameter 0.244 to 0.253 m. Bud diameter 0.164 to 0.168 m. | About 0.45 m overall, with 0.25 m bowl and 0.166 m bud |

The 2004 conservation report and the Academy of Korean Studies give 3.71 m. The conservation catalog summarizes the height as 4 m. Subtracting the exposed footing from the 2009 ground-to-tip figure gives about 3.70 m. A datum difference could explain the 3.71 m figure, though the earlier measurement basis remains unclear. The 2004 conservation report identifies biotite granite and calls the front north-facing. [2004 conservation report](https://portal.nrich.go.kr/kor/includeFileDownLoad.do?file_idx=611320&menuidx=738&filetype=org) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0016915) [Conservation catalog and 2004 photos](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=365)

## Model estimates and scope

The survey describes corner and center pilasters on the platforms, corner pilasters on the three body stones, four underside steps per roof and paired seats above the roof slopes. The generator uses original geometry with regularized profiles. Step heights use representative values from the report. Eave curvature, seat transitions, pilaster profiles and coloration are approximations. The model omits individual joints, drip grooves, measured lean, chips and cracks. The stone footing sets the model boundary. The surrounding earthen terrace, enclosure, hall and approaches remain site context.

The Korea Heritage Service locator gives provisional WGS84 `[128.702764, 35.991914]` in longitude-latitude order. A Wikimedia Commons pin is about 5 m away. The origin is centered on the footing at Y=0 and the modeled front is local +Z. Confirm the footing center, ground grade, true azimuth and clearance from the public route and enclosure before placement. [Korea Heritage Service locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122202470000) [Wikimedia Commons site pin](https://commons.wikimedia.org/wiki/Category:Donghwasa_Biroam_Samcheungseoktap)

## Verification

- Matching front and oblique Blender renders of the previous and revised GLBs were inspected alongside the 2004 conservation photographs. The revised silhouette has a narrower platform and roof spans relative to its height. The oblique view shows all three roof seats and the rounded finial bowl. The model's corners and stone surfaces remain more regular than the historical photographs. The camera poses are local inspection views.
- Blender 5.3 exported the model in meters with +Y up. The focused check reported 2.34 x 3.85 x 2.36 m, base Y=0, 9,060 triangles, one draw call and 460 KiB with zero warnings. The GLB uses procedural vertex colors and zero embedded images. The asset remains unplaced.
