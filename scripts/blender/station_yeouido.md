# 여의도 IFC 서울과 파크원

기존 히어로 원점 두 개를 그대로 두고 블록 안에서 각 동 위치를 다시 잡았다.
`ifc-parc1`은 IFC 세 동, 콘래드 서울과 IFC몰 남북 출입동을 묶는다.
`parc1`은 파크원 타워 1, NH금융타워, 더현대 서울과 페어몬트 앰배서더 서울을 묶는다.
각 모델은 외부 경관용이다. 출입문, 몰 천창과 옥상은 외관 표현이며 실내와 연결되지 않는다.

## 위치와 높이

외곽 위치는 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의
[대한민국 2026-12-14 추출본](https://download.geofabrik.de/asia/south-korea/south-korea-261214.osm.pbf)
(ODbL)에서 읽었다. 아래 식별자는 OSM way 번호다.
게임 좌표로 바꾼 외곽을 두 히어로 원점에 상대적인 m 단위로 옮겼다.
블록 축은 0.66 rad로 근사했다. `station_yeouido_plan.py`가 제공하는 외곽에서
근거리 외피와 충돌면, 원거리 실루엣을 함께 만든다.

|동|way|표현 높이(m)|설계 근거와 근사|
|---|---:|---:|---|
|One IFC|621752526|185|외곽의 작은 모서리를 합치고 상부 사면을 넓혔다.|
|Two IFC|621752527|176|박공의 경사와 사선 유리 격자는 사진 추정이다.|
|Three IFC|621752528|284|게임의 높이를 유지했다. OSM 표기는 283m다.|
|콘래드 서울|500362301|199|기존 청크 `c_-10_9` 49번을 감싸도록 저층부를 사각형으로 단순화했다.|
|IFC몰 남문, 북문|1465162036, 1465162037|16, 15|지상 출입동 지붕 모양과 높이는 추정이다.|
|파크원 타워 1|874639189|333|게임의 첨단부 포함 높이를 유지했다. OSM 표기는 322m다.|
|NH금융타워|874639190|256|외곽을 따라 붉은 모서리 기둥과 단차 있는 설비동을 배치했다.|
|더현대 서울|874639191|48|8개 층의 외관과 거리 사진에서 추정했다. 천창과 돌출 트러스는 더 높다.|
|페어몬트 앰배서더 서울|874639192|111|돌출부가 있는 저층부를 단순화했다. 객실동과 재료, 간판은 추정이다.|

높이는 각 동의 대표 지면 기준이다. 청크의 지형 고도에서 히어로 원점 고도를 뺀 값을
`HEIGHTS`의 첫 수치로 기록했다. 모델과 충돌의 Y 좌표는 이 차이를 포함한다.
지면 아래로 내린 유리벽은 경사지 틈을 막는다. 좁은 피복, 캐노피와 회전문은 개별 충돌체를 두지 않는다.
기존 파크원 부지 두 덩어리는 보도를 가로질러 실제 건물 위치에 맞출 수 없었다.
`scripts/fit-yeouido.mjs`가 `c_-9_8`의 21번과 22번만 숨긴다.
청크의 건물 순서, 인덱스와 길은 보존한다.

## 형태 참고

- [파크원과 더현대 서울 거리 사진](https://en.wikipedia.org/wiki/File:The_Hyundai_Seoul_Yeoui-dong_1.jpg)에서 쌍기둥, 은색 설비동, 수평 차양과 적색 트러스의 비례를 살폈다. [매장 내부 사진](https://commons.wikimedia.org/wiki/File:The_Hyundai_Seoul_Yeoui-dong_3.jpg)의 따뜻한 조명색을 참고했다.
- [동작대교 야경](https://commons.wikimedia.org/wiki/File:Yeouido_seen_from_Dongjak_Bridge_at_night_20240115_02.jpg)과 [여의도 원경](https://commons.wikimedia.org/wiki/File:Yeouido2025.jpg)에서 타워 높이 차이와 붉은 수직 조명, 옥상 윤곽을 대조했다.
- [당산철교 야경](https://commons.wikimedia.org/wiki/File:Dangsan_Railway_Bridge_Night_View.jpg)과 [같은 쪽에서 본 낮의 타워군](https://commons.wikimedia.org/wiki/File:Yeouido_view_20240528.jpg)에서 IFC 사선 유리면의 따뜻한 격자 조명과 파크원의 차가운 창빛을 비교했다.
- [동작대교에서 본 석양](https://commons.wikimedia.org/wiki/File:Yeouido_sunset_seen_from_Dongjak_Bridge_20230726.jpg)에서 IFC 최상단 헬리패드의 실루엣과 기울어진 지붕을 대조했다.
- [IFC 공식 평면 안내](https://www.ifcseoul.com/ko/BD_04_00.asp)와 [배치도](https://www.ifcseoul.com/img/com/img_floor_plans.jpg)에서 세 타워와 호텔 옥상, 두 출입동의 방향을 확인했다.
- [IFC 서울 건물 개요](https://www.ifcseoul.com/ko/BD_01_00.asp)의 로비 높이와 대리석, 커튼월 사진을 참고했다.
- [IFC 외관](https://en.wikipedia.org/wiki/File:International_Finance_Center_Seoul.jpg), [헬리패드 지지대](https://en.wikipedia.org/wiki/File:Seoul_IFC_-_panoramio.jpg), [IFC몰 유리 입면](https://en.wikipedia.org/wiki/File:TWO_IFC_Tower_Seoul.jpg), [세 타워 사면](https://commons.wikimedia.org/wiki/File:IFC_Seoul_3.jpg)을 참고했다.

사진은 형태 참고용으로만 열람했다. 모델 안에는 사진, 지도 텍스처나 외부 3D 자산이 없다.
Blender에서 유리, 외장재, 야간 발광 세 종류를 각각 한 메시로 합친다. 창의 불빛은 고정 시드로
구운 연출이다. 게임의 기존 `syncGlb`가 밤과 일몰에 발광 세기를 조정한다.
입면의 정확한 창 수, 층별 사용 현황, 기둥 단면과 실제 매장 동선은 재현 범위 밖이다.

## 입면과 야경 / Facades and lighting

한강 쪽에서 보면 유리벽에 조금 떠 있는 창은 멀리서 겹쳐 보이거나 사라질 수 있다.
이 모델은 창과 층 사이 패널을 나란히 잇는다. 같은 재질이 이어지는 방은 한 면으로 그린다.
IFC 윗부분은 가로층을 따라 좁아지는 창과 사선 유리면을 맞췄다.
사선 격자에는 저녁에 호박색 불이 들어온다. 파크원의 붉은 모서리 조명은
강재 자체에 적용하고 유리창이 기둥 뒤로 겹치지 않게 했다.
단차가 있는 설비동에는 층별로 계단참을 표현했다.
더현대 서울과 페어몬트 저층 사이에서는 두 외벽에 닿지 않도록 차양과 돌출부를 줄였다.

창의 점등 구역, 격자의 발광 폭과 밝기, 쇼윈도 너비와 설비동 내부는 사진을 바탕으로 정한 연출이다.
측정한 실내 조명이나 현재 입주 상태를 뜻하지 않는다. 초원거리 단순 형상으로 전환된 뒤에는
이 조명이 보이지 않는다.

The two model origins, building footprints and heights follow the site plan above.
Rooms and spandrels share edges so the view across the river does not depend on resolving
centimetres of depth between overlapping panes. Adjacent rooms with the same material
share one face. The night view from Dangsan shows a warm diagonal pattern on the upper
IFC glazing. The Dongjak sunset shows the sloping crown and raised landing deck.
At IFC the windows taper around the folded upper glass. At Parc.1 the red
lights use the exposed faces of the corner columns. Glazing stops at the steel so office
lights stay out of the columns. Silver stair cores have individual landings.
Recessed fins fit the narrow joint between The Hyundai Seoul and Fairmont.

The distribution of lights, intensity, shop window widths and internal layouts are artistic
estimates based on the facade and night photographs above. They do not represent measured
illumination or live occupancy. Distant fallback silhouettes omit the illuminated windows.

## 재생성 / Rebuild

저장소 루트에서 Blender 4.3.2와 Noto Sans CJK Bold가 설치된 환경을 사용한다.
기본 출력은 `public/models/heroes`이며 `--` 뒤에 별도 출력 디렉터리를 지정할 수 있다.

```sh
blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_yeouido.py
node scripts/fit-yeouido.mjs
node scripts/fit-yeouido.mjs --check
node tests/station-yeouido.mjs
node scripts/watermark-assets.mjs --file public/models/heroes/ifc-parc1.glb --check
node scripts/watermark-assets.mjs --file public/models/heroes/parc1.glb --check
```

내보내기는 두 GLB를 함께 압축하고 개별 워터마크를 넣는다. 통합 시 저장소의 워터마크 레지스트리를 갱신한다. 청크 재생성 후에도 `node scripts/fit-yeouido.mjs`를
실행한다. `--check`는 메타데이터와 청크의 일치 여부만 검사한다.
전용 검사는 내보낸 GLB의 충돌 경계와 보도 간격, 옥상 위치와 원거리 대체 형상,
야간 발광과 모델 크기를 확인한다. 프레임 속도나 광원 품질은 인게임에서 따로 비교한다.


Use Blender 4.3.2, the Noto Sans CJK Bold font and the repository's Node dependencies.
The generator compresses both GLBs and watermarks each before replacing the outputs.
Pass an alternate directory after `--` to preview elsewhere. The watermark registry
is updated separately during integration. Run the placement script after rebuilding
Seoul chunks. Its check mode reads the existing site metadata and original parcels.
