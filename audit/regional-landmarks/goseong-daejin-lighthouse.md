# Daejin Lighthouse, Hyeonnae, Goseong

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already have committed GLBs and manifests, in tier-two order. The clean regional worktree followed Yeosu Sorido. The hero inventory, manifests, generators, placement data and regional branch trees had no Daejin Lighthouse or Hyeonnae entry. Goseong has other heritage assets. Wishlist #63 had no assignees or comments, the site issue search found no assignment, and the open regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The tower stands on the headland above Daejin harbor in Hyeonnae-myeon, Gangwon Goseong. The Lighthouse Directory distinguishes the headland tower from the two breakwater lights. The provisional WGS84 locator is [128.428639, 38.503694], from the public light list compilation. The linked satellite view is centered about 7 m away. The Donghae maritime office identifies the same station by address and coastal context, but its coordinate text, read with latitude and longitude in conventional order, falls about 920 m away. The model remains unplaced pending verification of the surveyed base center, local grade and true entrance bearing. Model +Z faces the entrance. [Lighthouse Directory](https://www.ibiblio.org/lighthouse/krsok.htm) [Light list compilation](https://en.wikipedia.org/wiki/List_of_lighthouses_in_South_Korea) [Satellite map link](https://goo.gl/maps/jJOAI) [Donghae maritime office](https://donghae.mof.go.kr/en/page.do?menuIdx=2694)

| Basis | Dimensions and scope |
| --- | --- |
| Published | The Donghae maritime office records a 31 m octagonal reinforced concrete tower. The model uses 31 m from grade to finial tip. The source leaves the precise height endpoints unspecified. |
| Photo estimates | The base occupies a 12.27 m square bounding box. The estimated shaft span across corners tapers from 4.84 m to 3.96 m. The observation room spans 9.30 m across corners, with a 3.12 m high flared soffit. The roof pitch, glazing and rib dimensions are approximate. |
| Simplifications | The rear window arrangement and underside rib details beyond the photographed faces are extrapolated. The exterior uses simplified glazing and lantern equipment, and covers the tower and its attached octagonal base. |

## Blender verification

- The [entrance approach render](goseong-daejin-lighthouse-approach.jpg) approximates Kim Tae-kyun's August 2024 camera. It shows the splayed base with its low red roof, the tall tapering shaft, the observation room and the compact lantern crown. The maritime office's undated seaward photographs show the same shaft and projecting upper room in silhouette. The modeled hips and lantern hardware are regularized. [August 2024 approach](https://www.ibiblio.org/lighthouse/photos/Korea2/Daejin_KRSOK.jpg) [Donghae maritime office photographs](https://donghae.mof.go.kr/en/page.do?menuIdx=2694)
- The [observation soffit render](goseong-daejin-lighthouse-observation-soffit.jpg) checks the corner ribs running up the sloped underside and the recessed bands of glazing seen in the same approach photo. On the reimported GLB, 32 face-normal rays checked the shaft, sloping soffit, observation wall and glazing positions. Eight pairs of upward rays confirmed the rib projections below the neighboring panels. Reference imagery was consulted visually.
- Focused validation passed with zero warnings at 85,340 bytes, 1,588 triangles, five draw calls and zero textures. Bounds are 12.27 x 31.00 x 12.27 m, with Y up and the base centered at Y=0.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_goseong_daejin_lighthouse.py -- --review`.

## Next regional revision

Queue Changnyeong's Suljeong-ri East Three-story Stone Pagoda for a cap dimension check. The existing revision added the four upper pedestal cap joints while retaining the estimated 3.00 m maximum span. Compare the 2.519 m west-face width and 0.368 m cap height on printed p. 22 of the 2018 measured survey with the endpoints in the p. 43 plan and pp. 36 to 39 elevations. Adjust only the matching profile dimensions after reconciling the endpoints. Recheck the joints from a low oblique and the full silhouette from the southeast. Keep the 5.75 m register height, unplaced status and current ceilings of 538,616 bytes, 10,372 triangles, one draw call and zero textures. [Changnyeong audit](changnyeong-suljeong-east-pagoda.md) [2018 NRICH measured survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)

## 한국어 요약

강원 고성군 현내면 대진등대의 팔각형 몸체와 붉은 지붕, 전망실을 블렌더로 제작했다. 동해지방해양수산청이 기록한 높이 31 m를 적용했고, 기단과 몸체의 폭, 전망실과 창문의 치수는 사진을 바탕으로 추정했다. 2024년 진입 사진과 해안 원경을 렌더에 대조하고, 다시 불러온 GLB에서 팔각형 면과 전망실 하부의 모서리 보 여덟 개, 안쪽으로 들어간 창을 검사했다. 좌표는 임시 위치이며 기단 중심과 지면 높이, 출입구 방위 확인 전까지 배치를 보류한다. 다음 수정 대상으로 창녕 술정리 동 삼층석탑의 상층 기단 갑석 치수를 기록했다.
