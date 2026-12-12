# Hexagonal Multi-story Stone Pagoda of Geumsansa, Gimje / 김제 금산사 육각 다층석탑

The tier-two queue already has committed hero GLBs and manifests for Jecheon Hanbyeongnu and Namwon Gwanghallu. Gimje has a separate Geumsansa Five-story Stone Pagoda asset. The hexagonal slate pagoda had no hero GLB, manifest, generator or placement entry. The asset wishlist had no claims, and the open regional batch PR covers Busan Beomeosa. [Existing five-story asset](gimje-geumsansa-pagoda.md) [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional batch PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions / 위치와 치수

The Academy places the surviving tower in front and to the left of Daejeokgwangjeon after its move from Bongcheonwon. The 2015 register photo shows the pagoda in the temple courtyard. The register map pin is [127.053473134113, 35.7232684395624] in WGS84 longitude and latitude. The model uses meters and a centered footing at Y=0. Local +Z is the preview approach. Placement awaits independent verification of the stone center, contact grade and face azimuth. [Heritage register](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123500270000) [Academy construction and relocation record](https://encykorea.aks.ac.kr/Article/E0007811)

- **Published:** 2.18 m overall, a three-course hexagonal granite pedestal, slate lotus stones with opposing petals, eleven surviving slate roofs, two surviving upper body stones and a granite crown. The body stones missing from the lower stories are represented by the closely stacked roofs seen today.
- **Estimated:** 1.17 x 1.01 m footprint, individual course heights, roof spans and curvature, petal repeats and relief depth. The lotus close-up shows distinct, rounded carved lobes on both stones and a narrow recessed band between them. The model represents this with shallow repeating lobes and a recessed seat. The lion panels, incised slate decoration, individual joints and damaged stone edges are omitted. The courtyard, fence and neighboring halls are outside the asset.

## Blender verification / 블렌더 검증

- The [courtyard render](gimje-geumsansa-hexagonal-pagoda-courtyard.jpg) shows the light pedestal and crown around the tapering dark roof stack, with two taller upper gaps where the body stones survive. The 2015 front photograph and the Academy rear view show the same arrangement. Model edges are more regular and corner wear is simplified. [2015 register front](https://www.heritage.go.kr/unisearch/images/treasure/2021051108554201.jpg) [Academy rear photograph](https://devin.aks.ac.kr/image/51370586-6065-4c6c-86dd-54a44dab1f3e?preset=orig)
- The [lotus detail](gimje-geumsansa-hexagonal-pagoda-lotus-courses.jpg) shows the lower course tapering upward and the upper course widening upward around the narrow seat. Rays on the reimported GLB sampled lobe and valley on both courses and verified the intervening setback on each face. Separate samples verified eleven eaves and their lifted corners on all six faces. [Academy lotus photograph, taken before 2009](https://devin.aks.ac.kr/image/78921e01-5653-4d84-ab2e-6465e905b015?preset=orig)

Both images are approximate views of the exported GLB reimported into Blender. The focused validator passed at 888,448 bytes, 23,824 triangles, one draw call, zero textures and zero warnings. The Y-up bounds are 1.17 x 2.18 x 1.01 m.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gimje_geumsansa_hexagonal_pagoda.py -- --review`.

## Next regional revision / 다음 지역 수정

Queue Goheung's Sangnim-ri Three-story Stone Pagoda for the lotus carving on the first-body bearing at its present museum courtyard site. The March 28, 2025 cap close-up shows the carved course that the baseline omits. Compare the visible faces and boundaries with the full oblique from the same visit before shaping the relief. Verify the bearing close-up and overall courtyard silhouette. Keep the estimated 2.70 m height, unplaced status and existing ceilings of 283,796 bytes, 4,956 triangles, one draw call and zero textures. Taebaek's earlier first-roof groove proposal still needs the measured underside section or a close view that resolves its corner return. [Goheung baseline](goheung-sangnimri-pagoda.md) [March 2025 cap and courtyard photographs](https://12977705.tistory.com/8728707) [Taebaek survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

김제 금산사 육각 다층석탑의 삼단 화강암 기단, 위아래로 향하는 연꽃받침 두 장, 남아 있는 지붕돌 열한 장과 위쪽 몸돌 두 장을 블렌더에서 제작했다. 한국학중앙연구원이 기록한 높이는 2.18 m다. 모델의 바닥 폭 1.17 x 1.01 m와 각 부재의 치수, 연꽃잎 깊이는 추정치다. 2015년 국가유산청 정면 사진과 한국학중앙연구원 후면 사진으로 윤곽을 대조하고, 다시 불러온 GLB에서 여섯 면의 처마와 연꽃받침을 확인했다. 사자 부조, 몸돌의 새김, 돌 이음새와 마모는 생략했다. GLB는 888,448바이트, 삼각형 23,824개, 드로우콜 1개이며 텍스처가 없다. 국가유산청 좌표는 임시 위치로 두고 기단 중심, 지면 높이, 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정은 고흥 상림리 삼층석탑 초층 몸돌 받침의 연꽃무늬다. 2025년 3월 28일 사진으로 무늬와 경계를 확인하고 기존 용량과 삼각형 한도를 지킨다.
