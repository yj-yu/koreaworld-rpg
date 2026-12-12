# Pingmaebawi Dolmen, Hwasun

The worktree was clean at `3b2cb7b8` after the Busan Dongnae gate contribution. Jecheon Hanbyeongnu and Namwon Gwanghallu both already had committed hero GLBs, manifests and audits. The local and active remote regional inventories showed no Pingmaebawi asset. Hwasun has an Unjusa pagoda contribution at a separate site. Neither spelling of Pingmaebawi returned an open issue, wishlist #63 had no assignees or comments, and the open art PR covered Busan Beomeosa. Cheomseongdae had its own worktree; the round covers one dolmen at Pingmaebawi. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active art PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Evidence and dimensions

| Feature | Public evidence | Model |
| --- | --- | --- |
| Capstone scale | The Honam Institute for Korean Studies gives 7.3 m length, 5.0 m width and 4.0 m thickness. The site operator rounds length to 7 m and reports 4 m height. | Capstone bounds use 7.30 m along local X, 5.00 m depth and 4.00 m vertical extent. |
| Overall silhouette | The 1 October 2016 frontal view shows a high left shoulder breaking into a long sloping crown toward the right. The 24 January 2015 right oblique shows substantial depth, a narrowed rear shoulder and an underside that clears the ground by a small fraction of the total height. | Original asymmetric geometry from plan stations. The crown, plan contour, wear and nominal 0.30 m minimum capstone clearance are estimates. |
| Supports and underside | The site operator identifies five stones and a worked underside above a void. Two light support stones are readily visible near the front in the photographs. | Five individually shaped supports below a relatively level underside. The support sizes, rear positions and hidden ground contacts are estimated. |
| Later inscription and crown opening | Both approaches show the tall carved field. The site operator dates the inscription to 1929. Hwasun County records a 25 x 40 cm oval crown opening, about 15 cm deep. | A simplified recessed inscription field, with estimated border and depth. The lettering, ornamental carving and crown opening are omitted. The approaches do not resolve the opening's plan position. |

