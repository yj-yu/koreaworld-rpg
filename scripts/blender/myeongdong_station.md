# 명동역에서 명동8길까지 / Myeongdong Station and Myeongdong 8-gil

명동역 2번 출구 너머로 [밀리오레의 둥근 유리 모서리와 수평 금속띠](https://commons.wikimedia.org/wiki/File:Seoul-metro-424-Myeongdong-station-entrance-02-20181124-082650.jpg)가 보인다. 명동8길로 들어서면 [건너편 1층 상가와 옅은 분홍 외벽, 은색 세로 창틀](https://commons.wikimedia.org/wiki/File:Myeongdong_street.jpg)이 보인다. 밀리오레는 기존 명동역 외장 모델을 확장했다. 맞은편 극장 건물은 퇴계로와 명동8길을 향한 두 면과 모따기만 마감했다. 두 건물의 저층 점포와 유리, 상층 창과 차양에 들어오는 빛은 지도와 사진을 바탕으로 추정했다.

[The view from exit 2](https://commons.wikimedia.org/wiki/File:Seoul-metro-424-Myeongdong-station-entrance-02-20181124-082650.jpg) shows the rounded glass corner and horizontal ribbons of Migliore. [The approach from the station](https://commons.wikimedia.org/wiki/File:Myeongdong_street.jpg) shows the opposite row of shops, a pink wrap and pale metal mullions. The hotel uses the existing facade generator. On the cinema block the additional finish follows just the street elevations and their chamfer. All surface artwork is procedural. The model includes no photographs, brand art or extra advertising copy.

## 배치와 근거 / Site evidence

[Overture Maps 2026-11-18.0, OpenStreetMap contributors, ODbL](../../data/gwanghwamun/overture-myeongdong.json)의 명동밀리오레 `1ae9c1e1`은 78m, CGV `b4144b12`는 65m이다. 전자는 게임의 26개 꼭짓점과 일치한다. 후자는 지도 자료의 경계가 게임의 건물보다 남서쪽에 있다. [명동역 씨네라이브러리](https://ko.wikipedia.org/wiki/CGV_명동역_씨네라이브러리)의 퇴계로 123, 10~11층과 좌표 37.56125, 126.985306을 대조하면 두 지도 모두 이 지점을 포함한다. 게임에서 이미 쓰는 22개 꼭짓점과 기존 출입 동선, 상호, 지붕 및 충돌을 유지했다.

The [local Overture extract](../../data/gwanghwamun/overture-myeongdong.json) gives 78 m for Migliore and 65 m for the cinema building. Migliore matches the existing 26 vertices. The cinema footprint in the extract lies southwest of the game footprint, but both contain the [published cinema location](https://ko.wikipedia.org/wiki/CGV_명동역_씨네라이브러리) at 123 Toegye-ro. The game block keeps its 22 corners, collision, roof and local shops. Window divisions, door positions, light levels, warm library bands and the extent of street-facing cladding are estimates. A near overlay finishes each existing mass without adding a second building.

실제 영업 상태, 실내 배치와 층마다 켜진 불은 실측하지 않았다. 현지 사진에 보이는 대형 광고물은 복제하지 않았으며 기존 점포 데이터가 표시하는 간판 공간은 비워 뒀다.
The shop data still drives the signs. Store hours, furnishing and individual lit floors are illustrative.

## 재생성 / Rebuild

저장소 루트에서 Blender, Pillow, Node.js와 프로젝트 gltfpack을 사용한다. 모델 출력 후 프로젝트 에셋 지문 절차로 파일을 등록하고 검증한다.
Run from the project root with Blender, Pillow, Node.js and the project gltfpack installation. Register and verify both watermarked assets after export.

```sh
node scripts/gen-myeongdong-station.mjs --migliore
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/myeongdong_cinema.py
node scripts/fit-myeongdong-cinema.mjs
node scripts/fit-myeongdong-cinema.mjs --check
node tests/myeongdong-station.mjs
node tests/myeongdong-cinema.mjs
```
