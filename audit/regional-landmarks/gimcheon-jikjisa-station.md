# Jikjisa Station, Gimcheon / 김천 직지사역

## Site and scope / 위치와 범위

Both tier-two entries, Jecheon Hanbyeongnu and Namwon Gwanghallu, have committed GLBs and manifests. Jikjisa Station fits the rural station category in the asset wishlist. The existing Gimcheon Jikjisa Docheonsa pagoda is at the temple, a separate site. The hero files, manifests, placement metadata, tracked history and open assignment search showed no corresponding station asset. The open regional PR covers the Busan Beomeosa pagoda. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Korea Tourism Organization identifies the extant station at 308-65 Deokjeon-gil in Daehang-myeon. The manifest uses the Korean Railway Atlas point, WGS84 [128.03985, 36.12509]. The Commons station marker [128.03972, 36.12500] is about 15 m away. Both are station locators. The modeled origin is the center of the main footing at ground Y=0, with local +Z toward the forecourt. A georeferenced footprint or survey needs to resolve the center, true bearing and grade before placement. The platform, rail vehicles, paving and freestanding exhibits are outside the asset. [Korea Tourism Organization, updated August 2019](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=0e620258-d449-4349-9294-ac0786053bcb) [Korean Railway Atlas](https://k-raildex.com/stations/stn-jikjisa/) [Commons station locator](https://commons.wikimedia.org/wiki/Category:Jikjisa_Station)

## Dimensions and Blender verification / 치수와 Blender 검증

The public references establish the exterior arrangement. No measured architectural dimensions were available. The GLB envelope of 14.56 x 5.92 x 8.02 m in X/Y/Z, the main and crossing ridge heights of 4.63 and 5.92 m, and the frame sections, glazing and louver spacing are modeled estimates. The tile courses and rail-side elevation are simplified. The painted murals and railway operator marks are omitted. The station name uses original Hangul stroke geometry.

- The [forecourt render](gimcheon-jikjisa-station-forecourt.jpg) shows the high entrance gable above a long low ridge, a small punched window left of a wide three-part window, and the outer frame in front of the canopy. The newer front photograph shows the green frame and the layered entrance. The earlier oblique shows the shorter lean-to and its braces without the newer outer frame. [Buddhist Newspaper front, published August 2016](https://www.ibulgyo.com/news/articleView.html?idxno=150647) [Hangil Times front, published November 2026](https://hangiltimes.com/news/view.php?idx=151151)
- The [gable oblique](gimcheon-jikjisa-station-gable-oblique.jpg) shows the cross-gable intersecting the long roof, fascia under the tiled eave, the entrance gable vent above the name board, and the side gable vent. The 2007 approach shows the same roof intersection and both vents. [Commons oblique, 20 September 2007](https://commons.wikimedia.org/wiki/File:Jikjisa-yok_20070920.jpg)
- Both previews are Cycles renders of the Y-up export reimported into Blender. Vertical rays checked the two ridge levels and horizontal rays checked the frame-to-door setback and the nine slat faces and reveals in the entrance vent. The model uses one vertex-colored primitive. Focused file and manifest validation passed with 1,375,732 bytes, 17,624 triangles, one draw call and zero textures or warnings.

Reproduce the check and views with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gimcheon_jikjisa_station.py -- --review`.

## Next regional revision / 다음 지역 수정

Queue the Gakhwangjeon stone lantern at Hwaeomsa in Gurye for the next revision round. The 2013 measured survey, printed pp. 182-183, documents an uncarved block at the north corner of the octagonal plinth. The existing mesh has paired recesses on all eight sides. Use a north-keyed close photograph or elevation to establish which panels and joints the block occupies before modifying the plinth. Verify the courtyard silhouette and the corrected recess pattern in Blender. Retain the 6.36 m model height, 224,108-byte and 8,932-triangle ceilings, one draw call, zero textures and unplaced status. [Gurye audit and measured survey](gurye-hwaeomsa-gakhwangjeon-lantern.md#roof-underside-courses)

## 한국어 요약

한국관광공사 자료에서 김천시 대항면 덕전길 308-65에 직지사역 건물이 남아 있음을 확인했다. 공개 정면과 사선 사진으로 높은 출입구 박공, 낮고 긴 지붕, 박공 환기창, 출입구 앞 녹색 기둥과 덧지붕을 대조했다. 모형 외곽 14.56 x 5.92 x 8.02 m와 창, 지붕 기울기, 환기창 살 간격은 추정값이다. 벽화와 운영사 표식은 생략했다. Blender에서 GLB를 다시 불러와 지붕 두 높이, 출입문 깊이, 환기창 살과 틈을 확인했다. 역 좌표는 임시이며 받침 중심과 실제 방위, 지면 높이를 확인하기 전까지 배치하지 않는다. 다음 수정은 구례 화엄사 각황전 앞 석등의 북쪽 무문석이며, 방향이 확인되는 근접 사진이나 실측도에서 범위와 이음을 먼저 확인한다.
