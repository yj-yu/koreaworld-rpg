# 문화역서울284와 서울역 / Culture Station Seoul 284 and Seoul Station

두 역사 모두 광장 쪽인 동쪽(glTF +X)을 바라본다. `world-static.json`의 `seoul-station` 기준점에서 남쪽(+Z)으로 120m 이동하면 신역사 출입구가 보인다. 좌표는 미터 단위다. 하나의 근접 GLB로 교체해 원거리 실루엣과 구역사, 선로 양쪽의 기존 충돌 영역 세 개를 유지한다.

Both station entrances face east toward the square (glTF +X). The modern entrance is 120 m south (+Z) of the `seoul-station` origin in `world-static.json`. A single near GLB works with the existing distant silhouette and three collision volumes, one for the old station and two flanking the tracks.

## 광장에서 보기 / View from the plaza

- 구역사 동쪽 광장(37.55591, 126.97202)에서 서쪽을 보면 시계 숫자와 철제 원형 무늬, 세 출입문 위의 등이 보인다. 조금 뒤로 가면 녹청 돔과 양 날개의 돌출부가 한눈에 들어온다.
- Farther east of the historic station, the two end pavilions frame the patinated dome. To see the clock numerals, iron rings and lamps above the three doorways, look west from 37.55591, 126.97202.
- 신역사 동쪽 광장(37.55476, 126.97225)에서 서쪽을 보고 야간으로 전환한다. 수평 처마 아래의 대합실과 오른쪽 곡면 유리의 빛이 다르다. 위로 올라가면 대합실 뒤의 옥상 주차장과 그 남쪽의 초승달 모양 지붕이 보인다.
- Look west from 37.55476, 126.97225 and switch to night. The concourse under the broad eave has cooler light than the curved retail facade on the right. From above, roof parking sits behind the entrance, with the crescent roof to its south.

## 형태 참고 자료 / Visual references

