# Namwon Gwanghallu Pavilion

## Integrated model and placement / 통합 모형과 배치

The [world entry](../../public/data/world-static.json) uses estimated longitude and latitude `[127.3797228, 35.4039449]`. The [model settings](../../public/data/landmarks-meta.json) retain `ry = -0.1262` radians and `yOff = -0.87` m. With north along world -Z, the [loader rotation](../../src/landmarks/index.js) points local +Z toward the pond at about 187.23 degrees. The two edges of [OSM way 666037082](https://www.openstreetmap.org/way/666037082) give about 187 degrees from one outline. These estimates still need independent field confirmation.

The [November 2020 south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) and [April 2016 oblique](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) support a narrow bay at the wall end. The last two axes remain at X 16.06 and 17.35 m. The outer shaft tapers from 0.68 to 0.54 m above a seat whose top is 0.35 m above the base plane. The integrated version uses an estimated base depth of 0.66 m on all four pond-side wing shoes. This keeps the front edge 10 mm inside the existing plinth. The first three feet are 1.02 m wide, the last 0.79 m.

On GLB reimport, opposing rays at seven heights measured the opening. At Y 0.23, 1.45 and 2.88 m the widths were about 0.412, 0.682 and 0.921 m. All 15 apron openings remained clear. The north stair, lower landing near 0.51 m, existing ground contacts and stepped roof were retained. These are local model sections, without a change to the game collider. The file occupies 880,484 bytes with 25,389 triangles, one draw call and no textures.

게임의 추정 중심은 경도 127.3797228도, 위도 35.4039449도다. Y축 회전값 -0.1262라디안을 적용하면 모형의 +Z 방향은 게임 북쪽에서 시계 방향으로 약 187.23도이며 연못을 향한다. 지도 윤곽 한 개의 두 변에서 계산한 약 187도와 대체로 일치한다. 중심과 지면 높이, 방위는 실측 전까지 추정값이다.

요선각 끝 두 기둥의 중심 간격은 1.29 m로 유지했다. 모서리 돌기둥은 폭 0.68 m에서 0.54 m로 좁아진다. 기존 기단을 유지하기 위해 연못 쪽 네 받침돌의 밑면 깊이를 0.66 m로 맞췄다. 앞면이 기단 경계보다 10 mm 안쪽이다. 높이 일곱 곳에서 통로의 양쪽 면을 확인했고 높이 1.45 m에서 모형의 틈은 약 0.682 m다. 북쪽 계단과 지붕 단차, 난간 구멍 15개를 유지했다.

[Passage before](namwon-gwanghallu-integrated-passage-before.jpg), [after](namwon-gwanghallu-integrated-passage-after.jpg) and [pond side](namwon-gwanghallu-integrated-pond-after.jpg).

## Earlier model studies / 이전 모형 검토 기록

The photographs and renders below document successive studies. Dimensions, file sizes and test results in each study apply to the version shown there. The integration checks above describe the current file.

아래 사진과 렌더는 단계별 검토 기록이다. 각 절의 수치와 검사 결과는 해당 시점의 모형에 적용된다. 현재 파일의 수치와 적용 범위는 위 통합 검증을 기준으로 한다.

## Scope and inventory

The worktree was clean at `ee09feb2`. The latest asset commit `cedeeb82` contains tier-two candidate 1, Jecheon Hanbyeongnu. Namwon was next in the queue. The hero GLBs, manifests, generators and placement inventory contained no Namwon Gwanghallu asset. Searches for Gwanghallu and 광한루 returned no issue. Wishlist #63 had no assignment or comments, and the open regional PR #73 covers Busan Beomeosa. The active asset branches and local worktrees were checked for competing work. One new exterior covers the pavilion and its two attached structures within Gwanghalluwon. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Architectural references and dimensions

| Feature | Evidence | Model |
| --- | --- | --- |
| Main pavilion | Heritage register records five front bays, four side bays, a paljak roof and double eaves. AKS describes square stone piers beneath the timber columns. | Six major pond-facing post lines, open undercroft and shallow plinth. |
| Main post grid and deck | A-05 plan scale bar gives about 15.3 x 10.9 m from the outer main post centers. A-06 elevation gives about 2.4 m from grade to the deck and 11.9 m to the raised ridge tips. These are readings rounded from the public survey thumbnails. | 15.30 x 10.90 m grid, 2.37 m deck, 12.00 m overall. |
| East Yoseongak | Three by two bays from the designation account, with an ondol room. A-05 shows the shallower east wing aligned with the pond-side deck and stepped in at the rear. A-06 shows a lower wing roof and a raised joining section. | Approximately 9.7 x 5.45 m at the outer posts. Shared deck, masonry lower enclosure and a lower roof with an intermediate junction. |
| North Wolrang | One by three bays and single eaves. A-05 shows the rear attachment at the middle bay, and A-07 through A-09 show the roof descending in three sections. | Approximately 3.2 x 7.4 m stair post grid and three descending roof sections, with a timber flight to the main deck. |

[KHS digital register](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123502810000&ctptUid=13898859668960200274) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0005330) [Scale-bar survey sheets](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274) [July 2026 designation coverage](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated)

Thicknesses, tile pitch, stone profiles, stair risers, apron openings and exact roof joins are modeling estimates. The bracket carving, decorative paint, doors and plaque lettering are simplified or omitted. Public images and scans were used for observation and scale readings. Meshes and vertex colors were authored in Blender.

## Site and bearing

The heritage register identifies the building at Cheongeo-dong 78, Namwon. The official map control returns WGS84 [127.379771273587, 35.4039546620623], within the main pavilion outline on OSM. The geometry origin is the main plinth center, at ground height. The manifest uses the rounded official locator provisionally.

