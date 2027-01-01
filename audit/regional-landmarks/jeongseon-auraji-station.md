# Auraji Station House, Jeongseon

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu were checked in tier-two order. Both already have committed GLBs, manifests and Blender generators. The local hero, manifest, generator and placement inventories and live main and art branch trees showed no Auraji Station House. Jeongseon already has models of Hambaek and Najeon stations at separate sites. Auraji fits the small station house wishlist and has dated views of both main approaches. The wishlist had no assignees or comments, Korean and English issue searches found no assignment, and the open regional PR covered Busan Beomeosa. Cheomseongdae has a dedicated branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

- The Korea Tourism Organization identifies the station at 17 Yeoryang 6-gil. The August 2022 field photographs document both sides and the June 2026 approach confirms the forecourt elevation and entrance at the same site. [Korea Tourism Organization](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=25d06773-b6c8-4f73-846b-43c1fa85e5b1) [August 2022 visit](https://ryunan9903.tistory.com/2068) [June 2026 visit](https://chsoo4130.tistory.com/860?category=364330)
- Map-derived dimensions are approximately 22.14 x 8.72 m from the four corners of OSM way 474820955 v3. Its center is approximately [128.722116, 37.472859] in WGS84 longitude and latitude. The railway and mapped platform lie north of the building. The long axis gives a preliminary forecourt normal near 162 degrees true. Coordinates and bearing use mapping, with independent bearing and contact grade confirmation still pending. The asset remains unplaced. OSM contributors, ODbL. [Building footprint](https://www.openstreetmap.org/way/474820955/history/3) [Mapped platform](https://www.openstreetmap.org/way/486530755)
- The 23.00 x 4.66 x 10.95 m exported envelope is a model estimate. Height, eaves, roof pitches, door and window sizes, and platform-side canopy dimensions are estimated from visual references. Model units are meters, +Y is up, the main wall footprint is centered at Y=0 and model +Z faces the forecourt. End-wall and obscured trackside openings, roof joints, and weathering remain approximate. The exterior uses original geometry and colors. Plaque lettering, interior, platform and station grounds are outside the model scope.

## Reference comparisons

| Blender render of the reimported GLB | Verification |
| --- | --- |
| [Forecourt oblique](jeongseon-auraji-station-forecourt.jpg) | The 2022 oblique and 2026 entrance photo show the long, shallow roof beside the centered triangular entrance gable, pale walls and the small turquoise service awning at the left. Vertical probes verify the two main roof pitches and opposite ends of the cross ridge. |
| [Entry soffit and plaque](jeongseon-auraji-station-entry-soffit.jpg) | The August 2022 close-up shows a pale horizontal soffit under the dark raking fascia and a plaque on stacked rounded timbers. Underside probes verify the soffit projects ahead of the wall. Seven pairs of horizontal probes distinguish the timber crests from the joints across the exposed ends. The seven rows and their profiles are visual estimates. |
| [Trackside oblique](jeongseon-auraji-station-trackside.jpg) | The August 2022 view along the trackside path shows the gable above a lower canopy and daylight between three slender posts. Ray checks hit each post and confirm an open span back to the wall. |

The focused manifest and GLB validation passed at 766,176 bytes, 9,830 triangles, one draw call, zero textures and zero warnings. Rebuild and check with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jeongseon_auraji_station.py -- --review`.

## Next regional revision

Carry forward the first-roof drip groove on Taebaek's Bonjeoksa Site Three-story Stone Pagoda. The May 2017 field account and close-up identify the groove. Figure 2-37 (p. 85) and the first-roof underside plan and section (pp. 121 and 123) in the catalogued measured survey are the leads for establishing its profile and corner returns. Use the actual survey sheets or equivalent low-angle coverage before cutting the groove, then compare the reimported soffit and hill-backed silhouette. Preserve the 2.97 m height, finial socket, unplaced status, and ceilings of 341,164 bytes, 6,332 triangles, one draw call and zero textures. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [2017 field account](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

정선군 여량면 여량6길 17의 아우라지역 외관을 블렌더에서 제작했다. 제천 한벽루와 남원 광한루는 기존 에셋이 있다. 아우라지역은 2022년 승강장과 광장 사진, 2026년 광장 사진을 대조했다. OSM 지도에서 읽은 건물 폭과 깊이는 약 22.14 x 8.72 m이고 중심 좌표는 [128.722116, 37.472859]이다. 높이와 지붕, 개구부, 차양 치수는 사진을 바탕으로 추정했다. 모델은 미터 단위이며 +Y가 위쪽이고 +Z가 광장을 향한다. 지도에서 추정한 광장 방향은 진북 기준 약 162도이며 실제 접지 높이와 방위는 추가 확인이 필요해 배치하지 않았다.

GLB를 다시 불러와 주 지붕과 맞배지붕의 윤곽, 처마 밑면, 현판의 둥근 목재 받침과 승강장 쪽 차양 기둥을 확인했다. 검사 결과는 766,176바이트, 삼각형 9,830개, 드로우콜 1회, 텍스처와 경고 0개다. 다음 보정은 태백 본적사지 삼층석탑의 첫 지붕돌 물끊기 홈이다. 실측 도면이나 밑면 사진에서 홈의 단면과 모서리를 확인한 뒤 기존 높이와 용량 한도 안에서 보정한다.
