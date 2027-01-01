# Former Namchang Station House, Ulsan

## Selection

The worktree was clean at `6fbf3f16` after the Chuncheon Seven-story Stone Pagoda. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed GLBs and manifests, in tier-two queue order. Ulsan had no dedicated hero in the local model, manifest, generator and placement inventory. Live main and regional art branch inventories, open issues and wishlist #63 showed no Namchang assignment. The open regional PR covers Busan Beomeosa. The model covers the 1935 station house and its attached projections. The newer station, separate buildings, ramps, track and retaining walls are outside the scope. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The KHS locator gives the provisional WGS84 pin **[129.283209, 35.417489]** at 40 Namchangyeok-gil, Onyang-eup, Ulju-gun. Ulsan's February 2020 landscape aerial shows the old building on the street side of the rail corridor. The street photos published in September 2026 confirm the surviving exterior. OSM way 154256843 v2 gives a long edge running about 333 degrees true toward the northwest and supports a provisional street-facing normal near 243 degrees true. Its outline is unlabelled and includes an irregular end. Confirm the exact main-block center, finished-wall bearing, threshold and grade before placement. Blender -Y exports as local +Z toward the street. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4412601050000) [Ulsan aerial archive](https://www.ulsan.go.kr/archive/us/cmmPhotoDetail/33960.do) [Street photographs published 24 September 2026](https://pynce43.tistory.com/567148) [OSM outline history](https://www.openstreetmap.org/way/154256843/history/2)

| Feature | Public evidence | Model interpretation |
| --- | --- | --- |
| Building scale | KHS records one timber building, one story and **99.24 m²** of building area. | The main wall rectangle is estimated at 14.0 x 6.76 m. The 6.12 m height, projection sizes and individual spans are estimates. The area boundary of the registry figure needs a measured plan. |
| Street elevation | The street oblique shows a long red gable roof, tall cross-gable, round vent in the visible end gable, red sash, gray base band and shallow hood above the door to the right. | The long roof and taller cross-gable retain distinct profiles. The vent, upper window lights, base band and braced hood are original geometry. The station board is represented by a plain backing. |
| Trackside elevation | The KHS rear photographs show an offset lower gabled bay projecting past the taller gable and a long eave over the adjacent doorway. The closer oblique shows the eave from below. | The lower projecting gable and sloped eave are separate geometry. Their depths, roof valleys, trim and joinery are estimates. Survey capture date and current details at the obscured return remain uncertain. |

[KHS designation and construction description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4412601050000&ctptUid=13898859680470301253) [KHS trackside aerial](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236193016828941&type=T) [KHS trackside eave oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236193250828956&type=T)

## Blender verification

- The [street oblique](ulsan-old-namchang-station-street.jpg) approximates the street photograph's approach. The render shows the long ridge, high cross-gable, red sash, end vent and separate door hood. The eave and cross-gable intersection uses simplified roof geometry. [Street photograph](https://pynce43.tistory.com/567148)
- The [trackside oblique](ulsan-old-namchang-station-trackside.jpg) shows the lower, offset gable in front of the taller gable and above the projecting window bay, with the sloping eave over the left-hand doorway. Six ray checks on the reimported GLB hit the high gable from both approaches, the smaller gable at two heights, and both projecting canopies. [KHS trackside aerial](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236193016828941&type=T)

The focused asset and manifest checks passed with zero warnings. The GLB is 291,760 bytes with 3,756 triangles, one draw call and zero textures. Bounds are 14.87 x 6.12 x 9.09 m in glTF axes, with +Y up and the base at Y=0. Only original geometry and Blender renders are included. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_ulsan_old_namchang_station.py -- --review`.

## Next regional revision

Carry forward former Gokseong Station for the next revision round. The baseline audit flags simplified supports under the main eave. Compare the April 2017 street oblique with the county's opposite approach to establish the support profile and visible bays before changing the generator. Save a below-eave detail and a matching street oblique containing the full roof and offset gable. Preserve the current envelope of 633,108 bytes, 8,098 triangles, one draw call and zero textures, and keep the station unplaced pending the baseline's site checks. [Gokseong baseline](gokseong-old-station.md) [April 2017 street approach](https://commons.wikimedia.org/wiki/File:Oldgokseongst.jpg) [County approach](https://www.gokseong.go.kr/tour/experience/village?idx=9&mode=view)
