# Assets and data provenance

New model or texture? See [CONTRIBUTING-ASSETS.md](CONTRIBUTING-ASSETS.md) for budgets, license rules and the `contributions/assets/` manifest. This page lists where the assets and data already in the game come from. Generator scripts in `scripts/` are the detailed record for each file.

### North Korea / 북한

[North Korea and Pyongyang](NORTH.md) lists KP sources, dates, attribution, transformations and limits. The vector database is under ODbL 1.0. Elevation and land cover have separate terms.

[북한 지도와 평양 외관](NORTH.md)에 북한 자료의 출처, 시점, 저작권, 가공 방법과 한계를 정리했다. 벡터 데이터베이스는 ODbL 1.0을 따르며 고도와 피복은 별도 조건을 적용한다.

### Palace walk / 광화문에서 흥례문까지

The models `gwanghwamun-square.glb` and `palace-gyeongbokgung.glb` in `public/models/heroes/` are original KO-OP artwork (CC-BY-SA-4.0). The mapped layouts use Overture Maps Foundation and OpenStreetMap contributors (ODbL). The [Woldae stairs](https://commons.wikimedia.org/wiki/File:Gwanghwamun_Woldae(20240413)_1.jpg), [Haechi Madang at night](https://commons.wikimedia.org/wiki/File:Nightview_of_the_Gwanghwamun_Square_2024.jpg) and [inner gate](https://commons.wikimedia.org/wiki/File:경복궁_광화문_내부_(1).jpg) are visual references. No image pixels were imported. Rebuild via `scripts/gwanghwamun/build-square.sh`, `scripts/blender/gen_palaces.py` and `scripts/palaces/apply_palace_meta.py`.

지도 윤곽 위에 월대 계단, 해치마당, 흥례문을 직접 모델링했습니다. 돌계단과 천장 치수, 단청과 야간 조명은 공개 사진을 참고한 추정입니다. 발판 높이는 게임 지형에 맞췄습니다. 해치마당은 지상에서 보이는 부분까지 구현했습니다.

### Neighborhood interiors / 동네 가게와 집

The rooms, furnishings, window views and light maps are original KO-OP artwork (CC-BY-SA-4.0). They depict fictional shops and flats. All generators below are under `scripts/blender/`. Bake the light maps after building the shop meshes.

실내와 창밖 거리는 특정 상점이나 집을 본뜨지 않은 창작입니다. 가구와 창문을 먼저 만들고 세 가지 가게 배치에 맞춰 채광과 그늘을 구웠습니다.

| In `public/` / 파일 | Generator / 생성기 |
| --- | --- |
| `zones/interior-cafe-floor.glb`, `zones/interior-cafe-bar.glb` | `build_cafe_floor.py`, `build_cafe_bar.py` |
| `zones/interior-kitchen.glb`, `zones/interior-dining.glb` | `build_shop_kitchen.py`, `build_shop_dining.py` |
| `zones/interior-shopfront.glb` | `build_shopfront.py` |
| `zones/interior-home-dining.glb` | `build_home_dining.py` |
| `zones/interior-home-cushion.glb`, `zones/interior-home-duvet.glb` | `build_home_softgoods.py` |
| `textures/interior-bap-light.webp`, `textures/interior-cafe-light.webp`, `textures/interior-grill-light.webp` | `bake_shop_light.py` |

### Some Sevit / 세빛섬

`public/models/heroes/assembly.glb`, `namsan-tower.glb`, `worldcup.glb`, `jamsil-stadium.glb`, `gocheok-dome.glb` and `kspo-dome.glb` are original KO-OP models (CC-BY-SA-4.0). They replace models that were built in code. Rebuild with `gen_hero_assembly.py`, `gen_hero_namsan_tower.py`, `gen_hero_stadiums.py` and `gen_hero_domes.py` in `scripts/blender/`. Plans follow Overture Maps Foundation and OpenStreetMap contributors (ODbL). Public photographs were visual references only and no image pixels are embedded. Facade modules, seat colours, lit windows and weathering are estimates.

`public/models/heroes/sebit.glb` is an original KO-OP model with generated textures (CC-BY-SA-4.0). Rebuild with `node scripts/bake-sebit.mjs` and `node scripts/patches/han-water.mjs --write`. The three building heights, pontoon areas and bridge widths follow the [operator's specifications](https://www.somesevit.co.kr/kr/company/facilities.do). The outlines and footbridges use [OpenStreetMap contributors](https://www.openstreetmap.org/way/305677067) (ODbL). The [Seoul Institute photograph](https://data.si.re.kr/photo/06o03103ba62000) and [Seoul city night views](https://english.seoul.go.kr/sevit/) are visual references only. Facades, roof details, planting, moorings, boat positions, shore grades, lighting and reflections are estimates.

세빛섬 모델과 텍스처는 KO-OP가 직접 제작했습니다. 가빛섬, 채빛섬, 솔빛섬의 높이와 부체 면적, 다리 폭은 운영사 공개 제원을 따랐고 섬과 다리의 배치는 오픈스트리트맵 기여자 자료를 참고했습니다. 서울연구원과 서울시 사진은 형태와 색을 확인하는 데만 사용했습니다. 외벽, 옥상, 조경, 선착장과 배의 위치, 다리 경사, 야간 조명과 물에 비치는 모습은 추정해 구현했습니다.

### Seoul Arts Center / 예술의전당

`public/models/heroes/seoul-arts-center.glb` is an original KO-OP (yj-yu/koreaworld-rpg) Blender model, CC-BY-SA-4.0. Rebuild using `scripts/blender/gen_a69_seoul_arts_center.py` and its helpers `sac_frontage.py` and `sac_stairs.py`. Plans use OpenStreetMap contributors (ODbL), [Opera House](https://www.openstreetmap.org/relation/8439129), [Music Hall](https://www.openstreetmap.org/way/303947127) and [World Music Fountain](https://www.openstreetmap.org/way/485885917). The [Stairs Square](https://www.sac.or.kr/site/main/content/stairsSquare) and [Music Square](https://www.sac.or.kr/site/main/content/musicSquare) galleries and [Seoul city photographs](https://mediahub.seoul.go.kr/archives/2000504) informed the shape and materials. No reference images are embedded. Facade modules, heights, step counts, lamp positions, paving, museum and service wings are approximations. Water jets show one static pattern.

예술의전당은 위 지도와 사진을 참고해 직접 만든 블렌더 모델입니다. 사진을 텍스처로 사용하지 않았습니다. 외벽과 높이, 계단광장의 단 수와 조명 위치, 바닥 포장, 서예박물관과 부속동은 추정한 형태이며 음악분수는 한 장면을 고정해 표현했습니다.

## Seoul Express Bus Terminal / 서울고속버스터미널

The terminal, Central City and hotel share one original KO-OP model, `express-bus-terminal.glb` (CC-BY-SA-4.0). Build from the repository root with `blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_a72_express_bus_terminal.py` after installing the Node dependencies. The script calls gltfpack and the project watermark tool. The signs use original Korean outlines and Blender's built-in Latin lettering. No photo textures are included.

[신반포로 전경](https://newsimg.koreatimes.co.kr/2025/12/05/cc251b32-f9fd-4d8d-9bdc-31ff6b8a65bc.jpg), [승차장 쪽 입면](https://artlecture.com/data/page/201903/editor_upload_20190305180737_3882.png), [호텔 저층부](https://www.haeahn.com/en/project/detail.do?prjctSeq=3123), [호텔 위치](https://www.openstreetmap.org/node/933102389)를 참고했습니다. 호텔 위치는 OpenStreetMap 기여자 자료(ODbL)를 바탕으로 기존 건물 범위에 맞췄습니다. 입면 비례, 창과 조명의 배치는 추정값입니다. 상가 안내는 축약했고 문 번호는 게임용입니다.

## Yonsei University and Sinchon / 연세대학교와 신촌

The three Blender and street assets below are original KO-OP (yj-yu/koreaworld-rpg) models, CC-BY-SA-4.0. Map outlines and the local garden polygons in `scripts/blender/yonsei_garden.json` come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Garden keys are way IDs. Coordinates are in metres relative to Underwood Hall, rotated into its local frame. The photos are visual references only.

아래 세 에셋은 KO-OP에서 직접 제작했습니다. 건물 외곽과 정원 도형은 OpenStreetMap 기여자 자료입니다. 정원 파일의 키는 지도 도형 번호이며 좌표는 언더우드관을 기준으로 회전한 미터 단위 좌표입니다. 사진은 형태 확인에만 사용했습니다.

- `yonsei-underwood.glb` uses [Stimson Hall](https://www.openstreetmap.org/way/246156118), [Appenzeller Hall](https://www.openstreetmap.org/way/246156116) and the [memorial](https://www.openstreetmap.org/way/1451291805). The paired halls follow the [west](https://www.sdmcc.co.kr/Heritage/?bmode=view&idx=17890906) and [east](https://www.sdmcc.co.kr/Heritage/?bmode=view&idx=17890932) photographs from Seodaemun Cultural Center. [Courtyard view](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0002531426). 스팀슨관과 아펜젤러관의 층고, 창호 깊이, 동상과 조경은 추정했으며 스팀슨관 전면은 게임의 도로 폭에 맞춰 물렸습니다.
- `uni-yonsei-gate.glb` uses the [main gate](https://www.openstreetmap.org/node/5799952872) and [approach photo](https://ryugaku.myedu.jp/img/kor/yonsei/31.jpg). Letters use Noto Serif CJK KR Bold (SIL OFL 1.1). 정문 벽체 높이, 표지석 세부와 백양로 가로수 간격은 추정값입니다.
- `sinchon-street.glb` incorporates [Seoul city street references](https://mediahub.seoul.go.kr/archives/2013301) and road and building edges from chunk c_-8_2. 연세로 동측 네 건물의 창호, 외장, 난간과 배수구는 추정 모델이며 현재 입점 업체를 확인한 자료는 아닙니다.

## Textures (`public/textures/`)

### Street finishes / 도로와 건물 표면

Seoul and regional chunks share three linear WebP maps. Finishes and prop locations are illustrative. All six sources are [Free Game 3D Assets, CC0](https://3d.freegameui.net/license). For a rebuild, put the original eight PNGs in one directory with their download names, then run `node scripts/textures/build-street-surfaces.mjs <directory>`. The script checks each SHA-256 before packing.

서울과 전국 청크에 같은 선형 WebP 세 장을 사용합니다. 재질과 소품 배치는 현장 실측이 아닌 예시입니다. 아래 CC0 원본 PNG 여덟 장을 파일명 그대로 한 폴더에 저장한 뒤 위 명령을 실행하면 해시를 확인하고 다시 생성합니다.

| File / 파일 | Red / 빨강 | Green / 초록 | Blue / 파랑 |
| --- | --- | --- | --- |
| `street_grain.webp` | [Asphalt](https://3d.freegameui.net/materials/asphalt-weathered-neutral) | [Pavers](https://3d.freegameui.net/materials/ground-interlocking-paver) | [Concrete](https://3d.freegameui.net/materials/ground-concrete-broom-finish) |
| `street_pbr.webp` | Asphalt normal X | Asphalt normal Y | Asphalt roughness variation |
| `street_wear.webp` | [Crack repair](https://3d.freegameui.net/decals/asphalt-crack-sealant-patch) | [Worn pavement](https://3d.freegameui.net/decals/asphalt-wear-crack-oil) | [Wall staining](https://3d.freegameui.net/decals/concrete-wall-aged-combo-moss-crack-waterstain-restaurant-overlay-114022) |

### Scanned surfaces / 실사 기반 지면과 외벽

Two generated 2048 px atlases serve terrain, road and wall shaders. Each 1024 px cell has a 32 px wrap border. `scan_tint.webp` stores relative RGB and cavity shading. `scan_relief.webp` stores OpenGL slopes in red and green and relative roughness in blue. These are linear data maps. The placement of materials, leaf cover and weathering is illustrative.

| Source, [Poly Haven CC0](https://polyhaven.com/license) | Contributors | Cell |
| --- | --- | --- |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | Top left |
| [Forest Leaves 03](https://polyhaven.com/a/forest_leaves_03) | Dimitrios Savva, Rob Tuytel | Top right |
| [Asphalt 04](https://polyhaven.com/a/asphalt_04) | Sergej Majboroda, Jenelle van Heerden | Bottom left |
| [Concrete Wall 006](https://polyhaven.com/a/concrete_wall_006) | Charlotte Baglioni, Dario Barresi | Bottom right |

Run `node scripts/textures/build-surface-scans.mjs` to download and verify the twelve 1K source maps and rebuild the pair. The shared sampler is in `scripts/patches/surface-scans.mjs`. Reapply it with `node scripts/patches/vegetation.mjs --write`, `node scripts/patches/wet-pavement.mjs --write` and `node scripts/patches/exterior-finishes.mjs`. Running `node scripts/textures/build-glass-street.mjs` also stores the existing Jongno day and night elevations in the unused red and blue channels of `wall_rough.webp`, retaining green roughness.

네 종류의 재질을 두 장에 묶어 사용합니다. 원본의 색상 편차와 미세한 음영, 표면 기울기와 거칠기를 함께 보존합니다. 낙엽 분포와 재질 배치는 추정한 모습입니다. 반사 프로브가 닿지 않는 곳에서는 종로 건물 자료로 만든 반사 이미지를 사용합니다.

### Worn roads and pavements / 낡은 도로와 보도

`road_age.webp` is one linear 1024 px map that ages asphalt, lane paint, kerbs and pavements near the viewer. It also marks the granite of forecourts and squares. Every device uses it (112 KB download). The desktop High, Ultra and Cinematic lighting pass reads it a few more times for detail close to the camera. Add `?roadage=0` to the address to turn it off. All three photographs are [Poly Haven CC0](https://polyhaven.com/license). Run `node scripts/textures/build-road-age.mjs` to verify the source hashes and rebuild the map, and `node scripts/patches/road-age.mjs --write` to install the shader. Where repairs, cracks, stains and each kind of paving fall is an estimate, not a survey.

| Source | Contributors | Channel |
| --- | --- | --- |
| [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01) | Rob Tuytel | Red, a road seen from above |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | Green, open cracks |
| [Road Damaged](https://polyhaven.com/a/road_damaged) | Dimitrios Savva | Blue, ravelled and filled spots |

The words 버스전용 on Seoul's central bus lanes are drawn in the road shader and placed by `public/structs/bus-words.js`. The city does not publish their layout, so the letter shapes, order and spacing of about 60 m are estimates.

가까운 아스팔트, 차선, 경계석, 보도블록의 낡은 모습에 쓰는 선형 텍스처입니다. 건물 앞 마당과 광장의 화강석 판석에도 함께 씁니다. 모든 기기에서 쓰며 크기는 112 KB입니다. 데스크톱의 높음 이상 화질은 가까운 곳의 잔무늬를 위해 몇 번 더 읽습니다. 주소에 `?roadage=0`을 붙이면 꺼집니다. 보수 자국, 균열, 얼룩의 자리와 동네별 보도블록 종류는 실측이 아니라 추정입니다.

서울 중앙버스차로의 "버스전용" 글자는 도로 셰이더가 그리고 `public/structs/bus-words.js`가 자리를 정합니다. 실제 배치는 공개 자료가 없어 글자 모양, 순서, 약 60 m 간격은 추정입니다.

### Worn street furniture / 낡은 거리 시설물

`prop_wear.webp` is one linear 512 px map (60 KB) shared by lamp posts, signals, utility poles, fences, bollards, cabinets, benches, bins and other street props. `public/app-ext/prop-wear.js` adds it to the materials these props already have: rubbed paint, rust, rain streaks, dust on ledges and dirt round the foot. It adds no triangles and no draw calls. All three photographs are [Poly Haven CC0](https://polyhaven.com/license). Run `node scripts/textures/build-prop-wear.mjs` to verify the source hashes and rebuild the map. How worn each prop is comes from its position. It is an estimate, not a survey.

가로등, 신호등, 전봇대, 울타리, 볼라드, 제어함, 벤치, 수거함 등이 60 KB 지도 한 장을 함께 씁니다. 삼각형과 그리기 횟수는 늘지 않습니다. 시설물마다 낡은 정도는 위치로 정한 추정이며 실측이 아닙니다.

| Source | Channel |
| --- | --- |
| [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) | Red, where paint gives way first |
| [Rusty Painted Metal](https://polyhaven.com/a/rusty_painted_metal) | Green, streaks left by rain |
| [Painted Concrete](https://polyhaven.com/a/painted_concrete) | Blue, uneven grime and scratches |

### Measured daylight and local glazing / 도시 환경광과 창문 반사

Desktop High and Ultra load three additional [Poly Haven CC0](https://polyhaven.com/license) maps with the street lighting pass. Run `node scripts/textures/build-city-light.mjs` to verify the source hashes and rebuild them. No external requests are made by the game for these sources.

| Source | Contributors | Use |
| --- | --- | --- |
| [Urban Street 02](https://polyhaven.com/a/urban_street_02) | Andreas Mischok | 1024 × 512 radiance panorama |
| [Red Brick 03](https://polyhaven.com/a/red_brick_03) | Rob Tuytel | Top left |
| [Granite Tile](https://polyhaven.com/a/granite_tile) | Charlotte Baglioni | Top right |
| [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) | Amal Kumar | Bottom left |
| [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007) | Charlotte Baglioni, Rico Cilliers, Dario Barresi | Bottom right |

`urban_light.webp` stores logarithmic radiance from a London street. The environment pass decodes it before convolution. Its intensity and tint follow the weather and daytime preset. The skyline stays local. Four street-level cameras update a 1024 × 256 reflection strip for nearby glazing. This provides an estimate for buildings outside the main view. The water surface and vertical directions keep their existing sky lighting.

`cladding_tint.webp` and `cladding_relief.webp` are shared 3072 × 3072 atlases. Each 2K scan occupies a 1440 px tile with a 48 px wrapping guard. The first stores relative diffuse colour and cavity shading. The second stores OpenGL normal slopes and roughness variation. At full resolution the two GPU textures with mipmaps use about 96 MiB combined. Material selection follows the generated building tag and palette. Floors, shop signs, and glazing keep separate masks.

환경광은 런던에서 촬영된 HDRI를 사용합니다. 가까운 일반 건물의 창에는 게임 내 거리의 네 방향을 번갈아 렌더링해 반영합니다. 외벽 재료와 색은 건물 분류와 색상에 따라 추정했습니다. 각 건물의 실측 자료는 아닙니다.

### Shade across the city / 먼 거리 그림자

The detailed sun shadow covers about 210 m ahead at street level. A second 2048 px map, 1.5 km wide, continues the shade of buildings and landmarks beyond it (`public/app-ext/far-shadow.js`). It is drawn again only after the viewer, the sun or the loaded tiles move. Trees, people and vehicles are left out. `?far=0` turns it off for comparison. Clear noon light uses a warm sun and a nearly neutral fill in shade. These values were matched by eye and are not measurements.

가까운 그림자는 걸을 때 앞쪽 약 210 m까지 그립니다. 그 너머 건물과 랜드마크의 그늘은 폭 1.5 km의 두 번째 그림자가 이어 줍니다. 위치, 해, 불러온 구역이 바뀔 때만 다시 그리며 나무, 사람, 차는 넣지 않습니다. 맑은 낮의 햇빛 색과 그늘 밝기는 눈으로 맞춘 추정값입니다.

### Lamp light / 가로등과 가게 불빛

Where shadows are on, street lamps, alley lights, bus shelters and ground floor shops add their light to one 1024 px map, 880 m wide, around the viewer (`public/app-ext/street-glow.js`). Roads, walls, people, cars and trees read it once, so the cost does not grow with the number of lamps. Lamps reach full output about 15 minutes after the real sunset. Strength, spread, colour and shop closing hours are estimates. Phones and low quality keep the flat light decals.

그림자를 쓰는 화질에서는 가로등, 골목 보안등, 정류장, 1층 가게 불빛을 폭 880 m의 빛 지도 한 장에 모아 도로, 벽, 사람, 차, 나무를 함께 비춥니다. 가로등은 실제 해가 지고 약 15분 뒤에 완전히 켜집니다. 밝기, 퍼짐, 색, 가게가 닫는 시각은 추정입니다. 휴대폰과 저화질은 바닥에 그린 빛을 그대로 씁니다.

### Cinematic lighting / 시네마틱 조명

Desktop High and Ultra gather indirect light at 50% and 55% of each output dimension. Cinematic with temporal filtering uses 56.25% and rotates the lighting samples between frames. The scene and final image keep the selected output size. The two RGBA16F history buffers use about 32 MiB at 1920 × 1080. Above 4,194,304 pixels or if either buffer is incomplete, the renderer skips temporal filtering and uses a denser single-frame gather. Camera cuts and projection changes discard history. Moving objects rely on depth and colour rejection, so fast motion can still leave trails.

시네마틱에서는 카메라 움직임을 따라 이전 화면의 빛을 누적합니다. 깊이나 색이 크게 달라지면 이전 값을 제외합니다. 물체별 이동 속도는 추적하지 않아 빠른 움직임에 잔상이 남을 수 있습니다. 두 버퍼의 합이 64 MiB를 넘거나 할당에 실패하면 현재 프레임만 사용합니다. 한강의 물살은 일반 교각 배치와 다리의 굴곡을 이용한 근사치이며 복층교와 불규칙한 구간은 제외했습니다.

### Turf and trees / 잔디와 나무

Run `node scripts/textures/build-turf.mjs` to regenerate `public/textures/turf.webp`. This original procedural 512 px tile covers 2 m. Green stores blade brightness and red and blue encode surface slopes. Run `node scripts/patches/vegetation.mjs --write` to apply the terrain and canopy shader changes. Leaf and twig patterns are generated in `folTex` at runtime.

잔디는 직접 생성한 2 m 반복 무늬입니다. 초록 채널에 풀잎의 밝기를, 빨강과 파랑 채널에 표면 기울기를 저장합니다. 나뭇잎과 잔가지는 게임 실행 중 그립니다. 개별 수종과 지면의 모습은 추정 표현입니다.

Within 60 m of the viewer, ginkgo, zelkova, plane, cherry and pine street trees use grown branches and photographed twigs (`public/props-ext/street-trees.js`). `public/models/street-trees.bin` holds the branch skeletons and `public/props-ext/tree-grow.js` grows them. The skeletons, the growing method and the cut-out sprays come from [bikenyc](https://bikenyc.netlify.app), published by its author for reuse. Its leaf and bark photographs are from [ambientCG](https://ambientcg.com) by Lennart Demes (CC0 1.0). Rebuild with `node scripts/pack-street-trees.mjs <file>` and `node scripts/textures/build-street-trees.mjs <directory>`. Seasonal leaf colours, heights and branching are estimates, and an elm skeleton stands in for zelkova. The pine is a generic pine reshaped by eye into the habit of a street red pine, and the dry winter leaves are single leaves from the same photographs, dulled to tan.

Fallen leaves under street trees (`public/props-ext/fallen-leaves.js`) use `public/textures/fallen_leaves.webp`, eight single leaves from the same photographs (ambientCG by Lennart Demes, CC0 1.0, laid out for bikenyc), built by `scripts/textures/build-fallen-leaves.mjs`. The plane leaf is a photographed maple leaf, the closest shape in the source. Leaf counts by date are estimates.

보는 사람에게서 60 m 안의 은행나무, 느티나무, 양버즘나무, 벚나무는 실제 가지 뼈대와 사진으로 만든 잔가지, 잎을 씁니다. 가지 뼈대와 키우는 방법, 오려 낸 잔가지는 제작자가 재사용을 허락한 bikenyc에서, 잎과 껍질 사진은 ambientCG(CC0 1.0)에서 왔습니다. 철별 잎 색, 키, 가지 모양은 추정이고 느티나무 뼈대는 같은 과의 느릅나무로 대신했습니다.

가로수 아래 낙엽(`public/props-ext/fallen-leaves.js`)은 같은 사진(ambientCG, Lennart Demes, CC0 1.0, bikenyc에서 배치)에서 뽑은 낱잎 여덟 장 `public/textures/fallen_leaves.webp`를 씁니다. `scripts/textures/build-fallen-leaves.mjs`로 만듭니다. 양버즘나무 잎은 원본에서 가장 비슷한 단풍나무 잎 사진이고, 날짜별 잎 수는 추정입니다.

### Exterior finishes / 건물 외벽

The four by four linear atlas uses 256 px cells with a four pixel wrap border. Cells 0 to 9 store luminance detail in red and blue and roughness in green. The last six store decal masks. Facade assignments and weathering are illustrative. Rebuild from the original [CC0](https://3d.freegameui.net/license) PNGs with `node scripts/textures/build-exterior-finishes.mjs <directory>`.

외벽용 4 x 4 아틀라스는 256픽셀 칸마다 가장자리 4픽셀을 반복해 경계를 처리합니다. 0번부터 9번 칸은 빨강과 파랑에 명암을, 초록에 거칠기를 저장합니다. 나머지 여섯 칸은 데칼 마스크입니다. 건물별 재질과 오염은 추정 표현입니다. 아래 CC0 원본 PNG를 같은 폴더에 넣고 위 명령으로 생성합니다.

| ID | Source / 원본 | ID | Source / 원본 |
| --- | --- | --- | --- |
| 0 | [Red brick / 적벽돌](https://3d.freegameui.net/materials/building-brick-red) | 8 | [Ribbed concrete / 세로 골 콘크리트](https://3d.freegameui.net/materials/wall-concrete-hatsuri-rib) |
| 1 | [Brown brick tile / 갈색 벽돌 타일](https://3d.freegameui.net/materials/wall-tile-nichokake-brown) | 9 | [Sprayed finish / 뿜칠](https://3d.freegameui.net/materials/wall-spray-tile-headcut-beige) |
| 2 | [Square mosaic / 정사각 타일](https://3d.freegameui.net/materials/wall-tile-gray-square-mosaic) | 10 | [Moss and cracks / 이끼와 균열](https://3d.freegameui.net/decals/concrete-wall-aged-combo-moss-crack-waterstain-restaurant-overlay-114022) |
| 3 | [Siding / 사이딩](https://3d.freegameui.net/materials/wall-siding-tile-pattern) | 11 | [Efflorescence / 백화](https://3d.freegameui.net/decals/block-wall-efflorescence) |
| 4 | [Granite / 화강석](https://3d.freegameui.net/materials/stone-granite-flamed-slab) | 12 | [Rain streaks / 빗물](https://3d.freegameui.net/decals/exterior-rain-streaks) |
| 5 | [Split block / 쪼갠 블록](https://3d.freegameui.net/materials/masonry-split-face-block) | 13 | [Peeling / 박리](https://3d.freegameui.net/decals/concrete-wall-aged-combo-moss-peel-dark-streak-restaurant-overlay-114022) |
| 6 | [Rough plaster / 미장](https://3d.freegameui.net/materials/rough-plaster-warm-gray) | 14 | [Fine cracks / 실금](https://3d.freegameui.net/decals/plaster-wall-crack-thin-branch-fine-restaurant-overlay-111053) |
| 7 | [Cast concrete / 노출 콘크리트](https://3d.freegameui.net/materials/concrete-cast-pale) | 15 | [Drips / 물자국](https://3d.freegameui.net/decals/wall-air-conditioner-drip-stain-overlay-20261008) |

### Other textures / 기타 텍스처

Photographic PBR maps come from [Poly Haven](https://polyhaven.com) (CC0-1.0), resized to 512 px WebP: `brushed_concrete` (wall), `brick_wall_04` (shop), `asphalt_02` (road), `rectangular_facade_tiles` (glass), `grey_roof_tiles` (giwa roof), `granite_tile_03` (plinth), `granite_tile` (sidewalk), `japanese_zelkova_bark` (tree bark). Albedo and night glow for building walls are drawn procedurally in the browser.

Ordinary buildings (wall shader, `scripts/patches/facade-pbr.mjs`, built by `scripts/textures/build-facade-pbr.py`, records in `contributions/assets/facade-*.json`), all Poly Haven CC0-1.0:

| File | Source | Used for |
|---|---|---|
| `villa_brick_albedo.webp` (512 px, sRGB) | [`red_brick_03`](https://polyhaven.com/a/red_brick_03) albedo, mortar made neutral grey from its displacement map | Red brick villa and house walls; the palette colour keeps the tone |
| `facade_detail_atlas.webp` (1024 px grey, four 512 px tiles) | [`painted_concrete`](https://polyhaven.com/a/painted_concrete) luminance, [`painted_plaster_wall`](https://polyhaven.com/a/painted_plaster_wall) luminance, [`long_white_tiles`](https://polyhaven.com/a/long_white_tiles) luminance (rotated), `red_brick_03` displacement | Flat roof coating with worn patches on green urethane roofs, painted wall mottling, small glazed tiles on beige villas, brick relief |

Which walls are brick, tiled or painted and which roofs are green is the existing procedural palette rule (estimated, not surveyed).

## Phone music and car radio / 휴대폰 음악과 차량 라디오

The six recordings in `public/music/` are by [HoliznaCC0](https://freemusicarchive.org/music/holiznacc0/). Each linked Free Music Archive track page lists [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The player shortens the second title to *Tranquil Mindscape*. The mood captions and the six drawings in `sleeves.svg` were made for this game.

휴대폰과 차량에서 같은 여섯 곡을 재생합니다. 각 곡의 원문 페이지에서 아티스트 HoliznaCC0와 CC0 1.0 표기를 확인했습니다. 화면에는 두 번째 곡의 제목을 *Tranquil Mindscape*로 줄여 씁니다. 분위기를 나타내는 한글 문구와 표지 그림은 게임용으로 만들었습니다.

| File / 파일 | Track on Free Music Archive / 원곡 | Album / 앨범 | Source MP3 SHA-256 / 원본 해시 |
| --- | --- | --- | --- |
| `spring.mp3` | [Spring In Sight](https://freemusicarchive.org/music/holiznacc0/spring-woke-me-up/spring-in-sight/) | Spring Woke Me Up | `31b8701fbc795f05881d7544943e64983cd008732d1388bef07bd7dd6d4a87a8` |
| `mindscape.mp3` | [Tranquil Mindscape ( Lofi , Happy , Reflection )](https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/tranquil-mindscape-lofi-happy-reflection/) | Public Domain Lofi | `488d9693c13e44c5213c0647ee89ea91b21e17d9ac602225a78ee089720134c0` |
| `guitar.mp3` | [1 (jazz)](https://freemusicarchive.org/music/holiznacc0/busted-guitar-jazz/1-jazz/) | Busted Guitar (JAZZ) | `d672ce325341cd0057079ee2fc32518acadff13723203b1c11be9c5ead709fbb` |
| `ocean.mp3` | [Ocean Memory](https://freemusicarchive.org/music/holiznacc0/ocean-memory-lo-fi-chill/ocean-memory/) | OCEAN MEMORY ( Lo-fi Chill ) | `6121e8621b6d7894ba413b502092e7a57c74772021a5220f1dee354d7d496276` |
| `drive.mp3` | [We Drove All Night](https://freemusicarchive.org/music/holiznacc0/we-drove-all-night-game-soundtrack/we-drove-all-night/) | We Drove All Night - Game Soundtrack | `7f2f8953c5cb21c4704ec700a2c16f75043f6ceb7d8cfab69e69bc175b6ffaed` |
| `piano.mp3` | [Drifting Piano](https://freemusicarchive.org/music/holiznacc0/background-music/drifting-piano/) | Background Music | `5d1d80af901c244bcedb618b5350b83874167258ba4fa17da83a2a005a26f95e` |

The original MP3 files were loudness normalized with FFmpeg in two passes (`loudnorm` targets of -18 LUFS, -1.9 dBTP and 12 LU), then encoded with libmp3lame at 112 kb/s, stereo, 44.1 kHz. Tags and any embedded artwork were omitted. The files total 11,591,675 bytes. The game requests one track at a time.

원본 MP3의 음량을 FFmpeg로 두 차례 분석 및 조정하고 44.1 kHz 스테레오, 112 kb/s MP3로 인코딩했습니다. 태그와 내장 이미지는 제외했습니다. 여섯 곡의 전체 용량은 11,591,675바이트이며 게임에서는 한 번에 한 곡씩 요청합니다.

## Sound effects / 효과음

The files directly in `public/sfx/` come from ElevenLabs and have their own terms, described below. The files in `public/sfx/own/` (jet engine, touchdown, landing gear, trains, train horn, crossing bell, boats, tractor, air brake, wings) are KO-OP's own work: [`scripts/sfx-synth.mjs`](../scripts/sfx-synth.mjs) computes them from formulas without recordings or outside samples. They are CC-BY-SA-4.0. Engine speeds and pitches are estimates for each type of machine. Run `node scripts/sfx-synth.mjs` to rebuild them (needs FFmpeg). `public/sfx/street/` holds free-licence field recordings, see [Street sounds](#street-sounds--거리-소리).

`public/sfx/` 바로 아래 파일은 ElevenLabs로 만든 것이고 아래의 별도 조건을 따릅니다. `public/sfx/own/`의 파일(제트 엔진, 바퀴 닿는 소리, 착륙 장치, 열차, 기적, 건널목 종, 배, 트랙터, 공기 브레이크, 날갯짓)은 녹음이나 외부 표본 없이 [`scripts/sfx-synth.mjs`](../scripts/sfx-synth.mjs)가 수식으로 만든 자체 에셋이며 CC-BY-SA-4.0입니다. 회전수와 음높이는 같은 급 기계의 추정값입니다. `node scripts/sfx-synth.mjs`로 다시 만듭니다(FFmpeg 필요). `public/sfx/street/`는 공개 라이선스 현장 녹음입니다([거리 소리](#street-sounds--거리-소리)).

The MP3 files directly in `public/sfx/` were generated on 2026-12-19 with the ElevenLabs sound effects model (`eleven_text_to_sound_v2`) on a paid plan, then trimmed, level matched and folded into seamless loops with FFmpeg and NumPy. Single footsteps and swimming strokes were cut from one take each (walking, jogging, snow, wet pavement, grass, indoor tiles, swimming). **These files are not covered by CC-BY-SA-4.0 or any other license in this repository.** The ElevenLabs terms allow their use only as part of a combined work, here the KO-OP game. Do not extract, redistribute or relicense them as standalone audio, samples or a sound library. A fork that wants its own sounds should generate its own or keep the synthesized fallback: when a file listed in `public/sfx/manifest.json` is missing, `public/sfx/sfx.js` synthesizes that sound in the browser.

`public/sfx/` 바로 아래의 MP3는 2026-12-19에 ElevenLabs 효과음 모델(`eleven_text_to_sound_v2`, 유료 요금제)로 만든 뒤 FFmpeg와 NumPy로 앞뒤를 자르고 음량을 맞추고 이음매 없는 고리로 접었습니다. 발소리와 헤엄 소리는 걷기, 뛰기, 눈, 젖은 길, 풀밭, 실내 타일, 헤엄 녹음을 하나씩 만들어 한 번씩 잘라 냈습니다. **이 파일들은 CC-BY-SA-4.0을 비롯한 이 저장소의 어떤 라이선스에도 포함되지 않습니다.** ElevenLabs 약관은 다른 것과 합쳐진 작품(여기서는 KO-OP 게임) 안에서만 쓰도록 허용하므로, 따로 떼어 오디오 파일, 표본, 효과음 모음으로 배포하거나 다시 라이선스하지 마세요. 포크에서 소리가 필요하면 직접 만들거나 합성 소리를 쓰면 됩니다. `public/sfx/manifest.json`에 적힌 파일이 없으면 `public/sfx/sfx.js`가 그 소리를 브라우저에서 합성합니다.

| Files / 파일 | Prompt / 생성 문장 |
| --- | --- |
| `step_walk_1..4.mp3` | footsteps of one person walking at a normal pace on a dry concrete city sidewalk, sneakers, close and clear, evenly spaced steps, no voices, no traffic, no music |
| `step_run_1..4.mp3` | footsteps of one person jogging on a dry concrete city sidewalk, sneakers, close and clear, quick evenly spaced steps, no breathing, no voices, no music |
| `step_land_1.mp3` | person landing on concrete pavement after a small jump, both sneakers thud, close, no voice |
| `rain.mp3` | steady moderate rain falling on a city street and pavement, continuous, no thunder, no traffic, no music |
| `road.mp3` | steady tyre rolling noise of a car on dry asphalt heard from inside the cabin, constant speed, no engine, no music |
| `engine_car.mp3` | steady idling four-cylinder gasoline car engine, constant rpm, close to the engine bay, no revving, no music |
| `engine_moto.mp3` | steady idling 125cc single-cylinder scooter engine, constant rpm, close, no revving, no music |
| `engine_diesel.mp3` | steady idling large diesel bus engine, deep constant rumble, no revving, no air brakes, no music |
| `ev_avas.mp3` | electric car low speed pedestrian warning sound, soft futuristic steady hum, constant pitch, no melody |
| `skid.mp3` | loud continuous tyre squeal of a car drifting on asphalt, sustained steady screech from start to end, no crash, no engine |
| `crash_small.mp3` | a car hitting a concrete wall at low speed, solid loud metal thud and plastic crunch right at the start, short, no voice, no glass |
| `crash_big.mp3` | a car crashing hard into a wall, loud metal crunch and some breaking plastic and glass, no voice, no music |
| `step_snow_1..4.mp3` | footsteps of one person walking at a normal pace on fresh packed snow, crunching steps, sneakers, close and clear, evenly spaced, no wind, no voices, no music |
| `step_wet_1..4.mp3` | footsteps of one person walking at a normal pace on a wet rain-soaked concrete sidewalk, light splashy steps, sneakers, close, evenly spaced, no rain sound, no voices, no music |
| `step_grass_1..4.mp3` | footsteps of one person walking at a normal pace on grass and soft dirt in a park, sneakers, close and clear, evenly spaced, no birds, no voices, no music |
| `step_indoor_1..4.mp3` | footsteps of one person walking at a normal pace on a hard tiled indoor floor in a shop, sneakers, close, slight room tone, evenly spaced, no voices, no music |
| `swim_1..4.mp3` | a person swimming freestyle in calm water, rhythmic arm strokes splashing, close, evenly spaced strokes, no voices, no music |
| `splash.mp3` | a person jumping into a river and splashing into the water, one big splash, outdoors, no voice |
| `wind.mp3` | steady strong wind blowing through a city street, gusty whooshing, continuous, no rain, no traffic, no music |
| `thunder_1.mp3` | distant thunder rumble rolling across a city, low and long, no rain, no music |
| `thunder_2.mp3` | thunder clap fairly close followed by a long rolling rumble, no rain, no music |
| `door_close.mp3` | a car door being shut firmly, single solid thunk, close, outdoors, no engine, no voice |
| `engine_start.mp3` | a modern four-cylinder gasoline car engine starting, short starter crank then the engine catches and settles to idle, close |
| `moto_start.mp3` | a 125cc scooter engine starting with an electric starter then idling briefly, close |
| `explosion.mp3` | a car exploding, loud boom with a burst of flames and debris falling, outdoors, no voice, no music |
| `fire.mp3` | a burning car engine fire, steady crackling and roaring flames, continuous, no explosion, no sirens, no music |
| `heli.mp3` | steady helicopter rotor blades and turbine engine heard from inside the cabin, constant speed, continuous, no radio, no music |
| `plane.mp3` | steady small single-engine propeller airplane engine heard from inside the cockpit, constant rpm, continuous, no radio, no music |
| `bike.mp3` | a bicycle being ridden at moderate speed, chain and gears ticking and tyres rolling on asphalt, continuous, no bell, no voice |
| `hit_person_1.mp3` | a dull heavy thud of a body bumping against a car bonnet at low speed, soft impact, no voice, no scream, no glass |
| `hit_person_2.mp3` | a car bumper knocking into a person at low speed, muffled body thump and a shoe scuffing on asphalt, no voice, no scream |
| `hit_bike.mp3` | a bicycle being knocked over hard by a car, loud crash of the metal bike frame hitting the asphalt, bell ding and chain rattle right at the start, no voice |
| `hit_prop_1.mp3` | a car knocking over a plastic flower pot and a sandwich board sign on a sidewalk, plastic crack and clatter, small debris scattering, no voice |
| `hit_prop_2.mp3` | a car smashing through a small wooden sidewalk sign and a ceramic pot, wood crack and pottery shattering, debris scattering, no voice |
| `hit_pole.mp3` | a car bumper hitting a steel street lamp post, loud resonant metal clang ringing out, no glass, no voice |
| `pole_fall.mp3` | a steel street lamp post bending and crashing down onto an asphalt road, heavy metal crash and rattle, some glass, no voice |
| `hit_tree.mp3` | a car hitting a tree trunk, heavy dull wooden thump and leaves rustling, no glass, no voice |
| `tree_fall.mp3` | loud crack of a tree trunk snapping, then the tree falls with branches and leaves crashing onto the road, continuous, no voice |
| `hydrant.mp3` | one heavy metal clank of a car breaking a fire hydrant immediately followed by a loud burst of water spraying out under high pressure, no voice |
| `water_jet.mp3` | water gushing continuously from a broken fire hydrant onto a street, steady high pressure spray splashing on asphalt, no voice, no music |
| `door_open.mp3` | a car door handle pulled and the car door opening with a click, close, outdoors, no engine, no voice |
| `bus_door.mp3` | a city bus pneumatic door opening with an air hiss and folding door clatter, close, no voice, no beeps |
| `subway_arrive.mp3` | a subway train arriving and braking at an underground platform, then the doors sliding open with a short two-tone door chime, no voice announcement |
| `shutter.mp3` | a smartphone camera shutter click sound, single crisp shutter, no beep |
| `reward.mp3` | a short bright positive chime of two rising bell tones for completing a task in a game, clean, no voice, no music bed |
| `chute_open.mp3` | a parachute canopy snapping open in the air with a loud fabric whoomp and flapping, wind, no voice |
| `heli_outside.mp3` | a helicopter hovering overhead outside in a city, steady rotor blade thumping and turbine whine heard from the street, continuous, no sirens, no voice |
| `horn.mp3` | a single short press of an ordinary passenger car horn, outdoors on a city street, no other traffic, no voice |
| `siren_ambulance.mp3` | an ambulance siren wailing continuously, smooth rising and falling wail, steady, heard from a city street, no horn, no voice |
| `siren_fire.mp3` | a fire engine siren wailing continuously with a low mechanical growl, steady, heard from a city street, no horn, no voice |
| `siren_police.mp3` | a police car siren in fast yelp mode, continuous rapid warble, steady, heard from a city street, no horn, no voice |
| `kiosk_tap.mp3` | a single short touchscreen kiosk button beep, clean electronic tone, no voice |
| `card_pay.mp3` | a credit card terminal approval sound, short electronic two-tone confirmation chime, no voice |
| `shop_chime.mp3` | a convenience store entrance door chime, short electronic two-note ding dong, indoors, no voice |
| `lift_ding.mp3` | an elevator arrival ding, single clean bell tone, indoors, no voice |
| `shop_door.mp3` | a glass shop door being pushed open and swinging shut, light rattle, indoors, no bell, no voice |
| `home_door.mp3` | an apartment front door opening and closing with a metal latch click, indoors, no voice |
| `shower.mp3` | a bathroom shower running steadily, water spraying on tiles, continuous, indoors, no voice |
| `sizzle.mp3` | food sizzling and frying in a hot pan with oil, continuous crackle, kitchen, no voice |
| `suit_clink.mp3` | a single metallic armor plate snapping and locking into place, short mechanical clink, no voice |
| `sonic_boom.mp3` | a sonic boom from a jet flying past overhead, deep double boom, outdoors, no voice |
| `descend.mp3` | an ethereal shimmering rising chord swell ending in a soft low whoosh and a single clear bell, magical, no voice, no drums |
| `ripple_chime.mp3` | a soft clear crystal chime ringing once, gentle and bright, magical, no voice |
| `race_beep.mp3` | a racing countdown beep, single short electronic tone, no voice |
| `race_go.mp3` | a racing start signal, single long higher electronic beep, no voice |
| `race_cp.mp3` | a short bright two-tone checkpoint chime in a racing game, no voice |
| `race_fanfare.mp3` | a short triumphant four-note brass fanfare for winning a race, no voice, no drums |
| `phone_ring.mp3` | a generic smartphone alarm ringtone, simple repeating electronic beeps, two seconds, no melody from any brand, no voice |
| `firework.mp3` | a single firework shell bursting in the night sky, loud boom followed by crackling sparkles, distant, no crowd, no music |
| `pond_splash.mp3` | a small stone dropping into a calm pond with a short splash and plop, close, outdoors, no voice |
| `temple_bell.mp3` | a large Korean bronze Buddhist temple bell struck once with a wooden log, deep long humming resonance with slow beating, outdoors, no voice |
| `yaho.mp3` | a man shouting yahoo loudly from a mountain top, single shout, outdoors, dry, no echo |
| `laugh_m.mp3` | a short friendly chuckle of an adult man, two or three soft ha ha syllables, close, no words |
| `laugh_f.mp3` | a short friendly giggle of an adult woman, two or three soft ha ha syllables, close, no words |
| `puddle.mp3` | a sneaker stomping into a shallow rain puddle on pavement, one wet splash, close, no voice |
| `switch.mp3` | a wall light switch being flipped, single plastic click, indoors, quiet room, no voice |
| `note.mp3` | a single soft kalimba note at middle C, clean pluck with a short ring, no other notes, no reverb |

Loops were normalized to -20 dBFS RMS with peaks under -1 dBFS and crossfaded over 0.3 s; one-shots were peak normalized to -3 dBFS (steps -4 dBFS). All are mono, 44.1 kHz, libmp3lame at 96 kb/s (loops) or 80 kb/s, about 2 MB in total. They load only after the Sound effects setting is on and each sound is first heard, so the first load does not grow. The engine is a single idle loop pitched by an estimated five-gear model, not a recording of a particular car, and the electric car warning tone is a generic sound, not a manufacturer's. Thunder arrives after each lightning flash with a delay for an estimated strike 0.7 to 4 km away at 343 m/s. Sand, gravel, mudflat and bare ground use the grass and soft ground steps (a simplification). Sounds that other parts of the game used to synthesize (horn, shop and kiosk tones, the elevator, home, suit, flight boom, god powers, racing, the phone alarm, fireworks, puddles, the temple bell, the echo shout, laughter and the busker and karaoke notes, the last pitched from one kalimba note at 262 Hz) now play these recordings and fall back to their synthesis when sound effects are off or a file is missing. Sirens play for the nearest ambulance or fire engine on a call and police car in pursuit within 500 m. Passing traffic uses these engine loops together with the street sounds below.

고리는 RMS -20 dBFS(피크 -1 dBFS 이하)로 맞추고 0.3초 겹쳐 이었고, 한 번 나는 소리는 피크 -3 dBFS(발소리 -4 dBFS)로 맞췄습니다. 모두 모노 44.1 kHz MP3(고리 96 kb/s, 나머지 80 kb/s)이고 합계 약 2 MB입니다. 효과음 설정이 켜져 있고 그 소리가 처음 들릴 때만 받으므로 첫 로딩 용량은 늘지 않습니다. 엔진은 특정 차의 녹음이 아니라 공회전 고리 하나를 다섯 단 기어 추정 모형으로 높낮이만 바꾼 것이고, 전기차 경고음도 특정 제조사 소리가 아닌 일반 소리입니다. 천둥은 번개가 친 뒤 0.7 ~ 4 km 밖(추정)에서 초속 343 m로 오는 만큼 늦게 들립니다. 모래, 자갈, 갯벌, 맨땅은 풀밭과 같은 무른 땅 발소리로 둡니다(단순화). 전에 다른 곳에서 합성하던 소리(경적, 가게와 키오스크, 엘리베이터, 집, 슈트, 비행 붐, 신의 능력, 레이스, 휴대폰 알람, 불꽃, 웅덩이, 범종, 야호, 웃음, 노래 음은 262 Hz 칼림바 한 음을 높낮이만 바꿈)는 이 녹음을 쓰고, 효과음이 꺼져 있거나 파일이 없으면 예전 합성음을 냅니다. 사이렌은 500 m 안에서 출동 중인 구급차, 소방차와 쫓는 순찰차 가운데 가장 가까운 것 하나로 냅니다. 지나가는 차 소리는 이 엔진 고리와 아래 거리 소리를 함께 씁니다.

## Street sounds / 거리 소리

`public/sfx/street/` holds field recordings published on Freesound under CC0 or CC BY and redistributed in the [FSD50K dataset](https://zenodo.org/records/4060432). Each file keeps the licence of its source (also in `public/sfx/street/LICENSE.txt`). They were mixed to mono, cut, filtered, levelled and folded into loops with `scripts/sfx/build_street_sounds.py`, 692 KB in all, and each is requested only when it is first needed with the Sound effects setting on.

`public/sfx/street/`는 Freesound에 CC0 또는 CC BY로 공개되고 [FSD50K 데이터셋](https://zenodo.org/records/4060432)이 다시 배포하는 현장 녹음입니다. 파일마다 원본의 라이선스를 그대로 따릅니다(`public/sfx/street/LICENSE.txt`에도 적음). `scripts/sfx/build_street_sounds.py`로 모노로 섞고 자르고 거르고 크기를 고르게 한 뒤 고리로 이었습니다. 모두 692 KB이고 효과음 설정이 켜져 있을 때 처음 필요한 순간에만 받습니다.

| File / 파일 | Source / 원본 | Author / 만든 이 | License / 라이선스 | Use / 쓰임 |
| --- | --- | --- | --- | --- |
| `tyres.mp3` | [BMW 530D E60 Exterior Passby Medium Speed 2](https://freesound.org/s/425504/) | Soundholder | CC BY 3.0 | dry road tyres / 마른 길 타이어 |
| `tyres_wet.mp3` | [BMW F12 640D Gran Coupe exterior wet asphalt passby 120kmph](https://freesound.org/s/425505/) | Soundholder | CC BY 3.0 | wet road tyres / 젖은 길 타이어 |
| `avenue.mp3` | [0101 Footsteps_with_traffic](https://freesound.org/s/147924/) | bmoreno | CC BY 3.0 | busy Seoul pavement / 서울 큰길 보도 |
| `roar.mp3` | [Highway_in_the_distance](https://freesound.org/s/337635/) | ivolipa | CC0 | distant roads / 먼 도로 |
| `crowd.mp3` | [Paris Pedestrians](https://freesound.org/s/263523/) | Alcappuccino | CC0 | murmur of people / 사람들 웅성임 |
| `sparrows.mp3` | [birds_early_morning_5](https://freesound.org/s/194515/) | Zabuhailo | CC BY 3.0 | small birds / 작은 새들 |
| `birds_1..3.mp3` | [0067 Birds](https://freesound.org/s/146704/) | bmoreno | CC BY 3.0 | bird calls, recorded in Seoul / 새 지저귐, 서울 녹음 |
| `magpie_1..2.mp3` | [CommonMagpie](https://freesound.org/s/231907/) | insdali | CC BY 3.0 | magpie / 까치 |
| `cicada.mp3` | [Cicada solo close](https://freesound.org/s/58498/) | Satoration | CC BY 3.0 | summer cicadas / 매미 |
| `crickets.mp3` | [Animals - Crickets (Loop)](https://freesound.org/s/195617/) | xDimebagx | CC BY 3.0 | autumn crickets / 귀뚜라미 |
| `shore.mp3` | [Water Waves](https://freesound.org/s/364694/) | alegemaate | CC0 | river and sea shore / 강과 바다 물가 |
| `stream.mp3` | [Bubble, murmur of small stream in Sweden, Spring (01)](https://freesound.org/s/394304/) | dankri2 | CC0 | small streams / 개울 |
| `horn.mp3` | [0029 Horn](https://freesound.org/s/145577/) | bmoreno | CC BY 3.0 | second car horn, recorded in Seoul / 두 번째 경적, 서울 녹음 |

Crossing signals sound at the official positions of Seoul's acoustic pedestrian signals (`signals.bin`: [OA-15543](https://data.seoul.go.kr/dataList/OA-15543/S/1/datasetView.do), Seoul Metropolitan Government, file of 2026-05-28; 16,847 of its 21,451 rows have a position, the rest are left out, and points are rounded to 4 m). The tone is synthesized in `public/sfx/street-core.js` from the published description of the Korean signal: a cricket-like tone on an 800 to 900 Hz base, 1 s on and 0.5 s off through the green and flashing green, after a three-note start chime ([study of a standard sound](https://koreascience.kr/article/JAKO201121641925129.page)). The trill rate, timbre and chime pitches are estimates and the spoken guidance is left out. All Seoul units are push-button, and no count of presses was found, so the share of greens that sound (35% by day, 15% in the early morning and evening, none from 22:00 to 07:00) is an estimate. Other cities have no signal sound yet.

Up to six cars (four on touch devices) are heard at once. Tyre and engine levels, the hourly curve of distant traffic, bird and insect seasons and how often shop doors open are estimates. River and stream sounds come from the water in the ground cover, so a waterfall has no sound of its own.

횡단보도 소리는 서울시 음향신호기의 공식 위치에서 납니다(`signals.bin`: [OA-15543](https://data.seoul.go.kr/dataList/OA-15543/S/1/datasetView.do), 서울특별시, 2026-05-28 파일. 21,451행 가운데 위치가 있는 16,847행만 쓰고 4 m 단위로 반올림). 소리는 국내 신호기 설명대로 `public/sfx/street-core.js`에서 합성합니다. 시작음 세 음 뒤에 800 ~ 900 Hz 바탕의 귀뚜라미 같은 소리가 녹색과 녹색 점멸 동안 1초 울리고 0.5초 쉽니다([표준음 연구](https://koreascience.kr/article/JAKO201121641925129.page)). 떨림 빠르기, 음색, 시작음 높이는 추정이고 음성 안내는 넣지 않았습니다. 서울 신호기는 모두 버튼식인데 누르는 횟수 자료를 찾지 못해, 울리는 비율(낮 35%, 이른 아침과 저녁 15%, 22시 ~ 7시 없음)은 추정입니다. 다른 도시에는 아직 신호음이 없습니다.

차는 한 번에 여섯 대(터치 기기는 네 대)까지 들립니다. 타이어와 엔진 크기, 시각별 먼 도로 소음, 새와 곤충의 철, 가게 문이 열리는 빈도는 추정입니다. 강과 개울 소리는 지표 피복의 물에서 얻으므로 폭포는 따로 소리가 없습니다.

## Characters

- Player avatar and citizens (`public/avatar-assets/`, `public/models/citizens/`): Quaternius Ultimate Modular Characters, CC0-1.0 (`public/avatar-assets/LICENSE-Quaternius.txt`), assembled and recolored in Blender.
- Recorded human motion (`public/avatar-assets/motion.bin`): [100STYLE](https://www.ianxmason.com/100style/) (CC BY 4.0) and the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/) (free to use and redistribute, not to be sold on its own), BVH conversion by Bruce Hahne. Changes: retargeted to the KO-OP skeleton, cut to loops, styles blended, feet locked. How it is made: [scripts/motion](../scripts/motion/README.md).
- Citizen traits: NVIDIA Nemotron-Personas-Korea (CC-BY-4.0), synthetic personas, no real people.

## Third-party CC0 models

| File | Source | License | Changes |
|---|---|---|---|
| `public/models/wall-ac-unit-polyhaven.glb` (earlier outdoor AC unit, kept with its record, no longer loaded by the game) | [Poly Haven `exterior_aircon_unit`](https://polyhaven.com/a/exterior_aircon_unit) by Monsta3D | CC0-1.0 ([polyhaven.com/license](https://polyhaven.com/license)), record in `public/models/LICENSE-PolyHaven.txt` and `contributions/assets/wall-ac-unit-polyhaven.json` | Clean variant only, grille removed, decimated to 299 triangles, albedo baked to vertex colours and lifted toward off-white. No labels or text remain. Placement is the existing procedural rule (estimated) |

## 3D models made for this project (CC-BY-SA-4.0)

Everything else under `public/models/` (including `public/models/heroes/` and `public/models/arch/`) and `public/zones/*.glb` is original geometry built by scripts in this repository (Blender `scripts/blender/*.py`, Node `scripts/gen-*.mjs`), with vertex colors or the shared atlas `public/models/arch/atlas.png`. These own-work 3D models are licensed under `CC-BY-SA-4.0` with attribution `KO-OP (yj-yu/koreaworld-rpg)` (source code and generator scripts are licensed under `AGPL-3.0-or-later`). Apart from the CC0 models listed above, no third-party meshes, logos or brand artwork are embedded.

| Group | Files | Placement data | Notes |
|---|---|---|---|
| Landmarks and palaces | `public/models/heroes/*.glb` | OSM and Overture footprints (ODbL) | Shapes and heights of landmark buildings, palace halls and city walls are simplified and partly estimated from public photos and maps |
| Bukchon hanok | `public/models/heroes/palace-hanok-bukchon-*.glb` | Existing Seoul footprints (V-World, Overture), `scripts/blender/gen_palaces.py` | Four sectors, 830 single-storey footprints up to 5.5 m. Village boundary, house types and roof forms are estimated. 북촌 4개 구역의 단층 건물 830동으로, 경계와 한옥 여부, 지붕 형태는 추정값입니다. |
| Building archetypes | `public/models/arch/*.glb` | V-World building footprints, Overture | Generic Seoul building types, not specific buildings |
| Street props, transit, parks | `public/models/seoul-*.glb`, `park-*`, `market-*`, `trail-*`, `stream-*`, `hanriver-*` | OSM, Overture, Seoul Open Data | Generic designs. Dimensions are typical values, marked estimated where not measured |
| Launch pad and two stage rocket | `public/space/space.js` (built in code) | | Generic original design; pad position near Naro Space Center is approximate and placed on the nearest clear flat ground |
| Satellite model and rocket map marker in the space scene | `public/space/space.js` (built in code) | | One generic box and solar panel shape for every satellite, not modeled on a specific spacecraft; sizes are enlarged for viewing |
| Vehicles | `public/models/*-pack.fmb` | | Generic vehicles with generic names, not modeled on specific products |
| Gas station canopies | `public/models/gas-canopy-*.glb` | Overture places | Plain canopy, no logos |
| Playgrounds, school yards and clock towers, parking, public toilets, sports courts, fountains, gas stations | `public/models/{apt-playground,school-*,parking-lot,public-toilet,gas-canopy-*,pitch-*,plaza-fountain-*}.glb` with `-hi` and `-far` versions | Original, `scripts/gen-facility-props.mjs` | Generic shapes, sizes and colours are estimates |
| Campus plaza | `public/zones/snu-gate-plaza.glb` | OSM | The floor inlay uses the Seoul National University emblem (`data/zone-src/snu_seal.webp`, from the university's public UI download, used with the university's knowledge for this depiction). It is not covered by the AGPL-3.0-or-later or CC-BY-SA-4.0 license and must not be reused elsewhere |
| SNU Gwanak detailed buildings | `public/zones/snu-buildings.glb` | `yj-yu/gwanak-rpg` (`campus.json`, MIT), baked by `scripts/bake-snu-buildings.py` | Procedural geometry and canvas textures for 13 dongs (60, 62, 62-1, 64, 70, 72, 73, 103, 129, 151, 223, 301, 302). Source SHA is recorded in `public/zones/snu.json` and GLB asset extras. Unverified facade details and heights carry estimates from the source generators |

### Egg Yellow in Bongcheon / 봉천동 에그옐로우

[The facade builder](../scripts/gen-egg-yellow.mjs) fits `egg-yellow.glb` to the existing shop walls.
The outline follows [OpenStreetMap way 475187413](https://www.openstreetmap.org/way/475187413)
(OpenStreetMap contributors, ODbL 1.0). A contributor's street photograph guided the spacing
of the narrow windows. The model retains the game's estimated 60 m roof height.

에그옐로우는 기존 건물 위에 좁은 창과 옥상 프레임을 맞춰 제작했습니다.
외벽은 기여자가 제공한 거리 사진을 참고했고 지붕 높이 60m는 게임 안의 추정치입니다.

### Looking in from the pavement / 보도에서 보이는 가게

The shop windows use 15 original Blender rooms in one 864 by 800 texture, `shop_rooms_albedo.webp`.
The shop category selects the room. The layouts, furniture, doors, opening
hours and light on the pavement are estimates. No photos are inside the texture.
Rebuild with [the room generator](../scripts/textures/bake-shop-rooms.py)
and [the atlas packer](../scripts/textures/pack-shop-rooms.mjs).
The [street materials](../scripts/patches/exterior-finishes.mjs) include
the matching doors, glazing and pools of light.

블렌더로 제작한 실내 15종을 가로 864, 세로 800픽셀인 이미지 한 장에 담았습니다.
업종에 맞춰 유리창 너머의 가게가 달라집니다. 실내 배치와 가구, 문 위치, 영업시간,
보도에 비치는 빛은 추정입니다. 사진을 텍스처로 사용하지 않았습니다.
위 제작 스크립트에는 실내를 그려 한 장으로 묶는 방법과 외벽 재질이 들어 있습니다.

The [glass reflection builder](../scripts/textures/build-glass-street.mjs) uses game tiles
`c_2_-2` and `c_2_-1` in Jongno to draw `glass_rough.webp`. Its three channels encode daylight,
roughness and night light. The reflected windows and lighting are estimates.

종로의 두 구역에 배치된 건물로 유리 반사 이미지를 만들었습니다.
주간 밝기, 표면 거칠기, 야간 밝기를 각각 한 채널에 담았고 창 위치와 조명은 추정입니다.

The [Gangnam reflection builder](../scripts/textures/build-gangnam-reflections.mjs) projects
the local game models and their base colors onto four street elevations in
`gangnam_frontage.webp`. The station glass uses these for daytime reflections. Setback
and light levels are estimates. Moving vehicles and pedestrians are omitted.

강남역 주변 게임 모델의 외관을 도로 네 방향에서 투영해 주간 유리 반사에 사용합니다.
맞은편 건물까지의 거리와 밝기는 추정치입니다. 이동하는 차량과 사람은 반사에 포함하지 않습니다.

The same builder bakes `gangnam_irradiance.webp` over 480 m around the crossing.
Its RGB channels store estimated diffuse daylight at 2, 15 and 45 m above
the intersection. The model samples 32 directions and approximates one
bounce from the projected facades. Run `node scripts/textures/build-gangnam-reflections.mjs`
to regenerate both maps.

같은 스크립트로 강남역 교차로 주변 480 m 구간의 간접광 지도도 만듭니다.
교차로 기준 높이 2, 15, 45 m에서 32방향의 하늘 가림과 건물 외벽에서 한 번
반사되는 빛을 근사한 값입니다.

### Gangnam media poles / 강남대로 미디어폴

Run `node scripts/gwanghwamun/media-poles.mjs` after rebuilding the Gangnam
street metadata. The 18 existing placements are estimates. The three LED
faces and lower kiosk follow the [district description](https://www.gangnam.go.kr/board/B_000031/1072536/view.do?mid=ID01_0313)
and [installation photos](https://www.veaminteractive.com/portfolio-collections/works/202205-g-light).
The model, artwork and map rendering are original. No photographs or ads are bundled.

강남대로 메타데이터를 다시 만든 뒤 위 스크립트를 실행합니다. 기존 18곳의 추정 위치를 유지했습니다.
강남구 설명과 제작사 사진을 참고해 세 면의 LED 화면과 하단 키오스크를 만들었습니다.
치수는 추정이며, 사진과 광고 원본은 포함하지 않습니다. 지도는 게임 도로와 역 좌표로 그립니다.

### Wet pavement / 젖은 노면

The road shader reuses the four Gangnam elevations above, the standard material's sky radiance
and the nearest displayed shop bays. The film and rain rings are estimates. They do not
mirror moving objects. Regenerate with `node scripts/patches/wet-pavement.mjs --write`.
When changing `rain-rings.mjs`, also regenerate the Han River shader below.

강남역 인근 도로는 위의 건물 외관 자료를 공유합니다. 다른 지역에서도 하늘빛과
가까운 상가의 점등 정보를 반영합니다. 물의 깊이와 파문은 추정치이며 움직이는
차량이나 보행자는 비치지 않습니다.

### Restaurant tables / 식당 상차림

`scripts/bake-restaurant-plates.mjs` makes the nine original dishes in
`plates-counter.glb`, `plates-grill.glb` and `plates-special.glb` and adds their watermarks.
Each dish uses vertex colors and one mesh.
These are examples for the simulation. Menu items, prices and portions can differ from a real shop's.

식당 상차림 아홉 가지는 게임용으로 직접 만든 예시입니다. 메뉴와 가격, 그릇과 양은 실제 가게와 다를 수 있습니다.

### Reflections on the Han River / 한강의 수면

The river reuses the sky probe from the scene. The bank uses a refracted ray into
procedural sediment. This is a shallow-water approximation without surveyed bed depths.

한강은 장면에 쓰이는 하늘 반사맵을 공유합니다. 물가의 굴절은 수심을 추정하고
절차적으로 생성한 강바닥 무늬를 비춰 표현합니다.

The [city's bridge photographs](https://english.seoul.go.kr/night-view-hangang-bridge/) and
[Banpo Park at night](https://images.squarespace-cdn.com/content/v1/53146b23e4b060dc36b6746a/1569076712420-ZWIDHH5SLFT9EN1438D5/seoul-16-banpo-hangang-park.jpg)
informed the separate reflections of deck lamps and girders. At Some Sevit the
three glazed halls and five footbridges reflect in the inlet. [Dangsan Railway Bridge](https://commons.wikimedia.org/wiki/File:Dangsan_Railway_Bridge_Night_View.jpg)
has blue light along the deck and amber light on its piers.

[Yeouido from Dongjak Bridge](https://commons.wikimedia.org/wiki/File:Yeouido_seen_from_Dongjak_Bridge_at_night_20240115_02.jpg)
and [Ttukseom Hangang Park](https://english.seoul.go.kr/ttukseom-hangang-park-j-bug/)
informed the warmer street lights and cooler office reflections. Distant lamps
follow selected major roads on both banks. The terrain and water share the Seoul
night map. The shader projects light from bridge profiles, road segments and
towers along the reflected view. Lamp heights and spacing, colour, brightness,
spread on ripples, the inlet edge and the shadow of Nodeul Island are estimates.
The photographs stay outside the game. Rebuild with
`node scripts/patches/han-water.mjs --write` after changing river, road, terrain
or landmark data.

[IFC Seoul at night](https://v.daum.net/v/UcCfh4wM0W) shows a golden fan on
the bevels. The view from Dongjak Bridge shows Parc.1's red uprights alongside
bands of office light. The [upper lattice at Jamsil](https://blog.naver.com/ultrabat/223603482911)
sits below the two lit tips. [Namsan](https://kr.trip.com/moments/detail/seoul-234-15174073/)
uses the blue lighting seen in the reference, a single example of its changing
colours. The model also picks out the gold observation floor of the 63 Building
and the roof edges of the LG Twin Towers. Lamp positions, colour and intensity
are estimates. Near and distant models share one mesh of light strips.
Run `node scripts/patches/han-towers.mjs --write` to rebuild it.

서울시의 한강 교량 사진과 반포한강공원 야경을 참고해 가로등과 교량 아래 조명이
물에 비치는 모양을 구분했습니다. 세빛섬 앞 물가에는 유리 건물 세 동과 보행교
다섯 곳의 불빛이 비칩니다. [당산철교 사진](https://commons.wikimedia.org/wiki/File:Dangsan_Railway_Bridge_Night_View.jpg)에서
상판의 푸른 조명과 교각의 호박색 조명을 참고했습니다.

[동작대교에서 본 여의도](https://commons.wikimedia.org/wiki/File:Yeouido_seen_from_Dongjak_Bridge_at_night_20240115_02.jpg)와
[뚝섬한강공원](https://english.seoul.go.kr/ttukseom-hangang-park-j-bug/) 사진을 참고해
가로등은 따뜻한 색으로, 업무시설의 반사광은 차가운 색으로 표현했습니다. 멀리 보이는
가로등은 양쪽 강변의 주요 도로 일부를 따라 배치했습니다. 지형과 수면은 서울 야간
조명 지도를 함께 씁니다. 게임 속 다리와 도로, 건물의 위치와 관찰자의 시선을 기준으로
반사를 계산합니다. 가로등의 높이와 간격, 색과 밝기, 물결에 퍼지는 정도, 물가의 윤곽,
노들섬이 빛을 가리는 범위는 추정값입니다. 사진 자체는 배포하지 않습니다. 강과 도로,
지형, 랜드마크 자료가 바뀌면 `node scripts/patches/han-water.mjs --write`로 다시 생성합니다.

[IFC 야경](https://v.daum.net/v/UcCfh4wM0W)에서 모서리를 따라 위로 벌어지는 금빛 조명과
동작대교 사진에서 파크원의 붉은 기둥 사이로 사무실 불빛이 이어지는 모습을 참고했습니다.
[롯데월드타워 사진](https://blog.naver.com/ultrabat/223603482911)을 참고해 두 갈래로 갈라진
꼭대기 아래에 격자를 넣었습니다. [남산서울타워](https://kr.trip.com/moments/detail/seoul-234-15174073/)의
여러 조명색 중 사진에 보이는 파란색을 적용했습니다. 63빌딩의 금빛 전망층과
LG트윈타워의 옥상 가장자리에도 조명을 넣었습니다. 조명의 위치와 색, 밝기는 추정값입니다.
가까이에서 보는 건물과 멀리서 보는 건물이 조명 메시 하나를 공유합니다.
`node scripts/patches/han-towers.mjs --write`로 다시 생성할 수 있습니다.

### Last light above Samseong / 삼성역의 저녁 하늘

In [the view down Yeongdong-daero](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg),
warm light sits low over the buildings while the upper sky and glass already look blue.
[The sky shader](../scripts/patches/blue-hour.mjs) uses that contrast on clear evenings as
the sun falls below seven degrees. The tint and transition are artistic estimates.
The sky and reflections use the same shader. The photograph is a visual reference only.

[영동대로 사거리 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)에서
지평선에 남은 따뜻한 빛과 푸른 하늘의 대비를 참고했습니다. 맑은 저녁에 해의 고도가
7도 아래로 내려갈수록 하늘과 유리 반사가 함께 바뀝니다. 색과 전환 시점은 연출을 위해
정했습니다. 사진은 참고용이며 게임에는 넣지 않았습니다.

The three Samseong views in project figure 7 are in-game renders. The east lobby
uses a street-level camera at 37.511523, 127.061191. Parnas and the skyline share
a viewpoint at 37.508266, 127.063947 with horizontal bearings of 305.62 and
338.9 degrees. Evening lighting and traffic represent a simulation.

프로젝트 소개 그림 7의 세 화면은 게임에서 촬영했습니다. 동문은 북위 37.511523도,
동경 127.061191도의 보행자 시점입니다. 파르나스와 영동대로 원경은 북위 37.508266도,
동경 127.063947도에서 각각 방위각 305.62도와 338.9도로 바라봤습니다.
야간 조명과 교통은 게임 시뮬레이션입니다.

### Seoul streets and campuses / 서울 도심과 대학가

The models and baked maps below are original KO-OP assets (CC BY-SA 4.0).
The generators under [scripts/blender](../scripts/blender/) record reference material.
Public photos guide proportions and materials. The models use no photo textures from these references.
OSM positions and existing map footprints have the data licenses listed below.
Some buildings fit a smaller game parcel. Lighting is approximate.

아래 모델과 조명 지도는 이 프로젝트에서 제작했습니다(CC BY-SA 4.0).
사진은 형태와 재질을 참고하는 데 사용했습니다. 위치와 부지 자료의 출처는 아래 지도 항목을 참조하세요.
일부 건물은 게임 부지에 맞게 축소했고 조명은 추정했습니다.

| Generator / 제작 스크립트 | Outputs / 결과물 |
|---|---|
| gen_gwanghwamun_gate.py, gen_a51_gwanghwamun_statues.py, gen_hanyang_gates.py | `gwanghwamun-gate.glb`, `gwanghwamun-statues.glb`, `heunginjimun.glb`, `sungnyemun.glb` |
| gen_myeongdong_cathedral.py, gen_ddp.py, [gen_seoul_city_hall.py](../scripts/blender/seoul_city_hall.md) | `ddp.glb`, `myeongdong-cathedral.glb`, `seoul-city-hall.glb` |
| [gen-shop-alley-props.mjs](../scripts/gen-shop-alley-props.mjs) | `wall-ac-unit`, `seoul-convenience-front`, `building-glass-canopy`, `commercial-awning`, `villa-stair-entry`, `hanok-gate`, `apt-gate`, `alley-bags-2`, `-3`, `-2m`, `-3m`, `clothes-bin` and `recycling-bins`, each as `.glb`, `-hi.glb` and `-far.glb`. Generic Korean street fittings drawn from public photos, sizes estimated. 일반, 디테일, 멀리 세 버전이며 치수는 추정입니다. |
| [gen-parked-scooter.mjs](../scripts/gen-parked-scooter.mjs) | `parked-scooter.glb`, `-hi.glb`, `-far.glb`, taken from the delivery scooter drawing in `scripts/lib/fleet-bake/scooter.js`. 거리를 달리는 배달 스쿠터와 같은 그림입니다. |
| [station_seoul.py](../scripts/blender/station_seoul.md), [station_square.py](../scripts/blender/station_square.py) | `seoul-station.glb`, [`seoul-square.glb`](seoul-square.md) |
| [station_severance.py](../scripts/blender/station_severance.py) | `yonsei-severance.glb`. [Curtain wall / 유리 정면](https://commons.wikimedia.org/?curid=39965498) and [entrance / 입구](https://commons.wikimedia.org/?curid=39965492), Wei-Te Wong (2015). [Side view / 측면](https://commons.wikimedia.org/?curid=163397577), Sean Young (2024). [Footprint / 외곽선](https://www.openstreetmap.org/way/443520736). The curve, canopy dimensions, rear and window lights are estimates. 모서리 곡률, 차양 치수, 뒷면과 창빛은 추정입니다. |
| [Seoullo 7017 and the west roof garden / 서울로와 서쪽 옥상정원](seoullo.md) | `seoullo-7017.glb`, `mallidong-plaza.glb`. [Blender source / 제작 파일](../scripts/blender/gen_hero_seoullo7017.py). Two halves of the same elevated walk. 고가 산책로의 동쪽과 서쪽을 나눠 그립니다. |
| [Yoonseul / 윤슬](../scripts/gen-yunseul-manridong.mjs) | `yunseul-manridong.glb`. [Sculpture, plaza and night views / 조형물과 광장 야경](seoullo.md). The mirror highlights are painted. 거울에 반짝이는 빛은 작품에 직접 그렸습니다. |
| [Grand Central / 그랜드센트럴](../scripts/blender/grand_central.md) | `grand-central.glb`. The two towers share a street entrance and a stone base. 두 동과 공용 저층부를 한 모델로 만들었습니다. |
| [Seoul City Tower / 서울시티타워](../scripts/gen-seoul-city-tower.mjs) | `seoul-city-tower.glb`. [Lobby and exterior / 로비와 외벽](https://drawingoffice.co.kr/building/154). Curtain wall over the existing shell. 기존 건물에 입면을 더했습니다. |
| [gen-urban-hive.mjs](../scripts/gen-urban-hive.mjs) | `urban-hive.glb`. [Archium, Youngchae Park / 아르키움, 박영채](https://www.archium.co.kr/portfolio-1/어반하이브), [Seoul Institute / 서울연구원](https://data.si.re.kr/node/56092). The lattice depth, entrances and lights are estimates fitted to the existing map. 타공 깊이와 출입구, 조명은 기존 지도에 맞춘 추정입니다. |
| [Myeongdong Theater / 명동예술극장](../scripts/blender/myeongdong_theater.py) `myeongdong-theater.glb` | [References / 위치와 외관 자료](../scripts/blender/myeongdong_theater.md). Curved entrance, ticket windows and illuminated canopy at the head of Myeongdong 8-gil. 명동8길에서 보이는 곡면 현관과 아치형 매표창, 야간 조명을 그렸습니다. |
| [Myeongdong Station / 명동역](../scripts/blender/myeongdong_station.md) `migliore-myeongdong.glb`, `myeongdong-station-cinema.glb` | [Hotel facade](../scripts/gen-myeongdong-station.mjs) and [cinema cladding](../scripts/blender/myeongdong_cinema.py). 기존 건물의 유리 모서리와 가로변 외장, 창의 조명을 표현했다. |
| [gen-myeongdong-arcades.mjs](../scripts/gen-myeongdong-arcades.mjs), [display atlas](../scripts/myeongdong-displays.mjs) | `myeongdong-arcades.glb`. [Myeongdong 8-gil, 2020 / 명동8길](https://commons.wikimedia.org/wiki/File:명동8길_거리_%282020.03%29.jpg), [M-PLAZA / 엠플라자](https://commons.wikimedia.org/wiki/File:Solaria_nishitetsu_hotel_myeongdong_01.jpg) and [night shops / 밤 상가](https://commons.wikimedia.org/wiki/File:Myeong-dong_Night_view_201604.jpg). The planted corner and diagonal screens fit existing street walls using the local Overture footprints. Bays, window displays, light and dimensions are inferred. 녹화벽과 사선 패널은 지도와 사진을 대조해 기존 외벽에 맞췄습니다. 진열창과 출입문 배치, 조명 및 치수는 추정입니다. |
| [Myeongdong 8-gil / 명동8길 노점](../scripts/blender/myeongdong_street.md) | `myeongdong-street.glb`. Original menu boards, steel carts and local lighting share one texture. The location of each cart is illustrative. 메뉴판과 매대, 보도 조명을 한 장에 담았다. 매대별 위치는 추정했다. |
| [Lotte Hotel and department store / 소공동 롯데호텔과 백화점](../scripts/gen-sogong-lotte.mjs) | `sogong-lotte.glb`. [View from Euljiro 1-ga, building outlines and estimates / 을지로입구 사진과 건물 윤곽, 추정치](../contributions/assets/sogong-lotte.json). |
| [Hana Bank headquarters / 하나은행 본점](../scripts/lib/hana-facade.mjs) | `hana-bank-hq.glb`. [Street elevation / 을지로의 창 간격과 건물 모서리](namdaemun-ro.md#euljiro). |
| [Noon Square / 눈스퀘어](../scripts/gen-noon-square.mjs) and [rooftop screen / 옥상 전광판](../scripts/gen-myeongdong-screen.mjs) | `myeongdong-noon-square.glb`, `myeongdong-screen.glb`. [Entrance, garden and frame / 입구, 옥상 정원과 전광판 구조](namdaemun-ro.md#myeongdong). |
| [Young Plaza / 영플라자](../scripts/gen-young-plaza.mjs), [Avenuel / 에비뉴엘](../scripts/gen-avenuel-main.mjs), [Skybridge / 연결다리](../scripts/gen-namdaemun-skybridge.mjs) | [The corner display and the street below / 모서리 전광판과 남대문로7길](namdaemun-ro.md#seven). |
| [Hanjin / 한진빌딩](../scripts/gen-hanjin-main.mjs), [Centerpoint / 센터포인트](../scripts/gen-centerpoint-myeongdong.mjs), [ibis / 이비스](../scripts/gen-ibis-myeongdong.mjs) | [Street photographs and retained storefronts / 거리 사진과 남겨 둔 상점](namdaemun-ro.md#seven). |
| [Aloft Seoul Myeongdong / 알로프트 서울 명동](../scripts/gen-aloft-myeongdong.mjs) | `aloft-myeongdong.glb`. [Night view and alley alignment / 야경과 골목 연결](namdaemun-ro.md#myeongdong). |
| [Bank of Korea head office / 한국은행 본관과 신별관](../scripts/gen-bok-head-office.mjs) | `bok-head-office.glb`. [Site plan and skyline above the museum / 본부 배치와 화폐박물관 위로 보이는 윤곽](namdaemun-ro.md#bank). |
| [Seoul Central Post Office / 서울중앙우체국](../scripts/blender/seoul_post.md) | `seoul-post-tower.glb`. The entrance and forecourt share one model with both towers. 양쪽 날개와 입구, 동상을 하나로 만들었습니다. |
| [Hoehyeon underground shopping centre / 회현지하쇼핑센터](../scripts/blender/hoehyeon.md) | `hoehyeon-entrances.glb`. Two street entrances on the original roof outlines. 기존 지붕 윤곽을 유지한 지상 출입구 두 곳입니다. |
| gen_a56_yongsan_station.py, gen_hero_amorepacific.py | `yongsan-station.glb`, `amorepacific-hq.glb` |
| [station_yeouido.py and site plans / 여의도 배치와 건물](../scripts/blender/station_yeouido.md) | `ifc-parc1.glb`, `parc1.glb` |
| gen_a64_samsung_seocho.py, gen_hero_gfc_tower.py, gen_a55_kyobo_tower.py | `samsung-seocho.glb`, `gfc-tower.glb`, `kyobo-tower.glb` |
| [station_coex.py](../scripts/blender/station_coex.py), [station_jamsil.py](../scripts/blender/station_jamsil.py) | `coex.glb`, `lotte-tower.glb` |
| [station_jamsil_mall.py](../scripts/blender/station_jamsil_mall.py) | `lotte-world-mall.glb`. The [mall](https://www.kpf.com/project/lotte-world-mall) and [rooftop concert hall](https://www.kpf.com/project/lotte-concert-hall) use the existing east wing. Upper heights, entrances and night lighting are estimates. / 기존 동편 건물에 몰 외벽과 옥상 콘서트홀을 입혔습니다. 상부 높이, 출입문 위치와 조명은 추정했습니다. |
| sky_63.py, sky_dogok.py, sky_hyperion.py | `63-building.glb`, `tower-palace.glb`, `hyperion.glb` |
| sky_seongsu.py, sky_wangsimni.py | `seongsu-towers.glb`, `wangsimni-station.glb` |
| sky_sindorim.py | `dcube-city.glb`, `sindorim-techno-mart.glb` |
| gen_a62_jongno_tower.py, [gen_a59_shinsegae_main.py](../scripts/blender/shinsegae_main.md) | `jongno-tower.glb`, `shinsegae-main.glb` |
| gen_a78_yonsei_underwood.py, campus_historic.py | `uni-ewha-gate.glb`, `uni-khu-gate.glb`, `uni-korea-gate.glb`, `uni-yonsei-gate.glb`, `yonsei-underwood.glb` |
| [campus_zones.py](../scripts/blender/campus_zones.md) | `knsu-landmarks.glb`, `seoultech-landmarks.glb`, `uos-landmarks.glb` |
| campus_entries.py, [gate references and approach markers / 정문과 진입 표지](../scripts/blender/campus_entries_sites.json) | `campus-entry-chongshin.glb`, `campus-entry-chung-ang.glb`, `campus-entry-gangseo.glb`, `campus-entry-hansung.glb`, `campus-entry-hanyang-womens.glb`, `campus-entry-hanyang.glb`, `campus-entry-hufs.glb`, `campus-entry-kookmin.glb`, `campus-entry-kwangwoon.glb`, `campus-entry-sejong.glb`, `campus-entry-seoul-womens.glb`, `campus-entry-snue.glb`, `campus-entry-sogang.glb`, `campus-entry-sookmyung.glb`, `campus-entry-soongeui.glb`, `campus-entry-soongsil.glb`, `campus-entry-sungkonghoe.glb`, `campus-entry-sungkyunkwan.glb` |
| [campus_city.py, footprint IDs and facade estimates / 건물 외곽선과 외벽 추정](../scripts/blender/campus_city_sources.md) | `campus-city-baewha.glb`, `campus-city-catholic.glb`, `campus-city-chongshin.glb`, `campus-city-chungang.glb`, `campus-city-dongduk.glb`, `campus-city-dongguk.glb`, `campus-city-dongyang.glb`, `campus-city-hanshin.glb`, `campus-city-hansung.glb`, `campus-city-hanyang.glb`, `campus-city-hongik.glb`, `campus-city-hufs.glb`, `campus-city-hywu.glb`, `campus-city-induk.glb`, `campus-city-kaist.glb`, `campus-city-karts.glb`, `campus-city-knou.glb`, `campus-city-konkuk.glb`, `campus-city-kookmin.glb`, `campus-city-kopo.glb`, `campus-city-kwangwoon.glb`, `campus-city-kyonggi.glb`, `campus-city-mjc.glb`, `campus-city-mtu.glb`, `campus-city-myongji.glb`, `campus-city-sahmyook.glb`, `campus-city-sangmyung.glb`, `campus-city-sejong.glb`, `campus-city-seoil.glb`, `campus-city-shu.glb`, `campus-city-shyu.glb`, `campus-city-skku.glb`, `campus-city-skuniv.glb`, `campus-city-snu-yeongeon.glb`, `campus-city-snue.glb`, `campus-city-sogang.glb`, `campus-city-sookmyung.glb`, `campus-city-soongsil.glb`, `campus-city-sungshin.glb`, `campus-city-swu.glb` |
| [station_jamsil_west.py](../scripts/blender/station_jamsil_west.py) | `lotte-world-mall-west.glb`. The west wing keeps its original parcel. A [lake view](https://commons.wikimedia.org/wiki/File:Lotte_World_night_view_2.jpg) and [street view](https://en.wikipedia.org/wiki/File:Lotte_World_Mall_Night_View.jpg) guided the folded panels and screen recess. Door positions and lighting are estimates. / 서측 기존 건물에 호수와 길에서 본 접힌 외벽과 안으로 들어간 화면을 표현했습니다. 문 위치와 조명은 추정했습니다. |

[City light map / 서울 야간 조명 지도](../scripts/bake-seoul-night.mjs) builds `seoul-night.webp` from game roads and building clusters. It estimates light spill, not measured illuminance. 도로와 건물 분포로 빛 번짐을 추정한 지도입니다.

The station models depict exteriors. Seoul Square, COEX and the department store use original static light art.
The nearby COEX halls and screen share a condensed site. The 555 m Jamsil model retains its split crown from afar.
Its entrance canopy follows the [architect's plaza view](https://www.kpf.com/project/lotte-world-mall).
The upper lighting depicts one [evening pattern in Songpa](https://commons.wikimedia.org/wiki/File:Night_in_Songpagu.jpg).
Yongsan Station uses sloped collision surfaces under three flights of 18 steps.
The door frames, folded screens and glass reflections are estimates based on a
[plaza photograph](https://commons.wikimedia.org/wiki/File:Yongsan_Station_20230408_006.jpg)
and a [closer view](https://commons.wikimedia.org/wiki/File:20261029_용산역_역사.jpg).

In the [pedestrian plaza](https://www.openstreetmap.org/way/926264165), two estimated houses
give way to planting and [three metal units](https://commons.wikimedia.org/wiki/File:용산역.jpg).
Their precise positions, function and dimensions are uncertain.

역 주변 건물은 외관 모델입니다. 서울스퀘어와 코엑스, 백화점 본관의 야간 그림은 직접 그린 정지 화면입니다.
코엑스의 전시장과 전광판은 부지에 맞춰 합쳤습니다. 잠실 타워는 기존 높이 555m를 유지하고 멀리서도 꼭대기의 갈라진 두 날개가 보이게 했습니다.
입구 차양은 건축사의 광장 사진을, 상부 조명은 송파구에서 촬영한 야경의 마름모 무늬를 참고했습니다.
용산역은 18단씩 세 구간으로 계단을 모델링하고 그 아래에 보행용 경사면을 맞췄습니다.
출입문 틀과 가로 루버, 유리의 반사색은 위의 광장 사진과 근접 사진을 참고해 추정했습니다.
보행광장에서 주거 건물로 분류됐던 두 곳은 사진 속 낮은 녹지와 금속 구조물 세 개로 표현했습니다.
구조물의 정확한 위치와 용도, 치수는 확인되지 않았습니다.

### Courtyards along the western city centre / 서울 도심 서쪽의 뜰과 건물

These exterior models use the existing map origins. Their Blender sources below
include dated views, plans where available, and instructions to regenerate each
model. All ornament and textures were drawn procedurally. Reference photographs
stay outside the game. Night illumination, hidden elevations and most heights
are estimates. The gate openings are traversable. The buildings have closed doors.

기존 지도 좌표에 맞춰 만든 외관입니다. 아래 Blender 소스에 참고한 사진의 시점,
확인한 도면과 모델별 재생성 방법을 기록했습니다. 무늬와 재질은 코드로 그렸으며
참고 사진은 게임에 넣지 않았습니다. 야간 조명과 보이지 않는 면, 대부분의 높이는
추정입니다. 환구단 삼문의 세 통로를 지날 수 있으며 건물 안으로는 들어갈 수 없습니다.

| Blender source and model / 제작 소스와 모델 | References and scope / 근거와 구현 범위 |
| --- | --- |
| [Hwanggungu / 환구단 황궁우](../scripts/blender/walk_hwangudan.py) `palace-hwangudan.glb` | [1989 repair plans / 보수 도면](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331101570000), [hotel side at night / 호텔 쪽 야경](https://www.marriott.com/en-us/hotels/selwi-the-westin-josun-seoul/photos/). Three roof tiers, 17.66 m section, stone drums, three arches and [painted timber](../scripts/blender/painted_timber.py). / 높이 17.66m 단면과 삼층 지붕, 석고, 삼문, 단청. |
| [Anglican Cathedral / 대한성공회 서울주교좌성당](../scripts/blender/walk_anglican.py) `church-anglican.glb` | [2026](https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(1).jpg). Crossing tower, apses, brick arches over granite. / 교차부 탑과 반원 제단, 화강암 위 벽돌 아치. |
| [Bethel Chapel / 정동제일교회 벧엘예배당](../scripts/blender/walk_jeongdong.py) `church-jeongdong.glb` | [2015](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331102560000). Flat belfry and raised entrance. / 평지붕 종탑과 단을 올린 현관. |
| [Yakhyeon Church / 약현성당](../scripts/blender/walk_yak.py) `church-yakhyeon.glb` | [2015](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331102520000). Seven bays and a spire aligned with the mapped tower. / 일곱 칸의 신랑과 지도상 종탑 위치에 맞춘 첨탑. |
| [Sejong Center / 세종문화회관 대극장](../scripts/blender/walk_sejong.py) `sejong-center.glb` | [2025](https://commons.wikimedia.org/wiki/File:Night_view_of_the_Sejong_Center_in_May_2025.jpg). Six front columns, flared capitals and paired eaves. An estimated lobby glow fades across the five steps. / 전면 기둥 여섯 개와 벌어지는 주두, 겹처마를 만들고 로비에서 계단 다섯 단으로 퍼지는 빛을 추정했습니다. |
| [Seoul Museum of History / 서울역사박물관](../scripts/blender/walk_history.py) `seoul-museum-of-history.glb` | [Museum guide / 박물관 안내](https://museum.seoul.go.kr/eng/exhibition/outdoorExhibitArea.jsp). Red steel entrance, vaulted roof lights and tram 381. Two mapped tram points differ by about 11 m. / 붉은 철골 입구, 둥근 채광창, 전차 381호. 두 지도 지점이 약 11m 달라 그 사이에 전차를 놓았습니다. |
| [Seoul Museum of Art / 서울시립미술관 서소문본관](../scripts/blender/walk_sema.py) `sema-seosomun.glb` | [Former courthouse / 옛 대법원](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4411102370000). Stone entrance, fanlights, glass connection. / 석조 현관, 반원창과 유리 연결부. |

[Courtyard tree positions](../data/palaces/courtyard-trees.csv) and the
[extent of the lawn at Hwanggungu](https://www.openstreetmap.org/way/767869619)
come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL, retrieved 2026-12-16. The CSV lists the 52 selected nodes. Four further
trees beside Hwanggungu and six at Yakhyeon were placed from photographs.
The flower beds at Yakhyeon follow the game terrain. All species and height
inputs are estimates. These trees use the shared seasonal tree renderer.
The [standalone IDs](../scripts/palaces/standalone.txt) keep the older batch
generators from replacing custom meshes, silhouettes and collisions.

[마당 나무 위치](../data/palaces/courtyard-trees.csv) 52곳과 황궁우 잔디밭 경계는
OpenStreetMap 기여자 자료(ODbL, 2026년 12월 16일 확인)를 사용했습니다.
황궁우 옆 네 그루와 약현성당 옆 여섯 그루의 위치는 사진에서 추정했습니다.
약현성당 화단은 게임 안의 지형을 따라 배치했습니다. 수종과 높이 입력값은 모두
추정이며 계절에 따라 바뀌는 공용 나무 모델을 사용합니다. 궁궐과 성당 일괄 생성기는
전용 모델 목록에 있는 건물의 형상, 원경과 충돌 영역을 보존합니다.

### West Seoul street fronts / 서울 서부 역 주변의 거리

In Hapjeong, the retail decks and towers use separate heights. The SeAH office
tower stands on its own base east of the shops by the park. Across the road the
two pairs of Mapo Hangang towers leave gaps above the shops. The game estimates
podium heights, rear elevations and lighting. The southern pair is shifted about
6.5 m to fit the mapped deck. Two other office buildings in the northern complex
are omitted pending better footprints. These are exterior models.

합정에서는 공원 쪽 상가와 동쪽 세아타워의 높이를 나눴습니다. 길 건너 마포 한강
푸르지오는 상가 위에 두 동씩 서 있어 동 사이로 하늘이 보입니다. 상가 높이와
건물 뒷면, 조명은 추정했습니다. 남쪽 두 동은 지도의 상가 윤곽에 맞춰 약 6.5 m
옮겼습니다. 북쪽 단지의 오피스텔 두 동은 위치를 확인할 수 없어 생략했습니다.
모두 건물 외관만 구현했습니다.

| Blender model / 블렌더 모델 | Sources and interpretation / 자료와 표현 |
| --- | --- |
| [Mecenatpolis / 메세나폴리스 상가](../scripts/blender/west_mecenat.py) `mecenatpolis-hapjeong.glb` | [GS E&C](https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575). Curving decks on a 17.4 m retail base / 높이 17.4 m로 추정한 상가의 곡선 회랑 |
| [Mecenatpolis homes / 메세나폴리스 주거동](../scripts/blender/west_mecres.py) `hapjeong-mecenat-homes.glb` | [GS E&C](https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575). Towers 101 to 103 with stepped roof shades / 101동부터 103동까지 층을 둔 옥상 차양 |
| [SeAH Tower / 세아타워](../scripts/blender/west_seah.py) `hapjeong-seah-tower.glb` | [GS E&C](https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575). Office tower and its 12 m base / 12 m 기단 위 업무동 |
| [Delight Square / 딜라이트스퀘어](../scripts/blender/west_delight.py) `hapjeong-delight-tower.glb` | [Haeahn](https://www.haeahn.com/en/project/detail.do?prjctSeq=918). Retail windows and entrances on a 14.2 m base / 14.2 m로 추정한 저층부의 쇼윈도와 입구 |
| [Mapo Hangang Prugio I / 마포 한강 푸르지오 1차](../scripts/blender/west_delight.py) `hapjeong-mapohangang.glb` | [Haeahn](https://www.haeahn.com/en/project/detail.do?prjctSeq=918). Two Y-shaped towers above the shops / 상가 위로 갈라지는 두 동의 Y자 평면 |
| [Mapo Hangang Prugio II / 마포 한강 2차 푸르지오](../scripts/blender/west_prugio2.py) `hapjeong-mapohangang-2.glb` | [OpenStreetMap](https://www.openstreetmap.org/way/342411423). Upper towers on a shared 12.6 m deck / 12.6 m 높이의 공용 기단에 올라선 두 동 |
| [L7 Hongdae / L7 홍대](../scripts/blender/west_l7.py) `l7-hongdae.glb` | [Hotel photographs / 숙소 사진](https://l7-hongdae.seoulhotelspage.com/en/). Twelve bays facing Yanghwa-ro and glazed retail frontage / 양화로 쪽 열두 칸과 저층부 유리 외벽 |
| [LG Palace / LG 팰리스](../scripts/blender/west_lg.py) `lg-palace-hongdae.glb` | [Street photograph / 거리 사진](https://commons.wikimedia.org/wiki/File:National_Route_6_in_Mapo,_Seoul_%28Korea%29.jpg). Stone piers and horizontal window bands / 석재 기둥과 수평으로 이어지는 창 |
| [Sinchon main store / 현대백화점 신촌점 본관](../scripts/blender/west_hyundai.py) `sinchon-dept-store.glb` | [Hyundai](https://www.ehyundai.com/newPortal/DP/DP000000_V.do?branchCd=B00127000). Glazed lift enclosure adapted to the mapped corner / 지도 모서리에 맞춘 유리 승강기 외장 |
| [U-PLEX / 유플렉스 신촌점](../scripts/blender/west_uplex.py) `uplex-sinchon.glb` | [Hyundai](https://www.ehyundai.com/newPortal/uplex/DP/DP000000_V.do?branchCd=B00127100). Vertical fins and two display recesses / 세로 날개벽과 두 개의 전시 면 |
| [LS Yongsan Tower / LS용산타워](../scripts/blender/west_ls.py) `ls-yongsan-tower.glb` | [Street photograph / 거리 사진](https://commons.wikimedia.org/wiki/File:용산_국제_빌딩_-_panoramio.jpg). White panels in groups of three and dark strip windows / 세 칸씩 묶인 흰 패널과 짙은 띠창 |
| [Yongsan Prugio Summit / 용산 푸르지오 써밋 업무동](../scripts/blender/west_prugio.py) `yongsan-prugio-summit.glb` | [Prugio Summit](https://www.prugiosummit.com/brand/portfolio-yongsan). Office tower and silver ribs above the shops / 업무동과 상가 위 은빛 세로살 |
| [Yongsan Summit homes / 용산 푸르지오 써밋 주거동](../scripts/blender/west_residence.py) `yongsan-summit-residence.glb` | [Prugio Summit](https://www.prugiosummit.com/brand/portfolio-yongsan). Southwest tower fitted to the mapped height of 147 m / 지도의 높이 147 m에 맞춘 남서쪽 주거동 |

### Street elevations beyond the station plazas / 역 광장 밖의 건물

The models use the existing map origins, building outlines and collision volumes.
The Blender scripts link to the street photographs used to estimate proportions,
materials and lighting. The Gwanghwamun board text and Dongdaemun displays were created for
the game. The Meritz, SFC, Dundun and Goodmorning facades retain the mapped shops,
rooftops and solid building volumes, including the taller west wing at SFC.

기존 건물 좌표와 윤곽, 충돌 범위를 유지했습니다. 블렌더 스크립트에 기록한
거리 사진을 참고해 비례와 재질, 야간 점등을 추정했습니다. 광화문글판의 글과
동대문 진열 그림은 게임용입니다. 메리츠타워와 서울파이낸스센터, 던던, 굿모닝시티는 지도 속
1층 점포와 옥상, 건물 형태를 유지해 서울파이낸스센터 서관이 실제보다 높습니다.

| Model / 모델 | Reference and detail / 참고 자료와 구현 범위 |
| --- | --- |
| [Money Museum / 한국은행 화폐박물관](../scripts/blender/block_bank.py) `bank-of-korea.glb` | [2024 facade / 정면](https://commons.wikimedia.org/wiki/File:Bank_of_Korea_Museum_20240219.jpg). [2023 view / 현관](https://commons.wikimedia.org/wiki/File:韓国銀行貨幣金融博物館_2023.jpg). Steps and curved side ramps follow the game terrain. The inscription is on the low stone tablet. 아치창과 양끝 탑을 유지하고 석재 명판, 생울타리와 계단을 다듬었습니다. [재생성 / Rebuild](../scripts/fit-bank-portico.mjs) with Blender 4.3 and Noto Sans CJK KR Bold. |
| [Doota / 두타몰](../scripts/blender/block_doota.py) `doota-mall.glb` | [East elevation / 동쪽](https://commons.wikimedia.org/wiki/File:Buildings_of_the_Doota_Mall_near_Dongdaemun_Market.jpg). [Entrance / 입구](https://commons.wikimedia.org/wiki/File:Entrance_of_the_Doota_Mall_near_Dongdaemun_Market.jpg). Raking piers, shop windows and a recessed loggia. 경사 기둥과 안으로 물린 회랑을 재구성했습니다. 매장과 점등은 추정입니다. |
| [Dundun Dongdaemun / 던던 동대문](../scripts/blender/block_dundun.py) `dundun-dongdaemun.glb` | [DDP, June 2024 / DDP에서 본 외관](https://commons.wikimedia.org/wiki/File:20240601_144028_Dongdaemun_Design_Plaza,_Seoul_08.jpg). Folded aluminium screen and glass stair towers. 금속 격자와 유리 계단실을 표현했습니다. 전광판의 직물 무늬는 창작입니다. |
| [Goodmorning City / 굿모닝시티](../scripts/blender/block_goodmorning.py) `goodmorning-city.glb` | [Street view, 2023 / 거리 사진](https://biz.chosun.com/real_estate/real_estate_general/2023/02/17/2TOJUCVPWJAQZKBBHPIJJS7VTI/). Stepped elevation, projecting glass and an arched entry. 층층이 물린 벽과 곡면 유리, 아치형 입구를 표현했습니다. 출입구 폭과 북쪽 면은 추정입니다. |
| [Kyobo / 광화문 교보빌딩](../scripts/blender/block_kyobo.py) `kyobo-gwanghwamun.glb` | [Sejong-daero / 세종대로](https://commons.wikimedia.org/wiki/File:Sejong-daero_looking_north.jpg). Ceramic bands and west entrance. 수평 외장 띠와 서쪽 출입구를 표현했습니다. |
| [KT Gwanghwamun West / KT광화문빌딩 West](../scripts/blender/gen_hero_kt_gwanghwamun_west.py) `kt-gwanghwamun-west.glb` | [KT Estate](https://www.ktestate.com/business/office.asp), [view from the square / 광장 쪽 사진](https://www.ktestate.com/resources/img/main/renewal/hero_img05_1920.jpg). Original KO-OP facade and screen artwork (CC-BY-SA-4.0). The landmark loader decodes this Meshopt cover on the existing 69.3 m building in `c_-1_-2.bin`. 리모델링한 서관의 로비와 유리창, 두 전광판의 비례를 사진에서 추정했습니다. 물결과 노을은 직접 그렸으며 기존 점포와 옥상, 보행 경로를 유지했습니다. |
| [Meritz / 메리츠타워](../scripts/blender/block_meritz.py) `meritz-tower.glb` | [Keating Architecture](https://www.keatingarchitecture.com/meritz-securities-tower). Facade overlay with a shaded upper recess. 기존 건물 외장에 상층부의 깊이와 그늘을 표현했습니다. |
| [SFC / 서울파이낸스센터](../scripts/blender/block_sfc.py) `seoul-finance-center.glb` | [SFC](https://www.sfckorea.co.kr/about.do#gallery). Facade overlay with twin canopies. 기존 건물 외장에 두 차양과 기둥을 더했습니다. |

### Seoul towers and transfer stations / 서울 초고층 건물과 환승역

The exterior models below use Blender geometry and the existing game footprints.
Window lighting, entrances and unseen elevations are estimates. No reference photos are embedded.
The city streams the nearby models and retains the distant silhouettes. After terrain edits, run
`node scripts/bake-seoul-tower-heights.mjs --write` to resample the anchors of these and the preceding station assets.
The same command without `--write` checks them.

아래 모델은 기존 게임 부지에 맞춘 Blender 외관입니다. 창문 점등, 현관과 사진에 보이지 않는 면은 추정했습니다.
참고 사진 자체는 넣지 않았습니다. 가까이 가면 상세 모델을 읽고 멀리서는 기존 윤곽을 씁니다.
서울 지형을 수정한 뒤 `node scripts/bake-seoul-tower-heights.mjs --write`로 앞의 역세권 모델을 포함한
광장까지 지반 높이를 갱신합니다. `--write` 없이 실행하면 높이만 대조합니다.

| Model / 모델 | Reference and limits / 자료와 한계 |
|---|---|
| [Trade Tower / 트레이드타워](../scripts/blender/station_coex.md) and [COEX / 코엑스](../scripts/blender/station_coex_court.md) | Building footprints and five sets of lobby doors. Heights of the steps follow game terrain. 건물 외곽과 유리문 다섯 곳을 참고했습니다. 계단은 게임 지형에 맞췄습니다. |
| [Artium / 아티움](../scripts/blender/station_artium.md) and [plaza / 광장](../scripts/blender/station_artium_plaza.md) | Exit 5, screen wrap and stairs. The screen art is original. 5번 출구, 곡면 전광판과 계단을 구현했습니다. 전광판 그림을 직접 만들었습니다. |
| [Hyundai Department Store / 현대백화점 무역센터점](../scripts/blender/station_hyundai.md) and [Samseong crossroads / 삼성역 사거리](../scripts/samseong-station.md) | Estimated glass and stone finishes, awnings and window light. 유리와 석재 마감, 차양과 창 조명을 추정했습니다. |
| [Yeongdong-daero works / 영동대로 공사 구간](../scripts/blender/yeongdong_works.md) and [GBC / 옛 한전 부지](../scripts/blender/station_gbc.md) | July and November 2026 views. The excavation and work lights are estimates. 2026년 7월과 11월에 공개된 장면을 참고했습니다. 굴착과 작업등은 추정입니다. |
| [IPARK Tower / 아이파크타워](../scripts/blender/ipark_tower.md) and [IPARK Samsung / 삼성동 아이파크](../scripts/samseong-ipark.md) | Distinct office and residential sites. Glazing, roof details and lighting are estimates. 사옥과 아파트는 서로 다른 부지입니다. 유리, 옥상 세부와 조명은 추정입니다. |
| [GT Tower East / 강남역 GT타워](../scripts/blender/gt_tower.md) | The curved facade follows an estimated floor plan. 평면과 외벽 곡률을 추정했습니다. |
| [Parnas Tower and hotel / 삼성역 파르나스타워와 호텔](../scripts/blender/station_parnas.md) | Published office height 183 m. Hotel and podium heights are estimates. 업무동 공개 높이 183m, 호텔과 기단 높이는 추정. |
| [Superior Tower / 슈페리어타워](../scripts/blender/station_superior.md) | `samseong-superior.glb`. The arched windows and clock sit on the existing map building across from Millennium Plaza. The lighting and window depth are estimated. 밀레니엄 광장 맞은편 기존 건물에 둥근 창과 시계를 더했다. 조명과 창 깊이는 추정했다. |
| [Seoul Dragon City / 서울드래곤시티](../scripts/blender/gen_seoul_dragon_city.py) `seoul-dragon-city.glb` | [Junglim / 정림건축](https://junglim.com/seoul-dragon-city/), [floor guide / 층별 안내](https://www.seouldragoncity.com/web/kr/floor_guide.asp), [night views / 야경](https://www.seouldragoncity.com/web/kr/aboutus.asp), [site / 부지](https://www.openstreetmap.org/way/454120809). The link spans levels 31 to 34. The 32 m podium and roof heights are estimates. 31층부터 34층까지 두 호텔을 연결합니다. 연회장 지붕 높이 32m와 각 옥상 높이는 추정값입니다. |
| [63 Building / 63빌딩](../scripts/blender/sky_63.md) | Roof 249.6 m, mast 274 m. Gold reflections are approximate. 지붕과 안테나 높이를 구분하고 금빛 반사를 추정했습니다. |
| [Tower Palace G / 타워팰리스 G동](../scripts/blender/sky_dogok.py) | [CTBUH](https://www.skyscrapercenter.com/building/tower-palace-three-tower-g/733). Retains the 264 m game model and symmetric setbacks. 기존 264m와 대칭 단차를 유지해 실물의 비대칭 상부와 차이가 있습니다. |
| [Hyperion / 목동 하이페리온](../scripts/blender/sky_hyperion.py) | [CTBUH](https://www.skyscrapercenter.com/complex/216). Three towers with estimated entry directions. The [department store](https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00142000) to the southeast has seven above-ground levels. Its 35 m roof height is estimated at 5 m per level. 주거동 입구 방향은 추정입니다. 남동쪽 백화점은 공식 층별 안내의 지상 7개 층에 층당 5m를 적용해 높이를 추정했습니다. |
| [Seongsu / 성수](../scripts/blender/sky_seongsu.py) | [ACRO](https://www.acro.co.kr/Posm_main.action?commonMap.CD_BIZ_LND=170263), [Hanwha](https://www.hwenc.co.kr/business/masterpiece/galleria-foret.do). Existing sites differ from OSM. 기존 부지 좌표를 유지해 OSM과 차이가 있습니다. |
| [Wangsimni / 왕십리역](../scripts/blender/sky_wangsimni.md) | Plaza in 2012, arched roof fitted to the game railway. 2012년 광장 사진과 게임 선로 배치를 사용했습니다. |
| [Cheongnyangni / 청량리역](../scripts/blender/station_cheongnyangni.py) `cheongnyangni-station.glb` | [2010](https://commons.wikimedia.org/wiki/File:Cheongnyangni_Station.jpg), [2019](https://commons.wikimedia.org/wiki/File:Korail-Cheongnyangni-station-building-20191023-105204.jpg). Glazed entrance and truss on the existing 50 m map block. The stairs are omitted to keep the path clear. 지도 건물에 유리 입구와 지붕 트러스를 덧댔습니다. 상층 마감은 추정했고 보행로를 막는 계단은 생략했습니다. |
| [Yeongdeungpo Station / 영등포역](../scripts/blender/station_yeongdeungpo.py) `yeongdeungpo-station.glb` | [2025 elevation / 정면](https://commons.wikimedia.org/wiki/File:서울특별시_영등포역.jpg), [2011 entrance / 출입구](https://commons.wikimedia.org/wiki/File:영등포역사.JPG). The blue lettering, window strips and round canopy lamps draw on photos taken 14 years apart. The 38 m roof, rooftop plant reaching 42.9 m, east wing and lighting are estimates. Both passages under the railway deck stay open. 서로 다른 시기의 사진을 참고해 푸른 역명, 띠창과 차양 아래 원형 등을 만들었습니다. 본 지붕 38m와 옥상 설비 상단 42.9m, 동쪽 외관, 점등 방식은 추정했고 선로 아래 통로 두 곳을 남겼습니다. |
| [Times Square / 영등포 타임스퀘어](../scripts/blender/yeongdeungpo_times_square.py) `yeongdeungpo-times-square.glb` | [Site and roof garden / 전경과 옥상 정원](https://www.timessquare.co.kr/web/www/introduce), [night view / 경방 야경](https://www.kyungbang.co.kr/images/bus_retail.jpg), [hotel / 호텔](https://www.marriott.com/en-us/hotels/selcy-courtyard-seoul-times-square/photos/), [2025 glazing / 창호](https://commons.wikimedia.org/wiki/File:경방타임스퀘어_외관_2025.jpg). The original 82-point footprint supports a 27.6 m podium. The existing 7 m hotel entrance block and its stair portal stay in place. Tower A retains the map maximum of 94.8 m. Other heights, the service elevations and lighting are estimates. 외곽선 82점과 호텔 입구의 기존 7m 건물, 계단실을 보존하고 지도의 최고 높이 94.8m를 오피스 A동에 적용했습니다. 원형 유리 입구, 곡면 차양과 은빛 창틀은 사진을 참고했고 저층부 27.6m를 비롯한 나머지 높이와 후면, 야간 불빛은 추정했습니다. |
| [D-Cube City and Techno Mart / 디큐브시티와 신도림테크노마트](../scripts/blender/sky_sindorim.md) | [JERDE](https://www.jerde.com/projects/7375/d-cube-city). Street shops below 4.8 m come from the map. 4.8m 아래 상점과 출입문은 기존 지도에 있습니다. |

After rebuilding the Seoul chunk, run `node scripts/fit-yeongdeungpo.mjs` and
`node tests/yeongdeungpo-times-square.mjs`. The [placement plan](../scripts/blender/times_square_plan.py)
uses the [site map](https://www.timessquare.co.kr/web/www/parking-info) for the
relative positions of the upper buildings. The [lighting atlas](../scripts/blender/times_square_light.py)
and display graphics are original. No photographs are included in the models.

서울 청크를 다시 만들면 `node scripts/fit-yeongdeungpo.mjs`로 건물과 원거리 모델의
저층부 높이를 맞추고 `node tests/yeongdeungpo-times-square.mjs`로 검사합니다.
상부 건물의 상대 위치는 [공식 배치도](https://www.timessquare.co.kr/web/www/parking-info)를
참고했습니다. 점등 무늬와 전시판 그림은 직접 만들었고 사진은 모델에 넣지 않았습니다.

[Railway materials](../public/props-ext/railways.js) use the 33 elevated buildings in
`public/rail/s_*.json`, including separate wings and links. The window bands, stone
panels and pier finishes are estimates based on views of
[Gaebong](https://commons.wikimedia.org/wiki/File:개봉역.jpg),
[Mangu](https://commons.wikimedia.org/wiki/File:Mangu_Station_Out.jpg) and
[Changdong](https://commons.wikimedia.org/wiki/File:Seoul-metro-412-Chang-dong-station-entrance-1-20181126-121212.jpg).
The two passages at [Yeongdeungpo](https://commons.wikimedia.org/wiki/File:Ydpsta04.jpg)
have beams and paired strip lights modeled in Blender. Their layout is estimated.
Window lights follow game time and do not measure occupancy.

선상역사 재질은 별동과 연결 통로를 포함한 건물 33개에 적용됩니다.
개봉역, 망우역, 창동역 사진을 참고해 창과 석재 띠, 기둥 마감을 추정했습니다.
영등포역 두 통로의 보와 두 줄 조명도 배치를 추정해 블렌더로 만들었습니다.
창의 불빛은 게임 속 시간대에 따라 달라지며 실제 재실 인원을 나타내지 않습니다.

`scripts/gwanghwamun/gen_streets.py` generates four plaza models under `public/models/heroes/`.

`seoul-station-street.glb`, `ddp-street.glb`, `coex-street.glb`, `lotte-mall-street.glb`

The plazas at Seoul Station, DDP, COEX and Lotte World Mall share `tex/plaza-granite.png`
from `scripts/gwanghwamun/plaza_kit.py`. The estimated slab width is 60 cm. After the terrain
or compressed plaza models change, run `node scripts/gwanghwamun/fit-plaza-paving.mjs --write`
before watermarking. The bake keeps the street outlines and follows the terrain triangles.

서울역, 동대문디자인플라자, 코엑스, 롯데월드몰 광장은 직접 만든 화강석 무늬를 공유합니다.
`scripts/gwanghwamun/gen_streets.py`에서 광장 모델 네 개를 생성합니다.
판석 한 변은 60cm로 가정했습니다. 지형이나 압축된 광장 모델이 바뀌면 워터마크를 넣기 전에
`node scripts/gwanghwamun/fit-plaza-paving.mjs --write`로 기존 광장 경계를 유지하면서 바닥을 지형에 맞춥니다.

## Map and world data

| Data | Source | License |
|---|---|---|
| Buildings, roads, places, land use, rail, street furniture | OpenStreetMap contributors, Overture Maps Foundation | ODbL-1.0 (Overture non-OSM parts CDLA-Permissive-2.0) |
| Reefs, shoals and small rocks around the coast (`public/data/sea-rocks.bin`, `scripts/bake-sea-rocks.py`) | OpenStreetMap contributors, through the Overture Maps base theme 2026-12-16.0. Outlines simplified to about 3 m. Rock shapes and heights above water are estimated | ODbL-1.0 |
| Building footprints and floors | MOLIT V-World GIS building data, Building HUB | KOGL Type 1 |
| Regional building footprints outside Seoul (`public/korea/m_*.bin` patch: polygons for rectangles, chunks past the old 440 cap) | Overture Maps Foundation buildings release 2026-11-18.0 (sources: OpenStreetMap contributors; East Asia building footprints by Shi et al., doi:10.5281/zenodo.8174931) | ODbL-1.0 (the Zenodo source is CC BY 4.0) |
| Road names, regional centre lines and footprints | Ministry of the Interior and Safety [road name address map](https://business.juso.go.kr/jst/jstAddressCuration), TL_SPRD_MANAGE and TL_SPRD_RW | KOGL Type 1 |
| Regional motorway and ramp network, `public/korea/r_*.bin` | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Geofabrik](https://download.geofabrik.de/asia/south-korea.html), [rebuild and other layers / 재현과 보완 자료](NGII-HDMAP-GUIDE.md#regional-road-build) | ODbL-1.0 |
| Regional mid-block crossing positions, `public/korea/xw_*.bin` | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Geofabrik South Korea extract 2026-12-19; positions fitted to the regional road network by `scripts/build-korea-crossings.mjs` | ODbL-1.0 |
| Building completion year and structure (era facade palettes, `public/data/bldg-era.bin`) | V-World GIS building integrated data (AL_D010, approval date and structure from the building register), baked by scripts/bake-building-eras.mjs | KOGL Type 1 |
| Elevation | AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1) | public domain and open |
| Land cover | ESA WorldCover 2021 v200 | CC BY 4.0 |
| School and pitch ground (dirt, turf, plants, paved) | Copernicus Sentinel-2 L2A 2024 to 2025, classified by scripts/build-korea-school-grounds.py | Copernicus free and open data licence (contains modified Copernicus Sentinel data) |
| Night sky stars (public/data/stars-bsc5.json) | Yale Bright Star Catalog 5th ed., J2000, V 5.5 and brighter | Public astronomical catalog (NASA ADC, SAO distribution) |
| District boundaries | Statistics Korea SGIS boundaries via vuski/admdongkor | KOGL Type 1, CC BY 4.0 |
| Subway stations and lines | Wikidata, OpenStreetMap | CC0-1.0, ODbL-1.0 |
| Street trees, bus lanes, intersections, safety centres, senior halls, living population | Seoul Open Data Plaza (OA-22904, OA-22396, OA-21072, OA-15052, OA-15439) | KOGL Type 1 |
| Shop names on signs | Small Enterprise and Market Service commercial district data | KOGL Type 1 |
| Statistics for the population, economy and governance simulations | Statistics Korea KOSIS, MOIS resident registration population | KOGL Type 1 |
| Earth coastline in the space scene (`public/space/earth-land.png`, built by `scripts/space/build-earth-mask.py`) | Natural Earth 1:50m land | public domain |
| Planet orbits and sizes in the space scene (`public/space/orbits.js`) | NASA JPL Solar System Dynamics, Keplerian elements for approximate positions of the planets, Table 1 (1800 to 2050), NASA planetary fact sheets. Elliptical orbits with eccentricity and inclination; distances and sizes scaled for play | public domain, public facts |
| Moon position in the space scene | Low precision formulae of the Astronomical Almanac (about 0.3 degrees in longitude) | public facts |
| Satellites around Earth in the space scene | International Space Station: Wikidata Q25271 (apsides, inclination, period). Arirang 3, 3A, 5 and Cheollian 2A, 2B: altitude, inclination, period, local time of ascending node and geostationary longitude as published by KARI and summarized in the ESA eoPortal mission pages. Position along each orbit and the station's orbital plane are estimated (no tracking data), and the game says so on screen | CC0-1.0, public facts |

Real business and institution names appear as written in public data. Trademarks belong to their owners. Sign colors of chain stores are approximate and no logos are drawn. Values the data does not give (heights, colors, shapes, exit positions and the like) are estimates and flagged `est` in the data files where possible.

### Seoul cultural and office buildings / 서울 문화시설과 업무용 건물

The Hangaram museums are original Blender models. The [Seoul Arts Center site plan](https://www.sac.or.kr/site/main/content/spaceGuideMap), [Art Museum](https://www.sac.or.kr/site/main/content/hangaramGallery) and [Design Museum](https://www.sac.or.kr/site/main/content/hangaramDesign) describe the halls. OpenStreetMap footprints [Art Museum](https://www.openstreetmap.org/way/261206138), [Design Museum](https://www.openstreetmap.org/way/261206139) and the [public stair](https://www.openstreetmap.org/way/485799012) set the mapped approach. Building heights are estimated from Seoul's building register records 1023114147 and 1023114149. Which record belongs to each museum is an estimate. The glass entrances are closed and the stair treads are game geometry fitted to the mapped walk.

한가람미술관과 한가람디자인미술관은 직접 만든 블렌더 모델입니다. 예술의전당 배치도와 각 미술관 안내를 참고했고, 오픈스트리트맵 건물 외곽과 계단 중심선을 보행 동선의 기준으로 사용했습니다. 건축물대장 두 건의 높이는 23.3m이며 어느 건물에 해당하는지는 추정입니다. 유리 현관 안으로는 들어갈 수 없고 계단 단의 높이도 추정했습니다.

The separate Opera House uses the [Seoul Arts Center building guide](https://www.sac.or.kr/site/main/welcome/welcome), the [mapped footprint](https://www.openstreetmap.org/relation/8439129) and [plaza photograph](https://commons.wikimedia.org/wiki/File:Seoul_Arts_Center_08.JPG). The Mecenatpolis plaza uses the [JERDE project page](https://www.jerde.com/projects/7849/mecenatpolis) and [GS E&C project page](https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575). Office facades, rooftop lighting, plaza heights and decorative details remain estimates where the sources do not specify them.

오페라하우스는 예술의전당 안내 자료와 오픈스트리트맵 건물 외곽, 공개 광장 사진을 바탕으로 음악당과 따로 만들었습니다. 메세나폴리스 광장은 JERDE와 GS건설 공개 자료를 참고했습니다. 자료에 없는 외벽 세부, 옥상 조명과 광장 높이는 추정입니다.
