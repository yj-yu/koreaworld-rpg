# Three-story Stone Pagoda of Boansa Temple, Goesan

## Selection and site

The worktree was clean at `8b72605e` after Uiryeong. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both have committed GLBs and manifests. Goesan had no matching asset, generator or placement in this checkout or in the checked main and production art branch trees. Wishlist #63 showed no claim for this landmark. Open PR #73 covers Busan Beomeosa, and Gyeongju Cheomseongdae has a separate branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The model depicts the standing pagoda at the former Boansa site in Hyogeun-ri. The Academy records the temple's relocation and the pagoda's reassembly after foundation reinforcement in 2001-2002. The Korea Heritage Service lists Hyogeun 1-gil 23, visible on the house number in the Academy south view. Goesan County lists 15. Use the KHS designation map's provisional WGS84 longitude and latitude `[127.655358176171, 36.7573010300007]` for review. The model covers the stonework from the exposed footing to the surviving finial base. Its niche faces local +Z, corresponding to the face described as south. Confirm the footing center, local grade and surveyed face azimuth before placement. [KHS record and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123312990000) [Academy site history and photos](https://encykorea.aks.ac.kr/Article/E0005396) [County listing](https://www.goesan.go.kr/tour/selectTourInfo.do?clgn=&key=887&tourNo=585)

## Dimensions and construction

| Part | Source-backed geometry | Blender interpretation and estimates |
| --- | --- | --- |
| Overall envelope | County height is 3.25 m. The Academy overview caption gives about 3.5 m with an unspecified datum. The Academy describes the foundation as 1.54 m east-west by 1.86 m north-south. | Used the county height and the Academy footing plan. Procedural edge wear yields exported bounds of 1.55 m wide by 3.25 m tall by 1.87 m deep. Footing thickness, exposed grade and component elevations are estimates. |
| Pedestal | Four slabs sit over one foundation stone. The north and south slabs overlap the ends of the side slabs. The end panels carry corner pilaster relief. | Modeled a single pedestal with four panel stones, end relief and a low, broad cap. Slab thickness, seam shape and relief depth are estimates. |
| First body and niche | The Academy gives a 0.60 by 0.61 m plan and a stepped recess centered on the south face. It records an 11 cm square opening and a 10 by 7 cm inner cavity. The county gives 12 by 9 cm for the opening. | Used the Academy opening and an inner profile 7 cm wide by 10 cm high, consistent with the close-up. Estimated successive depths of 23 mm and 65 mm from the face. Exact sizes and depths need the measured drawing. |
| Eaves and crown | County and Academy describe 3/2/2 soffit courses. The Academy describes rising eave ends and a tall surviving finial base. | Modeled eave spans of 1.07, 0.90 and 0.76 m and a square crown block with a projecting lip. Roof heights, corner lifts, crown dimensions and stone wear are visual estimates. |

[County dimensions](https://www.goesan.go.kr/tour/selectTourInfo.do?clgn=&key=887&tourNo=585) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0005396) [KHS catalogue and 2015 survey listing](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123312990000&ctptUid=13898859672102200533)

## Blender verification

- The [southwest render](goesan-boansa-pagoda-southwest.jpg) shows the single broad pedestal, tall first body, shorter upper bodies, three narrowing roofs and square finial base. Compared with the Academy's south and southwest photographs, the modeled stone edges are straighter and the exposed footing is simplified. The render uses an approximate camera. Capture dates are unspecified in those photo captions. [South overview](https://devin.aks.ac.kr/image/a97a5e6f-13a6-4b92-a9bd-84baac382ed9?preset=orig) [Southwest roof and body view](https://devin.aks.ac.kr/image/93c06da6-2c3a-4271-8201-6d669677b875?preset=orig)
- The [niche render](goesan-boansa-pagoda-niche.jpg) shows the outer opening, inner shoulder and inset back. The Academy close-up shows the same profile with more irregular, rounded wear. Reimport ray checks verified the shoulder and back at different depths, the adjacent face and the solid rear at the same height. Additional rays checked seven soffit courses and all three eave spans. [Academy niche close-up](https://devin.aks.ac.kr/image/d8cab3ca-8e61-40e8-8a20-ba84d31da8b8?preset=orig)

The renders use the reimported GLB. All geometry and vertex colors are original Blender work. Photos were used for visual comparison. The export uses meters, +Y up and a centered Y=0 base. Focused validation passed at 532,632 bytes, 6,112 triangles, one draw call, zero textures and zero warnings.

## Next regional revision

Queue Uljin Jukbyeon Lighthouse for the next revision round, carrying forward the Uiryeong handoff. The IALA elevated view shows an intermediate horizontal member across visible gallery bays. The existing model has uprights and a top rail. Compare the dated ground approach before deciding which bays support a change. Check the railing from an elevated oblique and retain the tower's full approach silhouette. Keep the asset unplaced and preserve its 15.60 m height and budget of 105,248 bytes, 1,504 triangles, four draw calls and zero textures. [Uljin baseline](uljin-jukbyeon-lighthouse.md) [IALA elevated view](https://heritage.iala.int/content/uploads/2023/09/Photo-7.jpg) [August 2022 ground approach](https://www.ibiblio.org/lighthouse/krulji.htm)
