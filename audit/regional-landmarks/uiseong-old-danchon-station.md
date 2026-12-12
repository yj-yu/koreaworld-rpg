# Former Danchon Station, Uiseong

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both already have committed hero GLBs, manifests and generators. Danchon matches the wishlist's rural station category. The hero inventory, regional manifests, placement data, active art worktrees and open assignments showed no Danchon model or claim. The open regional PR covers Beomeosa, and Cheomseongdae has a separate branch. Uiseong already has stone monuments in the inventory. Danchon adds a former railway building in a different county from the previous Gwangju contribution. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The station house still stands at 29-6 Jangteo-gil, Danchon-myeon, and was adapted as a community café after closure. The exterior represents the red-roof paint scheme reported in January 2024 and visible in later coverage. OpenStreetMap way 505296668 supplies a provisional WGS84 center of [128.6751672, 36.4217430]. Its long edges run roughly 333/153 degrees true. The road approach and photographs indicate the southwest-facing side, with an estimated outward normal of 243 degrees true. The map outline is generalized. A georeferenced site image or survey is needed to resolve the exact wall alignment, base center and contact grade before placement. [September 2024 site account](https://www.yeongnam.com/web/view.php?key=20240925010003064) [OpenStreetMap outline](https://www.openstreetmap.org/way/505296668) [January 2024 county photograph and repaint report](https://www.imaeil.com/page/view/2024011710162465511)

| Feature | Reference observation | Modeled estimate |
| --- | --- | --- |
| Station house | OSM rectangle is approximately 14.2 x 9.0 m. The front photograph shows a long tiled roof and a higher projecting cross gable toward the right, with a short chimney next to the junction. | Walls span 14.20 m with 8.96 m maximum depth. The main ridge top is 4.81 m and the cross ridge top 5.32 m. Roof pitch, projection and tile profile are estimates. |
| Forecourt entrance | A shallow metal hood with brackets is separate from the tiled gable. A ramp leads to a glazed double door. The long wall has a smaller high window and a broad window with transoms. | The hood is 2.76 m wide and projects about 0.74 m in front of the wall. The ramp rises 0.22 m over 1.82 m. Aluminum sections, bracket dimensions, lettering and glazing are approximated. |
| Former platform side | The oblique published in April 2017 shows a deep single-pitch canopy below the cross gable with slim posts and braces. | Canopy pitch, span, brace dimensions and rear openings are estimated from the oblique. The rear canopy and openings still need a recent dated trackside view. |

No measured architectural dimensions were available. The model uses meters and +Y up, with the main wall-base center at Y=0 and the forecourt facing local +Z. The scope covers the station exterior and its attached entrance ramp and canopy. Freestanding displays, adjacent buildings, rails and the interior are outside the model. References were viewed for comparison. The GLB contains original geometry and vertex colors. [2024 front photo](https://www.imaeil.com/photos/2024/01/17/2024011710182240113_l.jpg) [Later forecourt photo](https://www.kbsm.net/news/view.php?idx=488316) [April 2017 trackside photo essay](https://hnlee6.tistory.com/572)

## Verification

- The [forecourt render](uiseong-old-danchon-station-forecourt.jpg) was compared with the 2024 county photo and the later press forecourt photo for the long low roof, raised cross gable, chimney, entrance position and window grouping.
- The [entrance detail](uiseong-old-danchon-station-entrance-hood.jpg) was compared with the front photos for the independent shallow hood above the glazed doors and below the gable plaque. Blender rays through the reimported GLB checked the two bracket positions against the recessed door depth. Downward rays checked both roof ridges, the hood and the ramp incline.
- The [trackside oblique](uiseong-old-danchon-station-trackside.jpg) checks the lower braced canopy against the pre-repaint photograph. The rendered paint scheme follows the later forecourt evidence. A downward ray verified canopy clearance in the export.
- Focused validation passed with zero warnings. The GLB has 366,588 bytes, 4,680 triangles, one draw call and zero textures. Its bounds are 14.87 x 5.32 x 12.38 m in X/Y/Z with base Y=0.

Reproduce the review with the following command.

```sh
blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_uiseong_old_danchon_station.py -- --review
```

## Next regional revision

Carry forward Taebaek's Bonjeoksa Temple Site Three-story Stone Pagoda for the next revision round. The field photograph and account published in June 2017 identify a drip groove under the first roof stone. Obtain survey Fig. 2-37 and the underside and section drawings on pp. 121 and 123, or a comparably clear low-angle view, to resolve the groove section and corner returns before editing. Recheck the low soffit and roadside silhouette. Preserve the current 341,164-byte and 6,332-triangle ceilings, one draw call, zero textures and 2.97 m export height. [Taebaek asset notes](taebaek-bonjeoksa-pagoda.md) [Field evidence](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

의성군 단촌면 장터길 29-6의 구 단촌역을 블렌더에서 제작했다. 2024년 도색 후의 붉은 기와와 밝은 벽, 정면 오른쪽의 맞배지붕, 출입문 위 금속 차양을 재현했다. 옛 승강장 쪽 차양과 버팀대는 2017년에 공개된 사진을 참고했다. 실측 도면을 확보하지 못해 건물과 차양의 높이, 지붕 경사, 창호 치수는 지도와 사진을 바탕으로 추정했다. GLB를 다시 불러와 정면과 사선 렌더를 확인하고 지붕마루, 차양, 버팀대와 경사로를 검사했다. 실제 건물 중심과 방향, 지면 높이를 확인할 때까지 배치를 보류한다. 다음 수정은 태백 본적사지 삼층석탑 첫 지붕돌의 물끊기 홈을 대상으로 하며, 홈의 단면과 모서리 형상을 확인할 실측 도면이 필요하다.
