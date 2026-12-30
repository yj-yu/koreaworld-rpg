# 여수 엑스포 해양아쿠아리움 / Yeosu Expo Marine Aquarium

`aqua-yeosu-expo` 여수 엑스포 광장과 도로 쪽 두 외부 접근부 / Two exterior approaches

## 공개 자료와 추정 / References and estimates

| 공개 자료 / Public reference | 확인한 요소 / Observed features |
| --- | --- |
| [공식 오시는 길 / Site guide](https://www.aquaplanet.co.kr/yeosu/aquaplanet/location.do), [방향도 / Access map](https://www.aquaplanet.co.kr/images/common/yeosu_map2.png) | 엑스포공원 보행 방향과 부지 / Park approaches and site context |
| [운영사 외관 / Operator exterior](https://www.aquaplanet.co.kr/images/common/aqua_planet_yeosu01.jpg) | 해질녘 접힌 벽면과 밝은 띠, 따뜻한 창 / Faceted walls, light courses and warm openings at dusk |
| [한국관광공사 광장 정면 / KTO 4100847](https://tong.visitkorea.or.kr/cms/resource/47/4100847_image2_1.JPG) | 회색 외벽, 주황색으로 벌어지는 입구, 태양광 나무와 식재 / Grey cladding, orange flared portal, branching photovoltaic canopies and vegetation |
| [한국관광공사 상공 / KTO 4100860](https://tong.visitkorea.or.kr/cms/resource/60/4100860_image2_1.JPG), [보행 시점 / KTO 4100861](https://tong.visitkorea.or.kr/cms/resource/61/4100861_image2_1.jpg) | 낮은 수로와 식재 턱, 처마와 중정의 밤빛 / Stepped water edge, planter lip, canopy and evening illumination |
| [주소와 규모 / Visitor listing](https://www.ktriptips.com/kor/tourspot/2037230), [OpenStreetMap](https://www.openstreetmap.org/#map=18/34.746294/127.748559) | 여수시, 4개 층. 기존 항공 자료 대조로 만든 세 동과 옥상 배열 유지 / Four floors in Yeosu. Retained the three original masses and rooftop features from the earlier aerial comparison |

실측 도면은 확보하지 못했다. 사진으로 확인한 외벽의 띠와 꺾임, 태양광 지주의 가지, 광장 가장자리를 기존 건물에 맞췄다. 정확한 접힘 각도, 문짝 수, 차양 깊이, 지주와 판의 개수, 휴식 턱과 나무 배치, 포장 경사, 반사와 야간 조도는 게임용 추정이다. 양쪽 유리 앞까지 걸어갈 수 있다. 실제 운영 시간이나 도로 쪽 출입구의 개방 여부를 게임에서 가정하지 않는다. 글자, 상표, 광고판 및 사진은 메시와 텍스처에 넣지 않았다.

The photos guide the silhouette and materials. Exact folds, door counts, canopy depths, post and cell counts, planting, seat ledges, grades, reflections and light levels are estimates. The two walks stop at closed glazing. Neither an interior nor opening hours are simulated. The generic sign on the old model was removed because the wording could not be verified. The place name and original credit are unchanged. Geometry and textures are generated locally. No reference image or third-party artwork is shipped.

## 보행과 재생성 / Walking and reproduction

- 기존 중심과 회전각, 세 동, 설비 공간과 돔, 옥상 태양광을 유지했다. 광장 쪽은 세 쌍의 유리문과 지주 사이, 도로 쪽은 다섯 쌍의 유리문까지 왕복한다.
- The plaza rises 0.83 m over 19.95 m with a 1.4% crossfall. The short road approach rises 0.152 m over 2.2 m. The same plan supplies Blender, the four sloped walking surfaces, the closed doors and overhead camera limits.
- 게임 지형은 중심값 대신 도로 현관 앞 로컬 (0, 22.4)에서 1.17 m를 빼서 맞춘다. The two test grids sample the game's processed 10 m mesh and its fallback. They do not describe surveyed elevations. The regional terrain and road files are unchanged.
- 기존 반경 81 m를 유지하고 태양광 지주 곁에 작은 제외 원 하나만 더한다. Automatic yard placement caps the central forestry clearing at 60 m. The additional local circle keeps the outdoor seating and approach clear without opening the whole block.
- Blender 4.3.2 on PATH, Node and repository dependencies installed. Run from the repository root.

```sh
node scripts/gen-aqua-yeosu-expo.mjs
node tests/aqua-yeosu-expo.mjs
```

`HERO_OUT` can name a preview directory outside `public/`. With it unset, the generator updates this GLB, its watermark row, the site override, the matching metadata and the extra clearing. Replaying the aquarium entry through `buildHonamPatch` preserves the registered rows. One indexed primitive uses the standard prefix at distance and the detailed range within 420 m, including mobile. Lighting is baked into an emissive atlas and uses the existing night control.
