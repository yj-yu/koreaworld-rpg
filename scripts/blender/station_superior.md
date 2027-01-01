# 삼성역 건너편 슈페리어타워 / Superior Tower across Teheran-ro

[2025년 6월 13일 밀레니엄 플라자에서 남쪽을 본 사진](https://commons.wikimedia.org/wiki/File:20250613_%EC%BD%94%EC%97%91%EC%8A%A4%EB%AA%B0_%EB%B6%80%EA%B7%BC.jpg)에서
왼쪽 곡면 유리 건물은 글라스타워다. 오른쪽의 밝은 석재 건물은
[테헤란로 528 슈페리어타워](https://www.openstreetmap.org/way/705120357)다.
잘린 모서리 위의 둥근 시계, 반원창과 세로틀, 한쪽 모서리를 감싸는
푸른 화면을 기준으로 세 면을 맞췄다. 북쪽에 반원창 세 칸과 일반 창
다섯 칸, 모서리에 한 칸, 동쪽에 반원창 여섯 칸과 일반 창 열한 칸을
배치했다. 가려진 창 수와 시계 크기, 창 깊이, 야간 조명은 추정했다.
시곗바늘은 고정돼 있다. 광고 대신 직접 그린 파란 그림만 쓴다.

지도에는 지상 16층, 높이 71.1m로 기록돼 있다. 게임과 높이는 같지만
건물 윤곽과 위치는 몇 미터 다르다. 기존 건물과 상가의 위치를 일치시키기
위해 게임의 아홉 꼭짓점을 유지했다. 새 외장은 `c_14_12`의 58번 건물에서
기준 높이보다 6.92m 위에서 시작한다. 보행 충돌과 옥상, 상가 간판 아홉 건,
기존 건물명은 그대로 뒀다. 실제 입점 업체와 영업 여부는 확인하지 않았다.

The [southward view on 13 June 2025](https://commons.wikimedia.org/wiki/File:20250613_%EC%BD%94%EC%97%91%EC%8A%A4%EB%AA%B0_%EB%B6%80%EA%B7%BC.jpg)
puts curved Glass Tower on the left and the clock-fronted building on the
right. [OpenStreetMap way 705120357](https://www.openstreetmap.org/way/705120357)
identifies the latter as Superior Tower at 528 Teheran-ro, with 16 storeys
and a height of 71.1 m. The clock is on the clipped corner. Three round
arches face north, one faces the corner and six turn along the east side.
The curved screen carries a single original blue drawing. The clock hands
are fixed. Hidden bays, recesses, depth of trim and evening occupancy are
estimates. No campaign, logo or reference pixels are embedded.

The March 2026 map outline differs from the game by several metres. Both
give the same height. The cladding follows the first three walls of the
existing nine-vertex building 58 in `c_14_12`, starting 6.92 game metres above
its origin. Rear walls, collision, roof, all nine local shop records and
the existing name remain with the original building. Current tenants and
individual shop placements are unverified. A single material reads both
the daytime texture and the night lights from one 256 by 256 atlas.

[© OpenStreetMap contributors / ODbL](https://www.openstreetmap.org/copyright)

## 재생성 / Rebuild

Blender 4.3과 Pillow, 프로젝트 패키지를 설치한 뒤 저장소 루트에서 실행한다.
Run from the repository root with Blender 4.3, Pillow and the project tools.

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_superior.py
node scripts/fit-superior.mjs
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-superior.glb
node scripts/fit-superior.mjs --check
node tests/station-superior.mjs
```
