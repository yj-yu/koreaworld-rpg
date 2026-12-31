# 여의도한강공원 50m 격자

[OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [공원 경계](https://www.openstreetmap.org/relation/7550666)와 주변 도형을 게임 좌표로 옮겼다. 변환된 지도 데이터는 ODbL 1.0을 따른다. 경계 안쪽의 시가지 구멍을 제외하고 바깥 70m까지 겹치는 격자를 포함했다. 서울시 안내도와 출구 안내는 [공원 소개](https://hangang.seoul.go.kr/www/contents/669.do?mid=473) 및 [오시는 길](https://hangang.seoul.go.kr/www/contents/671.do?mid=476)을 참고했다.

셀마다 X, Z 인덱스, 10m 간격 높이 36개, 도형, 시설점, 난간, 공원 면적(㎡)을 저장한다. 높이와 셀 안쪽 위치의 단위는 cm다. 도형의 처음 두 값은 분류와 OSM 참조 번호다. 참조 0은 OSM 번호가 없는 자료이며 국토지리정보원 자료와 추정 배치를 포함한다. 참조 번호가 있는 길도 너비나 도색은 추정이 들어간다. 좌표 기준은 게임의 manifest.json과 같다. 표시할 때만 5×5개의 셀을 묶는다. 도형과 시설은 시각화용이다. 지면 높이는 게임의 HDEM과 공유한다. 차량 경로와 지하철 진입 처리, 충돌 및 고가도로 물리는 기존 게임 데이터를 사용한다.

## 거리뷰 표본

- [여의나루역 3번 출구](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.5267199,126.9328776&heading=25)에서 2018년 4월의 지붕과 난간을 확인했다.
- [역 북서 방향](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.5270678,126.932426&heading=325)에서 2018년 3월의 중앙 분리봉과 가로수를 확인했다.
- [마포대교 남단](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.5291,126.9291&heading=55)에서 2014년 11월의 횡단보도를 확인했다.
- [여의동로 남동쪽](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.525,126.935&heading=51)에서 2018년 3월의 가로등과 난간을 확인했다.

검색 좌표는 파노라마 촬영 위치와 다를 수 있다. 개별 수목 위치, 등 간격, 역사 구조물의 치수 및 일부 보도 연결부는 추정했다. 지도에 식재가 표시되지 않은 곳은 빠질 수 있다. 거리뷰 영상은 포함하지 않았다.

## 국내 거리뷰와 조경

[관찰 기록](yeouido-observations.csv)은 네이버 거리뷰 64장면과 카카오맵 로드뷰 20장면을 촬영월별로 정리한 것이다. 미니맵 마커와 주변 지형으로 추정한 69개 격자 주변의 표본이며 인접 칸에 걸칠 수 있다. 촬영월은 화면에 표시된 값으로 2010년 1월부터 2026년 8월까지다. 보도 시설과 벤치, 수영장 차양과 울타리, 마리나 건물과 부잔교는 표본 및 지도에서 추정한 배치다.

Meta and World Resources Institute (WRI) 2026. [Version 2 High Resolution Canopy Height Maps (CHMv2)](https://registry.opendata.aws/dataforgood-fb-forestsv2/). Source imagery for CHM © 2016 Vantor. Accessed 21 December 2026. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

1m 단위로 게임 좌표에 재투영한 수관 높이의 국소 최댓값에서 식재 후보를 추정했다. 1,209개 격자 중심점의 원본 영상 촬영일은 메타데이터 기준 2019년 2월 24일이다. 현재의 개별 나무 위치와 수량은 차이가 있을 수 있다. 기존 오브젝트와 가까운 후보는 렌더링에서 제외할 수 있다.

## 추가 대조 범위

동쪽 원형 숲길과 파크골프장 수변, 63빌딩 앞 주차장, 원효대교, 역 방향 보행로에서 26장면을 추가했다. 같은 격자 주변에 두 서비스의 표본이 있는 곳은 8칸이다. 교량 위와 아래처럼 시점이 달라 같은 대상을 확인했다고 볼 수 없는 경우가 있다. 선택 시 표시된 촬영월만 기록했다. 네이버에서 2009년 항공 장면으로 전환된 경우는 제외했다.

주차면은 OSM 주차 구역 안의 통로를 따라 추정했다. 63빌딩 앞의 흰색 구획과 분리녹지, 주차 차량을 참고했다. 다른 주차장의 구획선과 차량 역시 같은 방식으로 추정한 연출이다. 주차된 차량 707대는 실제 주차 가능 대수가 아니다. 분리대가 다른 주차면을 침범하면 생성하지 않는다. 동측 수변길은 황토색 바닥과 배수 경계를 구분했고, 숲길 표면과 수변 관목을 추가했다.

[지도 촬영선 판독](yeouido-coverage.csv)은 50m 칸 중심 부근에서 지도 화면의 보라색과 파란색을 판독한 탐색 후보이다. 두 서비스에서 원형길을 기준점으로 맞추고 이동한 화면의 중첩부로 보정했다. 약 1.89m/px와 2m/px 축척에서 중심 주변 23×23픽셀을 사용했다. 색상 유사도, 글자, 아이콘, 지도 위치 오차 때문에 오탐과 누락이 가능하다. 이 자료로 영상 존재나 최신 촬영일을 판단할 수 없다.

## 촬영선 후보 477개 대조

[격자별 확인 기록](yeouido-survey.csv)의 후보 번호는 생성 스크립트가 시설 배치에 사용하는 고정 식별자다. 기존 69칸 주변 표본과 별도로 두 서비스에서 후보별로 위치를 선택했다. 네이버에서는 최신 표시를 기준으로 하고 카카오는 열린 화면의 촬영월을 사용했다. 카카오 메모는 비슷한 장면을 묶은 관찰 분류이며 네이버 메모와 파노라마 ID는 일부만 기록했다. 같은 파노라마가 인접한 두 후보에서 열릴 수 있다.

미니맵에서 촬영 마커가 목표 중심에서 가로와 세로 각각 약 12픽셀 이내일 때 칸 안으로 추정했다. 경계 부근은 위치 오차가 있고 한 장면에서 격자 전체가 보이지 않을 수 있다. 카카오는 439칸, 네이버는 427칸이 이 기준에 들었다. 네이버 항공 장면 16개는 지상 판정에서 제외했다. 두 서비스 모두 칸 안으로 추정한 곳은 394칸, 한 곳만 해당하는 곳은 78칸이다. 5칸은 인접 장면만 확인했고 나머지 663칸에는 국내 거리뷰 표본이 없다.

수변 두 곳의 계단석과 마포대교 주변 쉼터, 자전거길 가장자리, 계단 손잡이, 수변 난간, 여의서로 도색을 보완했다. 지도 선형과 지형에 맞춰 주변 칸으로 이어지는 시설도 반영했다. 시설의 길이, 간격과 개수는 추정값이다.

## 국토지리정보원 도엽과 정밀도로지도

공원과 70m 주변 경계에 걸치는 1,209칸을 처리했다. [도엽 목록](yeouido-sheets.json)에는 1:1,000 수치지도 2.0 SHP 33개 압축 파일의 도엽번호와 SHA-256을 기록했다. EPSG 5186에서 경위도로 변환한 뒤 게임 좌표로 투영했다. 제작년도가 개별적으로 확인되지 않은 도엽도 있다. [서울시 경사도](https://data.seoul.go.kr/dataList/OA-22241/F/1/datasetView.do) 중 2023년 기준 1:5,000 표고점은 EPSG 5174에서 변환했다. [국토지리정보원 정밀도로지도](../docs/NGII-HDMAP-GUIDE.md)는 브이월드 WFS에서 받은 [저장소 배포본](../public/data/hd/sources.json) 6개 타일을 썼다. 원본은 국토지리정보원, 브이월드 및 서울특별시에서 제공했다.

* 도엽의 표고점과 등고선을 사용해 10m 지면 격자의 공유 정점 12,497개를 보정했다. 수면은 게임 높이 3.55m를 유지하고 E003 수면 경계로 주변 경사를 조절했다. 기존 고정 시설과 탑승 동선, 경계부는 변경을 줄였고 정점별 최대 보정량은 3m다. 계단 단차와 난간은 렌더링용이며 보행은 삼각 보간한 지형을 따른다.
* 서울 표고점 360개 중 높이와 위치가 가까운 194개를 보조 입력으로 사용했다. 나머지 166개에서 평균 절대 높이 차이는 2.96m에서 2.58m로 줄었다. 이 표본은 근접 조건에서 탈락한 자료이므로 전 구간의 측량 정확도로 해석할 수 없다.
* A001 차도, A003 보도 및 자전거도로, A014 정류장, C022 조명, C039 계단과 스탠드, C043 주차장, C046 출입구, C049 신호기, C053 도로 방호시설, D003 수목, F004 옹벽과 석축을 반영했다. 기존 CHMv2 수목과 도로, 보행 경로 등과 중복되는 일부 후보는 생략했다. 구조물 높이, 계단 단수, 펜스 간격과 색은 추정이다. 넓은 계단이 있는 셀의 여덟 번째 필드는 도형 인덱스별 단 진행 방향이다.
* 정밀도로지도에서 격자에 시작점 또는 중심점이 들어온 차로 5,234선분, 차선 3,921선분, 횡단보도 207도형을 식별했다. 서로 붙은 횡단보도 도형도 따로 집계했다. 횡단보도 방향과 반폭으로 도색과 점자블록을 만들고 차로 및 신호기와 보행 시설을 대조했다. 본편 차선 렌더링과 차량 경로는 기존 시스템을 유지한다. 단독 뷰어는 교량과 지하차도 등 일부 구간을 제외한 차선 및 정지선 3,552선분을 그린다.
* [카카오맵 2026년 3월](https://map.kakao.com/?panoid=1208167825&pan=133.7&zoom=0&map_type=TYPE_MAP&map_attribute=ROADVIEW&urlX=485123.0&urlY=1118691.0)에서 역 앞 유리 지붕과 보행로를, [네이버 2024년 4월](https://map.naver.com/p/?c=15.00,0,0,0,adh&p=2qvsdjLuwLV-8aDimDgiGg,154,10,80,Float)에서 자전거길 분리봉과 파란 안내판을 대조했다. [사진 검색](https://www.google.com/search?q=여의도+한강공원&udm=2)에 표시된 강변 관람석, 잔디, 수변광장 이미지는 시각 참고용이다. 검색 결과에는 중복, 행사 및 다른 장소도 포함됐다.

## 다시 만들기

저장소 루트에서 Python 3.10 이상, Shapely 2.1, Rasterio, NumPy, SciPy와 Node.js를 사용한다. 입력 폴더에 OSM API의 relation/7550666/full.json을 boundary.json으로 저장한다. bake-yeouido-grid.py의 bounds에 적힌 각 범위를 map.json?bbox=로 받아 해당 이름에 .json을 붙여 저장한다. 원본의 변경에 따라 셀 수와 도형이 달라질 수 있다. 먼저 기존 물빛광장 데이터와 여의도 지형, 도로 청크가 있어야 한다.

```sh
node scripts/yeouido-grid-input.mjs input/gridraw.json
python scripts/yeouido-canopy.py input
python scripts/bake-yeouido-grid.py input input/base.js
python scripts/extract-yeouido-ngii.py MAP input/topography.json
python scripts/check-yeouido-seoul.py "서울시 경사도.zip" input/check.json
python scripts/yeouido_ngii.py input/base.js input/topography.json input/check.json input
node tests/yeouido-grid.mjs
node tests/yeouido-paths.mjs
```

정밀 보정 단계에는 pyproj, pyshp도 사용한다. MAP은 수치지형도 ZIP 폴더로 바꾼다. 원래 지형과 도형을 기준으로 한 번만 보정한다. 동일한 입력으로 재현할 때는 b6363656의 public/hanriver/yeouido-grid-data.js를 input/base.js로 복사하고 그 버전의 원본 높이 타일, 배치 파일과 HD 타일을 사용한다. 이 경우 위 명령 중 extract-yeouido-ngii.py부터 실행한다. 도엽 파일이 달라지면 목록을 검토한 후 갱신한다. survey15.csv의 도엽 도형 개수는 잘린 도형당 대표점 한 곳을 기준으로 하며 셀 경계의 높이 표본은 인접 칸에도 집계한다.

## 1m 지형과 도로 도색

f8bc980a에서 생성한 10m 격자를 input/10m.js로, 해당 버전의 public/chunks/bake*.json을 input/chunks로 복사한다. 위 절차의 topography.json과 check.json을 그대로 사용한다. Python 3.10 이상과 NumPy, SciPy, Shapely 2, pyproj, pyshp, rasterio, affine이 필요하다.

```sh
node scripts/yeouido-grid-input.mjs input/gridraw.json
python scripts/check-yeouido-seoul.py "서울시 등고선.zip" input/check2.json
python scripts/yeouido_ngii.py input/10m.js input/topography.json input/check.json input input/check2.json "서울시 경사도.zip"
node scripts/yeouido-props.mjs input/chunks
node tests/yeouido-grid.mjs
node tests/yeouido-paths.mjs
node tests/terrain-mesh-reuse.mjs
```

기존 HDEM 뒤에 YDM1, uint16 칸 수, 칸별 int16 X와 Z 번호와 51×51개의 cm 단위 높이 차분을 기록한다. 정수는 리틀엔디언이며 각 칸의 차분은 하위 바이트 2,601개와 상위 바이트 2,601개 순서다. 각 행 첫 값은 윗행 첫 값 기준이고 첫 표본은 절대 높이다. 나머지는 왼쪽 표본이 기준이다. 1,209칸의 경계를 공유하고 외곽은 기존 지형에 연결한다. 게임의 지형 메시, 높이 조회, 도로 생성과 공원 포장에 같은 표본을 쓴다. 기존 6×6 배열은 이전 버전과 배치 기준 높이 계산용으로 유지한다.

수치지형도 표고점과 등고선을 삼각망으로 보간하고 서울시 자료로 희소 구간을 보완한다. 정밀도로지도는 차도와 횡단부의 평활화 범위를 정하는 데 사용한다. 물가, 고정 시설물, 항로와 접합부에는 게임용 제약이 있다. 1m는 표본 간격이다. 보정에 직접 쓰지 않은 서울시 표고점 166곳에서 평균 절대차 2.575m → 1.504m, 중앙값 2.266m → 1.387m, 최대 11.973m → 5.374m였다. 동일 자료 계열의 등고선이 포함돼 독립 현장 측량 검증과는 차이가 있다. 좌표별 결과는 input/Yeouido-1m.csv에 쓴다.

횡단보도는 N1A_A004 외곽선 안에서 한 방향으로 도색한다. 인접 외곽선이 없는 경우 HD 상자의 단축 각도를 90도 회전해 장축으로 사용한다. 차로선과 정지선은 차도에서 횡단보도를 뺀 면으로 자른다. 38은 황색, 39는 백색, 40은 정지선이다. 차로와 횡단보도에 걸치는 수목과 난간, 경계석은 배치 후보에서 제외한다. 입체교차부는 별도 교량 모델과 겹치지 않게 제외하며 도색 폭과 간격은 근사치다.

## 마포대교

게임과 미리보기가 src/mapo-bridge.js의 단면 생성기를 공유한다. 측점 s는 기존 한강 교량 프로파일의 여의도 기준점(-4152.5,4031.9)부터 마포 방향으로 잰 게임 거리다. src/mapo-survey.js에는 국토지리정보원 1:1,000 도엽 376082428, 376082429, 376082436, 376082437, 376082438, 376082446, 376082447의 N1A_A007과 N1P_C022에서 추린 단면과 조명 위치를 보관한다. 상판은 -75~1275m의 5m 간격 271단면이며 가장자리 폭은 접속도로와 만나는 곳에서 제한했다. 이 범위 밖에서는 기존 도로 폭에 맞춰 보간한다. 가로등 155개 후보 중 진출입로에 걸리는 외곽 2개는 생략하고 난간과 간섭하는 기둥의 횡방향 위치를 조정한다.

[네이버 여의대로 거리뷰 2026-08](https://map.naver.com/p?c=18.00,0,0,0,adh&p=NRGJ3GpvrbhqPt9opBsJgQ,14,10,80,Float)와 [카카오 중앙부 로드뷰 2026-06](https://map.kakao.com/?panoid=1212223886&pan=231.5&zoom=0&map_type=TYPE_MAP&map_attribute=ROADVIEW)로 차로, 방호울타리, 가로등과 보행로 배치를 대조했다. [카카오 하부 2010-01](https://map.kakao.com/?panoid=6848670&pan=230.8&zoom=0&map_type=TYPE_MAP&map_attribute=ROADVIEW)와 [하부 사진](https://structurae.net/fr/ouvrages/pont-mapo)에서 나란한 강재 보와 기둥 구성을 참고했다. 여의도 쪽 차선은 정밀도로지도에서 약 3.25m 간격으로 확인한 단면을 반복 적용했다. 진출입부 도색, 교각 위치, 강재 단면, 난간 곡률과 종단 고도는 근사 모델이다.

N1A_C039 계단은 상판 아래까지 원래 외곽선으로 복원한다. 검증 명령은 node tests/mapo-bridge.mjs, node tests/han-bridges.mjs, node tests/yeouido-grid.mjs다.

### 도로 경사 보정

1m 지형을 만들 때 차도와 보행로의 폭 안에서 주변 표고를 완화한다. 마포대교 남단은 교량의 종단 높이에 맞춰 접속하고 교량 상판은 별도로 검사한다. 재생성 후 node tests/yeouido-slopes.mjs로 상판의 표고점과 접근부의 1m 간격 경사를 확인한다.

2a56c7b0 대비 도로 중심선을 따라 약 1m 간격으로 지형을 표본 추출해 좌우 1m씩 떨어진 지점의 높이 차를 비교했다. 횡경사 10% 초과 표본은 차도 52,723개 중 8,744개에서 2,715개로, 보행로와 자전거길 46,971개 중 9,624개에서 3,976개로 줄었다. 이 값은 지형의 국소 경사이며 고가 상판의 경사나 실측 정확도를 뜻하지 않는다. 표고점 평균 절대 오차는 1.50m에서 1.53m로 늘었다.

### 교차로 및 지형 경계 재보정

80cef8e6을 기준으로 차도, 보행로, 정밀도로 링크가 만나는 곳의 1m 격자를 함께 풀었다. 수치지형도 등고선과 표고점을 기준으로 주변 높이와의 차이를 줄이고, 급경사에 추가 가중치를 적용했다. 물빛광장 바닥과 주차면, 교량 접속부는 높이를 고정했다. 외곽 10m 격자와 만나는 정밀도로 링크 접합부 3곳과 횡단보도 2곳에는 약 30m의 전이 구간을 두었다.

정밀도로 링크의 평면 교점과 횡단보도 중심에서 8개 축을 따라 앞뒤 3m 안의 2m 구간을 비교했다. 1m 지형이 없는 부분은 계산에서 제외했다. 교량 등과 중첩한 32곳을 제외하면 10% 초과 접합부가 769곳 중 51곳에서 0곳으로, 횡단보도는 207곳 중 16곳에서 0곳으로 줄었다. 게임 도로망의 평면 교점은 별도 집계했으며 중첩부를 제외한 736곳 중 30곳이 여전히 10%를 넘었다. 검증 표고점 166곳의 평균 절대 오차는 1.53m에서 1.65m로 증가했다. 경사가 완만해졌다는 결과로 현장 표고의 정확성을 판단할 수 없다.

node tests/yeouido-slopes.mjs는 실제 지형 삼각형으로 도로 중심선과 공유 꼭짓점 주변의 경사를 검사한다. 이 테스트는 도로의 꼭짓점과 교량 플래그를 사용하므로 평면 교점 집계와 표본 수가 다르다.

### 수변 도로 폭과 검증 표고점 재점검

b87405a1과 같은 위치를 비교했다. 1m 지형 생성에는 Numba가 추가로 필요하다. 수치지형도 표고점과 등고선으로 지형의 기준 높이를 정하고 정밀도로지도 링크로 도로 위치를 제한했다. 정밀도로 링크 자체를 높이 관측값으로 사용하지 않았다. 50m 격자 1,209칸에 남쪽 전이부 8칸과 외곽 도로 가장자리 2칸을 더했다. 이 10칸은 주변 지형을 보간했다. 짧은 고가 진입로 두 접점의 6.05m와 11.25m도 인접 지면과 연결 길이로 추정했다.

기존 급경사 접합부 30곳의 최대 경사는 7.53%다. 기존 수면 후보(0m 초과 3.55m 이하)에서 30m 안쪽인 지상 도로와 보행로 12,902개 표본에서 앞뒤와 좌우 1m 지점의 높이 차를 2m로 나눴다. 계단과 물속, 교량 구간 등은 지상 표본에서 제외했다. 종단 최대는 9.85%, 횡단 최대는 8.18%다. 회귀 검사는 node tests/yeouido-slopes.mjs로 실행한다.

도로 폭 검사는 별도로 근거리 청크의 윗면 삼각형 중 첫 꼭짓점이 대상 격자와 수변 30m 안에 있고 투영면적이 0.01㎡ 이상인 면을 집계했다. 중복을 포함한 투영면적 합 58,899.63㎡ 중 경사 10% 이상은 7,085.63㎡에서 0㎡가 됐다. yeouido-shoulders.json은 해당 삼각형과 보행 경사를 함께 제한하고 원래 높이와의 차를 최소화한 479개 격자점 보정값이다. 각 행은 X, Z, 높이 변화량(cm)이다. 도로 선형이나 분할 방식을 바꾸면 이 값을 다시 점검해야 한다.

서울시 검증 표고점 166곳의 평균 절대 오차는 1.652m에서 1.519m로 줄었다. 최대 오차는 5.14m다. 수치지형도 입력점 43곳의 평균 절대차 0.430m는 별도 검증 수치로 해석할 수 없다. 전체 99,723개 지상 표본 중 수변 범위 밖 535개가 여전히 종단 또는 횡단 10%를 넘는다.

### 40388b28 이후 내륙 도로와 표고 보정

이 단계부터는 서울시 표고점 166곳도 지형 보정에 쓴다. 위 절의 166곳 검증 결과는 이전 버전에 해당한다. 수치지형도 등고선으로 만든 삼각망과 교량을 제외한 표고점 43곳을 기준으로 삼고, 정밀도로지도 링크와 횡단보도로 도로 폭과 접속부의 위치를 정했다. 서울시 표고점과의 차이를 주변 지형에 거리에 따라 분산하고, 도로와 관측점에서 떨어진 곳에서는 기존 수치지형도의 높이를 우선했다. 1m 격자의 삼각형 보간 가중치로 2m 구간의 종단과 횡단 경사를 함께 제한했다. 도로 폭에 걸친 삼각형 경사와 교차로 8방향 경사도 검사하고 센티미터로 반올림한 뒤 다시 확인했다.

- 고정 지상 표본 99,723곳에서 10%를 넘던 535곳이 모두 10% 이하가 됐다. 기존 535곳 중 최대는 16.40%에서 9.77%로 줄었다. 전체 표본의 종단 경사 95백분위는 7.42%에서 8.10%로 증가했다. 게임 도로 접합부 736곳, 정밀도로지도 접합부 769곳, 횡단보도 207곳에서 10% 초과는 없다.
- 조사 구역을 벗어나는 두 전이 격자에서 추가로 확인한 148곳도 수정했다. 서쪽 격자 가장자리의 한 지점은 인접 10m DEM의 18.6m에 연결했다. 급경사 표본이 없는지 확인할 때는 node tests/yeouido-slopes.mjs를 실행한다. 테스트는 기존 535개 좌표와 방향을 고정하며, 별도로 실제 도로 청크에서 교량을 제외한 지상 표본을 재생성한다.
- 서울시 표고점 166곳의 평균 절대차는 1.519m에서 0.301m, 최대는 5.140m에서 2.208m로 줄었다. 수치지형도 43곳의 평균 절대차는 0.430m에서 0.290m, 최대는 5.945m에서 2.445m로 줄었다. 두 수치 모두 입력점과의 일치도다. 서울시 34곳을 보정에서 제외한 별도 중간 계산에서는 평균 절대차가 1.480m에서 1.349m, 최대가 3.782m에서 3.382m로 줄었다. 동일 계열의 등고선이 사용됐고 모델 조정 과정에서 비교했으므로 독립 현장 검증에는 해당하지 않는다.
- 근거리 도로 윗면의 10% 이상 투영면적 합은 7,779.16㎡에서 5,732.67㎡로 줄었다. 20% 이상은 1,915.94㎡에서 1,824.88㎡로 줄었다. 이 수치는 교량과 중복되는 면을 포함한다. 수변 30m는 앞 절과 같은 기준으로 10% 이상 0㎡를 유지했다. 지상 경로의 표본 사이와 노면 가장자리, 교량과 경계부에 급경사가 남을 수 있다.

yeouido-inland.npz는 이 버전의 선형과 표고 자료를 대상으로 오프라인에서 계산한 결과다. dx는 40388b28의 1m 지형에 더할 높이 차를 열 방향으로 차분한 값, keys와 patches는 새 전이 격자 22칸의 좌표와 높이, flanks는 기존 전이 격자 2칸의 보정량이다. 높이는 모두 cm다. 1,241칸 중 원래 조사 범위를 넘는 32칸은 인접 자료를 바탕으로 보간했다. 위의 1m 생성 명령은 저장한 보정량을 재적용한다. 입력 지형이나 도로 선형을 바꾸면 이 파일도 다시 보정해야 한다. yeouido-props.mjs는 지형 생성 후 주차면, 주차 차량, 시설물과 두 운동 경로의 높이를 다시 계산한다.

## 서쪽 올림픽대로와 제방 아래 길

`height_-7_3.bin`의 서쪽 두 칸은 조사 범위 밖이다. 10m 지형을 가로지르는 올림픽대로의 남동쪽 차도는 `c_-13_7`의 도로 중심선에 나란히 높이를 이어 붙였다. 제방 아래 두 길은 `c_-13_6`과 `c_-13_7`의 선형, 인접 격자와 만나는 높이를 기준으로 했다. 북쪽의 10m 보간점 네 곳은 두 길이 지나는 추정 높이 7.06m, 5.56m에, 동쪽 두 곳은 이웃한 1m 격자에 맞췄다. 현장 측량값은 추가하지 않았다.

북서쪽 굽이에서도 두 길이 10m 경계의 높이를 번갈아 타면서 급격히 오르내렸다. 두 길의 중심과 폭의 29%, 45% 양쪽을 50cm마다 표본으로 삼아 10m 격자의 육지 44점을 보간했다. 제방 단면의 기존 높이와 양쪽 끝의 높이를 기준으로 종단 경사의 변화와 9.4% 초과 폭을 줄이는 최소제곱 근사다. 9.4%는 보간 목표이며 실제 최대치와 다르다. `extend_paths`는 이 보정값을 cm로 저장한다. 두 경로나 HTM1이 바뀌면 다시 맞춰야 한다.

상류 폭 20.5m 차도 바깥쪽 아래의 제방은 세 점을 더 보간했다. 10m 격자의 (-6270, 3450), (-6260, 3460), (-6250, 3470) 높이는 각각 18.30m, 18.23m, 18.33m로 추정했다. 차도와 아래 자전거길을 따라 약 20cm 간격으로 지면을 표본 추출했다. 차도 가장자리의 종단 경사와 삼각형 경계에서의 경사 변화를 줄이고, 25cm마다 차도와 자전거길을 다시 확인했다. 기존 경로와 1m 격자를 유지했다.

폭 17.4m 진입로에서 상류 굽이로 이어지는 구간은 제방 마루와 비탈 아래쪽이 북서쪽에서 남동쪽으로 이어진다. 10m 격자 12칸의 대각선을 같은 방향으로 잘라 마루를 가로지르는 삼각형이 생기지 않게 했다. 왼쪽 위 꼭짓점은 (-6270, 3450)과 (-6260, 3450)에서 시작해 두 축을 10m씩 늘려 여섯 줄이다. 지면 메시와 충돌면, 워커에 복사한 하단 경로가 같은 대각선을 쓴다.

한강변 도로 보정이 끝난 뒤 1m 격자 생성을 실행한다. `yeouido_inland.py`의 `west_approach`는 기존 전이 칸 (-124, 70)을 다시 맞추고 (-124, 71)을 보간한다. YDM1은 1,242칸이고 원래 조사 범위 밖은 33칸이다. 다른 곳에서 만든 8칸은 그대로 복사한다. `node tests/yeouido-slopes.mjs`로 양쪽 가장자리를 포함해 서쪽 진입로 7개 선, 연결 구간과 상류 굽이 각각 9개 선과 아래쪽 두 길에서 25cm씩 전진할 때 높이가 얼마나 변하는지 확인한다.

## Western Olympic-daero and riverside paths

Run the metre fit after grading the Han roads so the final HTM1 boundary is available. The two western cells are estimates outside the survey. They follow the carriageway in `c_-13_7` and both paths across `c_-13_6` and `c_-13_7`. Four northern posts use an estimated cross slope through the two paths at 7.06 m and 5.56 m. Two eastern posts meet the existing metre grid. No new observations were added. Of 1,242 YDM1 cells, 33 lie outside the original footprint, including eight retained from a separate fit. The bend upstream uses 44 dry posts along both paths. The least squares fit sampled the centre and offsets of 29% and 45% of the full width to either side, every 50 cm. It penalized changes of grade and slopes beyond 9.4%, a target for the fit. The estimates in `extend_paths` need recalibration if the routes or HTM1 change.

Three further dry posts support the outer lane of the 20.5 m bend upstream. The estimated heights at (-6270, 3450), (-6260, 3460) and (-6250, 3470) are 18.30, 18.23 and 18.33 m. Samples about 20 cm apart along the road and cycleway helped limit grades at the road edge and changes of slope across triangle diagonals. Both routes were checked again at 25 cm intervals. The routes and metre grid stay fixed.

The crest and foot of the slope along the 17.4 m approach run northwest to southeast. Split twelve dry 10 m cells in that direction to avoid cutting across the crest. Their northwest corners start at (-6270, 3450) and (-6260, 3450) and step 10 m along both axes for six rows. The terrain mesh, collision sampling and the worker copy for the lower paths use the same diagonals.

Run `node tests/yeouido-slopes.mjs` to check 25 cm steps across seven longitudinal profiles on the western approach, nine on each connecting section and the upstream bend and the paths below them.
