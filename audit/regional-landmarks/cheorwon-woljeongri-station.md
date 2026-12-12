# Woljeong-ri Station, Cheorwon / 철원 월정리역

## Scope and site

Both tier-two candidates already have committed GLBs and manifests. The wishlist asks for small rural station buildings and had no assignees or comments. Cheorwon has a Dopi-ansa pagoda asset. The GLB, manifest and branch inventories had no Woljeong-ri Station, and the open regional PR covered Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Cheorwon County dates the reconstruction to 1988. The Korea Tourism Organization identifies the present visitor site as the relocated reconstruction. The model covers the station exterior and its attached entrance stair. The surrounding platform, terrain, shelters, trains, independent signs and exhibits are outside the building model. [Cheorwon County station record](https://www.cwg.go.kr/tour/selectTourCntntsWebView.do?ctgry=22&key=593&tourNo=453) [Korea Tourism Organization site account](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=8136e2b9-bb5f-45fe-b073-4cc2a693080d)

The Wikidata site locator is `[127.227119, 38.308342]` in WGS84 longitude, latitude order. The nearby unnamed OpenStreetMap building outline covers a much larger area than the photo-based station estimate. Its attribution to the station footprint is unresolved. The modeled origin is at the center of the building envelope at stair-base height. The GLB is in meters with +Y up and local +Z down the approach stair. Keep the asset unplaced pending an identified footprint, true entrance bearing and ground heights on the forecourt and platform sides. [Wikidata locator](https://www.wikidata.org/wiki/Q1593093) [OpenStreetMap outline](https://www.openstreetmap.org/way/370045351)

## Reference comparison

The published photographs establish the form and relative features. No surveyed lengths were established. The wall extents of 13.40 x 6.36 m, GLB extents of 14.11 x 6.64 x 10.66 m in X/Y/Z, modeled stair rise of 1.12 m and canopy projections of 0.72 m at the center and 0.42 m at the sides are estimates.

| Blender render from the exported GLB | Public comparison |
| --- | --- |
| [Forecourt](cheorwon-woljeongri-station-forecourt.jpg) | The taller entry gable stands at the right of the approach, with the lower roof running left over three windows. The 2025 event photo shows dark blue-grey tiles, open timber door leaves, and railings flanking the approach stair. The older photo shows the same primary masses and an earlier stair treatment. The review camera approximates the approach. The concrete below the modeled floor meets the site grade only after placement. [2025 event photograph, capture date unspecified](https://file.k-friends.kr/img/20250609/124343_5.png) [Forecourt oblique published in March 2021](https://www.khan.co.kr/article/202103241628001) |
| [Canopy and gable](cheorwon-woljeongri-station-canopy.jpg) | The flat concrete canopy projects farther over the doorway than over the two narrow sidelights. The three-part clerestory, separate station-name plaque and small louver are visible above it. The model uses a stepped plan for the slab, recessed glazing and separately modeled eave framing. Fascia trim, window joinery and lettering are simplified. [Forecourt oblique published in March 2021](https://www.khan.co.kr/article/202103241628001) [Museum exterior photo catalogue](https://archive.much.go.kr/data/01/folderView.do?idnbr=2018018654&jobdirSeq=1008) |
| [Platform side](cheorwon-woljeongri-station-platform-side.jpg) | The 2022 view, photographed through a railcar opening, shows the reverse gable, a wider glazed timber assembly and a narrower end window. Obstructions leave the full bay spacing and door and canopy details unresolved. The rear uses an approximate layout for those areas. [Platform photograph published in September 2022](https://www.hankookilbo.com/news/article/A2022091315400001171) |

Three Cycles renders were made after importing the final GLB into Blender 5.3. Reimport ray tests checked both ends of the cross ridge, the lower roof ridge and eave slopes, seven stair treads and the three canopy projections. Focused asset validation passed at 703,400 bytes, 12,912 triangles, eight draw calls, zero textures and a Y=0 base, with zero warnings.

Rebuild and verify with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_cheorwon_woljeongri_station.py -- --review`.

## Next regional revision

Carry forward the examination of the first-roof drip groove at Taebaek's Bonjeoksa Site Three-story Stone Pagoda. The 2017 field account identifies the groove. The 2023 measured report catalogue indexes the comparison, underside and section on pp. 85, 121 and 123. Inspect those sheets or use an equivalent close view to establish the groove's depth and corner returns before cutting geometry. Compare the full roadside silhouette and a low soffit view after any supported edit. Preserve the 2.97 m reconstruction estimate, provisional runtime placement and existing ceilings of 340,684 bytes, 6,300 triangles, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [2017 field account](https://12977705.tistory.com/8725416) [Measured report catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

1988년에 현재 위치에 복원된 철원 월정리역의 역사 외관과 정면 계단을 블렌더에서 제작했다. 정면과 사선 사진을 비교해 세 창 위로 이어지는 낮은 지붕, 출입구 위 박공, 가운데가 더 깊게 내민 차양을 확인했다. 승강장 쪽 사진은 일부가 가려져 창호 배치와 차양의 세부를 추정했다. 모형 치수는 모두 사진을 바탕으로 추정했다. 내보낸 GLB를 다시 불러와 두 지붕의 높이와 처마, 계단 일곱 단, 차양의 세 지점에서 돌출 길이를 확인했다. 건물 중심, 실제 방위와 지면 높이를 확인할 때까지 배치를 보류한다. 다음 수정은 태백 본적사지 삼층석탑 첫 지붕돌의 물끊기 홈이며, 실측 보고서에서 홈의 깊이와 모서리 형상을 확인한 뒤 진행한다.
