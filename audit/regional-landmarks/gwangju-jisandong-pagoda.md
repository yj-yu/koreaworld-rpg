# Five-story Stone Pagoda in Jisan-dong, Gwangju

The worktree was clean after the Hampyeong Hakdari water tower round. Jecheon Hanbyeongnu and Namwon Gwanghallu already had GLBs, manifests and generators, so neither was eligible as a new tier-two asset. The hero and contribution inventory, active art branches, and issue search showed no Jisan-dong pagoda model or assignment. The existing Seonggeosa pagoda is a different monument in Gwangju. The asset wishlist had no claims in its comments, the open regional PR covered Busan Beomeosa, and Cheomseongdae had its own branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73) [Academy comparison with Seonggeosa](https://encykorea.aks.ac.kr/Article/E0005244)

## Site and scale

The model represents the standing pagoda in front of Yeonhwasa. The September 2026 district inventory lists Treasure 110 at Jisan-dong 448-4. Gwangju HeritageWiki gives the provisional WGS84 locator `[126.9330789, 35.1489115]`. The KHS gallery shows the monument in the lawn with the temple behind it. Local +Z faces the principal gallery approach. A georeferenced footing outline and benchmark are still needed to confirm the exact origin, true bearing and contact grade. The model remains unplaced. [2026 district inventory](https://www.data.go.kr/data/15010915/fileData.do) [Gwangju HeritageWiki locator](https://dh.aks.ac.kr/~gwangju/wiki/index.php/광주_지산동_오층석탑) [KHS gallery](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1122401100000&ctptUid=13898859667726200170)

| Feature | Published or observed | Modeled estimate |
| --- | --- | --- |
| Height and massing | The Academy publishes 724 cm. KHS describes two pedestal tiers with five stories and shows a low crown. The first body is taller than the four above it. | The export uses 7.24 m total height and a 3.38 m square maximum footprint. Eave spans are 2.08, 1.77, 1.63, 1.43 and 1.28 m from bottom to top. The source does not specify whether its height datum includes the exposed stem. |
| Eaves | KHS and the Academy report five soffit supports on the first roof and four per roof above. The Academy describes a horizontal underside and upward turn on the upper eave surface. | The supports are shaped as continuous square steps. Each first-roof riser is 0.046 m high. Upper riser heights, roof slopes, overhangs and corner lift are estimates. |
| Pedestal and crown | The Academy describes two central pilasters plus corner pilasters on each pedestal face, and a damaged square-and-rounded crown with part of its center stem exposed. | Pilaster depths and widths, the crown's irregular outline and stem dimensions are approximated. Individual block joints, weathering and localized breaks are simplified. |

[Academy height and construction record](https://encykorea.aks.ac.kr/Article/E0005244) [KHS heritage record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1122401100000&ctptUid=13898859667726200170)

## Blender verification

- The [front render](gwangju-jisandong-pagoda-front.jpg) was compared with KHS gallery view 2 for the wide footing, projecting upper cap, tall first-story body and five successive eaves below the surviving crown. The [oblique render](gwangju-jisandong-pagoda-oblique.jpg) was compared with gallery view 1 and the Academy color oblique for roof projection, the two pedestal levels and shallow body pilasters. The gallery capture dates and exact camera poses are unknown.
- The [soffit render](gwangju-jisandong-pagoda-soffits.jpg) shows the first and second support stacks from below. Blender reimport verified five eave spans on both horizontal axes and cast 42 rays against the 21 risers from opposite faces. This confirms that the five-and-four pattern is exported geometry. The photographed edges are more weathered and less regular.
- The focused asset validator passed at 356,260 bytes, 5,652 triangles, one draw call and zero textures, errors or warnings. The bounds are 3.38 x 7.24 x 3.38 m in glTF X/Y/Z, with the centered base at Y=0. Only original Blender geometry and vertex colors are in the asset. The source photographs served as visual references.

[KHS gallery views 1 and 2](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1122401100000&ctptUid=13898859667726200170) [Academy color oblique](https://devin.aks.ac.kr/image/8f30c2c4-670e-4444-8981-840b4ac60dd0?preset=orig)

Reproduce the export and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gwangju_jisandong_pagoda.py -- --review`.

## Next regional revision

Carry forward the Bonjeoksa Temple Site Three-story Stone Pagoda in Taebaek for the next revision round. The May 2017 field record identifies a drip groove on the first roof. The measured survey catalog lists Fig. 2-37 on p. 85 and first-roof underside and section drawings on pp. 121 and 123. Review those sheets or an equally clear dated underside view for the groove's cross-section and corner returns before editing. Recheck the hill-backed silhouette and a low soffit view after any supported change. Preserve the existing 2.97 m height, 341,164-byte and 6,332-triangle ceilings, one draw call and zero textures. The existing provisional runtime entry still requires site validation. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [May 2017 field record](https://12977705.tistory.com/8725416) [Measured survey catalog](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

광주 지산동 연화사 앞 오층석탑을 블렌더에서 새로 만들었다. 한국민족문화대백과사전이 기록한 높이 7.24 m를 적용했다. 기단의 너비 3.38 m, 각 지붕돌의 너비와 두께, 기둥 무늬의 깊이, 남아 있는 머리장식의 세부 형상은 사진을 바탕으로 추정했다. 국가유산청의 정면과 사선 사진을 렌더와 비교했고, GLB를 다시 불러와 다섯 지붕돌의 너비와 첫 층 5단, 위 네 층 각 4단의 받침 형상을 검사했다. 실제 기단 중심과 지면 높이, 방위를 확인할 때까지 배치를 보류한다. 다음 수정 검토 대상은 태백 본적사지 삼층석탑의 첫 지붕돌 물끊기 홈이다.
