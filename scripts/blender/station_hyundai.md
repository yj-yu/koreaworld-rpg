# Hyundai Department Store, Trade Center / 현대백화점 무역센터점

## 삼성역에서 바라본 건물

영동대로에서 파르나스 호텔 뒤로 보이는 테헤란로 517의 백화점이다.
현대백화점의 안내 지도와 현대면세점의 지점 주소를 대조했다.
면세점은 이 건물의 8층과 9층을 쓴다. 사진 속 길 건너 아치형 건물,
호텔의 가느다란 세로 화면과 파르나스몰은 이번 모델에 포함하지 않았다.

공식 야간 사진에서 모서리를 두 면으로 감싼 화면과 정면의 작은 화면,
그 위의 긴 띠창과 흰색 THE HYUNDAI 글자를 확인했다. 하단의 둥근
유리벽, 청록색 가로 조명, 출입부의 짙은 금속 테두리도 참고했다.
두 화면의 천이 접히는 듯한 무늬는 직접 그린 추상화다. 사진과 광고는
사용하지 않는다. 진열대와 통로 조명, 창의 간격, 차양의 돌출 폭,
후면 마감과 화면의 치수는 사진과 게임 지형을 바탕으로 추정했다.

게임의 `c_14_12.bin` 50번 건물은 모서리와 출입부를 포함한 꼭짓점이
39개다. 그 외곽선을 감싸는 최소 면적 사각형의 중심은 북위 37.508614도,
동경 127.059775도다. 영문 안내 지도의 핀과 약 0.54m 차이가 난다.
63.2m는 게임 건물에 쓰이는 높이다. 새 측량값으로 해석하지 않는다.
옥상과 상가 간판, 보행로, 승하차장과 주차 진입로는 기존 데이터가
담당한다. 주차 안내에 따로 나오는 삼성동 퍼스트 주차타워를 이 건물의
입구로 표시하지 않는다. 이 외벽에는 새 충돌체와 실내 진입점이 없다.

## Observations and placement

The retailer and the duty-free operator identify the same building at
517 Teheran-ro. The duty-free floors are 8 and 9. From Yeongdong-daero the
store is behind the hotel. Its corner display, the inset display and the
single row of white letters belong to the store. The arched building
across the road and the hotel's vertical screen are separate.

The night photographs also show a thin upper window, blue-green light
strips, rounded glazing and a dark metal frame at the entrance. The two
screen images are original procedural drawings of folded fabric. Window
spacing, shop displays, lobby lights, screen and canopy dimensions and the
rear finish are estimates. No photography or advertising is embedded.

The 39 corners of map building 50 in `c_14_12.bin` define the footprint.
The centre of its minimum-area rectangle is 37.508614 N, 127.059775 E,
about 0.54 m from the pin on the English store page. The model keeps the
map height of 63.2 m as an estimate. The eave ends just below the existing
roof. Existing signs, shops, parking, paths, roof collision and the Parnas
drop-off stay in place. The separate parking tower has its own address.
The exterior adds no new doors for gameplay or collision volumes.

The original distant block uses the mean of the vertices. The two curved
returns put this point about 14 m from the rectangle centre. Keeping this
proxy preserves the current skyline transition. The displays and facade
lighting are visible at the detail distance only. The two embedded 512 px
maps share UVs. The larger display uses a common daylight shading normal
so the artwork remains continuous in sunlight. The night map follows the
game's time of day. Both images are static.

## Sources / 참고 자료

- [현대백화점 무역센터점 / Department store](https://www.ehyundai.com/newPortal/DP/DP000000_V.do?branchCd=B00122000)
- [영문 주소와 지도 / Address and map pin](https://www.ehyundai.com/DP/lang/en/DEP000001.do?branchCd=B00122000), [주변 약도 / Vicinity](https://www.ehyundai.com/images/webhome2/en/branch/map_B00122000.png)
- [교통과 주차 / Access and parking](https://www.ehyundai.com/newPortal/DP/WC/WC000000_V.do?branchCd=B00122000), [층별 안내 / Floor guide](https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00122000)
- [현대면세점 무역센터점 / Duty-free floors](https://www.hddfs.com/store/kr/dm/stIntro/branchIntd.do?branchCd=01)
- [현대면세점 지점 사진 / Night elevation](https://cdn.hddfs.com/front/images/ST/KO/main/branch_tc.jpg), [정면과 모서리 / Front and return](https://cdn.hddfs.com/front/images/ST/common/aboutus_tc.jpg)
- kallerna, Wikimedia Commons, Teheran-ro and Yeongdong-daero, [4](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_4.jpg), [5](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_5.jpg), [6](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_6.jpg), [7](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg), [8](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_8.jpg)

## Build / 제작

저장소 루트에서 Blender 4.3과 Node.js 22, 프로젝트 의존성을 사용한다.
모형 생성기는 Blender의 NumPy와 기존 `sky_hyperion.py`를 사용한다.
배치 명령은 외벽 메타데이터와 지반 높이, 영문 이름을 기록한다.
기존 지도 외곽선이 바뀌면 먼저 새 모서리와 출입부를 대조한다.

Run from the repository root with Blender 4.3, Node.js 22 and the project
dependencies. Blender supplies NumPy. The generator shares the geometry
helpers in `sky_hyperion.py`. The fit script records the metadata, terrain
elevation and English name. Review the corners and entrance if the map
footprint changes.

```sh
asset=public/models/heroes/samseong-hyundai.glb
blender -b --factory-startup --disable-autoexec -t 1 --python-exit-code 1 -P scripts/blender/station_hyundai.py
node scripts/compress-heroes.mjs "$asset"
node scripts/watermark-assets.mjs --file "$asset" --id models/heroes/samseong-hyundai.glb
node scripts/fit-samseong-hyundai.mjs
node scripts/fit-samseong-hyundai.mjs --check
node scripts/watermark-assets.mjs --file "$asset" --id models/heroes/samseong-hyundai.glb --check
node tests/samseong-hyundai.mjs
```
