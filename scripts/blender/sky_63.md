# 63빌딩 / 63 Building

## 한국어

[한강철교][rail]와 [한강버스][bus]에서 본 [본관][front]의 굽은 하단, 측면 중앙 홈, 두 쌍의 설비층 띠와 옥상 철탑을 참고했다. [동작대교][bridge]와 [공식 석양 사진][sun]에서 보이는 유리의 색 변화, [한강공원][park]과 [저녁 사진][dark]의 길게 이어진 사무실 조명과 모서리의 붉은 불빛도 반영했다.

[높이 자료][height]에 따라 지붕은 249.6m, 안테나는 274m다. [건물 외곽][outline]과 [상부 평면][top]의 긴 변을 게임 좌표로 투영해 0.669라디안의 회전을 얻었다. 게임 지면, 인접 상가와 차양을 고려한 배치(북위 37.519811도, 동경 126.940283도)는 지도상 외곽 중심보다 약 5m 남동쪽이다. 폭은 게임의 52m를 유지했다. 북서쪽 두 계단과 남동쪽 여덟 계단은 이 지형에 맞춘 추정이다.

기단과 계단은 외관용으로 충돌 범위 안에 있다. [공식 소개][site]의 실내 이미지는 디자인 참고용이다. 입구의 형태, 기계실, 창별 점등과 반사는 추정이다. 유리의 하늘 반사를 위해 음영 계산용 법선을 위로 기울였다. 사진은 모델에 포함하지 않았다.

[퐁피두센터 한화 설계사][museum]가 밝힌 별관의 약 150m 유리 외벽과 [간삼건축][design]이 설명한 흰색 외관과 야간 조명을 반영했다. [외장 자료][panels]의 대표 패널 폭 1.375m와 곡률 반경 0.8m를 기준으로 게임의 143m 도로변에 104장을 배치했다. 모서리와 중앙의 12장은 오목한 단면을 모델링하고 나머지는 낮과 밤의 명암을 텍스처에 그렸다. 짧은 두 면에 이어지는 패널 수와 별관 뒤편, 본관과 별관 사이 차양의 보와 조명은 추정이다.

## English

The [railway bridge][rail] and [river bus][bus] views of the [tower][front] show the flared base, recessed spine, two pairs of service bands and open roof mast. The glass tint follows [sunset from Dongjak Bridge][bridge] and the [official photograph][sun]. The [riverside park][park] and [evening][dark] views informed the lit office runs and red corner lights.

The [height reference][height] gives a 249.6 m roof and a 274 m mast. The long edges of the [building][outline] and [upper plan][top] give a rotation of 0.669 radians in game coordinates. The model sits at 37.519811 N, 126.940283 E, about 5 m southeast of the centre of the mapped footprint. This keeps the adjoining shop, an awning and a clear passage. It retains the game's 52 m width. The two northwestern steps and eight southeastern steps follow this terrain.

The skirt and stairs are visual elements inside the collision box. The [official interiors][site] are design references. Entrances, roof plant, occupancy and reflections are estimates. Skyward shading normals help the facades catch the sky. All textures are generated without using the source photos as assets.

[Wilmotte][museum] describes a backlit facade about 150 m long at Centre Pompidou Hanwha. [Gansam][design] describes its white finish and nighttime glow. The model fits 104 panels on the 143 m street elevation using [published panel dimensions][panels] of 1.375 m width and 0.8 m radius. Twelve panels at the corners and centre have concave profiles. The rest use painted highlights and backlighting. Panel counts on the two short returns, the rear elevation, beams and lighting under the connecting canopy are estimates.

지도 참고 / Map reference © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
## 재생성 / Rebuild

Blender 4.3, Pillow, gltfpack, station_coex.py.

회전은 모델에 구웠다. 두 높이를 유지하려면 위치 양자화를 끈다.
The model includes the bearing. Keep position quantization off to preserve both heights.

```sh
node scripts/align-63-building.mjs --write
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/sky_63.py
node scripts/watermark-assets.mjs --file public/models/heroes/63-building.glb --id models/heroes/63-building.glb
node scripts/verify-asset-watermark.mjs --file public/models/heroes/63-building.glb --blind
node tests/63-building.mjs
```

[site]: https://www.63building.co.kr/about
[sun]: https://www.63building.co.kr/images/about/hero-sunset.jpg
[front]: https://commons.wikimedia.org/wiki/File:63_Building.jpg
[rail]: https://commons.wikimedia.org/wiki/File:Cityscape_of_Yeouido_skyscrapers_and_Hangang_Railway_Bridge_20240501113854.jpg
[bus]: https://commons.wikimedia.org/wiki/File:Hangang_Bus_63_Building_20250918_%2801%29.jpg
[bridge]: https://commons.wikimedia.org/wiki/File:Yeouido_sunset_seen_from_Dongjak_Bridge_20230726.jpg
[park]: https://commons.wikimedia.org/wiki/File:63_Building_and_Yeouido_Han_River_Park_at_Night.jpg
[dark]: https://commons.wikimedia.org/wiki/File:63Building_Yeouido-dong_Seoul.jpg
[height]: https://ko.wikipedia.org/wiki/63빌딩
[outline]: https://www.openstreetmap.org/way/64989671
[top]: https://www.openstreetmap.org/way/463188395
[museum]: https://www.wilmotte.com/en/projects/centre-pompidou-x-hanwha-seoul/
[design]: https://www.gansam.com/news/news.php?category=52&code=news&featured=Y&idx=4429&page=1&ptype=view
[panels]: https://www.exteriormagazine.co.kr/ExteriorInsight/?bmode=view&idx=173713620
