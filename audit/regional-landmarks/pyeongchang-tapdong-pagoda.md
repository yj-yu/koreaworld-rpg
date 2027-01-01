# Tapdong-ri Three-story Stone Pagoda, Pyeongchang

## Selection

The worktree was clean at `0548ec84` after the Geochang round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both have committed hero GLBs, manifests, generators and audits. Searches of hero filenames, manifests, generators, placement metadata and the tracked main and regional art trees found no Tapdong-ri entry or Pyeongchang hero by name. The asset wishlist had no assignees or comments, the Korean and English GitHub searches found no matching issue or PR, and open PR #73 covers Busan Beomeosa. Cheomseongdae has its own branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open art PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The Korea Heritage Service (KHS) lists 330 Tapdong-gil, Jinbu-myeon, and maps the site at provisional WGS84 [128.551444946674, 37.709902087219] in longitude-latitude order. The 2018 Gangwon photographs show the pagoda in the fenced plot by the village complex, and the 2024 public procurement site photograph corroborates the standing structure. The model covers the stone monument and its ground slab. The lawn, fence and neighboring buildings are reference context. Local +Z is the review face, with world azimuth still unresolved. Footing center, grade and true azimuth need confirmation before placement. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113200290000) [Gangwon and Korea Culture Information Service, 2018 photographs, KOGL Type 1](https://www.kogl.or.kr/recommend/recommendDivView.do?division=img&recommendIdx=8664) [2024 site photograph](https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=20240811776&bidPbancOrd=000&fileSeq=125&fileType=&prcmBsneSeCd=05#page=39)

| Published evidence | Model estimates |
| --- | --- |
| The Academy of Korean Studies gives an overall height of 3.70 m. Its account describes a double pedestal, molded upper cap, raised downturned-lotus seat and a tall first body with a sharp reduction above it. | The ground slab spans 1.86 m square and the first body is about 0.88 m wide. Pedestal heights, individual stone spans, lotus lobe count and depth were estimated visually. |
| The Academy describes three soffit courses below each of the thick roof stones, raised corners and a crown comprising a plinth, bowl and flower ornament. | The roof spans are 1.21, 1.08 and 0.97 m from bottom to top. The curvature, course heights and crown profiles were estimated from the photographs. |

[Academy height and construction](https://encykorea.aks.ac.kr/Article/E0058839) [KHS designation photograph, date unspecified](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1637931.jpg)

## Blender verification

- The [full approach render](pyeongchang-tapdong-pagoda-approach.jpg) was compared with the 2018 overview and two portrait obliques (frames 1, 5 and 6). The wide ground slab, stacked pedestal, tall first body, close-set upper stories and rounded crown read from the approach. Separating the bowl and flower made the crown profile closer to the obliques. The model is straighter and smoother than the photographed stone. [2018 full obliques](https://www.kogl.or.kr/recommend/recommendDivView.do?division=img&recommendIdx=8664)
- The [low oblique detail](pyeongchang-tapdong-pagoda-lotus-and-eaves.jpg) shows the raised seat and three courses below the first eave. The carved seat in frame 7 has less regular lobes than the model. The crown and lotus profiles are simplified and the cameras approximate the reference views. Ray casts on the reimported GLB checked three soffit courses per face on all three roofs (36 samples), lip clearance at mid-face and near each corner (24 samples), and the difference between a lotus lobe and its recess (two samples). [2018 lotus close-up](https://www.kogl.or.kr/recommend/recommendDivView.do?division=img&recommendIdx=8664) [Academy construction record](https://encykorea.aks.ac.kr/Article/E0058839)

The focused validator passed with 657,068 bytes, 11,588 triangles, one draw call, zero textures and zero warnings. Exported dimensions are 1.86 x 3.70 x 1.86 m in meters, with +Y up and a centered Y=0 base.

## Next regional revision

Carry forward the Seongjusa central pagoda in Boryeong from the Geochang handoff. The KHS oblique shows a broad irregular break beside the first-story false door, and the current generator uses a 28 mm taper. Check the measured survey and oblique to identify which faces the break crosses and where it meets the carving. Recheck the damaged corner in a close oblique and the whole pagoda from the south approach. Preserve the 3.70 m model height, unplaced status and existing ceiling of 975,956 bytes, 19,284 triangles, one draw call and zero textures. [Geochang handoff](geochang-galgye-pagoda.md#next-regional-revision-after-geochang) [Boryeong baseline](boryeong-seongjusa-central-pagoda.md) [KHS description and survey listing](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123400200000&ctptUid=13898859666949200105) [KHS oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236889510868081&type=T)