OSM way 666037082 identifies the same building and shows the stepped east extension. The west-to-east direction of its pond-side edge (nodes 6235574177 to 6235574176) is approximately 97 degrees true, using longitude scaled by cosine of latitude. Its parallel north edge (6235574172 to 6235574173) gives approximately the same bearing. The outward pond-facing normal is therefore about 187 degrees true, consistent with the documented south-facing elevation. OSM is the source of the angular estimate. A georeferenced survey or recent orthophoto is still needed to validate the exact center, angle and grade. Local +Z faces the pond and local +Y is up. [Official map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123502810000&pageNo=1_1_1_1) [OpenStreetMap building](https://www.openstreetmap.org/way/666037082) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright)

## Blender verification

The exported GLB was reimported into Blender 5.3 and rendered with Cycles from four illustrative viewpoints. The camera poses approximate the source approaches. The views isolate the building from the pond, bridge, landscaping and paths.

| View | Comparison |
| --- | --- |
| [South across the pond](namwon-gwanghallu-south.jpg) | KHS's photograph dated 2015 and the July 2026 publication show the long raised central ridge, lifted corners, six pond-side main post lines and the lower attached east wing. The front render was checked against those landmarks. |
| [Southwest](namwon-gwanghallu-southwest.jpg) | The July 2026 KHS photograph from Ojakgyo shows the timber-board end gable above the low hip, paired eave lines, open undercroft and square tapering piers. The oblique render exposes the same construction. |
| [Pond rail and east joint](namwon-gwanghallu-detail.jpg) | The southwest photograph shows a continuous handrail, timber uprights and repeated pierced panels above the raised floor. The render verifies that the model uses openings in the apron below the uprights, continuing toward the masonry-backed wing under the lower roofs. The opening shapes and joint flashing are approximate. |
| [North stair](namwon-gwanghallu-north.jpg) | A-07 through A-09 and the KHS survey archive image show the stair meeting the rear middle bay under three roof sections. The initial model had a continuous flight under those sections, with a landing at deck height. |

[2015 KHS representative photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS pond approaches published 2026-07-01](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated) [KHS survey archive stair photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453162556246907&type=T)

The focused landmark check passed with 37,301 triangles, one draw call, zero embedded images, base Y=0 and bounds 30.23 x 12.00 x 22.41 m. The GLB is 1,540,380 bytes and uses supported position quantization.

## Main ridge revision

At clean head `eb5269de`, the last asset commit covered Danyang Hyangsan-ri. Both tier-two entries already had committed assets, and the Danyang audit queued this Namwon revision. The inventory and active art branches showed one Gwanghallu asset. Wishlist #63 had no assignees or comments, and the open regional PR #73 covered Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The top edge of the main ridge rises gradually from its center to both tips in the 2000 south elevation A-06 and the 2015 pond-side photograph. The baseline kept the center nearly flat and concentrated the rise at the ends. At halfway from center to tip, it had 0.038 m of its 0.60 m center-to-tip rise. The revised quadratic gives 0.15 m at that point and blends into the hip shoulder through the upper tile courses. The curve, symmetry and retained 0.60 m rise are modeling estimates. The survey thumbnail establishes the broad profile. Individual ridge-end shapes and asymmetry still need higher-resolution evidence. [A-06 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [2015 pond-side photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg)

- [Baseline south](namwon-gwanghallu-south.jpg) and [revised south](namwon-gwanghallu-ridge-south.jpg) use the same approximate approach. The revised silhouette shows the broader ridge sag above the double eaves, open undercroft and lower east wing. The intermediate roof still steps down from the main roof to the wing as visible in A-06.
- [Baseline southwest](namwon-gwanghallu-southwest.jpg) and [revised southwest](namwon-gwanghallu-ridge-southwest.jpg) use the same approximate oblique camera. The revised GLB still shows the boarded end gable above the lower hip and the paired eaves, with the east wing meeting the raised deck. The overlaps and timber decoration are simplified. [Published southwest view from Ojakgyo](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated)

The revised views are Cycles renders of the final GLB reimported into Blender. A small increase in mesh simplification keeps the export within its previous envelope. The focused validator passed with zero warnings at 1,530,160 bytes, 36,824 triangles, one draw call, zero textures and bounds of 30.23 x 12.00 x 22.41 m with a Y=0 base.

## Pond-side railing apron revision

The worktree was clean at `fb15f054` after Daegu's former Banyawol Station. The GLB and manifest inventory showed that Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed assets. Wishlist #63 had no assignees or comments, the open regional PR covered Busan Beomeosa, and the open issue search for Gwanghallu and 광한루 returned no matches. This revision follows the [Dongducheon handoff](dongducheon-normash.md) in a different city from the latest asset round. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The full-resolution 2015 KHS front photograph shows a green apron board between each pair of red stiles, with a wide central lobe and two smaller side lobes. The south elevation establishes the apron band above the deck and its continuation toward the east wing. The KHS oblique published on 24 April 2026 shows the band under the handrail and the same raised pavilion, open undercroft and lower east roof from Ojakgyo. The exact board thickness, cut profile and corner joinery are unresolved. The updated pond-facing runs use 39 cut-through boards in the existing model's rail spacing. At the modeled pitch of roughly 0.67 m, each simplified opening is about 0.28 m wide and 0.09 m high in a 0.055 m thick board. All these dimensions and the board count are modeling estimates. [2015 KHS front photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [KHS south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [KHS oblique published by Dong-A Ilbo](https://www.donga.com/news/Culture/article/all/20260424/133805970/1)

- [Baseline apron](namwon-gwanghallu-apron-baseline.jpg) and [revised apron](namwon-gwanghallu-apron-detail.jpg) are matched Cycles renders of the reimported GLBs. The close oblique shows the modeled cut walls in the lobed openings. On the revised GLB, 273 short rays checked the unobstructed center and side lobes, the solid valleys and the solid bands above and below on all 39 pond-facing panels.
- The [revised south approach](namwon-gwanghallu-apron-south.jpg) was compared with A-06 and the KHS photographs for the broad main-ridge curve, lifted corners, tall posts, open undercroft and stepped east wing. Camera poses are illustrative. Export simplification was adjusted to stay inside the existing asset envelope.
- Focused asset validation passed with 1,524,756 bytes, 36,679 triangles, one draw call and zero embedded images or warnings. Bounds are 30.23 x 12.00 x 22.41 m in X/Y/Z with the base at Y=0. The provisional origin `[127.379771, 35.403955]`, estimated pond-facing bearing of 187 degrees true and ground grade still need independent georeferenced confirmation.

## West railing / 서쪽 난간

The [KHS west view](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=4&isDetail=true) and [west elevation A-08](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) place the rail below the boarded gable, with the stair wing at left. The [southwest photograph published on 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1) resolves 17 dark lobed openings between red uprights. The west photograph has no confirmed capture date. The count agrees with the model. Equal spacing over 11.50 m, a 0.284 x 0.090 m cut and 0.055 m thickness are estimates using the pond-side profile. The rear pattern remains unresolved.

[Before](namwon-gwanghallu-west-before.jpg) and [after](namwon-gwanghallu-west.jpg) show the same west section at 42 mm, from Blender XYZ (-11, -3, 2.32) toward (-7.99, -1.4, 2.69). The separate strips left rectangular gaps. The revised boards enclose each cut and expose its interior walls. The [southwest approach](namwon-gwanghallu-ojakgyo.jpg) retains the lifted ridge ends, open stone and timber supports and lower connected east roof seen from Ojakgyo. The camera is illustrative. The [OSM outline](https://www.openstreetmap.org/way/666037082) gives 97.0 degrees true along both edges identified above, hence about 187 degrees toward the pond. The plinth center, grade and bearing still need survey confirmation.

Blender reimport checks used 0.076 m rays centered across the board thickness. Four samples per opening checked clear space at the center, upper center and side lobes. Four checked solid material at the two valleys and above and below the cut. All 448 passed across 17 west and 39 pond panels. Longer rays can reach posts behind the pond rail. With the packing error limit adjusted from 0.005 to 0.006, the watermarked GLB uses 1,500,448 bytes, 36,225 triangles, one draw and no textures. Bounds remain 30.23 x 12.00 x 22.41 m, Y up, base Y=0.

국가유산청 서측 사진과 좌측면도로 난간 위치를 확인했다. 2026년 4월 24일 공개된 오작교 쪽 사진에서 서쪽 투각 17개를 세어 기존 사각 틈을 세 갈래 투각으로 바꿨다. 간격 0.676 m, 구멍 0.284 x 0.090 m, 판 두께 0.055 m는 추정이다. 같은 시점에서 수정 전후를 비교하고 남서쪽에서 용마루와 기둥, 동쪽 지붕 연결을 살폈다. 다시 불러온 모델의 서쪽과 연못 쪽 판 56개에서 광선 검사 448건을 통과했다. 연못 방향은 약 187도로 추정했다.

## Yoseongak east railing / 요선각 동쪽 난간

The [November 2020 east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) shows the short railing below the lower gable, in front of the main roof and descending stair. In the [KHS right-side photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=5&isDetail=true), nine panels run between the corner uprights. The last opening is foreshortened. The photo has no confirmed capture date. The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) and [southwest view published 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1) support the pierced band and overall roof and column arrangement. The east cuts borrow the pond profile. Their three lobes, 0.280 x 0.090 m opening, 0.055 m depth and uniform 0.666 m pitch are estimates.

[Before](namwon-gwanghallu-east-return-before.jpg) and [after](namwon-gwanghallu-east-return.jpg) use the same 53 mm Blender camera at (21.3, -4.6, 2.26) aimed at (17.72, -3.31, 2.73). The former strips left rectangular gaps and exposed overlapping edges. Each revised board encloses one opening. The [east view](namwon-gwanghallu-east-elevation.jpg) checks the nine panels and stepped roofs against A-09. The [southeast view](namwon-gwanghallu-southeast.jpg) shows the raised main ridge ends, pier lines, lower wing junction and continuous pond rail. Views are illustrative. The rear apron pattern and exact roof intersections remain unresolved.

On reimport, eight 0.076 m rays per board checked the center, high center, side lobes, valleys and solid margins. All 520 passed across 9 east, 39 south and 17 west boards. Continuous strips on the remaining runs remove internal faces. The watermarked GLB uses 1,262,284 bytes, 35,532 triangles, one draw and no images. The two edges of [OSM way 666037082](https://www.openstreetmap.org/way/666037082) listed above give 96.99 and 96.98 degrees true respectively.

2020년 11월 우측면도 A-09에서 낮은 합각 아래 난간 위치를 확인했다. 촬영일이 확인되지 않은 국가유산청 우측 사진에서 모서리 사이 판 아홉 개를 세었다. 2015년 정면과 2026년 4월 공개된 남서쪽 사진을 참고해 연못 쪽 투각을 동쪽까지 이었다. 세 갈래 모양, 구멍 0.280 x 0.090 m, 두께 0.055 m와 간격 0.666 m는 추정이다. 같은 시점의 전후 화면과 동쪽 및 남동쪽 렌더에서 용마루, 기둥, 지붕 연결과 난간을 확인했다. 다시 불러온 판 65개의 광선 검사 520건을 통과했다. 뒤쪽 판 모양과 지붕 접합부는 미확인이다. 연못 방향은 약 187도로 추정했다.

## Wolrang from the west / 서쪽에서 본 월랑

The November 2020 KHS [rear A-07](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T), [west A-08](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) and [east A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) show a centered entry hip and three descending eaves. The [west approach published 25 September 2020](https://bergen.tistory.com/243) shows the upper screen with a clipped lower corner, vertical bars above it and two level rail runs. The [opposite KHS view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453162556246907&type=T) confirms the profile. Photo capture dates are unknown. The [north photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=3&isDetail=true) shows the exposed end gable above the hip.

[Before](namwon-gwanghallu-wolrang-before.jpg) and [after](namwon-gwanghallu-wolrang-after.jpg) use a 45 mm camera at Blender (-16, 10, 1.65) looking at (0, 9.7, 3.1). Three overlapping complete hips and a diagonal rail obscured the bay changes. The upper covers now lap over the next roof and only the entrance has a hip. The [rear oblique](namwon-gwanghallu-rear-after.jpg) checks the descent behind the wing. The [pond approach](namwon-gwanghallu-pond-after.jpg) retains the lifted ridge tips, open pier bays, lower east junction and pierced rail seen in the same September publication.

A [secondary account](https://bae6607.tistory.com/7496430) describes two flights of five. The landings at 0.35, 1.36 and 2.37 m, 0.28 m going, 0.202 m rise, rail spacing and hidden roof overlaps are estimates. Verify with an interior section before modeling access. Reimport rays checked ten treads and three landings to 10 mm, plus six solid and open samples on each side. All 25 passed. The packed GLB retains the original bounds at 1,087,496 bytes, 30,809 triangles, one draw and zero textures. Recomputing the two OSM edges above gave 96.99 and 96.98 degrees true. The inferred pond normal of 187 degrees remains provisional.

2020년 11월 배면도와 양쪽 측면도, 2020년 9월 25일 공개된 서쪽 사진과 국가유산청 반대편 사진을 대조했다. 사진 촬영일은 미확인이다. 입구 쪽에만 합각과 추녀를 남기고 위쪽 지붕 두 단을 겹쳤다. 경사 난간을 수평 난간 두 줄로 바꾸고 윗칸에 아래 모서리가 꺾인 판벽과 살대를 넣었다. 계단 두 구간 각 다섯 단은 답사 기록을 따랐다. 계단참 높이 0.35, 1.36, 2.37 m와 디딤판 깊이 0.28 m, 단높이 0.202 m, 난간 간격과 지붕 이음은 추정이다. 같은 시점의 전후 화면과 뒤쪽 사선, 연못 쪽에서 지붕선과 기둥, 익랑과 난간을 확인했다. 다시 불러온 모형에서 광선 검사 25건을 통과했다. 연못 방향은 약 187도로 추정한다.

## Apron boards beside Wolrang / 월랑 양옆 난간판

The [November 2020 KHS rear elevation A-07](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T) places two rail runs either side of the stair. The [KHS rear photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=3&isDetail=true) shows the green band. In the [north approach published 25 September 2020](https://bergen.tistory.com/243), look past the lower gate in 20200920_122539.jpg. Both sides have a large central lobe flanked by two smaller lobes. The filename suggests 20 September, with no independent capture date. The photograph does not establish the full count or exact contour.

[Before](namwon-gwanghallu-north-boards-before.jpg) and [after](namwon-gwanghallu-north-boards-after.jpg) face the west run from Blender XYZ (-4.4, 9.6, 2.32) at 38 mm. Rectangular slots extended almost to the posts. Ten pierced boards per side now occupy the existing spacing. Pitches of 0.649 m west and 0.636 m east, 55 mm thickness, 90 mm opening height and paint are estimates. Internal board ends and buried bottom faces were omitted. In the [pond view before](namwon-gwanghallu-pond-check-before.jpg) and [after](namwon-gwanghallu-pond-check-after.jpg), the raised ridge tips, open column bays, lower wing connection and pond rail retain their profile. Compare the [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) and the wider pond view in the September account. The carved borders and painted outlines remain simplified.

On the reimported GLBs, 76 mm rays crossed each board perpendicular to its face. At 185 mm above the deck, test the center and solid margins at 30% of pitch either side. At 12 mm higher, test both lobes at 15.5%. At 36 mm higher, test the open center and solid valleys at 9%. Across 85 boards the baseline missed 80 solid samples on the rear runs. All 680 revised samples passed. The focused check returned 1,076,092 bytes, 30,666 triangles, one draw and no images. Rechecking the two [OSM edges](https://www.openstreetmap.org/way/666037082) above gave 96.99 and 96.98 degrees true. The pond normal remains about 187 degrees.

2020년 11월 국가유산청 배면도 A-07에서 계단 양옆의 난간 위치를 확인했다. 2020년 9월 25일 공개된 북쪽 사진에서 가운데가 크고 양옆이 작은 투각 구멍이 보인다. 파일명은 9월 20일을 가리키지만 촬영일은 별도로 확인하지 못했다. 직사각형 틈을 투각 판으로 바꿨다. 양쪽 각 열 장, 서쪽 간격 0.649 m와 동쪽 0.636 m, 두께 55 mm와 구멍 높이 90 mm, 색과 윤곽은 추정이다. 연못 쪽 전후 화면에서 용마루 양 끝, 기둥 사이, 익랑 연결과 난간을 비교했다. 다시 불러온 모형에서 판 85장의 광선 검사 680건을 통과했다. 연못 방향은 약 187도로 추정했다.

## East wing roof junction / 동쪽 익랑 지붕 연결부

The November 2020 KHS [south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows the upper ridge dropping about 11 pixels near the join, with a 10 m scale bar about 162 pixels long. The lower edge continues out to the east corner. In the [east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T), two gable peaks sit above one low eave. The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) confirms the main roof overlaps the wing. Trees hide part of the junction. The drawings give a stronger constraint on its profile.

| Blender view | Before | After |
| --- | --- | --- |
| Pond, five bays and raised rail | [Front](namwon-gwanghallu-step-front-before.jpg) | [Front](namwon-gwanghallu-step-front-after.jpg) |
| Looking west along the ridges | [East](namwon-gwanghallu-step-east-before.jpg) | [East](namwon-gwanghallu-step-east-after.jpg) |
| Junction from (23, -31, 12) toward (11, -4, 7), 11 m frame | [Detail](namwon-gwanghallu-step-joint-before.jpg) | [Detail](namwon-gwanghallu-step-joint-after.jpg) |

Two overlapping hip roofs produced an extra turned-up corner. The revised slopes meet below a narrow timber gable. The step at local X 11.32 m drops from 9.31 to 8.64 m at the ridge centerlines. That 0.67 m difference, the 4.98 m eave datum, rear symmetry and hidden intersection with the main roof are estimates. The front and east views retain the raised main ridge tips, open column spacing, pond rail and lower wing.

On both reimports, cast down from Blender Z 14 m at X 10.65, 10.95, 11.15, 11.50, 11.80, 12.10, 12.35 and 12.60 m. At Y -7.12 and 1.68 m the old surface peaked at 5.948 m before falling to about 5.01 m. All 16 new samples hit at 5.008 m. At Y -2.72 m the revised ridge falls from 9.395 to 8.704 m across the join. Five main ridge samples at Y 0 and X 0, +/-3.5 and +/-7 m were unchanged to 1 mm. The asset uses 919,832 bytes, 26,529 triangles, one draw and no images. The two OSM edges above still give 96.99 and 96.98 degrees true.

2020년 11월 국가유산청 정면도 A-06에서 익랑 용마루는 한 단 낮아지고 아래 처마는 동쪽 끝까지 이어진다. 우측면도 A-09에서 박공 두 개가 한 처마 위에 보인다. 2015년 연못 쪽 사진에서는 나무가 연결부 일부를 가린다. 두 지붕이 겹쳐 생긴 여분의 처마 모서리를 없앴다. 연결 위치 X 11.32 m, 용마루 단차 0.67 m, 처마 높이 4.98 m와 뒤쪽 형상은 추정이다. 정면, 동쪽과 사선에서 전후 모습을 대조하고 각 모형에서 광선 29개로 처마와 용마루를 확인했다. 본루 기둥 간격과 연못 쪽 난간을 유지했다.

## Pond rail spacing / 연못 쪽 난간 간격

In the [2015 KHS pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg), count the pierced boards from the west corner. In the 4000 px photograph, every fourth interval ends near image X 1315, 1756, 2205, 2652 and 3052 px, lining up with the columns behind. The [November 2020 south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows the same rhythm, including a narrower eastern bay. The west rail starts outside the first post. Shadows and foliage obscure the wing end.

The [old rail](namwon-gwanghallu-spacing-rail-before.jpg) had 24 equal main panels and an extra junction at X 8.02 m. The [revised rail](namwon-gwanghallu-spacing-rail-after.jpg) divides each run into four, from X -8.02 through -4.77, -1.53, 1.66, 4.77 and 7.65 m. Pitches of 0.8125, 0.8100, 0.7975, 0.7775 and 0.7200 m are estimates from the existing grid. The wing shares the last upright and continues to X 17.72 m in 15 estimated intervals. The [old](namwon-gwanghallu-spacing-pond-before.jpg) and [new elevations](namwon-gwanghallu-spacing-pond-after.jpg) retain the lifted main ridge, six column lines, raised floor and stepped wing roof.

Blender orthographic frames look along +Y from (0, -36, 2.8) at 16.9 m width and (4, -46, 6) at 33 m. On each reimport, scan from X -8.15 to 17.84 m every centimetre at Y -6 and Z 2.8 m, range 0.265 m. The 40 upright locations became 36. At Z 2.555 m each panel midpoint was clear and each 22 percent point hit wood, across 39 old and 35 new openings. The packed model uses 908,304 bytes, 26,133 triangles and one draw. Independent calculations on the two OSM edges above give 96.99 and 96.98 degrees true.

2015년 국가유산청 연못 사진과 2020년 11월 정면도 A-06에서 서쪽 모서리부터 동쪽 연결 기둥까지 본루 다섯 칸마다 난간판 네 개를 확인했다. 같은 간격의 24개를 20개로 바꾸고 익랑과 연결 기둥을 공유했다. 간격 0.7200~0.8125 m와 나무에 가린 익랑 쪽 15개는 추정이다. 블렌더에서 전후 정면과 상세 화면을 비교해 용마루, 기둥 여섯 줄과 익랑의 단차를 확인했다. 다시 불러온 모형에서 난간 기둥 위치는 40곳에서 36곳으로 줄었고 난간판 35개의 중앙은 모두 뚫려 있다. 지도상 두 변의 방위각은 96.99도와 96.98도다.

## Pond title board / 연못 쪽 현판

The [KHS sign plan](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?ctptNo=1123502810000&type=A&locationNo=1&atype=배치도) places S33 on the outside of the middle south bay. S45 also reads 廣寒樓 but hangs inside near the north stairs. The [S33 detail](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?ctptNo=1123502810000&type=AL&locationNo=1&uniqueNo=S33) shows white characters read from right to left on a black field within a plain brown frame. The lettering uses original straight strokes. The detail has no confirmed capture date.

The [register](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123502810000&ctptUid=13898859668960200274) lists 2980 by 1830 mm outside and 2920 by 1770 mm inside. In the [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) at 1500 px wide the frame spans about 155 by 59 px, nearly filling the central bay. The [November 2020 elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) also shows a shallow rectangle. Use the recorded widths and estimate the visible height as 2.98 x 59 / 155, about 1.14 m. The 1.08 m field height, 5.10 m mounting center and 28 mm recess are estimates pending a measured section. Foliage hides the east rail end in the photograph. Retain 15 estimated panels pending a clear dated oblique.

[Detail before](namwon-gwanghallu-title-detail-before.jpg) and [after](namwon-gwanghallu-title-detail-after.jpg) look along Blender +Y from (0.065, -46, 5.10) at 4.1 m orthographic width. On each GLB reimport, scan at 1 mm intervals from Y -6.5 toward the board for 0.8 m at Z 5.02 and X 0.07 respectively. The blank 2.20 by 0.61 m board now spans X -1.424 to 1.555 and Z 4.531 to 5.669 m. The three characters remain legible after packing. [Pond before](namwon-gwanghallu-title-pond-before.jpg) and [after](namwon-gwanghallu-title-pond-after.jpg) from (4, -46, 6) at 33 m width retain the lifted ridge ends, six main column lines, stepped wing and continuous pierced rail. Recomputing the two OSM edges above gives 96.99 and 96.98 degrees true.

국가유산청 배치도에서 남쪽 중앙 칸 바깥 현판은 S33이다. 같은 이름의 S45는 북쪽 계단 근처 안쪽에 있다. S33의 외곽과 안쪽 너비는 기록값 2.98 m와 2.92 m를 썼다. 기록된 높이 1.83 m는 2015년 연못 사진과 2020년 11월 정면도 비례와 달라 사진에서 보이는 높이를 1.14 m로 추정했다. 중심 높이 5.10 m와 홈 깊이 28 mm도 추정이다. 검은 바탕의 흰 글자는 오른쪽부터 읽도록 직선으로 단순화했다. 블렌더에서 전후 모형을 다시 불러와 현판 크기와 글자, 용마루와 기둥 여섯 줄, 익랑 연결부와 난간을 대조했다. 나무에 가린 익랑 끝은 난간판 15개 추정을 유지한다. 지도상 두 변의 방위각은 96.99도와 96.98도다.

## Corner eave supports / 처마 활주

The [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows two slender red poles with pale flared stones on wider steps. At 1250 px image width the visible stone rises about 30 px beside a roughly 100 px deck rise. The November 2020 [south A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) and [rear A-07](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T) show the poles reaching the raised corners. The pond view gives only a rough scale because the feet are closer to the camera. The 0.66 m stone, 0.48 m step width, 0.20 m nominal shaft diameter and sloping 0.22 by 0.20 m timber seat are estimates. The joint is hidden. The rear feet use the front profile by analogy.

| Blender orthographic view, XYZ in m | Before | After |
| --- | --- | --- |
| Pond (4, -46, 6) toward (4, 0, 6), width 33 | [Front](namwon-gwanghallu-corner-pond-before.jpg) | [Front](namwon-gwanghallu-corner-pond-after.jpg) |
| Southwest (-12, -8.1, 2.5) toward (-9.16, -7.52, 6.29), width 2 | [Post head](namwon-gwanghallu-corner-seat-before.jpg) | [Seat](namwon-gwanghallu-corner-seat-after.jpg) |
| Southwest (-11, -11, 1.1) toward (-9.16, -7.52, 0.45), width 1.5 | [Taper](namwon-gwanghallu-corner-shoe-before.jpg) | [Step and shoulder](namwon-gwanghallu-corner-shoe-after.jpg) |

On GLB reimport the old poles ended at Z 6.270 m below the roof skin at 6.469 m, or 6.537 m at the southeast. At X +/-9.16 and Y +/-7.52 (southeast Y -7.34), cast 0.5 m along +X starting 0.25 m west of each axis at Z 6.28 to 6.36 in 0.02 m steps. Hits rose from 0 to 20 of 20. Downward rays 0.12 m east of each axis hit all four stone tops at 0.660 m. The front keeps its curved ridge, six column lines, pierced rail and stepped east wing. Foliage still prevents a reliable count at the east end. Keep 15 wing panels provisional.

The two OSM edges cited above give 96.990 and 96.985 degrees true before rounding to the estimated 187 degree pond normal. The provisional center [127.379771, 35.403955], grade and bearing still need independent confirmation. Shared capitals and removal of enclosed faces keep the GLB at 900,584 bytes, 25,747 triangles, one draw and no images.

2015년 연못 사진에서 활주 아래 넓은 받침과 불룩한 초석을 확인했다. 2020년 11월 정면도와 배면도에서 활주가 처마에 닿는다. 초석 높이 0.66 m, 받침 너비 0.48 m, 기둥 지름 0.20 m와 경사재 단면 0.22 x 0.20 m는 추정이다. 가려진 결구와 뒤쪽 초석은 단순화했다. 네 활주 위의 빈틈을 가로지른 광선 20개가 수정 후 모두 목재에 닿았다. 정면에서 휜 용마루, 기둥 여섯 줄, 난간과 익랑 지붕 단차를 확인했다. 나무에 가린 익랑 난간판 15개는 추정이다.

### East wing corner supports / 동쪽 익랑 활주

In the [KHS east photograph, date unknown](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=5&isDetail=true), two slim red poles stand outside the nine-panel return on pale flared feet. The [November 2020 east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) separates the near pair from the taller main roof supports. In [A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) the outer pole stands beyond the rail end. It is distinct from the last upright. The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) loses that end behind leaves. The east photo looks along the pond rail, so its 15 intervals remain estimated.

Compare the east [before](namwon-gwanghallu-wing-poles-east-before.jpg) and [after](namwon-gwanghallu-wing-poles-east-after.jpg) from Blender (36, -5.4, 1.65), 43 mm. The new pair bounds the lower gable. The pond [before](namwon-gwanghallu-wing-poles-pond-before.jpg) and [after](namwon-gwanghallu-wing-poles-pond-after.jpg) from (6, -53, 2.1), 51 mm, retain the shallow ridge sweep, six main post lines and stepped wing. Both cameras are approximate. On each import, cast 1 m toward -X from X 19 at Blender Y -6.71 and 1.27, heights 0.07, 0.45, 0.60, 1.50, 2.70, 3.90, 4.75 and 4.90 m. Hits rose from zero to 16. The ridge at X -7, 0 and 7 remains 12.00, 11.40 and 12.00 m to two decimals.

The 0.54 m stone height, 0.46 m foot width, 0.184 m lower shaft diameter, 4.89 m seat center and hidden joints are estimates. Removing duplicate rail posts and buried plank and infill faces keeps the model at 899,796 bytes, 25,733 triangles and one draw. The map edges above agree on an approximate bearing but do not independently establish the surveyed axis or grade.

국가유산청 동쪽 사진과 2020년 11월 도면 A-09에서 익랑 난간 바깥에 흰 초석과 붉은 활주 두 개가 보인다. A-06의 바깥 활주는 난간 끝 기둥과 별개다. 2015년 연못 사진은 나뭇잎에 가리고 동쪽 사진에서는 난간이 겹쳐 보여 연못 쪽 15칸은 추정으로 유지했다. 초석 높이 0.54 m와 밑너비 0.46 m, 기둥 아래 지름 0.184 m, 받침목 중심 높이 4.89 m와 결구는 추정이다. 동쪽과 연못 쪽 전후 화면에서 본루 용마루와 여섯 기둥 줄, 익랑 지붕 단차를 대조했다. 두 활주를 가로지르는 광선 16개가 수정 전에는 모두 통과했고 수정 후에는 모두 닿았다.

## Pond pier profiles / 연못 쪽 돌기둥

In the [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg), the two middle shafts are about 70 px wide at the deck and 100 px at the platform against about 445 px between centers. Applying the estimated 3.19 m central bay gives roughly 0.50 and 0.72 m. All four inner piers meet the platform without visible steps. The two corners have wider, irregular footings. A short red timber end sits below the rail at each shaft. The [November 2020 A-06 elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) confirms the six axes and the broader corner bases. The foliage still obscures the wing rail end in the photograph. Keep its 15 panels provisional.

The model uses estimated lower and upper widths of 0.71 and 0.51 m inside, 0.77 and 0.58 m at the corners. The rectangular 0.94 x 0.88 x 0.20 m shoes simplify uneven stone. The estimated 11.80 m platform depth supports their edges. Timber ends are estimated at 0.135 x 0.235 x 0.18 m. The photograph does not resolve their internal joints or the hidden foundation.

[Detail before](namwon-gwanghallu-pier-detail-before.jpg) and [after](namwon-gwanghallu-pier-detail-after.jpg) use Blender XYZ (-6.7, -16, 1.15) toward (-3.96, -5.45, 1.65), 38 mm. On both GLB imports cast along +Y from Y -9 at the six main post centers. At height 0.25 m all six fronts were at -5.835 m. Now the corners are at -5.890 and the four inner faces at -5.801 m. At 2.13 m all six hits move from stone at -5.689 to timber at -5.848 m.

[Elevation before](namwon-gwanghallu-pier-elevation-before.jpg) and [after](namwon-gwanghallu-pier-elevation-after.jpg) use (5, -53, 2.1) toward (5, 0, 5.9), 51 mm. The column rhythm, pierced rail and stepped wing remain visible. Downward rays at X -7, 0 and 7 on Y 0 still give 11.996, 11.403 and 11.996 m. The two OSM edges listed above yield pond normals of 186.990 and 186.985 degrees true. They share one footprint. Export cost is 898,904 bytes, 25,710 triangles, one draw and no images.

2015년 국가유산청 연못 사진에서 가운데 돌기둥 두 개의 간격은 약 445픽셀이고 위아래 폭은 약 70픽셀과 100픽셀이다. 가운데 칸 너비 추정값 3.19 m를 기준으로 안쪽 네 기둥의 아래와 위 폭을 0.71 m와 0.51 m로 잡았다. 모서리 두 기둥은 0.77 m와 0.58 m로 잡고 사진과 2020년 11월 정면도 A-06에 보이는 넓은 받침을 남겼다. 받침 0.94 x 0.88 x 0.20 m, 기단 깊이 11.80 m, 붉은 목재 끝 0.135 x 0.235 x 0.18 m는 추정이다. 돌의 굴곡은 단순화했고 결구는 보이지 않는다. 나뭇잎에 가린 익랑 난간은 15칸 추정을 유지한다.

전후 모형을 다시 불러와 높이 0.25 m에서 모서리 받침과 안쪽 기둥의 차이를 확인했다. 높이 2.13 m에서 여섯 광선이 모두 수정 전에는 돌에, 수정 후에는 목재에 닿았다. 정면에서 용마루 세 지점의 높이와 기둥 배열, 난간, 익랑 단차를 확인했다. 같은 건물 윤곽 두 변에서 구한 방위는 약 187도다.

### Yoseongak pond wall / 요선각 연못 쪽 벽

The [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows irregular stones in warm joints behind the first two wing piers. Large stones sit low and the courses narrow toward the deck. The [November 2020 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows the wall under the enclosed room and open space at the end. The outer prop in [A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) is separate from the rail. Foliage still prevents a full count in the dated photograph. Retain 15 wing panels as an estimate.

[Detail before](namwon-gwanghallu-fieldstone-before.jpg) and [after](namwon-gwanghallu-fieldstone-after.jpg), Blender camera (12, -13, 1.1) toward (12.95, -5.1, 1.34), 42 mm. Six regular courses nearly flush with the pier axes become eight irregular courses set back an estimated 0.33 m. Face relief of 3 mm, colors, stone outlines and the simplified returns are inferred. On each packed import, 200 pond rays at 1 cm intervals from X 10.75 m sampled each of eight heights from 0.36 to 2.18 m. The new wall returned both mortar and stone at every height, with 189 to 192 stone hits per row.

[Overview before](namwon-gwanghallu-wing-overview-before.jpg) and [after](namwon-gwanghallu-wing-overview-after.jpg), (18, -50, 3.1) toward (5, 0, 5.6), 48 mm. The five main bays, stepped wing roof and continuous pond rail remain visible. At X -7, 0 and 7 m the ridge still reaches 11.996, 11.403 and 11.996 m. Rechecking the two OSM edges above gives 186.990 and 186.985 degrees true. The export uses 889,212 bytes, 25,604 triangles, one draw and no images.

2015년 국가유산청 연못 사진과 2020년 11월 정면도에서 요선각 방 아래의 벽과 끝의 열린 공간을 확인했다. 돌기둥 뒤로 큰 돌이 아래에 놓이고 위로 갈수록 돌이 얇아진다. 붉은 흙빛 줄눈과 불규칙한 여덟 단, 기둥 중심에서 안쪽으로 0.33 m 떨어진 벽면, 3 mm 돌출과 옆면은 추정이다. 바깥 활주와 난간 끝은 구별되지만 잎에 가린 난간판 수는 15개 추정으로 유지한다.

전후 모형을 다시 불러와 높이 여덟 곳에서 각각 광선 200개로 검사했다. 수정 후 모든 높이에서 돌과 줄눈이 구분된다. 사선에서 본루 다섯 칸, 익랑 지붕 단차와 난간을 확인했다. 용마루 세 지점 높이는 그대로다. 같은 건물 윤곽 두 변의 방위는 약 187도다.

### Pond handrail supports / 연못 쪽 난간 받침

The [2015 KHS front photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows flat red faces, green shoulders widening directly below the rail and a narrow dark band across each joint. Near the middle, a shoulder spans about 22 pixels and a stem 13 pixels against a pitch of about 112 pixels. At the estimated 0.7975 m pitch this suggests widths of 0.156 and 0.092 m. Flare height 0.115 m, depth 0.104 m, band width 0.026 m, paint and the straight taper are estimates. The band represents the visible face only. Its material and fastening are unknown.

[Detail before](namwon-gwanghallu-saddles-detail-before.jpg) and [after](namwon-gwanghallu-saddles-detail-after.jpg) use Blender XYZ (-0.68, -9.4, 2.77) toward (0.04, -5.75, 2.78), 48 mm. On each packed import, rays along +Y from -6 m at height 2.99 m and offsets of plus and minus 0.062 m from the 19 interior uprights found 0 of 38 shoulders before and 38 after at Y -5.802 m. Exclude deeper columns beyond Y -5.75 m. At height 2.87 m all 19 center rays now meet the bands at -5.805 m.

[Pond before](namwon-gwanghallu-saddles-pond-before.jpg) and [after](namwon-gwanghallu-saddles-pond-after.jpg) use (-12, -53, 3.1) toward (4, 0, 5.7), 51 mm. Compare the [November 2020 A-06 elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) and [southwest view published 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1). The five bays, exposed stone piers, continuous rail and lower wing connection remain visible. Ridge heights at X -7, 0 and 7 m remain 11.996, 11.403 and 11.996 m. The oblique compresses the far panels and the front photo loses the end in foliage. Keep 15 wing panels provisional. The two OSM edges above give 186.990 and 186.985 degrees true for the pond normal. Both belong to one outline. Final cost is 887,748 bytes, 25,565 triangles, one draw and no images.

2015년 국가유산청 정면 사진에서 본루 난간의 붉은 기둥 위로 녹색 받침이 넓어지고 이음부에 검은 띠가 보인다. 가운데 간격 약 112픽셀에 받침과 기둥 폭은 약 22픽셀과 13픽셀이다. 폭 0.156 m와 0.092 m, 받침 높이 0.115 m, 깊이 0.104 m와 띠 폭 0.026 m는 추정이다. 띠의 재질과 고정 방식은 확인하지 못했다.

전후 모형을 다시 불러와 안쪽 기둥 19개 양옆을 검사했다. 높이 2.99 m에서 수정 전에는 비어 있던 38곳이 모두 받침에 닿았다. 2020년 11월 정면도와 2026년 4월 공개된 사선 사진에서 본루 다섯 칸, 돌기둥, 난간과 낮은 익랑의 연결을 대조했다. 용마루 세 지점 높이는 그대로다. 익랑 끝은 가려져 난간판 15개 추정을 유지한다. 같은 윤곽의 두 변에서 구한 방위는 약 187도다.

## West supports below the deck / 서쪽 마루 아래 기둥

The [November 2020 west elevation A-08](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) places three intermediate supports between the two corners. In the [southwest photograph](https://dimg.donga.com/wps/NEWS/IMAGE/2026/04/24/133805951.1.jpg) [published on 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1), each has a pale tapered stone foot and a red upper section reaching the deck. The photograph's capture date is unknown. The [2015 pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows taller stone supports on the front. The model previously continued that stone finish up all three west supports.

The red section is interpreted as timber. The joint at 1.41 m above the plinth datum, stone width tapering from 0.67 to 0.56 m, upper width at the deck of 0.50 m and shoes of 0.84 x 0.82 x 0.20 m are visual estimates. The contact is modeled as a shared square section. The hidden fastening is unknown.

| Blender reimport | Before | After | Comparison |
| --- | --- | --- | --- |
| West detail | [Stone](namwon-gwanghallu-west-supports-before.jpg) | [Split supports](namwon-gwanghallu-west-supports.jpg) | At each centerline, rays from the west sampled stone at 0.33, 0.55 and 1.37 m. At 1.45 and 2.08 m all six hits changed from stone to red timber. |
| Southwest | [Overview](namwon-gwanghallu-west-overview-before.jpg) | [Overview](namwon-gwanghallu-west-overview.jpg) | The lifted ridge ends, west gable, open bays, pierced pond rail and step down to the east wing remain visible. The far rail end is unclear in the references. Retain 15 estimated wing panels. |

The two edges of [OSM way 666037082](https://www.openstreetmap.org/way/666037082) give 96.99 and 96.98 degrees true on recalculation. Both belong to the same outline. The GLB uses 887,520 bytes, 25,559 triangles, one draw and no images.

2020년 11월 서측면도 A-08에서 모서리 사이 기둥 세 곳을 확인했다. 2026년 4월 24일 공개된 남서쪽 사진에서 세 기둥은 밝은 돌 위에 붉은 부분이 마루까지 이어진다. 촬영일은 미상이다. 2015년 연못 사진에서 돌이 높게 이어지는 정면 기둥은 유지했다. 서쪽 붉은 부분을 목재로 해석했다. 이음 높이 1.41 m, 돌기둥 아래와 위 너비 0.67 m와 0.56 m, 목재 상단 너비 0.50 m, 받침돌 0.84 x 0.82 x 0.20 m는 추정이다. 내부 결구는 보이지 않는다.

전후 모형을 다시 불러와 서쪽 세 기둥을 다섯 높이에서 검사했다. 아래 아홉 곳은 돌로 유지되고 위 여섯 곳은 붉은 목재로 바뀌었다. 남서쪽에서 용마루 양끝, 합각, 열린 기둥 사이, 연못 쪽 난간과 낮은 익랑의 연결을 확인했다. 가려진 익랑 끝은 난간판 15개 추정을 유지한다. 같은 지도 윤곽의 두 변에서 계산한 연못 방향은 약 187도다.

## Pond piers in front of Yoseongak / 요선각 연못 쪽 돌기둥

The [2015 KHS pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows two pale shafts against the ochre wall. Each widens steadily down to a broad, separate stone shoe. The [November 2020 south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) locates the wall under the lower roof and the open bay beyond. Foliage hides the rail end in the photograph. The 15-panel estimate and outer pier remain unchanged.

[Detail before](namwon-gwanghallu-shoes-before.jpg) and [after](namwon-gwanghallu-shoes-after.jpg) use a 46 mm camera at (12.95, -12, 1.15) looking toward (11.73, -5.45, 1.31) in Blender. The abrupt lower neck is gone. Estimated square shaft widths run from 0.74 m at the shoe to 0.52 m beneath the deck. The 1.02 x 0.92 m shoe base, 0.42 m seat level, straight faces, matching depths and 0.16 m plinth extension are estimates. The photograph does not resolve the rear faces or joint.

On each GLB import, horizontal rays at 1 mm spacing crossed both piers at six heights. At 0.23 m the shoes widened from about 0.79 to 0.99 m. At 0.60 m the shafts widened from 0.56 to 0.72 m. Eight upward probes confirmed plinth support near all shoe corners. The [pond approach before](namwon-gwanghallu-pond-profile-before.jpg) and [after](namwon-gwanghallu-pond-profile-after.jpg) retain five open main bays, the pierced rail and the stepped roof connection. Ridge heights at X = -7, 0 and 7 m remain 11.996, 11.403 and 11.996 m. The two OSM edges above give pond normals of 186.990 and 186.985 degrees, both from one outline.

2015년 국가유산청 연못 사진에서 요선각 돌담 앞 두 기둥은 아래로 갈수록 완만하게 넓어지고 넓은 받침돌에 닿는다. 2020년 11월 정면도 A-06에서 낮은 지붕 아래 돌담과 끝의 열린 칸을 확인했다. 사진에서 난간 끝은 나무에 가려 있어 판 15개 추정과 바깥 기둥은 유지했다. 기둥 아래와 위 너비 0.74 m와 0.52 m, 받침돌 바닥 1.02 x 0.92 m, 이음 높이 0.42 m, 기단 연장 0.16 m는 추정이다. 뒷면과 결구는 보이지 않는다.

수정 전후 파일을 다시 불러와 두 기둥을 여섯 높이에서 1 mm 간격으로 검사했다. 높이 0.23 m에서 받침돌 너비가 약 0.79 m에서 0.99 m로, 높이 0.60 m에서 기둥 너비가 0.56 m에서 0.72 m로 늘었다. 받침돌 모서리 여덟 곳 아래에서 기단을 확인했다. 연못 쪽에서 본루 다섯 칸과 난간, 지붕 연결부와 용마루 높이를 대조했다.

## Yoseongak handrail / 요선각 난간

The [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows green flares and dark straps on the red uprights in front of the wing screens, beyond the tall eave prop. In the [southwest view published 24 April 2026](https://dimg.donga.com/wps/NEWS/IMAGE/2026/04/24/133805951.1.jpg) the rail stops short of the outer prop, consistent with November 2020 elevations [A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) and [A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T). Foliage and foreshortening prevent a reliable count. The 15 intervals and repetition behind the leaves are estimates. The terminal post stays separate and unchanged.

[Detail before](namwon-gwanghallu-wing-rail-before-detail.jpg) and [after](namwon-gwanghallu-wing-rail-after-detail.jpg) show the change from plain tapered posts at the junction and along the wing to the main rail profile. Estimated stem width is 92 mm, shoulder width 156 mm, flare height 115 mm and strap width 26 mm. The attachment is unresolved. Reimporting both GLBs with `scripts/blender/review_hero_namwon_gwanghallu.py` gave 0 then 30 shoulder hits and 0 then 15 strap hits. All 15 opening centers stayed clear. The [pond view before](namwon-gwanghallu-wing-rail-before-pond.jpg) and [after](namwon-gwanghallu-wing-rail-after-pond.jpg) preserve the five open bays, stepped wing connection and ridge heights of 11.996, 11.403 and 11.996 m. Recalculating the two edges of [OSM way 666037082](https://www.openstreetmap.org/way/666037082) gives normals of 186.990 and 186.985 degrees true. These share one source.

2015년 국가유산청 연못 사진에서 활주 너머 요선각 창호 앞에도 붉은 난간동자 위쪽이 녹색으로 벌어지고 검은 띠가 이어진다. 2026년 4월 24일 공개된 남서쪽 사진과 2020년 11월 도면 A-06, A-09에서 끝 난간동자와 바깥 활주가 떨어져 있다. 나뭇잎과 원근 때문에 정확한 수는 알 수 없다. 난간판 15개와 가려진 구간의 반복은 추정이며 끝 기둥은 그대로 두었다.

본루와 만나는 곳부터 난간동자 15개에 본루와 같은 형태를 적용했다. 몸통 너비 92 mm, 어깨 너비 156 mm, 벌어지는 높이 115 mm, 띠 너비 26 mm는 추정이고 고정 방식은 확인하지 못했다. 전후 파일을 블렌더로 다시 불러와 어깨 검출이 0곳에서 30곳, 띠 검출이 0곳에서 15곳으로 늘고 난간판 구멍 15곳이 그대로 열린 것을 확인했다. 연못 쪽 다섯 칸과 익랑 지붕 단차, 용마루 세 지점의 높이는 유지됐다. 같은 OSM 윤곽의 두 변으로 계산한 방위는 약 187도다.

## West handrail / 서쪽 난간

In the [southwest photograph published 24 April 2026](https://dimg.donga.com/wps/NEWS/IMAGE/2026/04/24/133805951.1.jpg), follow the 17 pierced boards beneath the west gable. Above them, pale shoulders flare on either side of a narrow dark strip. The [2015 pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) gives a clearer color reference for the adjoining south run. Using its green trim and estimated widths of 92 mm at the stem, 156 mm at the shoulder and 26 mm across the strip on the west is an inference. Fastenings remain unknown. Neither view resolves the far east panel count against [November 2020 A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T). Keep 15 as an estimate.

Compare the west detail [before](namwon-gwanghallu-west-rail-before-detail.jpg) and [after](namwon-gwanghallu-west-rail-after-detail.jpg). The 16 intermediate posts now have squared stems and outward-facing bands. On both GLB reimports, the review script probed through the 55 mm boards over 76 mm to isolate the openings from columns behind them. All 17 centers stayed clear. Shoulder hits rose from 0 to 32 and band hits from 0 to 16. The southwest [before](namwon-gwanghallu-west-rail-before-southwest.jpg) and [after](namwon-gwanghallu-west-rail-after-southwest.jpg) retain the open colonnade, raised ridge ends and lower connected east roof. Ridge samples remain 11.996, 11.403 and 11.996 m. Recomputing the two [OSM edges](https://www.openstreetmap.org/way/666037082) above gives 186.990 and 186.985 degrees true for the pond normal. Independent center, bearing and grade checks remain outstanding.

2026년 4월 24일 공개된 남서쪽 사진에서 서쪽 난간판 17개 위로 밝게 벌어진 난간동자와 가운데 짙은 띠가 보인다. 녹색과 줄기 폭 92 mm, 어깨 폭 156 mm, 띠 폭 26 mm는 2015년 연못 쪽 사진을 참고한 추정이다. 고정 방식은 미확인이다. 두 사진과 2020년 11월 정면도로 동쪽 끝 수량을 확정하기 어려워 15개 추정을 유지했다.

수정 전후 파일을 블렌더로 다시 불러와 서쪽 중간 기둥 16개를 검사했다. 어깨가 감지된 지점은 0곳에서 32곳으로, 띠는 0곳에서 16곳으로 늘었다. 뒤쪽 기둥과 구별하기 위해 두께 55 mm인 난간판에 길이 76 mm의 광선을 쏴 구멍 17개를 확인했다. 남서쪽에서 열린 기둥 사이, 양 끝이 올라간 용마루와 낮게 이어지는 요선각 지붕을 대조했다. 용마루 세 지점의 높이는 그대로다. 같은 지도 윤곽에서 다시 구한 연못 방향은 약 187도다.

## East corner of Yoseongak / 요선각 동쪽 모서리

In the [pond-side close view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg), count from the upright just right of the tall red eave pole to the corner in front of the last stone pier. Fourteen intermediate stems divide the wing into 15 intervals. The last pierced board is visible against daylight. This supports the existing count where the trees in the 2015 view and the resolution of [A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) left doubt. Equal spacing remains an estimate. The [southeast approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) shows the pale flares turning the corner below the red cap. Both [published views](https://dapsa.kr/blog/?p=25799) carry an 8 April 2016 stamp and 9 April EXIF timestamp. The day is uncertain.

The east [before](namwon-gwanghallu-east-shoulders-before-detail.jpg) and [after](namwon-gwanghallu-east-shoulders-after-detail.jpg) show eight red stems with green shoulders and outward bands replacing plain tapered posts. The 92 mm stem, 156 mm shoulder, 115 mm flare height, 26 mm band and colors are inferred from the adjoining run. Hidden fixings are unknown. Blender reimports gave 0 then 16 shoulder hits, 0 then 8 band hits and 9 clear opening centers in both. The [southeast baseline](namwon-gwanghallu-east-shoulders-before-southeast.jpg) and [revision](namwon-gwanghallu-east-shoulders-after-southeast.jpg) retain the five main bays, lifted ridge ends and raised link into the lower wing. Ridge samples at x = -7, 0 and 7 m stayed at 11.996, 11.403 and 11.996 m. The export fell from 884,404 to 883,816 bytes and 25,477 to 25,462 triangles with one draw.

The [OSM footprint](https://www.openstreetmap.org/way/666037082) gives outward normals of 186.990 and 186.985 degrees from the two edges above. Both come from one outline.

2016년 4월 근접 사진에서 붉은 활주 오른쪽부터 모서리까지 중간 난간동자 14개와 난간판 15칸이 보인다. 마지막 구멍으로 빛이 통한다. 사진 표시는 8일, 파일 정보는 9일이라 날짜는 확정하지 않았다. 남동쪽 사진에서 밝은 어깨가 동쪽으로 이어진다. 간격과 색, 줄기 폭 92 mm, 어깨 폭 156 mm, 높이 115 mm, 띠 폭 26 mm는 추정이며 결구는 확인하지 못했다.

동쪽 난간동자 여덟 개를 고친 뒤 블렌더에서 어깨 검출은 0곳에서 16곳, 띠는 0곳에서 8곳으로 늘었다. 구멍 아홉 곳과 본루 다섯 칸, 용마루 세 지점의 높이, 익랑 지붕 단차는 유지됐다.

## Stone ledges under the wing poles / 요선각 활주 초석의 턱

In the [April 2016 close view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg), follow the red pole outside the last pierced panel down to the pale stone. The taper ends on a projecting ledge. The [southeast approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) separates both poles from the deck. The far foot is less distinct. Matching its section to the near foot is an inference. The [2015 KHS front](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows the lifted main ridge ends and six front post lines. Foliage obscures the outer wing there. [November 2020 elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) resolves the raised link and lower wing ridge.

The [original bevel](namwon-gwanghallu-wing-foot-before-detail.jpg) and [revised ledge](namwon-gwanghallu-wing-foot-after-detail.jpg) use a 68 mm lens from Blender (19.62, -8.8, 0.83). The 0.14 m step height, 0.04 m projection and octagonal approximation are visual estimates. On each packed import, 24 horizontal rays sampled both sides of both feet at six levels. Between 0.135 and 0.145 m the radius decreased by about 8 mm before and 41 mm after. The [pond baseline](namwon-gwanghallu-wing-foot-before-pond.jpg) and [revision](namwon-gwanghallu-wing-foot-after-pond.jpg) retain the five bays and roof step. Three ridge heights remain 11.996, 11.403 and 11.996 m. All 15 pond-side wing openings remain clear.

Recomputing the two OSM normals above gives 186.990 and 186.985 degrees.

2016년 4월 근접 사진에서 마지막 난간판 바깥 붉은 활주 아래로 초석이 넓어지다가 턱에 닿는다. 남동쪽 사진에서 두 활주가 마루 바깥에 선 모습이 보인다. 먼 쪽도 같은 단면으로 본 것은 추정이다. 2015년 정면 사진에서 본루 용마루 양 끝과 기둥 여섯 줄을 확인했다. 나무에 가린 요선각과 높은 연결부는 2020년 11월 입면도 A-06에서 대조했다.

턱 높이 0.14 m와 돌출 폭 0.04 m, 팔각 단면은 추정이다. 같은 68 mm 시점에서 비교하고 두 파일을 다시 불러와 각각 광선 24개로 초석 양쪽을 검사했다. 높이 0.135 m와 0.145 m 사이 반지름 차이가 약 8 mm에서 41 mm로 늘었다. 연못 쪽에서 본루 다섯 칸과 지붕 단차, 용마루 세 지점의 높이와 요선각 난간 구멍 15개를 확인했다.

### Main pond supports / 본루 연못 쪽 활주

The [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows two projecting bands separated by a groove under the swollen body of each front stone. The west foot is especially clear. At the east end the red pole passes in front of the rail where the roofs meet, also visible in the [April 2016 oblique](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg). [November 2020 south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) locates the supports relative to the lifted main ridge, five open bays and stepped east roof. The drawing preview cannot resolve the mouldings.

Compare the eastern foot [before](namwon-gwanghallu-pond-shoes-before-detail.jpg) and [after](namwon-gwanghallu-pond-shoes-after-detail.jpg) from Blender (10.12, -9.32, 0.66) at 68 mm. The former straight skirt ended at one ledge. The new octagonal profiles approximate the two rounded bands. Their peak elevations of 0.070 and 0.165 m and radii of 0.263 and 0.245 m are visual estimates. Rear shapes remain uncertain. On each GLB import, 28 horizontal probes sampled both edges of both front feet at seven heights. At 0.070, 0.125 and 0.165 m the revised radii were approximately 262, 207 and 245 mm, previously 240, 240 and 200 mm.

The [pond baseline](namwon-gwanghallu-pond-shoes-before-pond.jpg) and [revised view](namwon-gwanghallu-pond-shoes-after-pond.jpg) retain the roof step, column spacing and raised deck. Ridge heights remain 11.996, 11.403 and 11.996 m. All 15 wing openings passed. The packed file uses 879,704 bytes, 25,454 triangles, one draw and no images. Recalculating the two [OSM edges](https://www.openstreetmap.org/way/666037082) above gives 186.990 and 186.985 degrees true for the pond normal.

2015년 국가유산청 정면 사진에서 본루 앞 두 활주 초석의 불룩한 몸통 아래로 둥근 띠 두 줄과 사이의 홈이 보인다. 서쪽 초석이 특히 뚜렷하다. 2016년 4월 사선 사진과 2020년 11월 정면도에서 동쪽 활주가 익랑 접합부 난간 앞에 선 위치를 확인했다. 띠 높이 0.070 m와 0.165 m, 반지름 0.263 m와 0.245 m, 팔각 단면은 추정이다. 뒤쪽 초석은 확인되지 않아 그대로 두었다.

수정 전후 파일을 각각 다시 불러와 두 초석 양쪽을 일곱 높이에서 광선 28개로 검사했다. 높이 70, 125, 165 mm에서 반지름이 약 240, 240, 200 mm에서 262, 207, 245 mm로 바뀌었다. 연못 쪽에서 본루 다섯 칸과 용마루 양 끝, 익랑 지붕 단차와 난간 구멍 15개를 확인했다.

### Southeast corner beam / 남동쪽 활주 위 모서리 부재

The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows the painted end to the right of the red pole. In the [9 April 2016 southeast view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) the same end faces the camera above the leftmost pole. [South elevation A-06, November 2020](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) places it at the main roof corner in front of the stepped wing. The section and hidden joint cannot be read from the elevation.

[Before](namwon-gwanghallu-corner-beam-before-detail.jpg) and [after](namwon-gwanghallu-corner-beam-after-detail.jpg) use a 61 mm lens from Blender (10.35, -10.90, 4.54). The straight 0.22 m seat barely showed behind the fascia. The diagonal head now projects 0.65 m from the pole axis and spans 0.32 m across. These dimensions, the 6.35 m pole top and the tapered section are estimates. The painted motif and concealed bearing surfaces are omitted.

On reimport, nine end rays missed before and hit after. Nine upward rays matched the revised underside within 3 mm. Across 3,597 downward samples the smallest separation between the estimated beam top and the packed tile surface was 4.3 mm. The [original](namwon-gwanghallu-corner-beam-before-pond.jpg) and [revised pond views](namwon-gwanghallu-corner-beam-after-pond.jpg) retain five main bays, the exposed columns and lower east roof. The ridge returned 11.996, 11.403 and 11.996 m and all 15 wing rail openings stayed clear. The GLB retains 879,704 bytes, 25,454 triangles and one draw. Recomputing the two [OSM edge normals](https://www.openstreetmap.org/way/666037082) gives 186.990 and 186.985 degrees true.

2015년 연못 쪽 사진에서 붉은 활주 오른쪽으로 채색한 부재 끝이 보인다. 2016년 4월 9일 남동쪽 사진에서는 왼쪽 활주 위의 끝면이 카메라를 향한다. 2020년 11월 정면도 A-06에서 익랑 앞 본루 모서리 위치를 확인했다. 기존 폭 0.22 m의 곧은 부재를 대각선 방향으로 돌리고 넓혔다. 폭 0.32 m, 기둥 중심에서 내민 길이 0.65 m, 활주 상단 높이 6.35 m와 단면은 추정이다. 단청 무늬와 가려진 결구는 생략했다.

같은 시점에서 전후를 비교하고 다시 불러온 파일에서 끝면과 밑면을 각각 9곳씩 확인했다. 기와 표면과 부재 윗면 사이의 간격은 3,597곳에서 최소 4.3 mm였다. 본루 다섯 칸과 기둥, 양 끝이 들린 용마루, 익랑 지붕 단차와 난간 구멍 15개를 확인했다. 지도 두 변에서 구한 연못 방향은 진북 기준 약 187도다.

### Southwest beam above the pond / 연못 쪽 남서 모서리 보

In the [2015 KHS pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) the lower painted end appears left of the red pole, below and inboard of the outermost corner end. [November 2020 elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) places the pole outside the west rail. It does not resolve the joint. The [straight seat](namwon-gwanghallu-west-beam-before-detail.jpg) barely extended sideways. The [diagonal head](namwon-gwanghallu-west-beam-after-detail.jpg) projects past the pole in the same 61 mm view from Blender (-10.35, -11.08, 4.54). The 0.32 m width, 0.49 m reach and 6.30 m pole top are estimates. Paint motifs and concealed joinery are omitted.

The west pole sits 0.18 m closer to the eave than its east counterpart. Testing the east crown profile here put it up to 61 mm above the tile surface. Lowering the estimated crown by 68 mm left at least 7 mm across 3,069 sampled points on the reimport. Nine end probes missed before and hit after. Nine underside probes matched within 3 mm. The [original](namwon-gwanghallu-west-beam-before-pond.jpg) and [revised](namwon-gwanghallu-west-beam-after-pond.jpg) pond renders retain the five open bays, stepped wing junction and raised ridge ends (11.996, 11.403, 11.996 m). All 15 wing rail openings remain clear. The GLB and manifest passed at 879,704 bytes, 25,454 triangles, one draw and no images. The two [OSM edges](https://www.openstreetmap.org/way/666037082) independently recomputed above give pond normals of 186.990 and 186.985 degrees true.

2015년 국가유산청 사진에서 붉은 활주 왼쪽에 채색된 부재 끝이 보인다. 2020년 11월 정면도 A-06에서 서쪽 난간 밖 활주 위치를 대조했다. 같은 61 mm 시점에서 기존 직선 받침과 대각선으로 내민 보를 비교했다. 폭 0.32 m, 돌출 길이 0.49 m, 활주 상단 높이 6.30 m는 추정이다. 단청 무늬와 숨은 결구는 생략했다.

서쪽 활주가 동쪽보다 처마에 0.18 m 더 가깝다. 동쪽 보의 윗면을 그대로 적용하면 기와 위로 최대 61 mm 튀어나와 68 mm 낮췄다. 다시 불러온 모형에서 3,069곳의 최소 간격은 7 mm였다. 끝면과 밑면을 각각 9곳씩 확인했다. 연못 쪽 전후 화면에서 본루 다섯 칸과 익랑 연결부, 양끝이 들린 용마루와 난간 구멍 15개를 확인했다. 지도 두 변으로 다시 계산한 연못 방향은 진북 기준 약 187도다.

### Pond support at the end of the wall / 연못 쪽 벽 끝 기둥

The [April 2016 oblique](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) shows three stone shafts against the masonry and a fourth beyond the narrow opening. The [November 2020 A-06 elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) separates the last two at the right of the enclosure. The [2015 pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) resolves the first two shoes but leaves hide the outer pair. The rail passes in front of the columns. Perspective and foliage prevent reliable post offsets, so the 15 equal rail intervals remain estimates.

[Before](namwon-gwanghallu-wall-end-before-detail.jpg) and [after](namwon-gwanghallu-wall-end-after-detail.jpg), 43 mm from (19.8, -16.8, 1.55) toward (14.2, -5.35, 2.65). The new support aligns with the screen edge at estimated X 16.06 m, 1.29 m inside the corner axis. Its 1.02 m shoe, 0.36 m timber base diameter and 0.42 m bracket reach repeat the adjacent profiles. The wing arms now meet continuous beams without the stair generator's extra ties and buried capitals. Hidden joints and rear support positions are unresolved.

On each Blender reimport, 801 horizontal rays at each of seven heights found no shaft here before and a centered support after. At 1.45 m above grade the stone spans 0.616 m. At 3.85 m the timber spans 0.328 m. All seven rays at X 16.73 m stayed clear. Four front arms now register at 4.78 m, up from three. The [original pond view](namwon-gwanghallu-wall-end-before-pond.jpg) and [revised pond view](namwon-gwanghallu-wall-end-after-pond.jpg) retain five open main bays, raised ridge ends and the stepped link. The 15 pierced openings stayed clear. Recomputing the two OSM edges above gives 186.990 and 186.985 degrees true toward the pond. Both belong to one outline.

2016년 4월 사선 사진에서 돌벽 앞 세 기둥과 좁은 통로 너머 모서리 기둥이 보인다. 2020년 11월 정면도 A-06에서도 끝 두 기둥이 구분된다. 2015년 사진에서는 나뭇잎이 끝부분을 가린다. 난간과 기둥의 앞뒤 거리 때문에 정확한 간격을 판단하기 어려워 난간 15칸은 기존 추정값을 유지했다.

창호 끝에 맞춘 기둥 중심 X 16.06 m, 모서리까지 중심 간격 1.29 m, 받침돌 폭 1.02 m, 나무 기둥 밑지름 0.36 m와 공포 돌출 길이 0.42 m는 추정이다. 익랑의 연속 보 안에 묻히는 부재와 계단용 가로재를 제외했다. 뒤쪽 기둥 위치와 숨은 결구는 미확인이다.

같은 시점의 전후 화면을 비교하고 두 파일을 다시 불러와 높이 일곱 곳에서 각각 광선 801개로 단면을 검사했다. 새 기둥의 돌 부분은 높이 1.45 m에서 폭 0.616 m, 목재는 높이 3.85 m에서 폭 0.328 m였다. 끝 통로와 난간 구멍 15개는 열려 있고 앞쪽 공포는 세 곳에서 네 곳으로 늘었다. 연못 쪽에서 본루 다섯 칸, 양끝이 들린 용마루와 익랑 지붕 단차를 확인했다. 같은 지도 윤곽의 두 변에서 계산한 연못 방향은 진북 기준 약 187도다.

### East passage from the pond / 연못 쪽 동쪽 통로

In the [November 2020 south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T), the last two shafts center near pixels 665 and 686 across the 1024 px sheet. The 10 m bar spans about 163 px. This supports keeping the estimated 1.29 m pitch. A single pixel represents about 6 cm. The [April 2016 oblique](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) shows a broad shaft tapering gradually above a low foot. The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) shows the lifted ridge and open main bays but leaves obscure the corner.

[Before](namwon-gwanghallu-passage-before-detail.jpg) and [after](namwon-gwanghallu-passage-after-detail.jpg) use a 55 mm lens from Blender (18.8, -11, 1.20). The abrupt shoulder at 0.54 m is gone. The shaft tapers from 0.68 to 0.54 m above a flared shoe measuring 0.79 by 0.77 m at its base. These dimensions, the 0.35 m seat level and the square section are estimates. The rear pier remains unverified.

Opposed horizontal rays from Blender X 16.70, Y -5.45 at seven levels on each import measured the gap between supports. At heights 0.23, 1.45 and 2.88 m, model gaps changed from 0.399, 0.726 and 0.921 m to 0.411, 0.682 and 0.921 m. These are local sections only. Each of 15 apron centers passed a ray at 2.555 m and blocked one at 2.63 m. The [original](namwon-gwanghallu-passage-before-pond.jpg) and [revised](namwon-gwanghallu-passage-after-pond.jpg) 48 mm pond views retain five bays and the lower stepped wing. Ridge heights at X -7.05, 0 and 7.05 m stayed 11.890, 11.403 and 11.890 m. The two [OSM edges](https://www.openstreetmap.org/way/666037082) above give 186.990 and 186.985 degrees toward the pond on recalculation. They share one outline.

2020년 11월 정면도 A-06에서 끝 두 기둥 중심은 약 21픽셀 떨어져 있고 10 m 눈금은 약 163픽셀이다. 중심 간격 추정치 1.29 m를 유지했다. 2016년 4월 사선 사진에 맞춰 모서리 돌기둥의 급격한 꺾임을 없앴다. 받침돌 밑면 0.79 x 0.77 m, 윗면 높이 0.35 m와 기둥 폭 0.68 m에서 0.54 m까지의 변화는 추정이다. 뒤쪽 기둥은 확인하지 못했다.

같은 시점에서 전후를 비교하고 두 파일을 다시 불러와 일곱 높이에서 양쪽으로 광선을 쏘았다. 모형에서 높이 1.45 m의 틈은 0.726 m에서 0.682 m로 줄었고 높이 2.88 m에서는 0.921 m를 유지했다. 난간 구멍 15개와 본루 다섯 칸, 용마루 양끝과 익랑 지붕 단차를 확인했다. 같은 지도 윤곽의 두 변에서 계산한 연못 방향은 약 187도다.

## In-game orientation and approaches / 게임 내 배치와 접근

The nearest street is north of the garden. Using it to choose the front turned the southern pond rail north. The KHS west view above, the [pond](https://www.openstreetmap.org/way/546241681), the stepped building outline and [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/51737/111913) agree on the relative directions. The image date is unknown. The front now faces about 187° in game coordinates. The east wing and rear stair face east and north respectively. An estimated center about 4.3 m west and 1.1 m south of the provisional register point seats the east footing and leaves the first step visible. The center of that tread cleared the ground in the mobile view. The slope covered up to 5 cm of its uphill corner. The model center, angle and elevation remain estimates. The original locator in the contribution manifest is unchanged.

The three collision surfaces follow the main supports, east wing and recessed stair opening. With a 0.4 m walking radius, the old roof rectangle blocked 262 of 1,409 samples along nearby paths in [OpenFreeMap](https://openfreemap.org/) tile 14/13989/6467. A half turn alone blocked 667. The new collision surfaces block none along those centerlines. The test samples centerlines at 5 cm intervals. Some outer parts of the 2.6 m wide paths still touch the pillars. The stairs remain an exterior model. A short regression follows the two branches in `node tests/regional-heritage-detail.mjs`. Path references [546241692](https://www.openstreetmap.org/way/546241692) and [546241702](https://www.openstreetmap.org/way/546241702) © [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).

가까운 도로를 향하던 본루를 연지 쪽으로 돌리고 익랑과 월랑을 동쪽과 북쪽에 맞췄다. 기단 위치와 높이는 게임용 추정치다. 경사진 지형 때문에 첫 발판 한쪽 가장자리는 최대 5 cm 묻힌다. 외곽을 본루,익랑,월랑 세 부분으로 나눠 북쪽 산책로의 중심을 지나 첫 발판 앞까지 걸어갈 수 있다. 계단을 올라 누각에 진입하는 기능은 포함하지 않는다.

## Wolrang and the east roof / 월랑과 동쪽 익랑 지붕

The November 2020 KHS [rear](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T), [west](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) and [east](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) elevations show three descending roof sections at the rear and two gable peaks over one continuous east eave. The [south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows four rail panels per main bay and a step in the ridge. Its 10 m scale bar spans roughly 162 pixels, giving about 30.3 m across the roof in the preview. The [north approach published in September 2020](https://bergen.tistory.com/243) informs the pierced rail panels, while the [two flights of five](https://bae6607.tistory.com/7496430) are a secondary account. The 20 rear boards, 0.51, 1.44 and 2.37 m landings, 0.67 m ridge step and concealed joints are estimates. The bottom landing ends at local Z −12.72 m to match the existing garden path collider. The plinth and pond-facing orientation remain approximate.

| WebGL, 600 × 390 | Previous | Revised |
| --- | --- | --- |
| Wolrang | [Before](namwon-gwanghallu-wing-north-old.jpg) | [After](namwon-gwanghallu-wing-north-new.jpg) |
| Roof junction | [Before](namwon-gwanghallu-wing-roof-old.jpg) | [After](namwon-gwanghallu-wing-roof-new.jpg) |
| Pond rail | [Before](namwon-gwanghallu-wing-axisrail-old.jpg) | [After](namwon-gwanghallu-wing-axisrail-new.jpg) |
| Landing on sampled terrain | [Before](namwon-gwanghallu-wing-threshold-old.jpg) | [After](namwon-gwanghallu-wing-threshold-new.jpg) |

Both landing views use a 1 m grid sampled from the game. At 49 points on the lower landing, a provisional 0.35 m landing dipped up to 0.124 m into the interpolated terrain. With two equal flights of five 0.186 m rises, the least clearance was about 0.036 m. These clearances describe a single game terrain sample.

The reimported GLB retains its 30.23 × 12.00 × 22.41 m bounds. Eight 76 mm rays checked openings and solid margins on each of 81 boards. All 648 samples passed. The five pond rail posts at the bay ends now align with the columns. The 16 low eave samples at Z −1.68 and 7.12 m meet at 5.008 m within 3 mm. The same bracket helper builds both pavilions. `tests/regional-heritage-detail.mjs` checks that Hanbyeongnu's transverse ties and ridge posts stay out of this open hall and that the landing meets the garden collision boundary.

국가유산청 배면도와 양쪽 측면도를 참고해 월랑의 지붕 세 단과 뒤쪽 투각 난간, 동쪽 익랑 아래 처마가 이어지는 모습을 구현했다. 계단 수와 높이, 난간판 수, 용마루 단차와 보이지 않는 접합부는 추정이다. 본루 난간은 한 칸당 네 판으로 맞췄다. 기존 게임 지형의 1 m 격자 보간값을 기준으로 월랑 아래 계단참이 지면에 묻히지 않도록 높이를 조정했다. 월랑 맨 아래 계단참 끝은 기존 정원 산책로의 충돌 경계에 맞췄다. 기단 위치와 연못 방향은 유지했다.

## Pond facade and east supports / 연못 쪽 입면과 동쪽 처마기둥

The [KHS record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123502810000&ctptUid=13898859668960200274) gives the outer and inner widths of [S33](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?ctptNo=1123502810000&type=AL&locationNo=1&uniqueNo=S33) as 2.98 and 2.92 m. The register height is 1.83 m. The visible front in [A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) and the [pond view](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=1&isDetail=true) suggests about 1.14 m in projection. The model uses that estimate and original block strokes, omitting the smaller signature. The lettering faces the pond. The [east photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=5&isDetail=true) and [A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) show two slender posts outside the nine-panel return. Compare the [pier](namwon-gwanghallu-pier-detail-after.jpg) and [corner](namwon-gwanghallu-corner-seat-after.jpg) studies. The feet, seats and tapered pier sections are approximate. Large lower fieldstones, ochre joints, eight courses, their hidden returns and 15 front wing boards are inferred from the available views.

Two small collision outlines follow the new supports, leaving the garden path and recessed northern stair approach open. Six relative terrain samples around game X 35450, Z 239920 preserve a dry approach on the coarse and detailed terrain. On the reimported GLB, 648 opening and solid-margin probes checked 81 boards. All 96 lettering triangles faced the pond and were visible. Two hundred rays at 1 cm intervals from local X 10.75 m between the piers distinguished stone and mortar in each of eight courses. The model uses 25,515 triangles, one draw and 885,848 bytes.

국가유산청 사진과 도면에서 연못 쪽 돌기둥의 위아래 폭 차이와 요선각 벽체, 동쪽 처마를 받치는 바깥 기둥 두 개를 확인했다. 현판 S33은 등록 폭 2.98 m를 적용했다. 정면에서 보이는 높이 1.14 m는 도면과 사진에 따른 추정치로, 등록 높이 1.83 m와 차이가 있다. 바깥 기둥에 각각 충돌 범위를 주고 북쪽 월랑 진입로를 보존했다.

### Lower posts on the east return / 동쪽 측면 하부 기둥

The [April 2016 southeast approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) and [KHS east view, capture date unknown](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=5&isDetail=true) show one pale stone corner pier followed by two red posts on low stones. The [November 2020 east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) confirms three support axes. The [closer April view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) and A-06 overlap the wall end with the pond supports. The setback remains unresolved. The wall and estimated 1.29 m end bay are unchanged.

[Before](namwon-gwanghallu-east-posts-before-detail.jpg) and [after](namwon-gwanghallu-east-posts-after-detail.jpg) use a 48 mm lens from Blender (28.5, -5.55, 1.35) toward (17.35, -2.72, 1.73). The two square stone shafts became red timber on estimated 0.69 x 0.64 m seats reaching 0.37 m above datum. Round sections approximated with eight sides, diameters tapering from 0.41 to 0.36 m and finish are inferred. Opposed rays at four heights across each of three supports on both imports found widths at 1.45 m changed from 0.512 m to 0.382 and 0.381 m. The stone corner stayed 0.599 m wide. Seven passage samples and 15 pierced rail openings stayed clear.

The [original](namwon-gwanghallu-east-posts-before-pond.jpg) and [revised](namwon-gwanghallu-east-posts-after-pond.jpg) pond views retain the five main bays, rising ridge ends and stepped wing connection. Recalculation from the two OSM edges above gives 186.990 and 186.985 degrees true. Both share one outline. Leave the existing registration untouched pending independent checks of center, grade and bearing. The packed asset uses 876,468 bytes, 25,384 triangles, one draw and no textures.

2016년 4월 남동쪽 사진과 국가유산청 동쪽 사진에서 연못 쪽 모서리는 돌기둥이고 뒤의 두 기둥은 낮은 초석 위에 선 붉은 나무 기둥이다. 2020년 11월 우측면도에서 세 축을 확인했다. 정면도와 근접 사진에서 돌벽 끝은 기둥에 가려져 벽과 끝 칸 간격 추정치 1.29 m를 유지했다.

초석 크기 0.69 x 0.64 m, 윗면 높이 0.37 m, 밑지름 0.41 m와 윗지름 0.36 m, 단면과 색은 추정이다. 같은 구도의 전후 화면을 비교하고 각 파일에서 세 기둥을 네 높이로 검사했다. 높이 1.45 m에서 두 기둥 폭이 0.512 m에서 0.382 m와 0.381 m로 줄었다. 모서리 돌기둥, 통로, 난간 구멍 15개와 본루 다섯 칸, 용마루와 익랑 연결부를 확인했다. 같은 지도 윤곽에서 계산한 연못 방향은 약 187도다. 중심점과 지면 높이, 방위를 별도로 확인할 때까지 기존 등록 정보는 그대로 둔다.

### Pierced boards around Yoseongak / 요선각 난간 구멍

In the [April 2016 close view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg), the dark lobes between the red stems near image X 329, 356 and 389 occupy over half the interval. The [southeast approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) shows the pattern turning the corner. Both image stamps read 8 April and the file metadata reads 9 April. Neither the oblique nor [November 2020 A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) resolves a different corner interval. Keep nine equal return intervals. The width estimate changes from 42 to 56 percent of pitch on the 15 pond and nine east boards only. Matching the two faces is inferred. Paint borders, exact contours and the 90 mm opening height remain uncertain.

[Before](namwon-gwanghallu-wing-cuts-before-detail.jpg) and [after](namwon-gwanghallu-wing-cuts-after-detail.jpg) use 62 mm from Blender (22.1, -10.7, 2.04) toward (17.40, -5.08, 2.72). At 2.555 m elevation, 501 rays per opening at 1 mm spacing crossed each reimported apron. Clear samples increased from 279 to 371 through 373 on the east and from 281 or 282 to 374 through 376 facing the pond. All centers remained solid at 2.63 m. The [original](namwon-gwanghallu-wing-cuts-before-pond.jpg) and [revised](namwon-gwanghallu-wing-cuts-after-pond.jpg) pond views retain the five bays, lifted ridge ends and roof step in [A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) and the [2015 pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg). Ridge probes at X -7, 0 and 7 m returned 11.996, 11.403 and 11.996 m in both files. The budget remains 876,468 bytes, 25,384 triangles, one draw and no images.

The two [OSM edges](https://www.openstreetmap.org/way/666037082) above again give pond normals of 186.990 and 186.985 degrees true. The current game rotation of -0.1262 radians points local +Z toward the pond at about 187.23 degrees. The center, grade and bearing remain estimates.

2016년 4월 근접 사진에서 붉은 난간 기둥 사이 구멍은 간격의 절반보다 넓다. 사진 표기는 8일, 파일 정보는 9일이다. 남동쪽 사진과 2020년 11월 우측면도에서 모서리 간격 차이는 확인되지 않아 동쪽 아홉 구간을 유지했다. 연못 쪽 15곳과 동쪽 9곳에서 구멍 폭을 기둥 간격의 42%에서 56%로 넓혔다. 두 면에 같은 비율을 적용한 것과 구멍 높이 90 mm, 윤곽과 채색은 추정이다.

수정 전후 파일을 다시 열어 높이 2.555 m에서 구멍마다 1 mm 간격으로 501곳을 검사했다. 통과한 광선은 동쪽 279개에서 371~373개, 연못 쪽 281~282개에서 374~376개로 늘었다. 높이 2.63 m에서는 모두 막혔다. 정면 다섯 칸, 들린 용마루 양끝과 요선각 지붕 단차를 확인했다. 기존 용량과 삼각형 수를 유지했다. 게임에서 회전값 -0.1262라디안을 적용하면 연못 방향은 약 187.23도다. 위치와 방위는 추정이다.

### East cap at the pond corner / 연못 쪽 동측 난간 모서리

The [KHS east photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=5&isDetail=true) shows the cap extending left past the first upright by roughly a third of the neighboring panel. Its date is unknown. [November 2020 A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) and the [April 2016 corner](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) support the continuous turn below the lower gable. Neither resolves a special panel pitch or the hidden joint. Keep nine equal intervals. The 0.22 m projection from the post axis and square butt joint are estimates.

[Before](namwon-gwanghallu-east-cap-before-detail.jpg) the two caps ended on their axes, leaving an open notch. [After](namwon-gwanghallu-east-cap-after-detail.jpg) the east cap passes the post and the pond cap meets its inner face. Nine end rays checked the projection and all 41 top samples at 4 mm spacing hit the revised joint. The [pond baseline](namwon-gwanghallu-east-cap-before-pond.jpg) and [revised view](namwon-gwanghallu-east-cap-after-pond.jpg) retain the five bays, raised ridge ends, continuous pierced rail and lower stepped wing seen in the [2015 front view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) and April oblique. Both GLBs passed the 24 wing opening checks. The two OSM edges cited above give 96.99 and 96.98 degrees along the building. The implied pond normal agrees with the game orientation to within one degree.

촬영일 미상의 국가유산청 동측 사진에서 손스침은 모서리 기둥을 지나 난간 한 칸의 약 삼분의 일만큼 나온다. 2020년 11월 우측면도와 2016년 4월 사선 사진만으로 끝 칸의 폭 차이는 확인할 수 없어 아홉 칸 간격을 유지했다. 기둥 중심에서 돌출 길이 0.22 m와 맞댄 방식은 추정이다. 두 부재가 중심선에서 끊겨 생긴 홈을 메우고 끝면 9곳과 윗면 41곳을 검사했다. 수정 전후 연못 쪽에서 본루 다섯 칸, 들린 용마루 양끝, 요선각 지붕 단차와 난간 구멍 24개를 확인했다. 지도에서 구한 연못 방향과 게임의 추정 방향은 1도 이내로 일치한다.

## Detail comparison models / 세부 비교 모형

The following views show the modeling studies before the game terrain adjustments. Their dimensions and file sizes describe those exports. The in-game approach and orientation are recorded separately above.

아래 비교 화면과 크기, 용량은 지형 보정을 적용하기 전 모형 기준이다. 게임 내 진입로와 방향은 문서 첫머리의 통합 모형에 기록했다.

### Wing apron above the sill / 요선각 난간 하부 판재

In the 4000 pixel wide [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg), inspect the green panels to the right of the red pole at image X 3374, 3466, 3558 and 3653 near Y 1356. Excluding the pale painted edge, the dark middle lobes span roughly 12 to 14 pixels in 28 to 30 pixels of green board. The [April 2016 front oblique](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) shows comparable margins above and below. The [east approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) supports continuing the pattern around the corner. [November 2020 A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) confirms the lower gable and rail run but cannot resolve the cuts. East dimensions are inferred. Paint, shadow and perspective limit precision.

[Before](namwon-gwanghallu-wing-height-before-detail.jpg), the sill hid 35 mm of the 200 mm board, leaving only 20 mm below the central cut and 55 mm above. [After](namwon-gwanghallu-wing-height-after-detail.jpg), the estimated 76 mm opening occupies 46 percent of the exposed board, centered 202.5 mm above the deck. At 1 mm intervals through all 15 pond and nine east panel centers, Blender found 90 clear samples each before, 75 or 76 after. Rays at 26 and 30 percent of pitch on both sides still pass inside and stop outside. The [baseline](namwon-gwanghallu-wing-height-before-pond.jpg) and [revised pond view](namwon-gwanghallu-wing-height-after-pond.jpg) retain five main bays, raised ridge ends and the lower stepped wing behind the rail. Rechecking [OSM way 666037082](https://www.openstreetmap.org/way/666037082) gives edge bearings of 96.99 and 96.98 degrees true. The implied 187 degree pond normal is consistent with the game rotation. Independent field confirmation remains outstanding.

2015년 국가유산청 사진에서 요선각 난간 네 곳의 녹색 판재 높이는 약 28~30픽셀, 흰 테두리 안쪽 구멍은 약 12~14픽셀이다. 2016년 4월 사선 사진에서 위아래 여백이 비슷하다. 아래 부재가 판재 35 mm를 가려 기존 구멍 아래에는 20 mm만 남았다. 노출된 판재 중앙인 마루 위 202.5 mm에 높이 76 mm로 조정했다. 모두 추정치다. 2020년 11월 우측면도에서는 구멍이 구분되지 않아 동쪽에도 같은 비율을 적용했다. 두 파일을 다시 불러와 연못 쪽 15곳과 동쪽 9곳의 높이를 1 mm 간격으로 검사하고 폭도 따로 확인했다. 본루 다섯 칸과 들린 용마루 양끝, 요선각 지붕 단차를 유지했다. 지도에서 계산한 연못 방향은 약 187도다. 현장 확인 전까지 게임의 기존 위치와 방향을 유지한다.

## East deck edge / 동쪽 마루 끝

The [April 2016 pond oblique](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) shows the last stone pier below the upright one panel in from the corner. In the [southeast approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) the deck ends just outside the return rail. The red pole obscures part of the joint. The captions read 8 April and EXIF reads 9 April, so only the month is used. In the 1024 px [November 2020 KHS south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T), the pier axis is near x 686 and the rail corner near 699 to 700. The 10 m bar spans about 163 px. This suggests roughly 0.8 m of projection independent of the panel count. The exact joint remains unresolved.

[Before](namwon-gwanghallu-wing-overhang-before-detail.jpg) and [after](namwon-gwanghallu-wing-overhang-after-detail.jpg) use a 44 mm camera at Blender (17.9, -14, 1.48) aimed at (16.2, -5.45, 2.20). Opposed rays across the shaft and upright measured 0.370 and 0.800 m between axes. Three deck probes found the edge at X 18.10 then 18.23 m. The remaining 0.08 m lip and uniform 0.70 m spacing are estimates. The 15 pond cuts now span about 0.392 m each. All 24 wing openings passed width and height checks. The [previous pond view](namwon-gwanghallu-wing-overhang-before-pond.jpg) and [revised pond view](namwon-gwanghallu-wing-overhang-after-pond.jpg) retain the five bays, stepped wing and main ridge at 11.996, 11.403 and 11.996 m. The game retains its estimated position and orientation.

2016년 4월 연못 쪽 사진에서 마지막 석주는 난간 끝에서 한 칸 안쪽에 보인다. 남동쪽 사진에서는 마루가 난간 바로 바깥에서 끝난다. 사진 표기와 촬영 정보가 하루 달라 월까지만 기록했다. 2020년 11월 정면도 A-06에서 10 m 축척 막대는 약 163픽셀이고 석주와 난간 끝 기둥 중심은 약 13에서 14픽셀 떨어져 있다. 간격은 약 0.8 m로 추정했다.

같은 구도로 비교하고 다시 불러온 모형에서 중심 간격이 0.370 m에서 0.800 m로 바뀐 것을 확인했다. 세 곳에서 마루 끝을 검사했다. 바깥 여유 0.08 m와 정면 15칸의 균일한 간격 0.70 m는 추정이다. 정면과 측면 투각 24개의 폭과 높이를 검사했다. 본루 다섯 칸과 용마루 양끝의 들림, 익랑 지붕 단차를 유지했다. 게임의 위치와 방향은 현장 확인이 필요한 추정치다.

## Yoseongak corner supports / 요선각 모서리 받침

On the [November 2020 A-06 elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T), the last pier, rail corner, support pole and eave fall near x 686, 700, 705 and 724 on the 1024 px sheet. The 163 px scale bar represents 10 m. The implied pier to eave distance of about 2.3 m supports retaining 2.26 m independently of the 0.80 m rail offset. The [southeast approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) confirms their order. The [closer view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) shows painted timber climbing from above the red pole toward the lifted corner. Both photographs are dated 8 April 2016.

[Before](namwon-gwanghallu-wing-beam-before-detail.jpg), a level crosspiece followed the short side of the wing. [After](namwon-gwanghallu-wing-beam-after-detail.jpg), the beam points toward the hip, rising an estimated 0.22 m over 1.02 m outward from the pole. The 0.23 by 0.22 m section, concealed joints and mirrored rear treatment are estimates. At 54 mm from Blender (16.9, -10, 3.25), the end sits behind the green trim. On packed imports, 0 of 30 underside rays matched the slope before and 30 after within 3 mm. Across 3,212 samples the modeled beam top stayed at least 0.121 m below the tile surface.

The [pond baseline](namwon-gwanghallu-wing-beam-before-pond.jpg) and [revised pond view](namwon-gwanghallu-wing-beam-after-pond.jpg) retain the five bays, lifted ridge ends, stepped roof connection and pierced rail. The two OSM edge bearings recalculated above are 96.990 and 96.985 degrees. They share one outline, so the estimated pond normal near 187 degrees still needs independent validation. No placement change.

2020년 11월 정면도 A-06의 축척으로 본 익랑 끝 석주 중심과 처마 끝의 거리는 약 2.3 m다. 난간 돌출 0.80 m와 별개로 처마 돌출 2.26 m를 유지했다. 2016년 4월 8일 사선 사진 두 장에서 난간 밖 기둥 위로 단청 부재가 모서리를 향해 올라가는 모습을 확인했다. 수평 받침을 바깥쪽 1.02 m에 걸쳐 약 0.22 m 높아지도록 바꿨다. 단면과 숨은 접합부, 뒷면 대칭은 추정이다. 같은 시점에서 받침 아랫면 30곳이 수정 후 모두 경사와 3 mm 이내로 맞았다. 기와와의 간격은 3,212곳에서 최소 0.121 m였다. 연못 쪽에서 본루 다섯 칸과 용마루 양끝, 익랑 지붕 단차와 투각 난간을 확인했다. 연못 방향 약 187도는 같은 지도 윤곽에서 계산한 추정값이다. 게임의 배치는 유지했다.

## Pond-side wing pole / 연못 쪽 요선각 활주

In the November 2020 [A-06 front elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) the pole near x 705 clears the rail near x 701. The [April 2016 approach](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093697.jpg) separates them in depth and the [closer view](https://dapsa.kr/blog/wp-content/uploads/2016/07/P4093698.jpg) shows the red shaft meeting the rising painted beam. Neither photograph gives a reliable angle.

In the [November 2020 east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T), use the second slim pole from the left. On the 1024 px sheet its green-channel center above 70/255 in columns 330 to 339 moves from x 335.0 at row 469 to 333.5 at row 418. The central post stays near 396. Extrapolating 1.5 pixels over 51 rows to the modeled 4.37 m shaft gives roughly 0.13 m. The chosen 0.12 m shift is an estimate with about 0.06 m per sheet pixel. Rear inclination and concealed joints remain uncertain.

[East before](namwon-gwanghallu-wing-rake-before-east.jpg) and [east after](namwon-gwanghallu-wing-rake-after-east.jpg) show the seat moving with the shaft above the fixed shoe. Blender reimports at heights 0.65 and 4.73 m gave 0 and 112 mm of lateral change respectively for the old and new shafts. Ten sections and ten overhead rays checked both poles. The 30 beam probes and 3,212 tile samples retained over 0.12 m minimum clearance. [Pond before](namwon-gwanghallu-wing-rake-before-pond.jpg) and [pond after](namwon-gwanghallu-wing-rake-after-pond.jpg) retain the five bays, curved ridge, stepped wing and continuous rail. Both long edges of [OSM way 666037082](https://www.openstreetmap.org/way/666037082) give pond normals near 187 degrees. These share one footprint. The game retains the estimated center, grade and bearing, pending field confirmation.

2020년 11월 정면도 A-06에서 활주 중심은 가로 705픽셀, 난간 끝은 701픽셀 부근이다. 2016년 4월 사선 사진 두 장에서 난간 밖 붉은 활주가 위로 뻗은 부재를 받친다. 우측면도 A-09 왼쪽 두 번째 활주 중심은 469행에서 418행으로 갈 때 왼쪽으로 약 1.5픽셀 이동한다. 가운데 기둥은 거의 수직이다. 모형의 4.37 m 길이에 비례해 상단을 연못 쪽으로 약 0.12 m 옮겼다. 도면 한 픽셀은 약 0.06 m다. 초석과 추녀 끝은 고정했다. 뒤쪽 기울기와 내부 결구는 미확인이다.

수정 전후 파일을 블렌더로 다시 열어 양쪽 활주 단면 열 곳과 접점 열 곳을 검사했다. 높이 0.65 m와 4.73 m 사이 중심 이동량은 0 mm에서 112 mm로 바뀌었다. 보 아래 30곳과 지붕 3,212곳을 검사했다. 연못에서 본 본루 다섯 칸과 용마루 곡선, 낮은 익랑과 난간은 그대로다. 같은 지도 윤곽의 두 변에서 구한 약 187도는 추정이다. 게임의 기존 위치와 방위를 유지했다. 방위와 중심, 지면 높이는 현장 확인이 필요하다.

## In-game check / 게임 내 확인

The landing keeps its 0.51 m and 1.44 m levels. The post bases have outward facing sides. The two north stair stringers finish below the landing edges. The in-game center and bearing follow the approach check above. Two Blender 4.3.2 runs produced identical watermarked exports with 875,652 bytes, 25,376 triangles and one draw. The front pole leans 120 mm toward the pond. Its stone foot remains fixed, and the back pole stays vertical. Samples on both diagonal beams cleared the tiles by at least 0.121 m.

연못 쪽 받침의 면 방향을 고쳤다. 북측 계단의 경사목은 계단참 모서리를 뚫지 않도록 낮췄다. 수치는 게임 모델 기준이며 현장 실측값은 아니다.
