# Three-story Stone Pagoda in Hwadal-ri, Sangju

The worktree was clean at `e62ddb3f` after the Sokcho roof-span revision. Both tier-two candidates, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs and manifests. The hero, manifest, generator and runtime placement inventories had no Sangju entry or Hwadalli match. Live main and art branch trees had no Hwadalli model. Asset wishlist #63 had no assignees or comments, open issue searches for Hwadalli and 화달리 returned no matches, and open regional PR #73 covers Busan Beomeosa. Cheomseongdae has a dedicated branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Dimensions and construction

| Feature | Source evidence | Export |
| --- | --- | --- |
| Height and crown | The Academy gives an overall height of 6.24 m and a central mast socket 95 mm across and 60 mm deep. The finial is missing. | 6.24 m overall height and an open 95 mm by 60 mm socket. All intermediate course heights are estimates. |
| Single pedestal | The Academy describes corner stones and a center support on each face, a broad four-piece cap, and a low molded footing. | The square footing is estimated at 4.40 m and the cap at 4.27 m. The center supports and cap joints read on both visible faces. The footing courses simplify the individual joints. |
| Storeys and roofs | The first body is markedly taller than the upper two. The lower and middle roofs have five soffit steps each, the top four. Public obliques show straight eave middles and lifted tips. | Body heights are estimated at 1.48, 0.57 and 0.40 m. Roof widths are estimated at 3.10, 2.65 and 2.16 m. The upturn rises approximately 0.08 to 0.12 m just inside the tips. |

[Academy construction record](https://encykorea.aks.ac.kr/Article/E0027339) [KHS designation and photographs](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123701170000&ctptUid=13898859667789200175) [KHS designation approach photo](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021070713455702.JPG) [KHS southeast oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037586569919264&type=T)

## Site and bearing

The designation locates the pagoda in Hwadalli, Sabeolguk-myeon. The Academy places it immediately west of the traditional Sabeolguk royal tomb, and the southeast archive view shows it beside the tiled enclosure. Use the KHS designation map pin `[128.223199, 36.444786]` as the provisional WGS84 location. The centered GLB has a Y=0 base, +Y up and local +Z as the nominal south face. The photo labels establish the approximate approach for comparison. The surveyed footing center, true azimuth and surrounding grade still need independent checks before placement. This contribution covers the pagoda stonework. The separate stone figure, loose stone, rail, and grounds are outside scope. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123701170000) [Academy location and object description](https://encykorea.aks.ac.kr/Article/E0027339) [KHS site photographs](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13921921849344500012&ctptNo=1123701170000&ctptUid=13898859667789200175&nation=&stakeholdersSes=)

## Verification

- The [approach render](sangju-hwadalli-pagoda-approach.jpg) approximates the KHS southeast view. Both show the broad cap over one pedestal, an elongated first body, and three roofs that narrow upward. The model regularizes the edges, pitting and chip damage. [KHS southeast oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037586569919264&type=T)
- The [soffit render](sangju-hwadalli-pagoda-soffits.jpg) shows the stepped bands turning the corner and the raised eave tips above them. Blender ray casts on the reimported GLB sampled the midpoint of every intended riser on all four faces, 56 hits across the three roofs. All matched the modeled spans in the documented 5/5/4 sequence. Three near-tip samples were higher than their corresponding mid-eave samples. Vertical rays at the center and beside the socket hit at 6.18 and 6.24 m respectively. [Academy construction record](https://encykorea.aks.ac.kr/Article/E0027339)

Both views were rendered in Blender 5.3 Cycles from the reimported GLB. The focused validator reported 443,944 bytes, 8,824 triangles, one draw call, zero textures, 4.40 x 6.24 x 4.40 m bounds and Y=0 at the base.

## Next revision round

Queue Beopjusa Palsangjeon in Boeun for the finial support review identified in the Sokcho handoff. Its Blender baseline omits guy wires visible in the April 2006 daylight and March 2013 night photos. Match a roof detail view to each photo, establish the wire count, paths and attachment points, then check the fifth-roof and finial silhouette if supported geometry is added. Preserve the existing 1,231,760-byte, 41,876-triangle, one-draw-call envelope and unplaced status. [Boeun baseline](boeun-beopjusa-palsangjeon.md) [April 2006 daylight photo](https://commons.wikimedia.org/wiki/File:Korea-Boeun-Beopjusa_Palsangjeon_1761-06.JPG) [March 2013 night photo](https://commons.wikimedia.org/wiki/File:%EB%B2%95%EC%A3%BC%EC%82%AC_%ED%8C%94%EC%83%81%EC%A0%84.jpg)
