# Bugang Station, Sejong / 세종 부강역

## Inventory and scope / 에셋 목록과 범위

Both tier-two pavilions already have committed GLBs, manifests and Blender generators. The asset wishlist requests small rural railway station buildings. The model, manifest, generator, placement inventory and branch history showed no Bugang Station asset. The open regional PR concerns Busan Beomeosa, and the separate Cheomseongdae branch covers its own site. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

대기열의 청풍 한벽루와 광한루는 GLB, 매니페스트, Blender 생성기가 이미 커밋되어 있다. 위시리스트에 소규모 철도역이 있고, 기존 에셋과 작업 브랜치에 부강역은 없었다.

## Site and dimensions / 위치와 치수

- Sejong's Dadam archive identifies the current passenger building in Bugang-ri as the 1997 building and dates its forecourt photo to 2025-01-21. The Commons photograph dated 2014-12-11 shows the same central and flanking rooflines, canopy and brick piers. Photos were used for visual comparison. All geometry, finish colors and sign strokes were authored in Blender. [Municipal archive](https://www2.sejong.go.kr/sejongmaeul/archive/collection/ArchiveCollectionView.do?con_id=2642) [2014 photograph](https://commons.wikimedia.org/wiki/File:Bugang_Station.jpg)
- OpenStreetMap way 475281239 gives an approximately 29 m wall span and an approximately 194 degree true bearing from the outward normal of the mapped forecourt edge. Its polygon shows the deeper projection of the central bay. The WGS84 origin [127.365399, 36.532134] is a provisional point near the center of the main building footprint. Check it and the bearing with an independent overhead or survey and confirm the entrance and platform grades before placement. [OSM passenger building](https://www.openstreetmap.org/way/475281239)
- Published survey dimensions were unavailable. The model uses a 6.19 m center roof and 4.77 m side roofs before coping, a 0.90 m entry landing, and approximate brick, glazing, canopy and stair dimensions. Exported bounds in X, Y, Z are 29.19 x 7.55 x 18.72 m including the steps and sign, with +Y up, Y=0 at forecourt level and local +Z facing the approach. The rear and side shells use the mapped depth and simplified finishes. Trackside openings, exact parapet and landing heights, and ramp slope remain uncertain. The separate pedestrian footbridge, platforms and western mapped structure are outside the model. [OSM western structure](https://www.openstreetmap.org/way/1502739439)

세종시 기록관에서 1997년에 준공한 현 역사와 2025년 정면 사진을 확인했다. OSM 윤곽으로 벽체 폭 약 29 m와 정면 방위 약 194도를 추정했다. 실측 높이는 확인하지 못해 중앙 지붕 6.19 m, 측면 지붕 4.77 m, 출입구 높이 0.90 m는 모델링 추정으로 표시한다. 배치 전 건물 중심과 방향, 광장 및 승강장 높이를 독립 자료로 확인해야 한다. 연결 보도교, 승강장, 별도로 지도에 표시된 서쪽 건물은 모델 범위에서 제외했다.

## Blender verification / Blender 검증

| Reimported GLB | Comparison |
| --- | --- |
| [Forecourt](sejong-bugang-station-forecourt.jpg) | The 2014 and 2025 photographs show a taller central entrance volume and low flat-roofed flanks with two horizontal bands of upright bricks. The exported silhouette retains both roof levels and the center projection. The roof sign uses simplified Korean lettering. |
| [Entrance oblique](sejong-bugang-station-entrance.jpg) | The 2025 photograph shows the salmon canopy spanning two square brick piers, an open recess in front of the glazing, broad steps and a ramp to the right. The export has the same arrangement. Glazing divisions, rails and step rises are approximate. |

The two images are Cycles renders of the exported GLB reimported in Blender. The focused check passed at 1,447,300 bytes, 18,540 triangles, one draw call, zero embedded images and zero warnings.

내보낸 GLB를 Blender로 다시 불러와 정면과 입구 사선으로 검증했다. 중앙부와 양옆의 지붕 높이 차이, 두 줄의 세로 벽돌 띠, 차양을 받치는 벽돌 기둥 두 개, 전면 계단과 오른쪽 경사로를 대조했다. 에셋 검사에서 1,447,300바이트, 삼각형 18,540개, 드로우콜 1개, 내장 이미지와 경고 0건을 확인했다.

## Next regional revision / 다음 지역 수정

Queue Jecheon Cheongpung Hanbyeongnu for the main eave ends. The heritage front photo shows repeated round orange faces below the roof edge. The generator closes the curved tile edge with a fascia. Compare the photo with the dated stair-wing oblique and existing bracket render to identify which row belongs to the exposed rafter or decorative ends before editing. Check a matched eave detail and full wing silhouette and keep the asset unplaced within its current 1,353,484 bytes, 25,228 triangles and one draw call. [Official front photograph](https://www.heritage.go.kr/unisearch/images/treasure/1617057.jpg) [Dated wing approach](https://commons.wikimedia.org/wiki/File:Korea-Jecheon-Cheongpung_Cultural_Properties_Center_Hanbyeong-nu_3309-07.JPG) [Existing verification](jecheon-cheongpung-hanbyeongnu.md)

다음 수정은 제천 청풍 한벽루 본채의 처마 끝을 대상으로 한다. 국가유산청 정면 사진과 촬영일이 확인된 사선 사진을 대조해 처마 아래 주황색 원형 단면의 부재를 확인한 뒤 수정한다. 기존 용량과 배치 보류 상태를 유지한다.
