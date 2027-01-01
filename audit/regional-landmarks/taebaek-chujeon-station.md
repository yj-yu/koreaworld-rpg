# Chujeon Station, Taebaek / 태백 추전역

## Inventory and site

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed GLBs and manifests, in that queue order. Taebaek already has a Bonjeoksa pagoda asset. Chujeon is a new rural station building under wishlist #63. The hero, manifest, generator and placement inventories and the tracked main and art trees showed no Chujeon asset. The wishlist had no assignees or comments, the English and Korean issue search found no assignment, and open PR #73 covered Beomeosa in Busan. Gyeongju Cheomseongdae has its own worktree. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Taebaek City identifies the site at 47-63 Ssaribat-gil in Hwajeon-dong. Its map control supplies the provisional WGS84 locator **[128.94943, 37.200085]** in longitude/latitude order. The city gallery and the Korea Tourism Organization identify the same low yellow building next to the tracks. Korea Tourism Organization reports **855 m site elevation**. The model uses its local ground plane as Y=0 and +Z faces the trackside elevation. The city pin locates the site, and the exact wall-rectangle center, footing grade and true bearing need independent georeferenced confirmation before placement. [Taebaek City map and photographs](https://tour.taebaek.go.kr/tour/go/experience?cid=119&mode=read) [Korea Tourism Organization](https://access.visitkorea.or.kr/ms/detail.do?cotId=09042f39-9422-4f93-bf1f-1dfe76c706a1)

## References and dimensions

| Element | Public evidence | Model estimate |
| --- | --- | --- |
| Station silhouette | City gallery 06 and the image published in February 2025 show a long single-story yellow block, nearly level fascia, a shallow projecting glazed bay below an elevated name board, and a longer eave over the doors to its right. Individual capture dates are unspecified. | Main wall rectangle 30.00 x 7.30 m, main roof 3.44 m high, projecting bay 0.67 m deep, sign top 5.04 m high. |
| Door hoods and bay | City gallery 03 shows two blue bowed hoods with pale ribs over the service doors, next to the narrower flat hood by the projecting bay. Gallery 04 shows the curved section at the end of the building. | The curved sheets project 0.69 m and drop 0.29 m from their rear edge. Rib positions, panel thickness and joinery are approximations. |

[City overall trackside view 06](https://tour.taebaek.go.kr/upload/smartdb/2016/01/11/AG0008_I_06.JPG) [City oblique 03](https://tour.taebaek.go.kr/upload/smartdb/2016/01/11/AG0008_I_03.JPG) [City end view 04](https://tour.taebaek.go.kr/upload/smartdb/2016/01/11/AG0008_I_04.JPG) [February 2025 publication](https://www.ibtravel.co.kr/issue/29316/)

The exposed rear openings and exact exterior finishes lack equivalent coverage. Those openings, glazing subdivisions, roof finish and sign mounts are approximated. The raised board carries original Korean lettering for the station name, and the secondary board is blank. Interiors, rooftop equipment, fencing, track, platform landscaping and freestanding displays are outside the asset scope. All modeled parts use original geometry and vertex colors.

## Blender verification

- The [trackside render](taebaek-chujeon-station-trackside.jpg) approximates the city and published frontal views. It shows the uninterrupted low roof, raised bay fascia and long right-hand eave. Blender reimport verified four roof heights across the main roof, bay and canopy.
- The [canopy oblique](taebaek-chujeon-station-door-canopies.jpg) was compared with city views 03 and 04 for the ribbed curved hoods, flatter neighboring hood and projecting window bay. Six downward rays verified that both curved hoods fall progressively toward the outer edge. Two horizontal rays verified recessed glazing at the bay and entrance.
- The focused validator passed with zero warnings at **217,140 bytes, 2,764 triangles, one draw call and zero embedded textures**. Bounds are 30.96 x 5.04 x 8.52 m in X/Y/Z and the main wall footprint is centered at Y=0. The asset remains unplaced.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_taebaek_chujeon_station.py -- --review`.

## Next regional revision

Queue **Simcheon Station in Yeongdong** for a forecourt access ramp review. The KHS frontal view shows a ramp and rail to the right of the entrance steps, and the baseline audit records their omission. Compare the front, right oblique and KTO accessibility views to establish the landings and the run before adding geometry. Check the confirmed path profile and clear width in an entrance oblique and recheck the cross-gable silhouette. Keep the model unplaced and preserve the existing ceilings of 319,500 bytes, 4,092 triangles, one draw call and zero textures. The published 156 m² building area applies to the station and the existing audit flags the footprint discrepancy. [Simcheon baseline](yeongdong-simcheon-station.md) [KHS front](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236355279939258&type=T) [KHS right oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236355512939278&type=T) [KTO accessibility gallery](https://access.visitkorea.or.kr/ms/detail.do?cotId=9b8c426f-1437-4e1c-a1d4-a952da7ed3df)

## 한국어 요약

태백 추전역의 현 역사 외관을 블렌더에서 제작했다. 태백시 사진과 2025년 2월에 게시된 선로 쪽 사진을 대조해 긴 평지붕, 돌출 창과 곡면 차양 두 곳을 재현했다. 한국관광공사가 밝힌 해발 855 m는 부지 고도이며 건물 길이와 차양 치수는 사진을 바탕으로 추정했다. 뒤쪽 창과 지붕 마감은 확인이 부족하다. GLB를 다시 불러와 전체 윤곽과 차양 곡면, 창의 깊이를 확인했다. 건물 중심, 접지 높이와 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정 후보는 영동 심천역 현관 옆 경사로이며 정면과 사선 자료로 경사 구간과 참을 먼저 확인한다.
