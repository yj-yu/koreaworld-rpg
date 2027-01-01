# Daeungjeon Hall of Jangansa Temple, Gijang

The worktree was clean at `c717a9d8` after Seogwipo. Both tier-two candidates, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had committed hero GLBs, manifests and Blender generators. No Gijang or Jangansa match appeared in the hero, manifest, generator or placement inventories or in branch history. Wishlist #63 had no comments or assignments for Jangansa, open PR #73 covers Busan Beomeosa, and Cheomseongdae has its own branch. Gijang County is new to the regional hero inventory. The asset covers the hall exterior, its stone podium and the central stair. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

| Evidence | Finding |
|---|---|
| Korea Heritage Service and Gijang County | Treasure 1771, at 482 Jangan-ro in Jangan-eup. The KHS hall locator is **[129.23288681, 35.37486605]**, WGS84 longitude and latitude. The county records three bays along both the front and side, deep double eaves and a hip-and-gable roof. |
| OpenStreetMap hall outline, way 1069633014 v3, 19 February 2025 | The mapped rectangle is about **17.49 x 13.10 m** and centers on **[129.23288585, 35.3748268]**, about 4.4 m south of the KHS pin. Its long courtyard edge and the Academy approach views indicate the front faces **approximately 166° true**, clockwise from north. The mapped boundary is an approximate exterior envelope. |
| KHS accessory record S01 | The full signboard is **1.950 x 0.670 m**. The model represents its shape with plain geometry. |
| Modeled estimates | Final bounds in glTF X/Y/Z are **17.47 x 9.00 x 13.08 m**. The horizontal envelope is fitted to the mapped rectangle. The height, post spacing, platform and stair dimensions, roof rise, bracket dimensions and lattice proportions are photo-based estimates. |

The GLB uses meters and +Y up, with the ground origin at the center of the podium and local +Z facing the courtyard. The OSM center is provisional. Verify the actual podium center, terrain contact and numeric front bearing against survey or independent orthophotography before placement. [KHS designation and map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122117710000&pageNo=1_1_1_0) [Gijang County](https://www.gijang.go.kr/tour/board/view.gijang?boardId=BBS_0000087&dataSid=104&menuCd=DOM_000000306005001001) [OSM mapped hall](https://www.openstreetmap.org/way/1069633014/history/3) [KHS accessory dimensions](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1122117710000&ichaccessoriesUid=13905501618626301413)

## Approach and construction checks

- Compared the [Blender courtyard oblique](gijang-jangansa-daeungjeon-courtyard.jpg) with the Academy's two 2011 courtyard views, media `a15a7ff8` and `1aa3763a`. The high hip-and-gable profile, pronounced eave tip lift, two rafter rows and platform stair are visible across the views. The reimport check samples the ridge, eave center and lifted corner, perimeter columns and all five modeled treads. The individual masonry shapes and stair count are simplified. [Academy photographs and descriptions](https://encykorea.aks.ac.kr/Article/E0048653)
- Compared the [front detail render](gijang-jangansa-daeungjeon-doors-and-brackets.jpg) with the Academy account and foreground view. Each side bay has three leaves, with crossing lattice centered between grid leaves. The four-leaf center bay puts mixed grid-and-cross lattice in its two inner leaves. Reimport rays verify the 3/4/3 leaf separations and projecting front and rear brackets. The intercolumn brackets and two outward steps are simplified, and the exact joinery, floral grilles, painted ornament and rear treatment remain approximate. [Academy construction account](https://encykorea.aks.ac.kr/Article/E0048653)

The renders use the final reimported, quantized GLB. Model surfaces and lattice are original geometry with vertex colors. Focused asset validation passed at **1,179,152 bytes, 33,412 triangles, one draw call and zero textures**, with zero warnings.

## Next regional revision

Keep the Naesosa Three-story Stone Pagoda in Buan next in the queue. Its generator uses a continuous 12 mm drip recess. The Academy confirms the recess, and the January 2024 side and low views show wear along the outer lip. Compare the groove at the corners with a measured underside section or close underside photographs before changing its cross-section or continuity. Render the courtyard silhouette and the underside from the same viewpoints after any supported edit. Preserve the unplaced state and the existing limit of 442,820 bytes, 8,588 triangles, one draw call and zero textures. [Buan baseline and revision](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0012490) [January 2024 site views](https://dapsa.kr/blog/?p=127000)
