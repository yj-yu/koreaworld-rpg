# 울산시립미술관 남쪽 외부 진입로 / Ulsan Art Museum south approach

## 확인한 형상과 제작 범위

기존 r7의 `ulsan-art-museum` 한 곳에 적용한다. 위치는 35.5578°N, 129.3207°E다. 기존 동헌 쪽 흰 벽, 남북 부속동, 옥상과 태양광 패널, 부지 윤곽, 모델 안에서 도는 4° 각도를 유지한다. 공용 도로와 고도 타일은 수정하지 않는다. 처음에는 게임 지형이 낮은 쪽 계단의 밑단을 약 1.9m 덮었다. 정문 앞 화단 두 줄과 계단 앞 안내판이 길을 가로막았고, 현관 앞에서 걸을 수 있는 발판도 없었다.

- [한국관광공사 사진을 담은 기존 참고 페이지](https://www.koreatriptips.com/de/cultural-facilities/3526340.html)
- [남쪽 보도 시점](https://tong.visitkorea.or.kr/cms/resource/00/3084300_image2_1.jpg)에서 검은 석재 받침, 입체 한글명과 영문 `ULSAN ART MUSEUM`, 매립등 다섯 개, 점형 경고 블록, 흰 처마와 난간, 청색 유리의 위계를 확인했다.
- [안내판 앞 시점](https://tong.visitkorea.or.kr/cms/resource/01/3084301_image2_1.jpg)에서 진입 계단과 안내판의 좌우 관계, 갈색 두 판의 폭 차이, ‘전시동’, ‘편의동’, ‘종합안내’ 표기와 유리 난간을 확인했다.
- [지도상 위치](https://www.openstreetmap.org/?mlat=35.5578&mlon=129.3207#map=18/35.5578/129.3207)와 기존 r7 배치, 게임의 주변 건물 및 도로 표본을 대조했다. 동헌 쪽 입면과 지붕 배치의 항공 사진 판독은 기존 제작자의 근거를 계승한다.

이미지, 로고와 안내도 원본을 포함하지 않는다. 기존 한글 획 도구, 직접 그린 영문 획, Blender로 만든 입면과 계단, 계산으로 만든 표면 세 장을 쓴다. 하부 마당과 전시동 주변의 정확한 치수, 양쪽 화단 사이의 통로 폭, 문 세 쌍 및 기둥의 세부, 식재와 개별 마감은 추정이다. 특히 야간 조도와 유리에 비치는 실내는 보행 가독성을 위한 연출이다. 현장 야경이나 내부 관람 동작을 재현했다고 보지 않는다.

## 지면 기준과 검증

기존 도로 쪽 보도에서 진입하면 6단의 넓은 아래 계단, 안내판 왼쪽 동선, 10단의 위 계단과 상부 마당을 거쳐 세 쌍의 닫힌 유리문 앞까지 갈 수 있다. 길 찾기와 발판을 위해 계단은 5.7m와 3m 폭, 17cm와 17.5cm 단차를 쓴다. 기존 4° 회전 전 좌표로 아래 계단 끝 `[5.45,45.56]`의 지면을 표본화한다. 모델의 `groundOffset`은 `[2.2586,45.8292,-2.85]`이다. 표본 지면에 2.85m를 더하면 정문 마당 기준고가 된다. 이 값들은 현장 표고 측량치가 아니다.

| 게임 지형 | 기존 모델 중심 지면 | 접근점 기준 마당 | 첫 단 중앙 |
|---|---:|---:|---:|
| 상세 | 15.868m | 17.850m | 지면 위 8cm |
| 대체 | 22.558m | 24.468m | 지면 위 8cm |

`tests/ulsan-art-museum-entrance.mjs`는 같은 창의 10m 격자에서 대체 → 상세 → 대체로 교체하고 실제 키보드 이동, 시민 발 위치, 좌우 난간과 안내판 및 닫힌 문 충돌, 카메라, 표준 및 근거리 삼각형을 검사한다. 동쪽 기존 외벽과 도로 외곽은 약 2.08m, 새 명판과 도로 외곽은 약 3.8m 떨어진다. 이 값은 게임 도로 중심에서 표본 폭의 절반을 뺀 근삿값이다. 기존 수목 제외 원과 부지, 별도 교통망은 바꾸지 않았다.

## Rebuild and scope

The original r7 site and roof remain. A pair of stair flights connects the pavement to three recessed sets of closed doors. The dark plinth, bilingual name, railings, bronze panels and slab profile follow the two linked tourism photos. The stair and door dimensions, planting, light levels and reflected lobby are estimates. Terrain heights come from the game's two grids, not a survey. The model does not add an interior or change the route network.

Use Blender 4.3.2 on PATH and the project's Node dependencies. Build just this existing ID. The last stage updates only its metadata and watermark records. All daytime and night surfaces share one material. The existing 267 m detail range now includes mobile devices.

```sh
node scripts/gen-r7-busan-ulsan-details.mjs ulsan-art-museum
node tests/ulsan-art-museum-entrance.mjs
```

| Geometry | Previous | Revised |
|---|---:|---:|
| Standard triangles | 2,163 | 3,518 |
| Close triangles | 3,769 | 8,813 |
| Draw calls per range | 1 | 1 |
| GLB bytes | 117,420 | 440,304 |
