# 서울시청과 서울도서관 / Seoul City Hall and Metropolitan Library

서울광장 남쪽에서 북쪽을 향해 보는 건물이다. 좌표는 `world-static.json`의 `city-hall` 기준 미터이며 정면은 glTF +Z 방향이다. 두 동의 평면은 OpenStreetMap 윤곽(ODbL, Overture 배포본)을 따른다. 신청사는 폭 106m로 동쪽에, ㄷ자 도서관은 그 앞 서쪽에 선다. 생성기는 두 동을 정면 기준 좌표로 그린 뒤 `place_library`, `place_hall`로 제자리에 놓는다. 옥상 정원과 태양광 판의 배치는 위성사진을 눈으로 보고 정했다. 높이, 비례, 조명, 창 수와 세부 입면은 추정이며 시계는 고정이다.

View from Seoul Plaza looking north. Coordinates are local metres relative to the `city-hall` anchor in `world-static.json`. The front faces glTF +Z. Both plans follow their OpenStreetMap outlines (ODbL, through Overture): the 106 m wide hall stands to the east, the U shaped library in front of its western end. The generator draws each building in the frame of its own facade, then `place_library` and `place_hall` put them on the map. Roof gardens and solar cells were laid out by eye from a satellite picture. Heights, proportions, lighting, bay counts and facade details are estimates. The clock is static.

## 형태 참고 자료 / Visual references

- [서울광장 전경 / Seoul Plaza](https://commons.wikimedia.org/wiki/File:서울광장_전경.JPG). 두 동의 상대 위치와 광장을 향한 출입구 / Relative placement and approach.
- [서울시청 신청사 / City Hall, 2019-06-08](https://commons.wikimedia.org/wiki/File:Seoul_City_Hall_20190608_001.jpg). 신청사 상부의 말린 유리 처마와 삼각 유리면 / Rolled brow, structural glass and folded panels.
- [구 서울시청 / Old City Hall](https://commons.wikimedia.org/wiki/File:구_서울시청_(the_Old_Seoul_City_Hall).jpg). 모서리 곡선, 석재 줄눈, 출입구 주변과 시계 / Rounded corners, masonry, portal and clock.
- [옛 정면 / Earlier facade](https://commons.wikimedia.org/wiki/File:Seoul-City.Hall-02.jpg). 현수막이 가리지 않은 출입구 상부 창 배열 / Central windows visible without temporary banners.

사진은 형상과 재질의 참고에만 사용했다. 텍스처 두 장은 생성기가 직접 계산한다. 야간 발광은 기존 랜드마크의 시간대별 재질 전환을 사용하며 추가 동적 광원은 없다.

The photographs informed geometry and surface design. Both texture atlases are generated locally. The existing landmark time-of-day system controls emissive materials with no dynamic lights.

## 창과 야간 조명 / Windows and night lighting

서울광장 쪽 도서관은 창 사이 석재 기둥 양쪽에 하나의 조명 분포를 나눠 그렸다. 유리 안쪽 책장, 블라인드, 출입문 뒤의 천장 조명과 신청사의 사무실 불빛은 건물 용도와 위의 형태 자료를 바탕으로 상상한 모습이다. 개별 실내의 실제 배치와 조도는 조사하지 않았다. 정면과 측면 창은 각각 한두 칸씩 따로 점등되는 인상을 줄이기 위해 같은 층에서 인접한 방끼리 밝기를 공유한다.

On the library facade, two adjacent half piers share a single wash of light. Bookshelves, blinds and light spilling from behind the bronze doors are interpretations of how the spaces might look. The new office wing groups lit bays along individual floors. Room layouts and illumination are artistic estimates. Both 1024 px atlases follow the same UVs as the glazing, so the appearance needs no new passes or runtime lights.

## 재생성 / Rebuild

Blender 4.3, [Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk) (SIL Open Font License 1.1), npm `gltfpack`.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_seoul_city_hall.py
node scripts/watermark-assets.mjs --file public/models/heroes/seoul-city-hall.glb --check
node tests/seoul-city-hall.mjs
```
