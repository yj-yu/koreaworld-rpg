# Three-story Stone Pagoda in Galgye-ri, Geochang

## Selection

The worktree was clean at `ac90c115`. The latest asset commit, `3b222cef`, covered Yangyang Seollimwon. Both tier-two candidates already had committed GLBs, manifests and generators. The hero, manifest, generator, audit and placement inventories had no Geochang asset. The tracked main and art branch trees showed no Galgye-ri counterpart, Korean and English GitHub issue searches returned no matching work, the wishlist had no assignee or comments, and open PR #73 covered Busan Beomeosa. Cheomseongdae has a dedicated branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open art PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and bearing

The Korea Heritage Service (KHS) lists Galgye-ri 728-1, Buksang-myeon, with provisional WGS84 locator `[127.81481096, 35.79303550]` in longitude-latitude order. The archived south view shows the standing pagoda within a fenced plot beside the road toward Songgyesa, consistent with the dated roadside account. The model represents the visible stone monument. The export uses meters with +Y up, the base center at Y=0 and local +Z on the archive's south-view side. Placement requires confirmation of the footing center, grade and true face azimuth. [KHS designation and map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113800770000) [Roadside account, 2011](https://www.ohmynews.com/NWS_Web/view/at_pg.aspx?CNTN_CD=A0001570536)

## Dimensions and construction

| Published evidence | Model estimates |
| --- | --- |
| The Academy lists an overall height of 3.20 m. It describes two square pedestal tiers with corner and center pilasters, single capstones and three roof stones. | The 1.85 m square footing, pedestal levels, pilaster projections and eave spans of 0.91, 0.79 and 0.74 m were proportioned visually. The lower tier is a shallow visible course. |
| KHS and the Academy agree on four soffit courses per roof and sharply lifted eave tips. The prose accounts differ on roof slope, and the photos show short roof runs with thick outer edges. | Roof slopes were estimated from the oblique. The modeled eave corner rise is 0.070, 0.078 and 0.084 m. The low crown fragment follows the visible silhouette. Its original form and the identification of the fragment are uncertain. |

[Academy dimensions and construction](https://encykorea.aks.ac.kr/Article/E0000622) [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800770000&ctptUid=13898859694755402478) [KHS pedestal detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802891472157298&type=T)

## Blender verification

- The [south render](geochang-galgye-pagoda-south.jpg) was compared with the archived south view and the designation photograph. The broad pedestal, tall first body, three thick narrowing roofs and low crown fragment read in the export. The modeled stone edges and the crown fragment are more regular than the photographed masonry. [KHS south view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802888561156344&type=T) [KHS designation photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641509.jpg)
- The [low southeast render](geochang-galgye-pagoda-southeast-eaves.jpg) was compared with the archive's southeast upper detail. Both show stepped soffits and raised tips. Ray casts on the reimported GLB checked four courses per face on all three roofs (48 samples), plus mid-face and near-corner lip clearance on every roof face (24 samples). The render cameras are approximate. The photo set is cataloged in the 2021 archive project and individual capture dates are unlisted. [KHS southeast detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802892522157543&type=T) [KHS archive project](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13983502643880499112&ctptNo=2113800770000&ctptUid=13898859694755402478)

The focused GLB check passed with 582,508 bytes, 11,640 triangles, one draw call, zero textures and zero warnings. Exported bounds are 1.85 x 3.20 x 1.85 m with a centered Y=0 base.

## Next regional revision

Queue the Chungju Tappyeong-ri Seven-story Stone Pagoda. The Academy describes bell-hanging holes at the roof corners, which the current export omits. Compare the published underside detail and KHS survey to identify the supported corners and bore directions. Verify the bores from a low oblique and compare the seven-roof silhouette from the mound approach. Preserve the 14.50 m height, unplaced status and the existing ceiling of 575,572 bytes, 11,312 triangles, one draw call and zero textures. [Chungju baseline](chungju-tappyeongri-pagoda.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0053906) [KHS survey listing](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1113300060000&ctptUid=13898859665736200007) [Published underside detail](https://uci.k-heritage.tv/data/ori/2205001/001/O/2205001-001-O00340.pdf#page=50)
