# Godae-ri Dolmen at Yanggu Prehistory Museum

## Round and site

The worktree was clean at `aed038fb` after Seogwipo Daejeonghyanggyo Daeseongjeon. Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed hero GLBs, manifests and generators. Local inventory and the remote main and active regional asset trees showed no Yanggu Godae-ri counterpart. Wishlist #63 had no assignees or comments, the open issue search had no Yanggu or dolmen assignment, and the sole open PR covered Beomeosa in Busan. Cheomseongdae has its own branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The subject is the table dolmen relocated to the outdoor Dolmen Park at Yanggu Prehistory Museum. The sign and enclosure identify it in the July 29, 2021 photo sequence. The Korea Heritage Service register also describes a second restored dolmen at the original locality. Its portal thumbnail has a substantially steeper cap and a different enclosure, so the museum sequence and sign establish the modeled display arrangement. The park enclosure, sign and surrounding stones fall outside the modeled structure. [KHS record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2333200090000&ctptUid=13923032583362000117) [Dated museum photos and sign](https://99sangk.tistory.com/4614)

The provisional WGS84 locator is `[127.990422, 38.123582]` at the museum address, 439-52 Geumgangsan-ro. Local +Z faces the opening approached from the sign side. The capstone plan center defines the local origin at display grade, with +Y up in glTF. Placement requires a georeferenced exhibit plan or a site survey that matches the sign-side opening and confirms the base center, bearing and grade. [Official visitor listing](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=75933) [Address locator](https://findby.co.kr/details/24520-518003232022-st-652b3b7d8c641f9e389c3d90)

## Dimensions

| Feature | Published evidence | Model |
| --- | --- | --- |
| Capstone footprint | KHS reports 3.70 x 3.50 m. HeritageWiki and the photographed sign report 3.70 x 3.70 m. | Uses the KHS dimensions pending a surveyed plan. |
| Supports | Two surviving slabs are documented at 1.63 m high. The source gives no exposed-height measurement for the current display. | About 0.86 m modeled grade-to-top, including the overlap with the cap. Hand-estimated from the visible chamber-to-cap proportions in the museum views. No below-grade geometry inferred. |
| Above-grade silhouette | The museum views show a broad, gently uneven cap with fracture layers and appreciable overhang, carried by two deep slabs. | 1.60 m overall height. Cap thickness, slab depth and lean, and fracture geometry are estimates. Fine cracks and lichen are simplified. |

[KHS dimensions](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2333200090000&ctptUid=13923032583362000117) [HeritageWiki measurement and relocation account](https://dh.aks.ac.kr/~heritage/wiki/index.php/고대리_지석묘군) [July 29, 2021 display approaches](https://99sangk.tistory.com/4614)

## Blender verification

- [Park approach](yanggu-godaeri-dolmen-park-approach.jpg) compared with the sign-side view shows the low, wide cap, broad shoulder and fractured lower band. The modeled break is more continuous than the weathered stone in the photo.
- [Opposite chamber oblique](yanggu-godaeri-dolmen-chamber-oblique.jpg) compared with the opposite-end views shows the cap carried by two long slabs with a clear opening between them. The foot profiles and bedding contacts are simplified. Rays on the reimported GLB hit each slab from both directions, clear the center at 0.38 m, and hit the cap overhang beyond both ends. The bounds check confirms the capstone plan dimensions and Y=0 grade.

The original Blender mesh uses painted vertex colors and contains no image data. The focused validator passed at 48,520 bytes, 430 triangles, one draw call and zero textures. Review views are renders of the reimported GLB.

## Next regional revision

Queue Namwon Gwanghallu for the next revision round. The 2015 KHS pond view shows narrow lobed shapes in the painted railing apron. The current `pond_rail` geometry frames rectangular openings. Compare the photograph with the south elevation and obtain a close oblique to distinguish the shape and cut depth. Verify the supported revision from the pond approach and with a close rail render. Preserve the current 1,530,160-byte, 36,824-triangle, one-draw-call envelope and unplaced status. [2015 pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [South elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [Namwon audit](namwon-gwanghallu.md)
