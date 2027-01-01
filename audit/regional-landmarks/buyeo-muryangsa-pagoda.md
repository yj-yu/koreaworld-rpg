# Five-story Stone Pagoda of Muryangsa Temple, Buyeo / 부여 무량사 오층석탑

The Sokcho round was committed and this worktree was clean. Jecheon Hanbyeongnu and Namwon Gwanghallu both had committed GLBs, manifests and generators. The wishlist had no claims or comments. The open asset PR concerned Busan Beomeosa, and the issue, model, manifest, generator, placement and regional branch inventories showed no Muryangsa pagoda assignment or duplicate. Oesan-myeon adds a site in western Buyeo, which already has a separate pagoda model at Jeongnimsa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale / 현장과 치수

The Korea Heritage Service locates the pagoda at 203 Muryang-ro, Oesan-myeon, in the temple precinct. VisitKorea documents the sequence of lantern, pagoda and Geungnakjeon Hall along the courtyard approach. The pagoda-specific KHS locator, [126.693329932675, 36.316951630584] in WGS84 longitude and latitude, falls in the mapped temple grounds. The available OSM outline is for the precinct. The GLB uses +Y up, a centered Y=0 base and local +Z toward the modeled front approach. The base center, contact grade and true bearing require independent survey or orthophoto checks before placement. [KHS site record](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123401850000) [VisitKorea approach](https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=351&vcontsId=77012) [OSM precinct](https://www.openstreetmap.org/way/1213506483)

| Source-backed observation | Application and estimates |
| --- | --- |
| Chae and Suh's 2007 conservation survey reports 7.50 m overall height and 5.20 m foundation width. It records a square footing, a shaped bedding course and one pedestal. | Export bounds are 5.20 x 7.50 x 5.20 m. The full width is applied to the ground course as a modeling interpretation. The bedding and cap spans, 4.64 m and 4.38 m, and the exposed thickness of each course are estimates. |
| The survey describes separate corner posts and panels below the fifth story, three roof bearing steps on stories one through four and two on the fifth, lightly upturned stone eaves and surviving rounded crown elements. | Bearing rise per step is estimated at 52 mm. The first and fifth roof spans of 3.73 m and 2.30 m, corner lifts of 80 to 106 mm and crown profiles are estimated. Foundation and roof block joints are simplified. The exact drip-groove route, surface erosion and current capstone settlement profile remain open. |

[2007 conservation survey, p. 44 and Figure 1](https://www.e-jcs.org/upload/pdf/0020_00_0043.pdf#page=2) [Buyeo county record](https://www.buyeo.go.kr/html/en/cultural/cultural_0202_05.html)

## Blender verification / 블렌더 검증

- The [full front approach](buyeo-muryangsa-pagoda-approach.jpg) shows the low single pedestal, elongated first body, five diminishing thin roofs and rounded crown. The 2015 KHS front view confirms those proportions and the mild spring at the eave tips. The photo obscures part of the lowest course behind the railing, so the ground-course profile follows the survey description and remains approximate. [KHS front photo, 2015](https://www.heritage.go.kr/unisearch/images/treasure/2021051711172205.jpg)
- The [low roof oblique](buyeo-muryangsa-pagoda-roof-bearings.jpg) exposes the ledges under all five eaves and the narrower course stack on the top story. The Korea Copyright Commission oblique in Commons shows the discrete supports below the thin roof slabs, and the 2007 survey identifies the two-step fifth-story exception. The Commons date field gives 4 August 2009. Camera poses are approximate. [Oblique reference](https://commons.wikimedia.org/wiki/File:부여_무량사_오층석탑.jpg)
- Blender reimport checked the centered bounds and cast 19 horizontal rays through the five eave edges and fourteen bearing courses. The focused manifest and asset check passed at 924,820 bytes, 17,812 triangles, one draw call and zero textures or warnings. The GLB contains original geometry and procedural vertex colors.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_buyeo_muryangsa_pagoda.py -- --review`.

## Next regional revision / 다음 수정 대상

Queue a first-roof drip groove review for the Bonjeoksa Site Three-story Stone Pagoda in Taebaek. The May 2017 field account identifies a groove in the original stone. Use the 2023 measured survey's underside plan and section (3-28, p. 121 and 3-32, p. 123), or a dated soffit view that resolves the corners and section, to establish its cross-section and path before editing. Compare a low soffit view and the full hill-backed silhouette. Preserve the 2.97 m published reconstruction height, third-roof socket and existing envelope of 340,684 bytes, 6,300 triangles, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md#upper-pedestal-cap-underside) [2017 field account](https://12977705.tistory.com/8725416) [Survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

제천 한벽루와 남원 광한루는 이미 등록되어 있어 부여 외산면 무량사 오층석탑을 제작했다. 2007년 보존과학 조사에 기록된 전체 높이 7.50 m와 기단 너비 5.20 m를 적용했다. 각 층의 너비와 세부 단면은 사진을 바탕으로 추정했다. 국가유산청의 2015년 정면 사진과 사선 사진으로 단층 기단, 높은 초층 탑신, 다섯 지붕돌과 상륜부를 대조했다. GLB를 블렌더에서 다시 불러와 전체 윤곽을 렌더하고, 19개 광선으로 처마와 지붕돌 받침을 확인했다. 1층부터 4층까지 받침은 세 단이며 5층은 두 단이다. 물끊기 홈, 풍화와 침하의 상세 형상은 추가 근거가 필요하다. 임시 위치는 [126.693329932675, 36.316951630584]이며, 기단 중심과 지면 높이, 실제 방위가 확인될 때까지 배치를 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑 초층 지붕돌의 물끊기 홈 검토를 기록했다.
