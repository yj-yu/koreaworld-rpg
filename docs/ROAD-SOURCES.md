# 3D 도로의 근거 자료 / Evidence for 3D roads

[한국어](#한국어) | [English](#english)

## 한국어

한강대교 아래의 올림픽대로를 예로 듭니다. 두 도로가 평면에서 교차해도 차가 다리 위에서 하부 도로로 곧바로 갈 수는 없습니다. **차로가 어디로 이어지는지, 각 노면의 높이가 얼마인지, 아래를 지나갈 수 있는지는 각각 확인합니다.**

1. 먼저 [가공된 도로 자료](../data/ngii/README.md)에서 필요한 범위와 양쪽 접속로를 가져옵니다. [수집기 안내](NGII-HDMAP-GUIDE.md)의 WFS 1.1.0은 EPSG:4326에서 남, 서, 북, 동 순서로 조회합니다. GeoJSON 좌표는 경도, 위도, 선택적 Z 순서입니다. 큰 묶음은 파일의 경계 양쪽에서 같은 ID와 형상을 같이 검사합니다.
2. 같은 차로의 시작과 끝은 A1 노드와 A2의 `FromNodeID`, `ToNodeID`로 연결합니다. 교차로 안의 연결 링크와 실제 분기 또는 합류 링크를 따라가세요. 서로 다른 차로의 A1이 같은 `ITSNodeID`를 공유할 수 있습니다. 차선 좌우 연결은 진행 방향을 기준으로 읽고 방향을 뒤집으면 좌우도 바꿉니다.
3. 상판과 하부 도로의 Z를 따로 유지합니다. [국토지리정보원 2025.12 구축 매뉴얼][ng25] 107~108쪽에는 UTM52N 타원체고, UTM-K 정표고, UTM-K 타원체고 세 가지 성과가 있습니다. [타원체고를 사용한 공공측량 사례][height]도 있습니다. EPSG:4326만으로는 수직 기준을 알 수 없습니다. 기준 미확인 시 원래 Z와 단위, 미확인 상태를 보존하고 결측을 0으로 채우지 않습니다. 타원체고에서 정표고로 바꿀 때는 해당 위치와 버전에 맞는 지오이드고를 뺍니다.
4. 교량의 높이, 교량 아래의 제한 높이, 게임의 실제 여유를 분리합니다. 하부 차로의 폭 전체에서 게임 상판 **아랫면**과 차도의 높이 차를 재고, 교각 및 난간과 차체가 겹치는지 확인합니다. [종단면도와 횡단면도](ROAD-DATA.md)로 수치를 보완합니다. 지표면 DEM은 접속부를 맞출 때만 사용하고 상판을 지면에 붙이지 않습니다.
5. 가공본에는 원출처, 취득 기준일과 버전, 이용 조건, 좌표 정밀도, 변환 방식과 누락 범위를 기록합니다. 원본, 인증값, 개인 식별자, 연락처는 저장소에 올리지 않습니다. 도로가 바뀌면 같은 조건으로 양방향 주행과 보행을 재검사합니다.

[API 목록](../data/ngii/road-apis.json)에는 자료별 이용 조건, 매개변수 이름과 결과 필드가 있습니다. [코드 사전](../data/ngii/hd-codes.json)에는 2020년 데이터 모델과 수집본에서 관찰한 예외를 분리했습니다. 아래 검색 명령은 키나 네트워크를 사용하지 않습니다.

```sh
node scripts/road-sources.mjs --layer A2 --field RoadType --code 5 --lang ko
node scripts/road-sources.mjs --source vworld-hdmap --json
node scripts/road-sources.mjs --layer B2 --field Type --code 223
```

[3D 조회기](../scripts/hd-survey.py)의 `--format levels`는 높이가 유효하고 경고가 없는 A2끼리 평면상 교차각 사인 절댓값이 0.75 이상, 선형 보간한 차이가 4 m 이상인 경우를 한 쌍당 한 번 보여 줍니다. 평행 진입로, 완만한 분기, 터널 내부 등은 별도로 확인합니다. 보관본의 WFS 2.0 표기와 현재 수집기의 1.1.0 요청을 구분합니다.

### 8개 레이어를 해석하는 법

아래는 [2023.07 정밀도로지도 구축 매뉴얼][ng23] 9장의 A/B/C 정의입니다. 각 원본의 버전을 먼저 확인하세요. 2025.12의 NT/RS/RM/SF 체계나 코드가 다른 과거 자료는 별도로 해석합니다. 불일치와 모르는 코드는 그대로 보존하고 검토 대상으로 둡니다.

| 원본 | 용도와 주의할 값 | 근거 |
|---|---|---|
| A1 `lt_p_a1node` | `NodeType` 1 평면교차, 2 입체교차, 3~6 터널, 교량, 지하차도, 고가차도 시종점 순, 7 차로 수 변경, 10 회전교차 | 표 9.12 |
| A2 `lt_l_a2link` | `RoadType` 1 일반, 2 터널, 3 교량, 4 지하, 5 고가. `LinkType` 1 교차로 안, 4 버스전용, 5 가변, 6 일반, 13 입체교차로 진입 분기, 14 진출 합류. `RoadRank`는 도로 등급입니다. | 표 9.16~9.18 |
| A3 `lt_c_a3drivewaysection` | `Kind` 1은 주행 구간, 7은 자율주행 금지 구간으로 내부 A1과 A2가 없을 수 있습니다. `RoadType`은 구조물 구분에 씁니다. | 표 9.22~9.23 |
| A4 `lt_c_a4subsidiarysection` | 수집기 이름은 `sidewalks`입니다. `SubType` 3만 보도이며 1 휴게소, 2 졸음쉼터, 4 자전거도로, 9 기타입니다. | 표 9.28 |
| B2 `lt_l_b2surfacelinemark` | `Kind` 501 중앙선, 5011 가변, 502 유턴, 503 차선, 504 버스전용, 505 길가장자리, 506 진로변경제한, 515 주정차금지, 525 유도, 530 정지, 531 안전지대, 535 자전거. 정지선의 좌우 링크가 비어도 정상입니다. | 표 9.44~9.45, 210쪽 |
| B3 `lt_c_b3surfacemark` | `Kind` 5321 일반 횡단보도, 533 고원식, 534 자전거, 544 오르막 경사면. 5371, 5372, 5373, 5374, 5379는 직진, 좌, 우, 좌우, 전방향. 5381~5383은 직진과 좌, 우, 유턴 조합. 5391, 5392는 유턴, 좌회전과 유턴. 5431, 5432는 왼쪽, 오른쪽 합류입니다. `Type`만으로 화살표를 만들면 서로 다른 표식을 중복할 수 있습니다. | 표 9.49~9.50 |
| C1 `lt_p_c1trafficlight` | 점은 등기구 중심입니다. 신호등 높이를 지면에 적용하지 않습니다. `Type` 8 버스, 11 보행, 12~13 자전거. 차량용 `Ref_Lane`은 제어받는 차로의 수입니다. | 227쪽, 표 9.54, 234쪽 |
| C4 `lt_c_c4speedbump` | `Type` 1 실제 턱, 2 도색, 3 기타. 도색에는 높이와 충격을 주지 않습니다. `Ref_Lane`은 영향을 받는 차로 수입니다. | 표 9.67 |

B2의 세 자리 `Type`은 색, 선 수, 패턴 순서입니다. 황색 1, 백색 2, 청색 3. 단선 1, 겹선 2. 실선 1, 점선 2, 좌점혼선 3, 우점혼선 4입니다. 예를 들어 123은 왼쪽이 점선인 황색 겹선입니다. 999는 기타입니다. 중앙선 여부는 `Kind`로 판단합니다. 같은 도로를 따라 이어지는 점선은 길이의 누적값으로 시작 위치를 넘겨주되, 교차로나 분기부의 빈 간격까지 자동으로 채우지 않습니다.

### 필요한 API와 파일

링크는 공개 명세와 기관이 제공하는 신청 페이지입니다. 특정 키의 승인 여부나 해당 도로의 수록 여부는 별도로 확인합니다. [키 안내](PUBLIC-API-GUIDE.md)에 따라 오프라인 가공기만 HTTPS로 요청하고, 요청 URL이나 인증 오류 원문을 로그에 남기지 않습니다. 공개 파일, 다른 기관으로 연결하는 LINK, 기관별 승인이 필요한 REST를 구분하세요.

| 목적 | 공식 자료 | 요청과 해석 |
|---|---|---|
| 원본 정밀도와 도로망 | [국토지리정보원 정밀도로지도][ngii], [수치지형도][topo], [표준노드링크][node] | 정밀도로지도는 국토정보플랫폼 로그인 후 벡터나 점군 선택. 표준노드링크는 같은 버전의 노드와 방향을 대조할 때 씁니다. 터널 면은 위치 대조용입니다. |
| 교량과 터널 | [국토교통부 교량 및 터널 현황][bridge] | `apis.data.go.kr/1613000/btiData/getBrdgList`에 `serviceKey`, `responseType=json`, `hyear` 필요. 시종점 좌표, `length`, `totWidth`, `walkWidth`, 상하행 합계 `lineNum`, `updownYn`, `superstNm` 대조. `height`는 교량 높이, `passHgt`는 하부통과제한높이로 둘 다 m 단위입니다. 터널은 같은 페이지의 별도 목록을 선택합니다. |
| 횡단보도와 보행 | [전국횡단보도표준데이터][walk], [서울 대로변 OA-21209][cross] | `api.data.go.kr/openapi/tn_pubr_public_crosswalk_api`. 위치, 폭 `bt`, 연장 `et`, 교통섬 `tfcilndYn`, 턱 낮춤 `ftpthLowerYn`, 고원식 `highlandYn`과 보행 녹색, 적색 시간을 B3에 대조합니다. |
| 신호등과 점멸 | [전국신호등표준데이터][light] | `api.data.go.kr/openapi/tn_pubr_public_traffic_light_api`의 `sgnaspOrdr`, `sgnaspTime`, `opratnYn` 대조. 두 표준 API의 `numOfRows`는 최대 1000, 지역은 `ctprvnNm`, `signguNm`. 기관별 누락 가능성이 있습니다. |
| 서울 주요 교차로 | [경찰청 교차로 기반][base], [운영 계획][plan] | `apis.data.go.kr/1320000/CrossRoadInfoService/getCrossRoadInfoList`에서 `REGION_CD`와 `INT_NO`로 연결하고 현시 구성과 요일 계획 확인. 명세의 `ServiceKey` 대소문자에 유의합니다. `getPlanCRHDInfo`는 특수일용입니다. |
| 실시간 신호 | [교통안전 신호등 실시간 정보][rti] | `apis.data.go.kr/B551982/rti/`의 `crsrd_map_info`와 `tl_drct_info`를 `stdgCd`와 `crsrdId`로 대조합니다. `ntStsgRmndCs` 등 잔여 센티초는 100으로 나누면 초입니다. 일시적인 잔여값 하나로 주기를 고정하지 않습니다. |
| 과속방지턱과 보호구역 | [행정안전부 과속방지턱][bump], [경찰청 보호구역 시설물][protect] | `apis.data.go.kr/1741000/speed_bump_info/info`에 `serviceKey`, `pageNo`, `numOfRows` 필요. `WGS84_LAT`, `WGS84_LOT`과 `SPDMDB_HGT`, `SPDMDB_WDT`, `SPDMDB_PRLG`는 단위 검증 후 C4와 대조. 보호구역은 심의 후 `ptznMngNo`로 점, 선, 면 조회. |
| 서울 노면과 버스 | [OA-15535 문자][word], [OA-15536 방향][arrow], [OA-22396 전용선][lane], [OA-12871 운영시간][clock], [노선정보][bus] | 전용선 위치와 운영 요일, 시간을 교차 확인합니다. A058 가공본의 버스전용선만으로 일반 차선을 복원하지 않습니다. 버스 정류소 순서는 저장소 수집기의 `getStaionByRoute`로 조회합니다. |
| 교통 흐름 | 서울 TOPIS [OA-13314 지점][spot], [OA-13316 이력][count], [OA-13310 링크][link], [OA-13291 소통][flow], [전국 교통소통정보][traffic] | 서울 키로 지점, 날짜, 시간, 유출입, 차로별 교통량을 구분합니다. 링크별 속도와 통행시간은 구간, 시간대에 맞춰 검증합니다. 외부 링크 ID를 A2 ID와 동일시하지 않습니다. 전국 소통정보는 국가교통정보센터로 연결됩니다. |

첫 확인은 키 없이 할 수 있습니다. 이 예시는 내려받을 구역과 레이어를 계획합니다. 실제 수집과 수직 기준 확인은 별개입니다.

```sh
node scripts/fetch-vworld-hdmap.mjs --bbox=37.515,126.953,37.522,126.961 --layers=all --dry-run
```

국토지리정보원 정밀도로지도와 서울시 문자, 방향, 버스전용선, 운영시간 자료는 위 공공데이터포털에 공공누리 제1유형으로 표기되어 있습니다. 해당 기관과 자료명을 표기하고 원본마다 기준일, 적용 버전과 재배포 조건을 확인하세요. 추가 참고 자료는 [정밀도로지도 품질검사 매뉴얼][qa]입니다.

## English

At Hangang Bridge, Olympic-daero crosses under the deck. A shared 2D position alone cannot establish a connection. Check lane connectivity, road elevations and available headroom independently.

Start with the [shared road files](../data/ngii/README.md) and include both approaches. The [collector](NGII-HDMAP-GUIDE.md) passes south, west, north, east for WFS 1.1.0 in EPSG:4326. GeoJSON returns longitude, latitude and optional Z. Check feature IDs and geometry at tile boundaries. Connect directed links through `FromNodeID` and `ToNodeID`. Multiple lane nodes may share an `ITSNodeID`.

The [2025.12 NGII manual][ng25], pp. 107 to 108, describes three deliveries, UTM52N ellipsoidal, UTM-K orthometric and UTM-K ellipsoidal. [One survey notice][height] explicitly uses ellipsoidal heights. EPSG:4326 alone does not specify a vertical datum. Preserve unknown Z as missing, and keep any original elevations and units separately when the vertical datum is unknown. Subtract the appropriate geoid undulation to convert ellipsoidal to orthometric height. Keep slopes on each deck independent of the ground DEM. Measure headroom across the lower carriageway against the underside of the actual mesh. Check piers, barriers and paths in both directions, then compare the results with [profiles and cross sections](ROAD-DATA.md).

Use the [API index](../data/ngii/road-apis.json) to match request fields, sources and permissions. The [codebook](../data/ngii/hd-codes.json) separates the manual from observations. Run `node scripts/road-sources.mjs --layer A2 --field RoadType --code 5` or `node scripts/road-sources.mjs --source vworld-hdmap --json` offline.

The [3D reader](../scripts/hd-survey.py) in `--format levels` reports one crossing per unflagged A2 pair where the absolute sine of the crossing angle is at least 0.75 and the interpolated separation is at least 4 m. Check shallow merges and parallel roads separately. The archived source identifies WFS 2.0. The local collector requests 1.1.0.

### Legacy A/B/C codebook

Use the table numbers and WFS type names in the Korean section with the [2023.07 manual][ng23], chapter 9. Preserve unrecognized or conflicting codes. The NT, RS, RM and SF schema in the 2025 edition needs its own mapping.

| Layer | How to read it |
|---|---|
| A1 | `NodeType` 1 at grade, 2 grade separated, 3 to 6 tunnel, bridge, underpass and elevated road endpoints respectively, 7 lane count change, 10 roundabout. |
| A2 | `RoadType` 1 ordinary, 2 tunnel, 3 bridge, 4 underground, 5 elevated. `LinkType` 1 within a junction, 4 bus, 5 reversible, 6 ordinary, 13 diverge, 14 merge. `RoadRank` is road class. |
| A3 | `Kind` 1 driving section, 7 restricted autonomous driving area. The latter may lack interior nodes and links. Check `RoadType` for the structure. |
| A4 | The collector calls this layer `sidewalks`. `SubType` 3 indicates a sidewalk. Values 1, 2, 4 and 9 mean rest area, rest stop, cycleway and other. |
| B2 | `Kind` 501 centre, 5011 reversible, 502 U-turn, 503 separator, 504 bus, 505 edge, 506 restricted lane change, 515 stopping and parking restriction, 525 guide, 530 stop, 531 safety zone, 535 cycle. A stop line may lack adjacent links. In `Type` read colour (1 yellow, 2 white, 3 blue), count (1 single, 2 double), pattern (1 solid, 2 dashed, 3 left dashed, 4 right dashed). 999 means other. Reverse sides if reversing the line. Carry dash phase only across compatible sections. |
| B3 | `Kind` 5321 crossing, 533 raised crossing, 534 bicycle crossing, 544 inclined face. Use the exact arrow codes in the Korean table, including merges 5431 and 5432. Keep conflicts visible when `Type` disagrees. |
| C1 | The point is the centre of the signal head, above the road. `Type` 8 bus, 11 pedestrian, 12 and 13 bicycle. For vehicle signals `Ref_Lane` is the affected lane count. |
| C4 | `Type` 1 raised, 2 painted only, 3 other. Leave paint flat. `Ref_Lane` counts affected lanes. |

### Further sources

The Korean table gives the exact service paths and request fields from public documentation. Check approval and local coverage separately. Apply through the provider linked in each listing. Use [local credentials](PUBLIC-API-GUIDE.md) only in offline HTTPS jobs. Keep keys, URLs containing keys, raw errors, personal identifiers and contact details out of logs and distributable files.

- Use [NGII vectors and point clouds][ngii], [digital topographic maps][topo] and the [standard road graph][node] for geometry and connectivity. The [bridge and tunnel register][bridge] separates bridge height (`height`) from posted underpass clearance (`passHgt`), both in metres. `lineNum` counts both directions together. Check tunnel queries separately.
- Match [national crosswalks][walk] and [Seoul arterial crossings][cross] against B3. Check [traffic lights][light], [junctions][base], [timing plans][plan] and [live signal states][rti] separately. `getPlanCRHDInfo` covers special days. Divide remaining centiseconds by 100 for seconds. A single snapshot does not give a full cycle. Check [speed bumps][bump] and [protected-zone facilities][protect] for local exceptions.
- Compare [road text][word], [turn arrows][arrow], [bus lane positions][lane], [operating hours][clock] and [ordered stops][bus] separately. The A058 subset only covers bus lanes. Match [Seoul counting sites][spot] to [historical counts][count] and [links][link] to [travel times][flow]. Keep [national traffic data][traffic] and local A2 identifiers distinct.
- Cite provider, date, version, units, processing, gaps and permissions. NGII HD maps and the four Seoul road text, arrow, bus lane and schedule listings carry Korea Open Government License Type 1. Check the terms of each release. See also the [NGII inspection manual][qa].

[ng25]: https://www.ngii.go.kr/kor/contents/view.do?sq=1499&board_code=contents_data
[ng23]: https://www.ngii.go.kr/kor/contents/view.do?sq=1379&board_code=contents_data
[height]: https://www.ngii.go.kr/kor/board/view.do?sq=109970&board_code=notify
[ngii]: https://www.data.go.kr/data/15059912/fileData.do
[qa]: https://www.ngii.go.kr/kor/contents/view.do?sq=1500&board_code=contents_data
[topo]: https://www.data.go.kr/data/3049889/fileData.do
[node]: https://www.data.go.kr/data/15025526/fileData.do
[bridge]: https://www.data.go.kr/data/15092289/openapi.do
[walk]: https://www.data.go.kr/data/15028201/standard.do
[cross]: https://www.data.go.kr/data/15098157/openapi.do
[light]: https://www.data.go.kr/data/15028198/standard.do
[base]: https://www.data.go.kr/data/15056721/openapi.do
[plan]: https://www.data.go.kr/data/15056569/openapi.do
[rti]: https://www.data.go.kr/data/15157604/openapi.do
[bump]: https://www.data.go.kr/data/15155087/openapi.do
[protect]: https://www.data.go.kr/data/15142023/openapi.do
[word]: https://www.data.go.kr/data/15047268/fileData.do
[arrow]: https://www.data.go.kr/data/15047267/fileData.do
[lane]: https://www.data.go.kr/data/15138636/fileData.do
[clock]: https://www.data.go.kr/data/15145649/fileData.do
[bus]: https://www.data.go.kr/data/15000193/openapi.do
[spot]: https://www.data.go.kr/data/15056827/openapi.do
[count]: https://www.data.go.kr/data/15056899/openapi.do
[link]: https://www.data.go.kr/data/15056618/openapi.do
[flow]: https://www.data.go.kr/data/15058364/openapi.do
[traffic]: https://www.data.go.kr/data/15040463/openapi.do

## 3D 가공본 재현 / Rebuild the survey

아래 명령은 프로젝트 외부에 보관한 합본 ZIP을 사용합니다. ZIP 최상단에 `manifest.json`과 레이어별 줄 단위 FeatureCollection `*.geojson.gz`가 있어야 합니다. 수집기의 권역 JSON과는 입력 형식이 다릅니다. 새 빈 경로를 지정하고 압축을 풀 임시 공간을 확보하세요. 비교한 원본 지문이 다르면 데이터 버전을 확인한 뒤 게임 보정값을 다시 검증합니다.

The combined private snapshot has a root `manifest.json` and line-delimited FeatureCollection members named `<region>-<layer>-<part>.geojson.gz`. Use a new destination and leave temporary space for unpacked records. The regional output of the live collector requires separate processing. Review input hash differences and recheck fitted geometry against the game before publishing an update.

```sh
python3 scripts/build-hd-survey.py "$SURVEY_ZIP" --compare public/data/hd/sources.json --out "$NEW_SURVEY_DIR"
python3 scripts/hd-survey.py --root "$NEW_SURVEY_DIR" --verify
node tests/hd-survey.mjs
```

중복은 같은 레이어와 WFS 번호에서 내용까지 일치할 때만 제거합니다. 실제 ZIP 멤버의 지역별 개수는 매니페스트와 대조합니다. 도형은 4 km 셀에 한 번 저장하고, 셀 경계를 넘는 도형도 전체 범위로 찾습니다. 센티미터는 저장 단위입니다. 원본의 위치 정확도는 별도로 평가합니다. 결측과 범위 밖 높이(-200 m 미만, 2,000 m 초과)는 null로 기록하고 0과 음수는 유효 범위에서 보존합니다. 연속 높이가 50 cm 이상 변하면서 경사가 30%를 넘으면 검토 대상으로 표시합니다.

Deduplicate only identical records with the same layer and WFS number. Check actual ZIP members against regional totals. Store each feature once in a 4 km cell and index its full extent, including overhangs. Centimetres describe the encoding. Evaluate survey accuracy independently. Missing heights and values outside [-200, 2000] m become null. Preserve zero and valid negative values. Flag a rise or fall of at least 50 cm over a grade steeper than 30% for review. Keep the data branch outside the game build.
