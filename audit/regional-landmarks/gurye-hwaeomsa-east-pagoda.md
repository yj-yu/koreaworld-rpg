# East Five-story Stone Pagoda of Hwaeomsa Temple, Gurye

## Selection

The worktree was clean at `89db6b31` after Hwasun Unjusa. The tier-two check found committed GLBs, manifests and generators for Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, in queue order. The local heroes, manifests, generators, audits and placement metadata and the tracked main and art branches showed no Gurye or Hwaeomsa counterpart. Wishlist #63 had no assignees or comments, the open issue search returned no Hwaeomsa or Gurye assignment, and the only open PR covers Busan Beomeosa. Cheomseongdae has a dedicated branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The designation gives 539 Hwaeomsa-ro, Masan-myeon, Gurye, with the WGS84 map locator `[127.497844531907, 35.2569785638374]` in longitude, latitude order. The 2015 photo shows the east tower beside the Daeungjeon approach stair, and the measured report identifies the south courtyard view and east/north obliques. The model uses local +Z for its courtyard review face. Confirm the exact footing center, face azimuth and grade before placement. [Designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123601320000&pageNo=1_1_1_1) [Measured report, printed pp. 177 to 179](https://m.korea.kr/expertWeb/resources/files/data/document_file/2013/%EA%B5%AC%EB%A1%80_%ED%99%94%EC%97%84%EC%82%AC_%EB%8C%80%EC%9B%85%EC%A0%84_%EC%A0%95%EB%B0%80%EC%8B%A4%EC%B8%A1_%EC%A1%B0%EC%82%AC_%EB%B3%B4%EA%B3%A0%EC%84%9C.pdf#page=174)

- **Published dimension.** The Korea Heritage Agency program gives the overall height as 6.4 m. [Agency program transcript](https://uci.k-heritage.tv/resolver/I801%3A1807001-001-V00008)
- **Modeled estimates.** The footing is 2.80 m square. Eave spans are 2.12, 1.70, 1.45, 1.24 and 1.04 m from the bottom up. Course heights, corner lifts, shallow vertical joints and the finial profile are approximate. The model regularizes stone wear and simplifies the differing masonry joints, footing slabs and cap seams. The surrounding courtyard curb and flagstones are outside the exported tower footprint.

## Verification

- The [approach render](gurye-hwaeomsa-east-pagoda-approach.jpg) shows the single broad pedestal, tall inward-tapering first body, five shrinking roof spans and finial seen in the 2015 courtyard photograph. The review camera uses an approximate oblique and a raised viewpoint to show the complete footing. [2015 courtyard photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021042708531402.JPG)
- The [low oblique render](gurye-hwaeomsa-east-pagoda-soffits.jpg) shows the stepped undersides and thin eaves visible in the Academy's upper-body photograph, whose capture date is unspecified. Blender BVH ray casts on the reimported GLB confirmed four ledges on two opposite faces of each roof, all five mid-face eave spans, and a pedestal panel without a central post. Reference photographs were used for visual comparison. The geometry and vertex colors are original. [Academy description and upper-body photograph](https://encykorea.aks.ac.kr/Article/E0064792)
- The focused validator passed with zero warnings. The GLB is 206,484 bytes with 3,596 triangles, one draw call and zero textures. Its Y-up bounds are 2.80 x 6.40 x 2.80 m with the base at Y=0.

## Next regional revision

Queue the Changnyeong Suljeong-ri East Pagoda upper cap, carrying forward the Hwasun audit. The existing generator sweeps one continuous cap profile. Compare the 2018 survey's four-slab plan on printed page 43 with the elevations to identify which joints reach a visible edge before cutting seams. Check the resulting joints in a close oblique and retain the full pagoda silhouette. Keep the 5.75 m height, 561,944-byte and 11,092-triangle budget, one draw call, zero textures and unplaced status. [Hwasun queue entry](hwasun-unjusa-pagoda.md) [Changnyeong baseline](changnyeong-suljeong-east-pagoda.md) [Measured survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)
