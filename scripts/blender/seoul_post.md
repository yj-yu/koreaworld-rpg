# 서울중앙우체국 / Seoul Central Post Office

한국은행 사거리에서 명동 쪽을 바라보면 두 날개 사이로 하늘이 보인다.
낮에는 정면 유리 사이로 둥근 회전문이 보이고, 밤에는 창가와 처마 밑 조명이 켜진다.
바로 앞에는 회현지하쇼핑센터의 [유리 출입구](hoehyeon.md)가 있다.

From the Bank of Korea intersection, look east for the wedge of sky between
the two wings. The curved entrance, stone fins and bronze figure are easiest
to see from the forecourt. After dark a few occupied offices light up behind the glass.

## 사진과 지도 / Reading the site

- [정면 / Street elevation](https://namu.wiki/w/서울중앙우체국), [입구 / Entrance](https://commons.wikimedia.org/wiki/File:Korea_Post_Seoul_Post_Tower_Entrance.jpg).
  열린 지붕 격자와 두 날개의 비례, 출입구 글자와 회전문을 참고했다.
  The open crown, splayed wings, revolving door and lettering follow these views.
- [2015](https://blog.naver.com/cognos57/220393691200), [2023](https://blog.naver.com/sanjeok7/223110759550), [2025](https://blog.naver.com/bobmedia/223830993607).
  시기별 사진을 비교해 최근 사진처럼 정문을 보고 왼쪽에 동상을 배치했다.
  The figure is to the left as you face the doors, following the most recent view.
- [우편함 / Post box](https://www.openstreetmap.org/node/14426841859) (OpenStreetMap contributors, ODbL).
  유리벽에 묻히지 않도록 수거함의 투입구를 보행 공간 쪽으로 맞췄다.
  The slot faces the open side of the pavement at the mapped position.

사진에서 치수를 실측할 수 없어 층 간격과 창 분할, 조경과 옥상 설비는 추정했다.
조명과 유리, 금속 마감은 절차적으로 그렸고 사진의 픽셀은 배포하지 않는다.
`c_0_1` 건물 326의 외곽선과 지도상 높이 89.8m는 유지한다.
기존 10.2m 하부와 상부 모델을 연결하고 원경에서도 두 동 사이를 비운다.

Storey spacing, panes, planting, office lighting and roof equipment are estimates.
The atlas is generated from scratch. Parcel 326 of `c_0_1` keeps its outline and
mapped 89.8 m height. A 10.2 m base supports the two wings. The distant skyline
also leaves the sky visible between them. The lobby is an exterior model.

## 생성과 검사 / Build and verify

Blender, Pillow, gltfpack. Run from the repository root. The fit step checks the
original ring and updates the matching collision, skyline and architecture hashes.
모델을 만든 뒤 같은 원형과 높이를 쓰는지 확인한다. 충돌과 원경, 건물 해시도 함께 맞춘다.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/seoul_post.py
node scripts/watermark-assets.mjs --file public/models/heroes/seoul-post-tower.glb
node scripts/fit-post-tower.mjs --write
node scripts/fit-post-tower.mjs --check
node tests/seoul-post-tower.mjs
node tests/hoehyeon-entrances.mjs
```
