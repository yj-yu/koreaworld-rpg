# 분당두산타워 / Bundang Doosan Tower

[낮과 밤 / Five paired views](bundang-doosan.jpg)

![초안 위, 수정 아래 / Draft above and revision below](bundang-doosan-review.jpg)

## 외관 검토 / Review

경부고속도로 쪽에서 볼 때 초안의 저층부가 두 타워 사이를 가렸다. 동쪽 저층부를 남측 건물 뒤로 옮기고 연결부의 수평 핀 뒤에 유리창을 넣었다. 상가 위층에 잘못 적용된 붉은 항공장애등 색을 고치고 차양 아래 유리문에는 따뜻한 빛을 더했다. 통로에서 위를 볼 때 빠져 있던 연결부 아랫면도 채웠다.

The first pass obstructed the expressway view through the opening. The east wing now sits behind the south tower. Glazing behind the bridge fins, a suspended canopy and rooftop grilles add depth. Red warning lights no longer spill into upper shop windows. The game loader checks the passage before and after streaming and casts a ray up to the bridge soffit. The isolated views use the game loader. Blender comparisons cover opposite angles.

## 근거와 추정 / Evidence and estimates

- [OpenStreetMap contributors](https://www.openstreetmap.org/way/985748308), ODbL. KR 22,44 #53. 지도 높이 120 m, 지상 27층, 게임 지형 높이 77.31 m. 정자1동 행정복지센터는 제외했다. The map provides the outline, 120 m height and 27 storeys. The adjacent community centre remains separate.
- [서측 사진 / West view](https://commons.wikimedia.org/wiki/File:Bundang_Doosan_Tower.jpg), [건물 자료 / Building data](https://ko.wikipedia.org/wiki/분당_두산타워). 유리 외벽의 반사색과 수직 창틀, 연결부의 수평 차양, 옥상 격자 비율을 참고했다. 로고나 사진 텍스처를 사용하지 않았다. The photograph informed the glass tint, mullions, horizontal louvres and roof screen. No logos or photographic textures.
- 통로 폭 30 m와 연결부 하단 90 m, 동쪽 저층부와 출입구, 설비 및 야간 점등은 추정이다. 실내와 옥상 착륙 기능은 없다. The 30 m gap, 90 m clearance, east wing, entrance, equipment and night lighting are estimates. Exterior only, without rooftop landings.

## 재생성 / Rebuild

Run `node scripts/gen-bundang-doosan.mjs` and `node tests/bundang-doosan.mjs`.
