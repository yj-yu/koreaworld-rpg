# Sokcho Lighthouse Observatory / 속초등대전망대

The clean regional branch already held committed GLBs, manifests and reference audits for both tier-two pavilions, Jecheon Hanbyeongnu and Namwon Gwanghallu. Hwasun Neungju Station was the most recent asset round. Sokcho already has a Hyangseongsa pagoda asset. The hero folder, manifests, generators, regional audits, placement metadata and branch inventory showed no Sokcho Lighthouse asset. The wishlist had no assignees or comments, and the open regional art PR covered Busan Beomeosa. The open issue search showed no assignment for Sokcho Lighthouse. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Beomeosa PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and published dimensions / 위치와 출처 치수

The city identifies the observatory at 8-28 Yeonggeumjeong-ro 5-gil in Sokcho, beside Yeonggeumjeong. Donghae Regional Office of Oceans and Fisheries lists the light at 38°12′49.1″ N, 128°36′01.0″ E. The manifest uses the converted WGS84 point [128.600278, 38.213639] as a provisional origin at the drum axis. The Korea Institute of Aids to Navigation publication gives 28 m for the round concrete structure and 66 m above mean sea level. Published reporting identifies the present building with the 2006 reconstruction and records a June 2026 reopening after roof terrace and outdoor access repairs. [Sokcho city](https://www.sokcho.go.kr/ct/tour/visual/eightview?contentSeq=141) [Official light position](https://donghae.mof.go.kr/ko/page.do?menuIdx=4338) [Tower dimensions](https://katon.or.kr/resources/document/2018_lighthouses_16.pdf#page=20) [2026 repairs](https://kwnews.co.kr/article/20260626500099)

The modeled base is level at Y=0 with +Z toward the covered stair foot. The 28 m height is applied from this datum to the modeled finial. The datum, width, placement of the bands, glazing divisions, entry grade and all stair and lantern proportions are estimates. The 16.87 x 28.00 x 27.88 m export extent includes the entrance stairs. Photos establish the stair-to-drum arrangement. Verify the physical footing center, ground heights and true stair bearing against a georeferenced overhead or survey before placement.

## Geometry and comparison / 형상과 대조

| Reimported Blender view | Reference comparison |
| --- | --- |
| [Coastal silhouette](sokcho-lighthouse-seaward.jpg) | The August 2026 coastal article's DSC01650 shows the broad cylindrical drum, dark glazed band, encircling roof terrace railing, narrow pedestal and projecting upper gallery around the lantern. These elements read in the export. Lower windows and finish patterns are approximate. The image capture date is unlisted. [Coastal approach](https://www.100mountain.co.kr/2026/08/sokcho-lighthouse-observatory-yeonggeumjeong.html?m=1) |
| [Covered approach](sokcho-lighthouse-approach.jpg) and [stair detail](sokcho-lighthouse-canopy.jpg) | The opposed entrance obliques show a continuous blue barrel canopy rising into the drum, transverse ribs, open sides above the stair rails and a clad cheek under the flight. The export preserves these relationships with an estimated 3.76 m canopy span, 1.24 m crown rise and a 6.12 m stair rise. The canopy uses a colored surface proxy, with simplified glazing, rib joints and door surround. The undated approach photos leave the precise post-repair railing and threshold unresolved. [Triple Guide oblique](https://triple.guide/attractions/6b5c2f84-226a-4782-9c9f-62ba8619930c) [Trazy opposite approach](https://www.trazy.com/experience/detail/private-seoraksan-east-sea-nami-island-tour-seoul) |

Thirteen ray checks on the reimported GLB confirm the changes in radius through the drum, fascia, pedestal, gallery and lantern, the finial height, the rising arch crowns and lowered eaves at three stations, and the open foot of the canopy. The cameras approximate the public viewpoints. Original geometry and plain materials provide the exterior, with interiors, adjacent buildings, site stairs and terrain outside this asset. The focused validator passed at 897,964 bytes, 14,800 triangles, seven draw calls and zero textures or warnings.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_sokcho_lighthouse.py`.

## Next regional revision / 다음 수정 대상

Queue the first-roof drip groove on Taebaek's Bonjeoksa Site Three-story Stone Pagoda. The May 2017 field visit reports the groove and the 2023 measured survey catalogue indexes the underside drawing (3-28, p. 121) and section (3-32, p. 123). Obtain the sheets or a dated, unobstructed soffit view to establish the profile and corner returns before editing. Check the original stone in a low oblique and the full hill-backed silhouette after the revision. Preserve the 2.97 m height, 340,684-byte and 6,300-triangle ceilings, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md#upper-pedestal-cap-underside) [2017 field account](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

제천 한벽루와 남원 광한루는 이미 에셋이 있어 속초등대전망대 외관을 제작했다. 한국항로표지기술원 자료의 구조물 높이 28 m를 적용했다. 원통형 유리 전망대와 돌출된 등실 회랑, 계단을 따라 올라가는 파란 아치형 차양을 공개 사진과 대조했다. 지름, 유리 칸, 계단과 차양의 세부 치수는 추정이며 2026년 보수 이후 난간과 출입구의 상세 형상은 추가 확인이 필요하다. 블렌더에서 GLB를 다시 불러와 전체 윤곽과 차양을 렌더하고 13개 광선으로 검사했다. 임시 좌표는 [128.600278, 38.213639]이며 현장 지면과 실제 계단 방위를 확인할 때까지 배치를 보류한다. 다음 회차에는 태백 본적사지 삼층석탑 초층 지붕돌의 물끊기 홈을 실측 도면과 대조한다.
