# 어촌 해안 배치 자료 / Fishing shore anchors

## 한국어

해양수산부 공동활용체계의 [지방어항](https://www.data.go.kr/data/15147449/fileData.do)과 [소규모항](https://www.data.go.kr/data/15148635/fileData.do)을 사용합니다. 두 자료 모두 공공데이터포털에 이용허락범위 제한 없음으로 표시됩니다. 지방어항은 국립해양조사원의 2017년과 2020년 조사 자료로 공간정보가 비어 있는 한 곳을 뺍니다. 소규모항은 2022년 12월 31일자 자료입니다. 원본에서 좌표와 시군구만 남깁니다. 소규모항의 위도 열에는 경도, 경도 열에는 위도가 있습니다. 좌표계를 EPSG:5179로 해석한 도형과 두 열의 차이가 10m를 넘으면 변환을 중단합니다.

이 자료는 해안의 위치를 추정하는 데만 사용합니다. 실제 어구의 위치, 현재 영업 여부, 선박의 정박이나 통행을 나타내지 않습니다. 기존 어촌 풍경과 정박선에서 떨어진 후보에 한해 바닷가의 빈 땅을 찾습니다. 원점에서 150m 이내이고 통계청 SGIS 경계와 게임 시군구가 일치해야 합니다. [행정구역 자료](../../docs/REGIONAL-AREAS.md)도 참고하세요. 해변, 산책로, 도로, 건물과 겹치는 후보는 제외합니다. 게임은 실제로 그리는 지형과 계절에 맞춰 놓을 수 있는 소품만 보여 줍니다.

본 데이터는 통계청 통계지리정보서비스([SGIS](https://sgis.kostat.go.kr))에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며([vuski/admdongkor](https://github.com/vuski/admdongkor) 가공), CC BY 4.0으로 배포됩니다.

## English

The Korean Ministry of Oceans and Fisheries publishes [local fishing ports](https://www.data.go.kr/data/15147449/fileData.do) and [small ports](https://www.data.go.kr/data/15148635/fileData.do) with unrestricted reuse on the public data portal. The local ports come from the 2017 and 2020 Korea Hydrographic and Oceanographic Agency surveys. One row has no geometry. The small ports release is dated 31 December 2022. Keep only coordinates and the district, where supplied. The small ports latitude column contains longitude and vice versa. Reject a difference of more than 10 m from the geometry interpreted as EPSG:5179.

The survey locates harbour waters. The shore dressing is an estimate. No current activity, mooring, access or navigability is implied. Beyond existing harbour scenery and moored boats, place at most one site per harbour on clear ground within 150 m. Require the game's district to match the [SGIS polygons](../../docs/REGIONAL-AREAS.md) and any supplied district. Respect the existing beach, promenade, road and building exclusions. The seasonal planner and drawn terrain determine what appears.

District checks use administrative boundaries released by Statistics Korea [SGIS](https://sgis.kostat.go.kr) under KOGL Type 1, modified by [vuski/admdongkor](https://github.com/vuski/admdongkor), distributed under CC BY 4.0.

## 재생성 / Refresh

두 CSV 파일을 내려받아 다음 명령을 실행합니다. 원본을 교체할 때만 Python과 pyproj가 필요합니다.
Download both CSV files for a refresh. Only the import and its Python tests need pyproj. The regular bake reads the checked-in snapshot offline.

```sh
python tests/fishing-shores.py
python scripts/import_fishing_shores.py local.csv small.csv
python scripts/import_fishing_shores.py local.csv small.csv --check
node scripts/bake-country-harbours.mjs
node scripts/bake-country-harbours.mjs --check
node tests/countryside-harbour.mjs
```
