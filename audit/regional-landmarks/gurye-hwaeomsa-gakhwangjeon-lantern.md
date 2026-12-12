# Stone lantern at Gakhwangjeon Hall, Gurye / 구례 화엄사 각황전 앞 석등

## Site and scope

The Korea Heritage Service map control gives [127.497444533919, 35.2571531377685] in WGS84. The October 2016 courtyard view shows the lantern on the raised terrace directly in front of Gakhwangjeon. The 5 November 2025 restoration ceremony photographs confirm that it returned to the terrace after conservation. The manifest uses the rounded heritage locator provisionally. Local +Z looks toward one chamber opening. The precise footing center, grade and true bearing of that face require georeferenced evidence before placement. The hall, enclosure, paving and stair are outside this model. [Korea Heritage Service register and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113600120000) [October 2016 courtyard photograph](https://commons.wikimedia.org/wiki/File:Hwaeomsa_IMG_20161001_114845.jpg) [5 November 2025 restoration ceremony photographs](https://www.yna.co.kr/view/AKR20251105136200005)

Jecheon Hanbyeongnu and Namwon Gwanghallu both have committed GLBs and manifests. The existing Hwaeomsa East Pagoda is a separate structure. The hero, manifest and placement inventory and active art branches showed no Gakhwangjeon lantern. Wishlist #63 had no assignees or comments. The open regional PR covered work on the Busan Beomeosa pagoda. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Published dimensions and modeled estimates

The Academy of Korean Studies records a height of 6.36 m, an octagonal lower stone, a bulbous drum-shaped shaft between flared collars, four openings on alternating faces of an octagonal chamber, a shallow roof with raised corner ornaments, and a lotus-bud finial. The conservation photograph shows the rounded middle of the shaft below the narrower neck and flared upper collar. [Academy description and close photographs](https://encykorea.aks.ac.kr/Article/E0064787) [Conservation photograph](https://www.mk.co.kr/news/culture/11455569)

The 2.92 m maximum span across the model axes, 0.31 x 0.72 m chamber openings and 1.32 m widest shaft diameter are photo-based estimates. The paired bands and eight shaft rosettes are simplified relief. The model omits the lower plinth's paired carved recesses and the detailed internal circular sockets. The lotus and eave carvings, restoration seams and granite weathering are approximate. All geometry and vertex colors are original.

## Export verification

- The [courtyard render](gurye-hwaeomsa-gakhwangjeon-lantern-courtyard.jpg) was compared against the Academy's full photograph and the dated courtyard views for the broad upper eave, stacked finial, slender octagonal chamber and rounded shaft. The rendered camera isolates the stone and approximates the public views.
- The [shaft and chamber detail](gurye-hwaeomsa-gakhwangjeon-lantern-shaft-chamber.jpg) shows the neck-to-belly transitions and openings with dark interior reveals. The geometry check cast 24 horizontal rays through the open and solid chamber faces and 32 rays across four heights of the shaft. The reimported mesh has a centered base at Y=0, uses meters and is Y-up.
- The focused landmark check passed with 233,972 bytes, 9,376 triangles, one draw call, zero embedded textures and zero warnings. Bounds are 2.92 x 6.36 x 2.92 m in X/Y/Z.

Reproduce the export and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gurye_hwaeomsa_gakhwangjeon_lantern.py -- --review`.

## Next regional revision

Queue Taebaek's Bonjeoksa Site Three-story Stone Pagoda for a first-roof drip groove review. The field account identifies the groove and the 2023 survey indexes the comparison figure and the first-roof underside and section. Obtain Fig. 2-37 or pp. 121 and 123 to resolve the groove's course, depth and corner returns before editing. Compare a low soffit view and the roadside silhouette after any supported correction. Retain the published 2.97 m reconstruction height, unplaced status and existing 341,164-byte and 6,332-triangle ceilings, one draw call and zero textures. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [Field account](https://12977705.tistory.com/8725416) [Survey catalog](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

구례 화엄사 각황전 앞 석등을 블렌더에서 제작했다. 한국학중앙연구원이 기록한 높이 6.36 m를 적용했다. 장구 모양 간주석, 팔각 화사석의 네 창, 모서리에 귀꽃이 솟은 지붕돌과 연봉형 보주를 재현했다. 너비와 창 치수는 사진을 바탕으로 추정했다. 하단석 안상과 내부 원형 구멍은 생략했고 세부 조각과 풍화는 단순화했다. 2025년 복원 기념식 사진에서 각황전 앞 원래 위치로 돌아온 것을 확인했다. 블렌더에서 GLB를 다시 불러와 전체 윤곽과 세부를 확인하고 창과 간주석을 광선 검사했다. 받침 중심, 지면 높이와 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정은 태백 본적사지 삼층석탑 첫 지붕돌 물끊기 홈을 대상으로 하며 실측 도면으로 깊이와 모서리 형상을 먼저 확인한다.
