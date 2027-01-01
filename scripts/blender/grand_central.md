# 그랜드센트럴, 서울 중구 세종대로 14

[공식 건물 개요](https://www.grandcentral.kr/About/about.asp)에 따르면 그랜드센트럴은 2020년 7월 8일 준공한 지상 28층, 지하 8층, 최고 124.38m의 업무 판매 시설이다. [해안건축의 준공 자료](https://www.haeahn.com/upload/prompte/20210125170300882751.pdf) 2쪽은 같은 주소의 사업을 SG타워로 기록한다. 숭례문을 떠올리게 하는 두 동의 배치와 짙은 격자, 도로 쪽 공개공지가 설계의 핵심이다.

[공식 사진](https://www.grandcentral.kr/About/galleryList.asp)과 [층별 구성](https://www.grandcentral.kr/About/concept.asp)을 참고해 격자 안쪽 창, 한쪽 모서리를 감싸는 짙은 금속 틀, 중앙 유리벽, 회의실 돌출 창과 양쪽 입구 차양을 만들었다. 창 안쪽의 조명, 실내 진열과 유리 반사, 화강석 줄눈과 매입등은 게임용으로 직접 그렸다. 사진이나 도면의 픽셀, 상표 도안, 야외 조각은 넣지 않았다.

세종대로 쪽과 동쪽의 게임 지면 높이는 약 11m 차이가 난다. 기존 지형 위에 두 동의 옥상을 같은 높이로 맞추고 낮은 쪽 로비와 서쪽 보행면을 지형에 맞췄다. 아래층의 기존 점포 간판과 SG타워 명판은 게임에서 계속 배치한다. 가판대 자리와 중앙 상점 진입부, 창 규격, 저층부 높이와 포장 배치는 추정이다. 현재 점포의 실제 임대 목록을 뜻하지 않는다.

## Grand Central, Sejong-daero 14

The [architect's project record](https://www.haeahn.com/ko/project/detail.do?prjctSeq=2760) and December 2020 completion report identify SG Tower. The owner's site uses Grand Central. [OpenStreetMap way 770858370](https://www.openstreetmap.org/way/770858370) locates the same mass in Namdaemun-ro 5-ga. Its outline and the [published typical floor plan and street view](https://opistower.com/2025/bView/?dan_seq=16707) inform the rotation and size of the two wings. OpenStreetMap contributors, ODbL. The building opens towards Sejong-daero and Toegye-ro.

The owner's gallery photos 17, 18, 20 and 23 show the reflective low frontage, the projecting room and the two portal canopies. Photos 21 and 22 show the contrast between cool office lights and warmer podium lighting. The model uses twelve full recessed bays and two edge returns on each end, an elongated meeting floor and a screened crown. Plain lettering appears only on the two entry canopies. Window occupancy, bay spacing, interior scenes, paving, canopy depth and lighting are estimates. The [retail guide](https://www.grandcentral.kr/Retail/retail_list_b1.asp) supports the lower lobby and retail uses. No basement or new playable interior is added.

## Fit and verification

The older game footprints still occupied both the tower site and its open space. The survey stores the previous records in chunk decimetres and each replacement ring in world metres. Each grade profile starts at a ring vertex and stops before the next one. It samples the unchanged terrain at equal intervals in centimetres. The model is already rotated in world axes. Its local zero is 40.2 m and the live terrain offset is applied once.

| Chunk | Index | Use |
| --- | --- | --- |
| -1,1 | 196 and 253 | West and east wings |
| -1,1 | 249 | Recessed central link, open approaches on both sides |
| -1,1 | 173 | Western glazed entrance |
| -1,1 | 185 | Existing vendor access on Sejong-daero |
| -1,1 | Other entries in the 44-row survey | Retired footprints within the former block |
| -1,2 | 78 | Retired footprint crossing the southeast corner |

The fitter retains building indices, byte counts, road inputs and phone listings. The chunk shells supply collision and roof support. The two existing arch instances on retired buildings 264 and 265 are removed. Three fitted HLOD blocks extend the distant skyline. Fourteen fixtures mounted on former walls are removed from the build list and the matching 1 km tile. No change is made to the terrain, street signs, road records or surrounding buildings. Pavement previously cut off by the old walls can extend into the freed space.

Run the following from the repository root with Blender 4.3, Pillow, DejaVu Sans Bold and the project's gltfpack.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/grand_central.py
node scripts/watermark-assets.mjs --file public/models/heroes/grand-central.glb
node scripts/fit-grand-central.mjs --write
node scripts/fit-grand-central.mjs
node tests/grand-central.mjs
```

The read-only check covers original and fitted chunks, surrounding shop positions, both sign budgets, player approach distances, the sign face clearance after mesh compression, road preservation, collision, roofs, far blocks, ground contact and fixture consistency. The normal sign budget retains 19 shops and the existing SG plaque. The smaller budget retains the same seven shops as before. To remove only this fit, use `node scripts/fit-grand-central.mjs --restore --write`. The GLB and its watermark registry entry are managed separately.