[Site operator construction record](https://www.dolmen.or.kr/eng/sub.php?PID=010105) [Honam Institute published dimensions](https://www.hiks.or.kr/HonamHeritage/14/read/1370) [2016 frontal view by G41rn8](https://commons.wikimedia.org/wiki/File:Hwasun_Dolmen_IMG_20161001_140032.jpg) [2015 oblique by Mar del Este](https://commons.wikimedia.org/wiki/File:Korea-Hwasun_Dolmen_sites03.jpg) [Site operator inscription history](https://www.dolmen.or.kr/sub.php?PID=0103) [Hwasun County on the crown opening](https://www.hwasun.go.kr/area/list.jsp?did=2&hi=100026&li=05&mi=05)

## Site and placement

The site operator locates the monument above Jidong village in Daesin-ri, Chunyang-myeon, near the trail toward Bogeomjae. The provisional WGS84 origin `[126.93444, 34.97228]` is the published Pingmaebawi group point in longitude/latitude order. The oblique identifies the inscription face relative to the quarry backdrop. A site survey or georeferenced overhead tied to the approach is still needed to establish the stone's center, front azimuth and contact grade. The geometry origin is centered in plan, with Y=0 at the modeled ground plane and +Z toward the inscription approach. The asset remains unplaced. [Official site description](https://www.dolmen.or.kr/eng/sub.php?PID=010105) [Group locator and quarry view](https://www.megalithic.co.uk/article.php?map=2&sid=35449) [UNESCO property map](https://whc.unesco.org/en/list/0977/maps/)

## Verification

- The [inscription approach](hwasun-pingmaebawi-dolmen-inscription-approach.jpg) and [right oblique](hwasun-pingmaebawi-dolmen-capstone-oblique.jpg) are Blender renders of the reimported GLB. Compared with the dated references, they show the high left shoulder, descending crown, deep capstone, low supports and recessed field. The planar inscription is less detailed than the carved original.
- Blender reimport checked the centered 7.30 x 4.30 x 5.00 m export, Y-up ground plane, offset high point, five support contacts, open underside and three samples of panel recession.
- Focused asset validation passed with 533,256 bytes, 20,162 triangles, one draw call, zero textures and zero warnings. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_hwasun_pingmaebawi_dolmen.py -- --review`.

## Next regional revision

Carry forward the first-roof drip groove review at Taebaek's Bonjeoksa Three-story Stone Pagoda. The dated field close-up establishes the groove's presence. Obtain the measured comparison on p. 85 and the underside and section on pp. 121 and 123, or equivalent dated views, to establish the channel profile and how it turns at the corners before cutting it. Compare the reimported silhouette with the hill-backed approach and check the groove from below. Keep the asset unplaced and preserve the 2.97 m height and ceilings of 341,164 bytes, 6,332 triangles, one draw call and zero textures. [Busan handoff](busan-dongnae-dongheon-outer-gate.md#next-regional-revision) [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [21 May 2017 field photos](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## Inscription frame revision

The December 2026 article's photographs 3 and 5 show the inscription face and the broad capstone on its low supports. Photograph 4 shows a low, shallow pediment above the tall inset field and a sill that projects beyond the side borders. The earlier GLB reduced the frame to a rounded rectangular recess that met the descending shoulder. The revised mesh uses a low pediment, a recessed field and a wider sill below the crown. The outer profile spans about 1.01 m by 1.61 m in the model. These dimensions, the inset depth and the frame's vertical offset are estimates. The smooth cut simplifies the stone trim and omits the lettering and circular ornaments. The reported capstone dimensions remain 7.30 x 5.00 x 4.00 m. The oval crown opening remains unresolved in plan. An elevated view showing its center and long axis relative to the inscription is needed before cutting it. [Published inscription face and close-up, capture dates unlisted](https://khf.news/View.aspx?No=4342626) [Hwasun County opening dimensions](https://www.hwasun.go.kr/area/list.jsp?did=2&hi=100026&li=05&mi=05)

- The [baseline approach](hwasun-pingmaebawi-dolmen-inscription-approach.jpg) and [revised approach](hwasun-pingmaebawi-dolmen-inscription-frame-approach.jpg) share the same camera. The final render retains the high left shoulder, descending crown and low underside clearance visible in the dated frontal reference and the newer published face view.
- The [reimported frame detail](hwasun-pingmaebawi-dolmen-inscription-frame-detail.jpg) shows the pediment and widened sill around the recessed field. Facade rays checked three inset heights, the higher center of the pediment and the sill extension. Blender also checked the full bounds, offset crown peak, five support contacts and underside clearance.
- The focused GLB and manifest checks passed at 444,892 bytes, 20,102 triangles, one draw call and zero textures, within the previous ceilings of 533,256 bytes and 20,162 triangles. The export measures 7.30 x 4.30 x 5.00 m in X/Y/Z, with +Y up and base at Y=0. The asset remains unplaced at provisional WGS84 locator [126.93444, 34.97228] pending verification of the footing center, contact grade and true inscription-face bearing.

The next revision remains the Taebaek first-roof drip groove described above. The field record confirms the feature. Use the survey sections or equivalent low views to establish the groove's section and corner path before editing.

## 한국어 요약

화순 핑매바위의 비문 확대 사진을 바탕으로 비문 테두리의 낮은 머리 장식과 넓은 하단 턱을 만들었다. 테두리의 크기, 깊이와 높이는 추정치이며 글자와 원형 장식은 생략했다. GLB를 다시 불러와 덮개돌 윤곽, 다섯 받침의 접지, 비문 테두리를 확인했다. 윗면 구멍의 크기는 문헌에 있지만 비문 쪽에서 본 위치와 긴 축의 방향을 확인할 수 없어 구멍은 생략했다. 좌표는 임시 위치점이며 실제 중심, 접지 높이, 방위 확인 전에는 배치하지 않는다. 다음 보정 후보는 태백 본적사지 삼층석탑 첫 지붕돌의 물끊기 홈이다.
