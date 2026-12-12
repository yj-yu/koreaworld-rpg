# Neungju Station, Hwasun / 화순 능주역

The landmark is the single-story station building at 1896-10 Hakpo-ro, Neungju-myeon, including the low brick-colored addition seen at the north end. The 2025 KBC report identifies the surviving station as the building rebuilt in 1957. The public forecourt photograph shows the entry under a tall transverse gable. From across the tracks, the same gable rises above a shallow roof on slim posts. The long, lower green roof and pale walls continue north toward the flat-roofed addition. Photo dates below refer to publication where the capture date is unavailable. [Policy Briefing travel feature, 2023](https://m.korea.kr/news/policyNewsView.do?newsId=148920166) [OhmyNews forecourt and platform views, February 2023](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0002905144) [KBC report, July 2025](https://committee.ikbc.co.kr/article/view/kbc202507300017)

## Site and scale

OSM station way 478281500 v3 spans about 31.0 m on its long axis. The widths between opposite side endpoints are roughly 8.8 m at the south end and 10.6 m at the north end. The east edge is about 001 degrees clockwise from north. The mapped east-side platform and the photos establish which face is trackside. These are approximate map-derived dimensions and orientation. The footprint may combine volumes and has an irregular west edge, so its vertices cannot fix the annex junction or the canopy depth. [OSM station outline history](https://www.openstreetmap.org/way/478281500/history) [OSM platform](https://www.openstreetmap.org/way/490514517)

The provisional WGS84 origin is [126.96398, 34.98672], near the center of the mapped extent. The GLB is in meters, Y-up, with Y=0 at the base. Local +X runs toward the south end and +Z toward the west-side forecourt. Before placement, corroborate the current building corners and true bearing against a georeferenced orthophoto or survey, and verify the grade at the thresholds.

| Feature | Visible evidence | Model estimate |
| --- | --- | --- |
| Overall roof and silhouette | Both faces show a lower green hipped roof, a taller cross-gable near the south end, and a chimney. The trackside oblique shows the far wing's flat cap. | Long ridge 4.58 m, transverse ridge 5.63 m, chimney cap 6.04 m. Total export size 30.36 x 6.04 x 10.99 m. |
| Trackside canopy | The travel feature's oblique shows a shallow continuous canopy projecting from the wall, with two thin posts and an open entrance bay. | Projection about 2.03 m from the platform wall, outer underside about 2.85 m, post section 0.142 m. Panel seams, fasteners and drainage need closer evidence. |
| Forecourt doorway | The front view shows a glazed opening with two pilasters, stepped heads and a single projecting concrete cap. The rounded station board sits above it. | Nominal opening width 1.90 m, glazing setback 0.145 m and cap projection 0.60 m. The board carries simplified Korean station lettering. |
| Surfaces and obscured geometry | The oblique views show the south end, white masonry, green roofing and the brown addition. | Minor trim, paint wear, bars and glazing are simplified. The north junction and partially obscured west return of the addition are approximate. Site paving, tracks, signs around the station and interiors are outside the asset. |

## Verification

The [forecourt render](hwasun-neungju-station-forecourt.jpg) shows the cross-gable against the long roof and the capped doorway below it. The [trackside render](hwasun-neungju-station-trackside.jpg) shows the lower wing and a clear view between the two canopy posts. Both use approximate camera positions based on the public approaches. Nine rays on the reimported GLB verified the two roof heights, the gable face behind its overhang, the canopy underside, both posts, the unobstructed approach to the recessed trackside door, and the forecourt door recess and cap.

The focused check passed at 186,752 bytes, 3,408 triangles, eight draw calls and zero textures or warnings. Reproduce the export and renders with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_hwasun_neungju_station.py`.

## Next revision in Taebaek / 다음 수정 대상, 태백

Carry forward the Bonjeoksa Site pagoda's first-roof drip groove. The 2017 field account identifies the groove on the original first roof stone. The measured survey catalogue indexes the underside plan (drawing 3-28, p. 121) and section (drawing 3-32, p. 123). Obtain those sheets or an unobstructed dated underside view that establishes the groove section and corner returns before altering geometry. Verify a supported change in a low oblique and a full roadside view. Retain the 2.97 m reconstruction height, 340,684-byte and 6,300-triangle ceilings, one draw call and zero textures. The existing placement has provisional grade and bearing. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md#upper-pedestal-cap-underside) [2017 field account](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

화순군 능주면 학포로 1896-10에 있는 능주역의 외관을 제작했다. 2023년 공개 사진에서 낮고 긴 지붕, 남쪽의 높은 맞배지붕, 승강장 차양의 두 기둥, 광장 출입문의 돌출 차양을 확인했다. OSM 외곽선의 긴 방향은 약 31 m이며 동쪽 벽의 축은 북쪽에서 시계 방향으로 약 1도다. 지붕 높이, 개구부 크기, 차양 깊이와 북쪽 증축부는 사진을 바탕으로 한 추정치다. 블렌더에서 GLB를 다시 불러와 양쪽 윤곽을 렌더하고 지붕 높이, 차양 하부와 두 기둥, 출입문의 깊이를 광선으로 확인했다. 임시 좌표는 [126.96398, 34.98672]이며, 실제 모서리, 방위, 접지 높이를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑을 기록했다. 초층 지붕돌 물끊기 홈의 단면과 모서리는 실측 도면이나 하부 사진으로 확인해야 한다.
