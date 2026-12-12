# Sorido Lighthouse, Yeosu

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu each have a committed GLB and manifest, in tier-two order. Yeosu already has a Geomundo contribution. Sorido adds the first hero asset for Yeondo. The hero GLBs, manifests, generators, placement registry and regional branch trees had no Sorido entry. The wishlist had no assignees or comments, the site issue search found no assignment and the open regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The tower stands on the southeastern promontory of Yeondo in Yeosu's Nam-myeon. The OpenStreetMap light node gives the provisional WGS84 point [127.8007222, 34.4114444]. The 2025 public aerial photo is filed under a map point within about 2.3 m of that node. The Yeosu maritime office's Korean listing gives 34°24′48″ N, 127°48′00″ E, about 220 m from the OSM point. The national park inventory places the light on the same headland, with lower coordinate precision. These sources establish the site and leave the surveyed tower center, grade and absolute entrance bearing open. The GLB stays unplaced, with +Z toward the entry and Y=0 at the center of the tower base. [OSM light node](https://www.openstreetmap.org/node/10250073670) [2025 aerial listing](https://maps.app.goo.gl/3DWxNMx1SSnnFMpP8) [Yeosu maritime office](https://yeosu.mof.go.kr/ko/page.do?menuIdx=3963) [National park inventory](https://gmt.purpleo.kr/article/1233)

| Basis | Dimensions and scope |
| --- | --- |
| Published | The Ministry reports a 9.2 m tower. The Korea Institute of Aids to Navigation records a six-sided white concrete structure. The model applies 9.2 m from local grade to the finial tip. The published measurement endpoints are unspecified. |
| Photo estimates | Shaft width across opposite vertices at the base is 3.88 m. Maximum gallery width is 4.54 m, and the deck is 6.28 m above the base. The entry leaf sits about 0.53 m behind the pier faces. The dome, rail spacing, fanlight, gable sweep and shaft joints are visual approximations. |
| Simplifications | The lantern has an optic proxy and simplified ladder. The small inset on the pediment, internal stairs and station buildings are outside the modeled detail. The directory describes an attached house, and the dated tower views show the tower with its projecting entry and exposed side elevations. The asset covers the tower exterior visible in those dated views. |

[Ministry tower height](https://www.mof.go.kr/doc/ko/selectDoc.do?bbsSeq=10&docSeq=43329&menuSeq=971) [Korea Institute of Aids to Navigation](https://katon.or.kr/page/37) [National park entrance description](https://gmt.purpleo.kr/article/1233)

## Blender verification

- The [entrance oblique](yeosu-sorido-lighthouse-approach.jpg) compares the tall hexagonal shaft, projecting stepped gallery, circular glazing and white dome with Lee Dong Gun's August 2022 view. The [reverse oblique](yeosu-sorido-lighthouse-reverse.jpg) checks the exposed shaft and gallery profile against Moon-su Oh's May 2024 approach. Six perpendicular ray samples at each of two heights verified the shaft faces and their gallery overhang on the reimported GLB. [August 2022 view](https://www.ibiblio.org/lighthouse/kryeos.htm) [May 2024 view](https://www.ohmynews.com/NWS_Web/view/at_pg.aspx?CNTN_CD=A0003029076)
- The [entry detail](yeosu-sorido-lighthouse-entrance.jpg) shows paired square piers, a recessed door and a shallow pediment whose trim lifts at the ends. The national park inventory describes the tile-like entrance roof edge. Five reimport rays checked the two pier faces, door setback, gable peak and clear space past the sloping trim. The render cameras approximate the public views. Reference photographs served as visual checks for original Blender geometry. [August 2022 entry view](https://www.ibiblio.org/lighthouse/photos/Korea5/Sorido_KRYEOS.jpg) [National park entrance description](https://gmt.purpleo.kr/article/1233)
- Focused validation passed at 275,420 bytes, 5,849 triangles, five draw calls and zero textures, with zero warnings. Exported X/Y/Z bounds are 4.54 x 9.20 x 4.31 m. Blender reimport confirmed the centered base at grade and the 9.20 m height.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yeosu_sorido_lighthouse.py -- --review`.

## Next regional revision

Queue Changnyeong's Suljeong-ri East Three-story Stone Pagoda for the upper pedestal cap. The 2018 survey gives a 2.519 m west-face width and a 0.368 m height on printed p. 22. The current asset retains a 3.00 m estimated maximum span. Use the p. 43 plan and pp. 36 to 39 elevations to reconcile the endpoints, then compare the four fascia joints in a close oblique and the full tower silhouette from the southeast. Keep the 5.75 m register height, unplaced status, and the current limits of 538,616 bytes, 10,372 triangles, one draw call and zero textures. [Changnyeong asset audit](changnyeong-suljeong-east-pagoda.md) [2018 NRICH measured survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)

## 한국어 요약

여수 연도 소리도 등대의 육각형 몸체와 돌출된 전망대, 흰색 돔, 박공이 달린 출입구를 블렌더로 제작했다. 해양수산부가 기록한 높이 9.2 m를 적용했고, 몸체와 전망대의 폭, 출입구 깊이와 세부 부재의 치수는 사진으로 추정했다. 2022년과 2024년 사진을 렌더와 대조하고, 다시 불러온 GLB에서 몸체와 전망대의 여섯 면, 출입구 기둥과 안쪽 문, 박공의 경사를 검사했다. 좌표는 오픈스트리트맵의 임시 위치다. 기단 중심과 지면 높이, 출입구의 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 창녕 술정리 동 삼층석탑의 상층 기단 갑석을 기록했다.
