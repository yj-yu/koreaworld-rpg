# Hwanggan Station, Yeongdong

Both tier-two pavilions already have committed GLBs, manifests and Blender generators. Hanbyeongnu in Jecheon and Gwanghallu in Namwon were checked in queue order. After Miryang's Samnangjin water tower, this round adds one rural station house from the wishlist. Yeongdong already has other landmarks. The hero, manifest, generator and placement inventories had no Hwanggan station house. The wishlist had no assignee or discussion for this site, and the open regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Public evidence and estimated dimensions

Yeongdong County identifies the station at 14 Haokpo 2-gil, Masan-ri, and describes public uses on two levels. The April 2021 railway feature identifies the present building as the 1988 station. The exterior includes the main hall, taller brick block, entrance ramp and exterior stairs. The freestanding waiting shelter, nearby structures, track crossings, platform furniture, artwork and interiors are outside this asset. The fascia has original, plain Korean station lettering. [County station record](https://edu.yd21.go.kr/tour/html/sub02/020903.html) [April 2021 railway feature](https://www.joongdo.co.kr/web/view.php?key=20210331010012654)

| Feature | Evidence and model interpretation |
| --- | --- |
| Overall form | The 2008 forecourt oblique and the August 2025 published view show a long, low flat-roofed hall with a dark brick block one level higher at the west end. The older image corroborates the three upper window groups. The model uses a 4.55 m hall roof datum and a 7.50 m brick wing roof datum. Both heights are visual estimates. |
| Forecourt portal | The 2021 front photo and 2025 west oblique show a wide gray stone lintel and two stone piers in front of the pale wall. The inset entrance sits behind a shallow corrugated hood and beside a long mullioned window. The model uses an estimated 0.72 m wall recess, a 0.36 m hood rise and three shallow entrance steps. The step widths and the ramp rail spacing are estimated. |
| West steel stair | The 2025 oblique shows a high landing, a descending flight with a reddish rail and slim steel supports in front of the brick wing. The model preserves the visible span, slope and support arrangement. Tread count, bracket attachments and the upper landing connection are estimates. |
| Platform side | A September 2025 travel article includes a view across the tracks showing the gray surround, raised guardrail, pale wall and door near the taller west block. Foliage obscures some openings. Exact joinery, grades and openings outside that view are approximate. |

[2008 forecourt oblique](https://commons.wikimedia.org/wiki/File:KORAIL_Hwanggan_Station.JPG) [April 2021 entrance feature](https://www.joongdo.co.kr/web/view.php?key=20210331010012654) [August 2025 forecourt oblique](https://clee7267.tistory.com/263) [September 2025 view across the tracks](https://note.com/long_fish5509/n/na2b6b2c5d011)

The visible roof edges suggest a building envelope of about 38 x 11 m from a public World Imagery view. The Blender wall envelope is 38.4 x 10.6 m. There are no verified survey dimensions in the sources checked. Masonry unit sizes, roof and glazing finishes, and concealed parts of the platform elevation are estimated. Reference photos and aerial imagery were viewed for comparison. The exported mesh and vertex colors were built in Blender, and the asset contains no imagery.

## Site and bearing

The matching roof group sits on the north side of the tracks beside the forecourt. An aerial roof-center reading gives provisional WGS84 **[127.91117, 36.22462]** in longitude and latitude order. The OSM station node is about 103 m away toward the east-southeast and functions as a station locator. The station face runs approximately parallel to the closest track. The OSM mainline is nearly east-west here, and the platform and forecourt photos corroborate that the forecourt is on the north side. Local +Z therefore represents a roughly north-facing normal. The asset has a ground-level, centered wall footprint origin and +Y up. The aerial capture date, ground-level wall center, foundation grade and exact façade azimuth still need confirmation. The asset is unplaced. [Aerial context, Esri World Imagery](https://www.arcgis.com/home/webmap/viewer.html?basemap=satellite&center=127.91117,36.22462&level=18) [OSM station node](https://www.openstreetmap.org/node/368636485) [OSM rail alignment](https://www.openstreetmap.org/way/1135127629) [OSM contributors and ODbL](https://www.openstreetmap.org/copyright)

## Blender verification

- The [forecourt render](yeongdong-hwanggan-station-forecourt.jpg) shows the flat hall over the stone piers, tall brick wing, three upper window groups and the silhouette of the steel stair. The 2008 and 2025 approaches corroborate these landmarks. Blender checked the two roof elevations and ground datum after reimport.
- The [entrance detail](yeongdong-hwanggan-station-entrance.jpg) shows the deep stone surround, the separate projecting hood and the step and ramp arrangement in the 2021 and 2025 forecourt views. Rays into the reimported GLB checked the stone pier, the recessed glazing and the hood. Vertical rays also checked the stair landing and two lower treads.
- The [platform render](yeongdong-hwanggan-station-platform.jpg) checks the taller wing on the opposite side of the framed hall and the recessed platform entrance against the September 2025 view across the tracks. Dimensions and obscured openings remain approximate. The model uses illustrative camera positions for all three views.

The focused check passed with zero warnings. The GLB is 1,087,012 bytes with 28,614 triangles, one draw call and zero embedded textures. Bounds are 38.48 x 7.50 x 13.33 m in X/Y/Z order, with base Y=0. The export uses supported mesh quantization. Regenerate with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yeongdong_hwanggan_station.py -- --review`.

## Next regional revision

Carry forward the Bonjeoksa Site Three-story Stone Pagoda in Taebaek. The 2017 visit documents a first-roof drip groove and the measured report indexes Fig. 2-37 and drawings 3-28 and 3-32. Obtain the underside plan and section or a dated close-up that resolves the section and corner return before modifying the roof. Verify the low soffit and full approach, preserve the published 2.97 m reconstruction estimate and keep within 340,684 bytes, 6,300 triangles, one draw call and zero textures. The existing provisional runtime placement remains outside the revision. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 visit](https://12977705.tistory.com/8725416) [Measured report catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

영동 황간역의 낮은 대합실과 서쪽 벽돌동을 블렌더에서 제작했다. 2008년, 2021년, 2025년 공개 사진을 비교해 석재 기둥과 인방, 안으로 들어간 출입구, 경사진 차양, 외부 철제 계단을 구현했다. 항공영상에서 건물 위치와 대략적인 폭을 확인했으며, 높이와 세부 치수는 추정했다. 다시 불러온 GLB로 두 지붕 높이, 출입부 깊이, 차양과 계단을 검사했다. 기초 중심, 지면 높이와 실제 방위가 확인될 때까지 배치를 보류한다. 다음 수정은 태백 본적사지 삼층석탑으로, 초층 지붕돌 물끊기 홈의 단면과 모서리 형상을 실측 자료나 사진으로 먼저 확인한다.
