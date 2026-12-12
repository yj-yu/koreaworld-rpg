# Three-story Stone Pagoda in Aju-dong, Geoje

The worktree was clean at `a1eb9785` following the Sacheon stele commit. The tier-two candidates were checked in order. Both Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests, generators and audits. The hero, manifest, generator and placement inventories showed no matching asset in Geoje. Wishlist #63 had no claimant or comments, open issue searches for Geoje and 아주동 returned no matches, and the other regional branch and open PR #73 covered Busan Beomeosa. Gyeongju Cheomseongdae is assigned separately. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and orientation

KHS and Geoje City list Geoje-daero 3370, Aju-dong. Geoje News reported in May 2021 that the pagoda was moved onto the shipyard grounds and photographed it in the landscaped area. The reporting also describes a later relocation proposal that had stalled by publication. The current KHS listing continues to show the shipyard address and supplies the provisional WGS84 locator **[128.704940146244, 34.8675821361371]** in longitude-latitude order. The KHS rear photograph shows the industrial buildings behind the pagoda. The asset covers the standing stone assembly at this documented location. The model's +Z faces the KHS front view. True bearing, the exact footing center and local grade still require a dated georeferenced view or site survey before placement. [KHS listing and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=3413800330000) [May 2021 relocation account and oblique](https://www.geojenews.co.kr/news/articleView.html?idxno=64305)

## Published evidence and modeling estimates

| Feature | Published or photographed evidence | Model interpretation |
| --- | --- | --- |
| Scale and surviving assembly | Geoje City gives the present height as 3.03 m. KHS identifies the first body and three roofs as original, with replacement upper bodies. The photographs show a small rounded crown on the reassembled pagoda. | Height is 3.03 m. The 1.30 m square envelope, 0.79 m setting-stone span, individual heights and rounded crown profile are visual estimates. The setting stone is only the low visible piece. |
| Silhouette | The front, rear and published oblique show three successively smaller roof stones, a low rounded crown, and flat body faces beneath flared and upturned eaves. | The modeled eave spans are 1.30, 1.07 and 0.78 m. Both the amount of upturn and the curved roof slopes are estimated. |
| Construction | KHS records four underside courses and corner pilasters. The lowest eave in the KHS rear photo has a distinct shallow interruption in the fascia. | The four projecting steps are modeled in the stone itself. Recessed body faces leave pilaster bands at the edges. The rear fascia notch is modeled with estimated depth and blend. Fine repair joints, stone chips and weathering are simplified. |

[Geoje City height](https://tour.geoje.go.kr/user/smarttour/view.geoje?basicSid=198&culturalStyle=A07&menuCd=DOM_000008505002003000&pageIndex=1&searchType=BASIC_TITLE) [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=3413800330000&ctptUid=13898859693717402386) [KHS front photograph](https://www.heritage.go.kr/unisearch/images/cultural_material/1663856.jpg) [KHS rear photograph](https://www.heritage.go.kr/unisearch/images/cultural_material/1663857.jpg). Capture dates are unconfirmed. The third view was published in May 2021. The references were consulted visually and the GLB uses original Blender geometry and procedural vertex colors.

## Blender verification

- The [approach render](geoje-ajudong-pagoda-approach.jpg) shows the same three roof breaks, ascending eave corners and compact crown visible in the KHS front and Geoje News oblique. The reference stones have rougher, less regular surface transitions and repair edges. Camera matching is approximate.
- The [rear soffit render](geoje-ajudong-pagoda-rear-soffits.jpg) exposes the four steps and rear fascia notch. Blender ray casts on the reimported GLB checked each course width on all four faces of all three roofs, body face relief, the notch and eave spans. Reimport also confirmed the centered ground origin, 3.03 m height and 1.30 x 1.30 m footprint. The export is in meters with +Y up.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_geoje_ajudong_pagoda.py -- --review`. The focused asset check passed at **521,484 bytes, 10,144 triangles, one draw call and zero textures**, with zero warnings. The asset is unplaced.

## Next regional revision

Queue the **Yangju Hoeamsa Temple Site Sarira Pagoda** upper pedestal review from the Sacheon handoff. The Academy describes one guardian relief on each face of the octagonal upper shaft, and the current model omits those figures. Compare the gallery and KHS low view to establish the visible panels and supported relief profiles before editing. Check the edited panels in a close oblique and compare the complete globe, hips and finial silhouette. Preserve the 6.00 m modeled height, the existing 430,648-byte and 10,188-triangle ceilings, one draw call, zero textures and unplaced status. [Yangju baseline](yangju-hoeamsa-sarira-pagoda.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0065531) [KHS low view](https://www.heritage.go.kr/unisearch/images/treasure/2021062409430400.jpg)
