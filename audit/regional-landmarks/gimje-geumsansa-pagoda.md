# Five-story Stone Pagoda of Geumsansa Temple, Gimje

The worktree was clean at `1b223893` after Buyeo Jeongnimsa. Jecheon Hanbyeongnu and Namwon Gwanghallu both have committed GLBs and manifests, so neither tier-two candidate was eligible for a new asset. The local GLBs, manifests, generators and placement metadata and the live main, local-assets and regional art trees showed no Geumsansa or Gimje match. The asset wishlist had no assignees or comments. Searches for Geumsansa and 금산사 found no open issue, and the open art pull request covered Beomeosa. Cheomseongdae has a separate branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional work](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The pagoda stands on the Songdae terrace just south of the ordination platform, above the temple courtyard near Mireukjeon. The scope covers the pagoda and its stone footing. The Korea Heritage Service map control gives WGS84 longitude 127.053868473384 and latitude 35.7234370479718. The Academy of Korean Studies description and the 2007 oblique photograph establish its position beside the ordination platform. The locator supplies the provisional manifest origin. The west approach is identified in the KHS photograph caption. The asset uses local +Z as the west reference-facing side, with the exact bearing, base center and terrace elevation pending a georeferenced survey or orthophoto. The GLB remains unplaced. [Heritage designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123500250000) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0007810) [2007 oblique photograph](https://commons.wikimedia.org/wiki/File:Korea-Gimje-Geumsansa_Ocheung_Seoktap_4154-07.JPG)

| Feature | Published evidence | Model |
| --- | --- | --- |
| Overall height | Academy of Korean Studies gives 7.2 m. The University of Ulsan field guide gives 7.62 m, with no common survey datum established from the two accounts. | 7.20 m from the modeled footing to the finial tip, following AKS. |
| Base | AKS describes a narrower lower tier, assembled cap slabs and separate inserted bearing stones. | 3.55 m square overall. Dimensions and joint spacing are visual estimates. |
| Roof and tower body | Five roof stones with shallow three-step corbels, wide corner pilasters and gradual taper. The first roof consists of two pieces. | Roof spans taper from 2.89 m to 1.74 m. Course heights, lift and projections are visual estimates. The first roof is simplified as one modeled stone. |
| Crown | The oversized square finial block can read as an extra story. A fluted finial and bead terminate the stack in the photographs. | Crown starts at about 5.67 m. The profile and stylized fluting are visual estimates. |

[Academy of Korean Studies construction description](https://encykorea.aks.ac.kr/Article/E0007810) [University of Ulsan field guide](https://history.ulsan.ac.kr/history/1613?action=view&no=119646) [2015 KHS west photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051108493202.jpg)

## Blender verification

- [West silhouette](gimje-geumsansa-pagoda-west.jpg) uses an approximate west-oblique view of the reimported GLB. Compare the tall first body, five progressively smaller roof stones and the oversized sixth-looking crown support with the 2015 KHS image. The first pass exaggerated lift at the eave corners. The final profile lowers the corners while keeping their continuous rise.
- [Low oblique masonry view](gimje-geumsansa-pagoda-corbels.jpg) checks the three shallow underside courses below the broader flare, the wide pilasters and the separate bearing course over the stylobate cover. Compare with the 2007 oblique view and the AKS description. Exact block joints, the first roof split, carved ornament and weathering remain simplified. The photographs served as visual references for original Blender geometry, with no photo textures.

The focused GLB check and all 13 manifest checks passed with zero warnings. The export is 1,226,900 bytes with 18,620 triangles, one draw call and zero textures. The bounds are 3.55 x 7.20 x 3.55 m in Y-up coordinates, with the base at Y=0. All 13 validator self-tests passed.

## Next revision round

Carry forward Namwon Gwanghallu for a main-ridge revision. Match the pond-side camera and ridge endpoints to the 2015 KHS photograph, compare the existing quartic lift with the broader shallow sag shown there and in survey sheet A-06, and revise only where they agree. Recheck the complete pavilion silhouette and the attached east-wing junction from the south and southwest. Keep the existing envelope of 1,540,380 bytes, 37,301 triangles and one draw call. [Namwon baseline](namwon-gwanghallu.md) [2015 pond-side photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS survey archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274)
