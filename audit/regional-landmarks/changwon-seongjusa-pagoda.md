# Three-story Stone Pagoda of Seongjusa Temple, Changwon

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already have tracked GLBs and manifests. The Changwon inventory includes Jinhae Station. The Seongsan-gu pagoda had no matching GLB, manifest, generator or placement entry in the checked inventory. The open asset wishlist had no claim for it, and the open regional asset PR covers Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The present pagoda stands in the Daeungjeon courtyard at 191 Gomjeol-gil, Seongsan-gu. The Academy describes a possible earlier site northwest of the temple. Its courtyard photo and the January 2021 field views show the present elevated square support and adjoining stone lanterns. The model includes the pagoda and its exposed support. The KHS designation locator is [128.717123466809, 35.1770416091308] in WGS84 longitude and latitude order. The GLB has a centered ground origin, +Y up and local +Z facing the carved door. Verify the footing center, contact grade and true bearing before placement. [KHS locator and record](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113800250000) [Academy courtyard view](https://encykorea.aks.ac.kr/Article/E0029589) [January 2021 field views](https://12977705.tistory.com/8727097)

The Academy reports an overall height of 3.10 m, adopted from ground to finial tip. The 1.88 m square ground support, 1.54 m upper pedestal cap and roof spans of 1.28, 1.13 and 0.94 m are visual estimates. The bearing courses use a modeled 30 mm rise per course. Relief depths and the shape of the rounded replacement finial are approximate. [Academy dimensions and construction](https://encykorea.aks.ac.kr/Article/E0029589)

## Blender verification

- The [approach render](changwon-seongjusa-pagoda-approach.jpg) was compared with the KHS oblique and Academy courtyard view. The broad pedestal cap, tall first body, two much shorter upper bodies, receding roofs and rounded replacement finial establish the silhouette. Photo capture dates for those two archive views are unspecified. Individual chips and edge losses remain simplified. [KHS oblique](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641376.jpg) [Academy courtyard view](https://devin.aks.ac.kr/image/89e4d682-966d-416e-9913-9cd5fe170c96?preset=orig)
- The [low roof oblique](changwon-seongjusa-pagoda-roof-bearings.jpg) shows four bearing courses per roof, the corner lift and the shallow false door on the first body. The KHS and Academy accounts describe the four courses. The January 2021 field photos show the ledges and the central lock motif. Exact relief depths, drip-groove sections and the smaller weathered cuts remain unresolved. The cameras approximate the reference angles. The photographs were used for visual comparison. [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800250000&ctptUid=13898859694461402452) [Field close-ups](https://12977705.tistory.com/8727097)

Blender reimport confirmed centered bounds and cast 12 rays through the bearing courses, six through the mid-eaves and upturned corners, and one through the door relief. The focused asset and manifest checks passed at 535,076 bytes, 9,852 triangles, one draw call and zero textures or validation warnings. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_changwon_seongjusa_pagoda.py -- --review`.

## Next regional revision

Carry forward Taebaek's Bonjeoksa pagoda first-roof drip groove. The 21 May 2017 field account identifies a groove and the measured-survey catalogue lists the underside plan and section, figures 3-28 and 3-32 on pp. 121 and 123. Establish the path, corner returns and cross-section from those sheets or a dated unobstructed underside view before changing the model. Compare a low oblique and the full hill-backed silhouette. Preserve the 340,684-byte and 6,300-triangle ceilings, one draw call, zero textures and the existing 2.97 m modeled height. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md#upper-pedestal-cap-underside) [2017 field reference](https://12977705.tistory.com/8725416) [Survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

창원 성산구 성주사 대웅전 앞마당의 삼층석탑을 제작했다. 한국학중앙연구원이 기록한 전체 높이 3.10 m를 적용했다. 바닥 돌의 너비 1.88 m와 각 지붕돌의 너비, 받침의 높이, 조각 깊이는 사진에 근거한 추정치다. 국가유산청과 한국학중앙연구원의 사진, 2021년 1월 답사 사진으로 넓은 기단 갑석, 높은 초층 탑신, 짧은 위층 탑신, 치켜올린 처마, 둥근 보주와 초층 문비를 대조했다. 내보낸 GLB를 블렌더에서 다시 불러와 각 지붕돌의 받침 네 단, 처마와 문비를 확인했다. 물끊기 홈과 풍화의 세부 형상은 추가 근거가 필요하다. 임시 좌표는 [128.717123466809, 35.1770416091308]이다. 기단 중심, 지면 높이, 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑 초층 지붕돌의 물끊기 홈 검토를 이어 간다.