- [구역사 정면 / Historic facade, 2018-11-22](https://commons.wikimedia.org/wiki/File:Old-Seoul-station-20181122-072336.jpg). 녹청 돔과 방사창, 아치 양쪽의 작은 탑, 박공과 벽돌 모서리의 석재 / Patinated dome, radial fanlights, twin turrets, gables and masonry quoins.
- [신역사와 광장 / Modern station and plaza, 2018-11-22](https://commons.wikimedia.org/wiki/File:Seoul-station-20181122-072342.jpg). 유리 입면의 흰색 한영 역명, 돌출 처마, 출입구 위의 차양과 사선 부재 / Stacked white lettering on dark glass, projecting eave, entrance canopy and inclined supports.
- [선로 쪽 / Trackside view](https://commons.wikimedia.org/wiki/File:Seoul_Station_Train_Tracks.jpg). 선로와 역사 사이의 높이차와 철골 / Relative levels and steelwork.
- [옛 출입구 / Earlier entrance](https://commons.wikimedia.org/wiki/File:Seoul_station_(OLD).JPG). 중앙 시계와 창 비례 / Clock and window proportions.
- [시계 근접 / Clock detail](https://commons.wikimedia.org/wiki/File:Old_Seoul_Station_clock_(exterior).jpg). 밝은 문자판, 검은 숫자, 삼각형 석재 틀과 창 위의 철제 고리 / Pale dial, dark numerals, triangular stone hood and iron rings along the glazing.
- [구역사 현관 / Historic entrance, 2024](https://commons.wikimedia.org/wiki/File:Seoul_Station_Building_1925_front_20240219.jpg), [측면 / Side](https://commons.wikimedia.org/wiki/File:Seoul_Station_Building_1925_side_20240219_01.jpg). 세 아치, 차양 받침, 양 끝의 박공과 녹색 창틀 / Three door arches, canopy brackets, end gables and green casements.
- [구역사 야간 / Historic illumination](https://commons.wikimedia.org/wiki/File:Old_Seoul_Station_at_night_01.JPG). 중앙 시계와 돔 아래 돌림띠의 조명 / Highlights on the clock and cornice beneath the dome.
- [신역사 동쪽 출입구 / Modern east entrance](https://commons.wikimedia.org/wiki/File:Seoul_Station_Main_Entrance.jpg), [상가 모서리 / Retail corner](https://commons.wikimedia.org/wiki/File:서울역_롯데_아울렛.jpg), [야경 / Night view](https://commons.wikimedia.org/wiki/File:Seoul_Station_Night_View.JPG). 수평 처마와 그 뒤의 철골, 곡면 유리와 층별 조명의 차이 / Horizontal eave, recessed steelwork, rounded glazing and contrasting bands of light.
- [대합실 유리와 출입문 / Glass wall and entrance, 2020-05-21](https://commons.wikimedia.org/wiki/File:Seoul_Station_20200521_001.jpg), [역명 뒤 철골 / Trusses behind the lettering, 2020-05-21](https://commons.wikimedia.org/wiki/File:Seoul_Station_20200521_002.jpg). 흰 역명 뒤로 이어지는 푸른 보, 유리 너머의 밝은 천장, 아래 차양에 묻힌 원형 등과 문 위의 황색과 청색 띠 / Blue beams behind the white station name, a pale ceiling visible through the glass, recessed circular lights under the lower canopy and yellow and blue door headers.

구역사의 벽돌과 돔, 지붕 색은 [한국관광공사 사진 / Korea Tourism Organization photograph](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=b20d9a19-21de-444c-8066-139beb0405ed)과 대조해 밝게 고쳤다. 사진은 형상과 색을 비교하는 데 썼다. 생성기가 석재와 벽돌 줄눈, 창호와 실내 조명을 512px 텍스처 두 장에 그린다. 기존 랜드마크의 야간 발광 제어를 따르며 시계는 고정이다. 간판 글자는 메시로 만들었다.

Pictures informed the geometry and palette. The generator draws masonry joints, glazing and interior light patterns into two 512 px texture atlases. The existing landmark night cycle controls emission. The clock is static and letters are mesh geometry.

## 입체 표현 / Raised detail

`station_seoul_relief.py`가 512px 텍스처에 그림으로만 있던 부분을 형태로 세운다. 구역사에는 벽돌을 가로지르는 화강석 띠, 귀돌, 창 머릿돌과 받침, 처마 받침, 지붕 이음, 물받이, 종탑 기둥과 돔 채광탑이 있다. 신역사에는 유리벽 가로대와 네 갈래 고정구, 처마 보와 물받이, 저층부 기둥과 창살, 둥근 상가 모서리의 층 띠, 옥상 설비가 있다. 광장 쪽 옥외 에스컬레이터, 서쪽 출입구와 차양, 남쪽 건물 앞의 보행 차양은 실제 역에 있는 종류의 시설을 게임 바닥에 맞춘 추정이며 위치와 크기는 측량값이 아니다. 에스컬레이터는 겉모습이고 타고 오를 수 없다.

`station_seoul_relief.py` builds in relief what the 512 px atlas only painted: granite courses, quoins, window dressings, eaves brackets, roof seams, gutters, belfry columns and the dome lantern on the old station; glazing rails, four-armed point fittings, eave girders, gutters, podium piers and mullions, floor bands on the rounded shops and roof plant on the 2004 building. The outdoor escalator facing the square, the west entrance with its canopy and the covered walk along the southern block are the kinds of features the station has, placed to suit the game terrain. Their positions and sizes are estimates. The escalator is scenery and cannot be ridden.

## 추정 범위 / Estimates

사진은 보이는 형태의 근거다. 치수와 창 수, 유리 반사, 실내와 야간 조명, 후면과 남쪽 연결통로는 추정이다. [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)(2026년 12월 열람)를 눈으로 대조해, 있던 둥근 지붕을 걷어 내고 평평한 옥상 주차장과 북쪽으로 오목한 초승달 지붕으로 바꿨다. 지붕의 높이와 받침, 띠창, 차의 수는 추정이다. 실제 초승달은 양쪽으로 약 20m씩 더 길지만 모델 건물 위에 머물도록 줄였다. 실제 역의 주 출입구는 게임의 출입구보다 남쪽, 초승달의 동쪽 끝에 있다. 두 역사의 간격과 계단은 기존 배치를 따르고, 신역사 출입문 다섯 곳은 광장과 높이를 맞췄다. 선로 위로는 기준점 높이에서 8m 이상 공간을 남겼다. 실제 점포의 간판과 영업 상태는 표시하지 않는다.

The photographs establish visible features. Dimensions, window counts, reflections, interior lighting, rear elevations and the southern link are estimates. The plaza side has a flat canopy. Compared by eye with [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) (viewed December 2026), the earlier vault was wrong: the real roof is flat parking, with a crescent, concave to the north, over the concourse to its south. Roof heights, struts, the clerestory and the number of cars are estimates. The real crescent runs about 20 m farther at each end and is shortened here to stay over the modelled blocks. The real main entrance stands farther south, at the east end of the crescent, than the one in the game. The spacing and steps retain their original game layout. The five modern entrances share a landing with the plaza. The hall leaves at least 8 m above the landmark origin over the tracks. No commercial signs or real shop occupancy are represented.

신역사 유리 너머의 천장과 보, 기둥은 광장에서 보이는 원근을 두 텍스처에 그려 넣었다. 가까이서 옆으로 이동해도 원근은 고정된다. 전면 창틀과 손잡이, 차양의 매입등은 입체로 표현했다. 조명과 출입문 색띠의 개수와 위치는 추정이며, 실제 출구 번호나 노선을 안내하지 않는다.

The two atlases depict a fixed view of the concourse ceiling, beams and columns from the plaza. These details do not shift as the camera moves sideways. The front mullions, door handles and recessed lights use separate geometry. Counts and spacing of lights and coloured headers are estimates. The colours do not represent route or exit directions.

## 광장과 문턱 / Approaches

구역사 가운데 세 문 앞의 부딪힘 경계를 계단 뒤로 옮기고 발밑 판정을 세 디딤면에 맞췄다. 신역사 출입구 앞 10m 간격 지형 표본 5개는 현장 실측을 대신해 게임 광장의 30m 기준면으로 이어 붙였다. 북쪽과 남쪽 끝은 기존 지형으로 기울기를 연결한다. 건물 내부로 들어가는 기능은 없다.

The old station collision line now follows the landing behind the steps. Three walkable surfaces match the treads. At the modern entrance, five samples on the 10 m terrain grid bring the doors level with the 30 m in-game forecourt and taper to the adjoining terrain. These levels are inferred. Neither model includes an enterable interior.

The test reconstructs the previous terrain in memory. It checks the affected pedestrian corner against its two neighbouring triangles, compares both road meshes, samples clearance along the rails and approaches all eight entrances using the walk and run controls.

## 구역사 야경 / Historic forecourt at night

- [구역사 일몰 / Station at dusk](https://commons.wikimedia.org/wiki/File:Seoul_Station_at_sunset,_shout_with_Leica_M10_and_Summicron_50mm.jpg)과 [정면 야경 / Front at night](https://commons.wikimedia.org/wiki/File:Old_Seoul_Station_at_night_01.JPG)에서 녹청 돔과 박공의 둘레, 두 탑 아래쪽과 처마의 빛, 정문 양옆의 세 갈래 가로등을 비교했다. [2018년 정면 / Facade in 2018](https://commons.wikimedia.org/wiki/File:Former_Seoul_Station_in_2018.jpg)과 [2024년 2월 광장 / Plaza in February 2024](https://commons.wikimedia.org/wiki/File:Seoul_Station_Square_20240219_02.jpg)에서는 광장의 배치를 비교했다. 일부 구간이 공사 중인 사진이라 현재 등주의 수와 위치는 확정할 수 없다.
- The dusk and night photographs show a green dome, light grazing the twin turrets, illuminated eaves and three-headed lanterns flanking the main entrance. The daytime views show the plaza at different dates, partly under construction in 2024. The present count and positions of the lights are unverified.
- 광장 쪽 격자형 등주 네 개와 구역사 내부에 겹친 등주 한 개를 걷어 내고, 정문 동쪽 약 11m에 세 갈래 등주 다섯 개를 배치했다. 높이와 간격, 빛의 색과 밝기는 추정이다. 기존 재질을 함께 쓰는 광장의 나머지 가로등 다섯 개도 밤에는 빛이 조금 더 따뜻하다. 추가 광원이나 충돌 영역은 없다.
- Five three-headed lamps about 11 m east of the entrance replace four generic lights on the forecourt and one hidden inside the historic station. Scale, spacing, color and intensity are artistic estimates. The other five lamps use the same slightly warmer emission at night. No point lights or collision volumes were added.

## 구역사 앞 보행면 / Historic forecourt

구역사 광장의 [2024년 정면 사진](https://commons.wikimedia.org/wiki/File:Seoul_Station_Building_1925_front_20240219.jpg)과 저장소에 있는 Overture 서울역광장 경계를 참고했다. 차량 도로와 고가, 철도, 신역사 진입로를 건드리지 않고 구역사 계단과 동쪽 차도 사이의 지형 표본 18개를 조정했다. 문과 차도 높이가 고정된 게임 안의 보간값이며 측량값은 아니다. 양측과 차도 쪽에 가파른 구간은 남는다. [정문 남동쪽](https://www.openstreetmap.org/?mlat=37.555739&mlon=126.971957#map=19/37.555739/126.971957)에서 북북서쪽을 보면 등주와 세 출입문 앞의 마지막 계단을 함께 볼 수 있다.

The 2024 entrance view and the repository's Overture Seoul Station plaza outline inform this fit. Eighteen terrain samples on the 10 m grid join the old steps to the fixed station loop. The existing road, elevated crossing, tracks and modern entrance stay in place. These are game elevations, not surveyed grades. Some steep patches remain near the street and towards the sides. Look north-northwest from 37.555739, 126.971957 to see the lanterns and the lowest tread along the three entrances.

## 신역사 동쪽 보행광장 / Modern station east landing

[출입구 근접 사진](https://commons.wikimedia.org/wiki/File:Seoul_Station_Entrance.jpg)에서 밝은 판석 사이 진회색 돌, 점자블록, 통나무 화분과 관목을 확인했다. [2020년 야경](https://commons.wikimedia.org/wiki/File:Seoul_Station_20200521_001.jpg)의 흰 매입등과 출입문 색띠를 참고해 기존 차양 두 줄의 조명이 바닥에 비치게 했다. [2018년 전경](https://commons.wikimedia.org/wiki/File:Seoul-station-20181122-072342.jpg)에 보이는 큰 계단은 게임의 기존 평탄한 진입로를 유지하기 위해 생략했다. 화분 세 곳과 점자블록의 위치, 재료의 크기와 빛의 세기는 게임 동선에 맞춘 추정이다. 37.5548281, 126.9714863에서 남남서쪽을 보면 시민과 뒤쪽의 화분이 보인다.

The entrance photograph shows dark inserts among pale flags, tactile paving and shrubs in timber boxes. The 2020 night view informs the pools of light beneath both rows of canopy fixtures. The broad steps in the 2018 overview are omitted to keep the existing level access. The three planters, tactile pattern, dimensions and light levels are estimates. Look south-southwest from 37.5548281, 126.9714863.

기존 광장 GLB의 석재 재질에 약 786m²의 보행면과 목재 화분을 구웠다. 지형 아래에 묻힌 현대 가로등 밑동 네 곳의 면을 덜어내고 기존 3회 렌더 호출을 유지했다. 낮과 밤의 질감은 코드로 그렸다. 화분에만 충돌 상자를 추가하고, 바닥은 지형과 모바일 발 그림자 사이에 맞췄다.

The original street mesh carries about 786 m² of flags and three timber boxes on its stone material. Removing four buried lamp sleeves keeps the geometry within budget at three draws. Code generates the surface and night maps. Only the planters add collision boxes. The flags sit between the terrain and mobile foot shadows.

## 재생성 / Rebuild

Blender 4.3 또는 bpy 5.3 / or bpy 5.3, npm `gltfpack`. 간판 글자의 외곽선은 `station_seoul_letters.json`에 있다 / Sign outlines are stored in `station_seoul_letters.json` ([Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk), SIL Open Font License 1.1).

```sh
node scripts/fit-seoul-station.mjs --write
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/station_seoul.py
node scripts/watermark-assets.mjs --file public/models/heroes/seoul-station.glb --id models/heroes/seoul-station.glb
node scripts/verify-asset-watermark.mjs --file public/models/heroes/seoul-station.glb --blind
node tests/seoul-station-asset.mjs
node tests/seoul-station.mjs
```

기존 광장 파일에는 지형 보정 뒤 아래 조명 도구를 적용한다. 판석과 등주를 지면에 맞추고 광장 GLB에 자동으로 각인한다. 광장을 새로 만든 경우 공용 판석 보정 직후 같은 도구를 적용한다.

Run the lighting pass after adjusting terrain or, for a new street export, after fitting the shared paving. It seats the paving and lanterns on the terrain, signs the plaza GLB and updates the station street entry in `landmarks-meta.json`.

판석 무늬나 조명 코드를 바꾼 뒤에는 `--rebake --write`로 신역사 쪽을 다시 굽는다. Use `--rebake --write` after editing the surface or lighting recipe.

```sh
node scripts/fit-seoul-station-lights.mjs --write
node scripts/verify-asset-watermark.mjs --file public/models/heroes/seoul-station-street.glb --blind
node tests/plaza-paving.mjs
node tests/seoul-station-apron.mjs
node tests/npc-seoul-crossing.mjs --plaza
```
