# Iron Flagpole at Yongdusa Temple Site, Cheongju

## Selection and site

The worktree was clean at `973c035c` after Jangseong Naegye-ri. In tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu had committed GLBs, manifests and generators. The local hero, contribution, generator and placement inventories and complete live trees for main, local-assets, regional-landmarks and regional-landmarks-batch-1 showed no Cheongju or Yongdusa asset. English and Korean issue searches showed no competing work. Wishlist #63 had no assignees or comments. The open regional asset PR covers Busan Beomeosa. Cheomseongdae has a dedicated art branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The designation places the flagpole at 48-19 Nammun-ro 2-ga and gives **[127.48975464869, 36.6330873652615]** in WGS84 lon/lat. The front photograph and 2018 survey archive show the extant mast in a sunken enclosure within the downtown pedestrian plaza. The assembly, including the exposed footing, is the asset scope. The plaza, lowered enclosure walls, barriers and signs belong to the site. The origin is beneath the shaft at model ground level, with +Y up and +Z toward the modeled plaza approach. The coordinate is a locator pending independent shaft-center, true face bearing and plaza recess grade checks. [KHS designation and map pin](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113300410000) [2018 survey collection and aerial views](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13983502713834535188&ctptNo=1113300410000&ctptUid=13898859666092200036)

## Dimensions and construction

| Feature | Published or observed evidence | Model estimates |
| --- | --- | --- |
| Shaft | Cheongju City lists a 12.7 m flagpole, nominal 0.43 m cylinder diameter and 0.652 m individual cylinder height. KHS records twenty interlocking tubes. The 2015 front photo shows the slender shaft, narrow seams and rounded top. | The 12.7 m height is used as the model envelope. The exposed cylinders are spaced at 0.629 m above the estimated 0.12 m seat. The exposed pitch accommodates the overlap within the overall height. The slight taper, seam depths and tip radius are visual estimates. |
| Supports and footing | Cheongju City lists 4.2 m granite supports. The front shows shaped tops and the survey detail shows chamfered edges, shallow dressed strips and a low transverse footing. | Support spacing, chamfers, stone contact grade and the 1.59 x 1.56 m maximum horizontal envelope are estimated. Stone wear is simplified. |
| Fastening assembly | KHS describes a bar-like fixture near the tops of the stone posts. The published low oblique exposes the bar across the outer faces, its projecting ends and the collar encircling the mast. | The model uses a collar, paired bars and simple end keepers. Their exact attachment and hidden connections remain uncertain. The third-cylinder inscription relief is omitted pending a dedicated detail pass. |

[Cheongju City dimensions](https://cjyu.cheongju.go.kr/home/sub.do?code1=apply1&menukey=7104&mode=view&sn=663) [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1113300410000&ctptUid=13898859666092200036) [2015 approach photograph](https://www.heritage.go.kr/unisearch/images/national_treasure/2021053109451902.JPG) [Low oblique published in 2020](https://www.koya-culture.com/news/article.html?no=126376)

## Blender verification

- The [plaza approach render](cheongju-yongdusa-flagpole-plaza-approach.jpg) compares with the 2015 front photograph. It shows the shaft rising well above the paired granite posts, with a slim, rounded top and visible section joints. The model stone edges are more regular than the photographed edges.
- The [brace detail render](cheongju-yongdusa-flagpole-brace-detail.jpg) uses the low oblique approach to expose the narrow iron bar crossing both dressed post faces at the collar. The post heads rise above the brace, and the ends project beyond the stone faces. Rays through the support gap verified the bar at its modeled elevation and open space below. Additional rays verified all 19 recessed cylinder joints and both support heights on the reimported GLB.

The focused asset check passed with **242,100 bytes, 5,688 triangles, one draw call and zero textures**. GLB bounds were 1.59 x 12.70 x 1.56 m with the base at Y=0. The original Blender model uses vertex colors. Photographs served as visual references. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_cheongju_yongdusa_flagpole.py -- --review`.

## Next regional revision

Queue the Buan Naesosa pagoda, carrying forward the Jangseong handoff. Compare the same eave corners in the front, side and rear photographs before adjusting localized edge losses. Verify the revised courtyard silhouette and the low view of the affected roof. The underside groove remains approximate until a Naesosa-specific view resolves it. Preserve the 3.46 m height, 1.43 m pedestal span and the existing budget of 442,820 bytes, 8,588 triangles, one draw call and zero textures. Keep the pagoda unplaced pending its documented site checks. [Buan baseline](buan-naesosa-pagoda.md) [2024 courtyard photographs](https://dapsa.kr/blog/?p=127000)
