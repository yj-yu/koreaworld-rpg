# Old Geomundo Lighthouse, Yeosu

The clean regional worktree followed the committed Pohang Homigot tower. Jecheon Hanbyeongnu and Namwon Gwanghallu already had a committed GLB and manifest each, in tier-two order. The local GLB, manifest, generator and placement inventories had no Geomundo tower, and the main, regional and batch art trees showed no matching asset. Wishlist #63 had no assignees or comments, the open regional PR covered Busan Beomeosa, and the Geomundo issue search returned no match. Yeosu has mainland contributions. This asset covers the previously unrepresented Geomundo island group. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The Yeosu maritime authority identifies the preserved 1905 tower and its circular white brick, stone and concrete construction. The National Museum's 2018 archive locates the station at Suwolsan on Seodo and records the exterior lantern ladder. The 2006 photograph shows the old tower on the left from the uphill approach, beside the station buildings and the taller replacement tower. The local model origin is the center of the lower drum at grade, with +Z toward the recessed entrance. The manifest uses [127.3221526, 34.0070242] as a provisional WGS84 station locator from the photo's linked map entry. OSM way 292069680 maps a quadrilateral under the station name. The old tower's circular base center, entrance bearing and grade still require a georeferenced overhead or survey. The asset remains unplaced. [Yeosu maritime authority](https://yeosu.mof.go.kr/ko/page.do?menuIdx=3951) [National Museum site archive](https://archive.much.go.kr/data/01/folderView.do?jobdirSeq=1212) [2006 two-tower view](https://www.flickr.com/photos/96709280@N00/637439778/) [Station locator](https://maps.app.goo.gl/rgeqfS59Zm3TVmuf6) [OSM station outline](https://www.openstreetmap.org/way/292069680)

| Basis | Dimensions and scope |
| --- | --- |
| Published | The maritime authority gives the old tower height as 6.4 m. The model applies that height from local grade to the simplified finial tip. The exact source height datum is unspecified. |
| Estimated from photographs | The model's broad shoulder is 3.06 m across and the gallery projection is 2.62 m across. The shoulder steps down to the upper drum at 2.10 m and the gallery floor is 3.67 m above the base. The entry setback, dome curvature, glazing and post spacing, ladder and bracket counts are visual approximations. |
| Simplified details | The interior contains an exhibit optic proxy and the exterior uses simplified paint and hardware. The preserved optic hardware and present ladder arrangement need close inspection. Grounds, sirens, annexes and the active tower are outside this asset. |

## Blender verification

- The [entry approach render](yeosu-geomundo-old-lighthouse-approach.jpg) compares the two circular drums, projecting shoulder, narrower glazed lantern and domed crown with the 2007 entry view and the old tower's outline in the 2006 two-tower photograph. The render also shows the shallow pediment above a recessed doorway framed by two square piers. Three horizontal probes on the reimported GLB checked the faces of the piers and the approximately 0.48 m door setback. [2007 entry view](https://www.flickr.com/photos/68558939@N00/1588201586/) [2006 approach](https://www.flickr.com/photos/96709280@N00/637439778/)
- The [lantern detail render](yeosu-geomundo-old-lighthouse-lantern-detail.jpg) shows the narrow ledge on projecting supports, the low circular rail outside the tall panes and the domed metal cap. The October 2022 photograph shows this arrangement and an optic visible through the glazing. Reimported geometry probes sampled the gallery projection, the rail and the clear interval below the rail. The rung spacing and brackets are estimated. [October 2022 photograph in the Lighthouse Directory](https://www.ibiblio.org/lighthouse/krsams.htm)
- Blender 5.3 Cycles rendered both views from the reimported GLB using approximate reference cameras. The source photographs served as visual references for original geometry and materials. The focused asset check passed with 222,948 bytes, 6,168 triangles, four draw calls, zero textures and zero warnings. Exported bounds are 3.06 x 6.40 x 3.47 m in X/Y/Z with Y=0 at the base.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yeosu_geomundo_old_lighthouse.py -- --review`.

## Next regional revision

Carry forward the first-roof drip groove review for the Bonjeoksa Site Three-story Stone Pagoda in Taebaek. The May 2017 field report identifies the groove, and the 2023 measured survey indexes a comparison in figure 2-37 and underside and section drawings 3-28 and 3-32. Use those sheets or a dated underside photograph to establish the groove cross-section and corner return before any cut. Compare a low soffit view and the full hill-backed silhouette with the dated approach. Preserve the 2.97 m reconstruction height and upper socket within the existing 340,684-byte, 6,300-triangle, one-draw-call, zero-texture envelope. The provisional runtime placement calls for a separate footing, bearing and grade check. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [2017 field report](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

여수 거문도 서도의 1905년 옛 등탑을 블렌더로 제작했다. 여수지방해양수산청이 밝힌 높이 6.4 m를 적용했다. 몸체와 난간의 지름, 출입구 깊이, 덮개 곡률과 부재 간격은 사진을 바탕으로 추정했다. 내보낸 GLB를 다시 불러와 두 원통형 몸체와 돔의 윤곽, 출입구의 돌출 기둥과 안쪽 문, 유리창 바깥 난간과 그 아래 열린 공간을 확인했다. 기재 좌표는 등대 단지의 임시 위치다. 옛 등탑의 기단 중심과 출입구 방위, 지면 높이를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑 첫 지붕돌의 물끊기 홈을 기록했다.
