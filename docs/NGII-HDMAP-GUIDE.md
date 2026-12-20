# 국토지리정보원 정밀도로지도 (NGII HD Map) 수집 및 임포트 안내

[한국어](#국토지리정보원-정밀도로지도-ngii-hd-map-수집-및-임포트-안내) | [English](#ngii-precision-road-map-hd-map-fetch-and-import-guide)

국토지리정보원(NGII) 정밀도로지도를 KO-OP 로컬 3D 좌표(`x, y, z`)와 출처 메타데이터가 포함된 JSON으로 수집, 변환하는 도구입니다. 원본 및 변환 데이터는 로컬 `raw/ngii-hdmap/`에 두고 커밋하지 않습니다 (`raw/`는 `.gitignore`에 포함됨).

기존 도로를 확인할 때는 [3D 타일과 조회 명령](../data/ngii/README.md#한국어)부터 사용합니다. [8종 필드와 API 안내](ROAD-SOURCES.md#한국어)는 A2 높이, B2 차선 방향, 신호와 보행 자료를 연결하는 방법을 설명합니다. 아래의 게임용 HDR1, 작업용 3D 타일, WFS 수집기의 권역 JSON은 서로 다른 형식입니다.

## 게임에 적용한 범위

원본은 국토지리정보원 정밀도로지도, 브이월드 WFS, 공공누리 제1유형입니다. 원본은 외부에 보관하고 저장소에서는 [게임에 사용한 파일별 SHA-256 및 구역별 집계](../public/data/hd/sources.json)를 관리합니다. 집계는 중복 제거와 변환을 마친 후보 수입니다. 겹치는 지역은 먼저 읽은 자료에 귀속합니다. 링크와 차선 수의 단위는 원본 객체를 단순화한 선분입니다.

| 자료 | 적용 방법 | 남는 한계 |
| --- | --- | --- |
| A2 차로 링크 | 같은 진행 방향의 접근로를 찾아 정지선과 신호등 연결을 보조합니다. 일부 도로의 상대 경사도 대조합니다. | 기존 그래프의 회전 연결과 통행 가능 여부는 유지합니다. |
| B2 노면선 | 501 중앙선과 일반 도로의 503 백색 단선은 차도 위에서 선 종류를 정합니다. 복선 차선, 고속도로 차선과 530 정지선은 도로 삼각형에 투영합니다. | 입체 교차로처럼 높이가 불분명하거나 유형을 모르는 선은 제외합니다. 투영에는 정점 한도가 있습니다. |
| B3 노면표시 | 5321, 유형 5인 횡단보도의 위치와 폭을 보행 판정에 연결합니다. | 합성한 사각형이며 서울 A055_P 방향표시는 기존 자료를 사용합니다. |
| C1 신호등 | 기존 제어기와 방향이 맞고 도로와 건물에 걸리지 않을 때 신호등 위치를 조정합니다. | 점의 높이는 노면 높이가 아닙니다. 신호 주기는 게임의 추정값입니다. |
| C4 과속방지턱 | 실측 영역을 줄무늬로 표시합니다. 일반 차량은 접근하면서 감속합니다. | 방지턱 15 km/h, 횡단보도 30 km/h는 게임 속 목표 속도입니다. 턱의 높이나 법정 제한속도를 나타내지 않습니다. |

런타임에서는 2 km 단위 HDR1 타일을 공유합니다. 좌표는 타일 기준 0.1 m 단위로 저장합니다. 이 간격은 정확도를 보장하지 않습니다. 각 500 m 근경 청크에서 워커가 기존 차도 메시 안에 최대 4,096개 정점을 추가합니다. 지도가 없거나 응답이 실패하면 기존 도로와 제어기를 유지합니다. 전국 수집 영역은 도시와 간선도로 표본입니다. 모든 도로가 수록되지는 않았습니다.

### 차선이 이어지는 방식

일반 차로의 점선은 한 차도에서 같은 누적 거리로 그립니다. 지도가 여러 조각으로 나뉘어도 진행 방향, 차로 수와 폭이 맞는 구간은 점선 간격을 이어갑니다. 한 방향으로 도는 짧은 분기에는 본선 전체 차로 수를 복제하지 않습니다. 노면 표시 위치와 골목 입구, 분기, 중앙부의 연결은 추정입니다. 선만 그릴 때에는 경로를 바꾸지 않습니다. 아래 전국 도로 생성 단계에서 차도와 차량 경로를 함께 보정합니다.

서울은 [서울시 차선 관련 정보 OA-15537](https://data.seoul.go.kr/dataList/OA-15537/S/1/datasetView.do)의 지상 중앙선, 차선과 진로변경제한선으로 빈 곳의 선 종류를 보완합니다. 20 m 미만으로 끊긴 중앙버스전용차로는 양쪽에 같은 방향의 전용차로가 이어지고 서울시 선형이 일치할 때만 표시합니다. 2021년 게시된 공간 자료여서 현재 상태와 다를 수 있습니다. 방향이 불확실한 혼합선과 주차 규제선은 쓰지 않습니다. 4 km 단위로 저장하고 500 m 격자 색인으로 근처 선만 읽습니다. 입력 해시와 집계는 [SLN1 색인](../public/data/seoul-lines/index.json)에 있습니다.

`A058_L_차선.zip`을 `raw/a058/`에 풀고 `node scripts/build-seoul-lines.mjs raw/a058 --write`로 생성합니다. 같은 명령에서 `--write`를 빼면 기존 파일을 검증합니다.

서울의 교차로는 A058의 유도선(012), 정차금지지대(014), 중앙버스전용차로(017)도 읽습니다. 네 변이 맞는 정차금지지대에만 황색 테두리와 안쪽 짧은 선을 그립니다. 정밀지도 정지선과 함께 위치가 확인되면 그 안을 가로지르는 추정 횡단보도를 제외합니다. 유도선의 점선 간격과 모서리의 안전지대 모양은 추정입니다. 항공사진은 모양을 눈으로 대조할 때만 사용합니다.

### 전국 도로와 차량 경로

[도로명주소 전자지도](https://business.juso.go.kr/jst/jstAddressCuration)의 도로구간(TL_SPRD_MANAGE)과 도로면(TL_SPRD_RW)을 구분합니다. 도로면은 곡선을 놓을 수 있는 범위를 확인하는 데 씁니다. 차로 수나 위아래 도로를 도로면 하나로 판단할 수 없습니다. 국토지리정보원의 교량 경계(N3A_A0070000) 중 도로교만 사용합니다. 교량을 통과하는 길의 높이, 접속부 기울기와 지하도로 위치 보정은 모형 추정입니다. 모든 터널을 입체로 굴착한 것은 아닙니다.

고속도로와 연결로는 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 선형, 방향, 연결점과 도로 속성을 사용합니다. 정밀도로지도의 A2 차로와 대조하고 빈 곳의 폭과 차로 수를 추정합니다. 진출입로는 방향이 맞을 때만 바깥 차로와 연결합니다. 교통 경로, 충돌 면과 차선을 같은 차도에 맞춥니다. 파생 도로 데이터베이스는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따릅니다. 원본 및 재현 명령은 [아래](#regional-road-build)에 있습니다.

### 재현

저장소 루트에서 실행합니다. 보관본을 사용할 때는 ZIP 파일 9개를 같은 빈 폴더에 풉니다. 재수집한 경우에도 원본과 압축 파일은 저장소 밖이나 무시되는 로컬 폴더에 보관합니다.

```sh
mkdir -p raw/ngii-hdmap
for part in 01 02 03 04 05 06 07 08 09; do unzip "$HOME/Downloads/KO-OP-NGII-20261213-$part.zip" -d raw/ngii-hdmap; done
node --max-old-space-size=5400 scripts/build-hd-roads.mjs raw/ngii-hdmap public/data/hd
node scripts/audit-hangang-hd.mjs
node tests/hd-roads.mjs && node tests/hd-paint.mjs && node tests/hd-traffic.mjs
node tests/han-bank-clearance.mjs && node tests/han-road-approaches.mjs
```

새 파일만 추가되었다면 빌드 명령 끝에 `--extend`를 붙일 수 있습니다. 기존 원본과 타일 해시가 바뀌면 증분 빌드가 중단됩니다. 빌드 형식이나 필터가 바뀌면 전체 변환을 실행합니다. 기존 자료를 뺄 때는 깨끗한 출력 디렉터리에서 다시 만듭니다.

한강대교 검사는 교량 축을 따라 1 m 간격으로 각 지점에서 본선 방향 차로의 높이를 선형 보간해 중앙값을 구합니다. 비교한 1,077곳은 보정에 쓴 표본입니다. 교량 아래의 여유 공간은 별도 주행 검사에서 상판 두께를 뺀 값입니다. 노들섬 접속부는 보행교와 양쪽 도로가 만나는 높이를 유지합니다.

지상 도로는 절대 고도를 일괄 복사하면 지형과 어긋날 수 있습니다. `node scripts/smooth-road-profiles.mjs --hd=raw/ngii-hdmap --near=37.549646,126.885636,25 --preview`로 변경 범위를 먼저 확인합니다. 경사 보정은 원본 지형에서 한 번만 적용하며 적용 후 높이, 건물, 소품과 운동장 검사를 다시 실행합니다.

## 방법 A. V-World WFS 지원 여부 확인

먼저 아래 레이어가 대상 구역에서 제공되는지 작은 범위로 시험하세요. 수집기는 `https://api.vworld.kr/req/wfs`에 WFS 1.1.0 GetFeature를 요청합니다. HTTP 503은 키의 유효성이나 레이어 지원 여부를 판정할 수 있는 응답이 아닙니다.

1. `VWORLD_API_KEY` 환경변수 또는 `.env` 파일에 V-World 오픈API 키를 설정합니다 (키는 커밋하거나 로그에 출력하지 않습니다).
   - V-World는 키를 HTTP Referer(키에 등록한 서비스 URL)로 확인합니다. Referer 없이 보내면 `domain` 값이 맞아도 `INCORRECT_KEY`가 납니다. 수집기는 `--domain`(또는 `VWORLD_DOMAIN`) 값을 Referer로 함께 보내므로, 키에 등록한 URL과 같게 두세요.
   - 클라우드(해외) 서버에서는 `api.vworld.kr` 접속이 막힐 수 있습니다. 한국 PC의 브라우저나 Node에서 받으세요.
2. 아래 명령으로 원하는 영역과 레이어를 수집합니다:

```bash
npm run fetch-vworld-hdmap -- --bbox=37.492,127.020,37.504,127.036 --layers=links,surfaceLines,surfaceMarks,signals
```

옵션:
- `--preset=<이름>`: 사전 정의된 한국 권역 프리셋 선택 (`gangnam`, `seoul-core`, `seoul`, `major-cities`, `korea`)
  - `gangnam`: 강남/테헤란로 테스트 패치 (`37.492,127.020,37.506,127.040`)
  - `seoul-core`: 서울 도심권 (`37.48,126.88,37.60,127.12`)
  - `seoul`: 서울 전역 (`37.425,126.764,37.702,127.184`)
  - `major-cities`: 전국 17개 주요 도시 (`seoul`, `busan`, `daegu`, `incheon`, `gwangju`, `daejeon`, `ulsan`, `sejong`, `suwon`, `changwon`, `cheongju`, `jeonju`, `cheonan`, `gangneung`, `wonju`, `pohang`, `jeju`)
  - `korea`: 17개 주요 도시와 주요 고속도로, 국도 축(경부, 영동, 서해안, 호남, 중부, 남해)을 묶어 바다와 깊은 산악 지역 요청을 건너뛰는 전국 프리셋
- `--region=<목록>`: 특정 도시 또는 축 ID를 직접 지정 (예: `--region=busan` 또는 `--region=seoul,busan`)
- `--bbox=S,W,N,E`: WGS84 위경도 영역 직접 지정 (기본값: 강남역 일대 `37.492,127.020,37.504,127.036`)
- `--layers=<목록>`: 수집할 레이어 짧은 이름 (쉼표 구분 또는 `all`, 기본값: `links,surfaceLines,surfaceMarks,signals`)
  - `nodes` (`lt_p_a1node`, A1_NODE)
  - `links` (`lt_l_a2link`, A2_LINK)
  - `surfaceLines` (`lt_l_b2surfacelinemark`, B2_SURFACELINEMARK)
  - `surfaceMarks` (`lt_c_b3surfacemark`, B3_SURFACEMARK)
  - `signals` (`lt_p_c1trafficlight`, C1_TRAFFICLIGHT)
  - `driveways` (`lt_c_a3drivewaysection`, A3_DRIVEWAYSECTION)
  - `sidewalks` (`lt_c_a4subsidiarysection`, A4_SUBSIDIARYSECTION)
  - `speedBumps` (`lt_c_c4speedbump`, C4_SPEEDBUMP)
- `--tile=0.005`: WFS 1,000건 제한 회피용 타일 크기(도 단위, 기본값 `0.005`, 고속도로 축은 밀도가 낮아 `--tile=0.01`도 가능)
- `--out=raw/ngii-hdmap/vworld-hdmap.json`: 단일 `--bbox` 실행 시 출력 JSON 파일 경로
- `--out-dir=raw/ngii-hdmap/vworld`: 프리셋, 다중 권역 또는 `--split-by-region` 실행 시 출력 폴더 (`<regionId>.json`, `checkpoint.json`, `index.json` 생성)
- `--split-by-region`: 단일 영역도 `<out-dir>/<regionId>.json` 형식으로 저장
- `--resume`: 기존 `checkpoint.json`과 `<regionId>.json`을 읽어 완료된 타일은 건너뛰고 새 피처만 병합, 중복 제거
- `--dry-run`: `VWORLD_API_KEY`나 네트워크 호출 없이 권역 목록, 타일 수, 레이어 목록, 총 WFS 요청 수를 미리 확인
- `--max-requests=N`: 1회 실행당 최대 WFS 요청 수 제한 (예: `--max-requests=5000`). 한도에 도달하면 체크포인트를 저장하고 정상 종료(exit 0)하며 이어받기 명령을 안내
- `--domain=http://localhost:5199`: V-World 키에 등록된 도메인 (기본값: `VWORLD_DOMAIN` 또는 `http://localhost:5199`)

`measured`는 수신한 도형이 있음을 뜻합니다. 누락된 높이는 `null`로 보존합니다. `elevationComplete`가 참인지, `stats.missingZ`와 높이 기준이 적절한지 확인하세요. 결과 전체가 비었거나 응답이 잘못되면 파일을 쓰지 않습니다. 배포 전 각 레이어의 이용 조건을 확인하세요.

## 한국 PC / 로컬 에이전트(Claude 등) 전국 수집 실행 가이드

해외 클라우드 환경에서는 `api.vworld.kr` 연결이 제한되거나 느릴 수 있으므로, 한국 PC의 터미널이나 로컬 코딩 에이전트(Claude Code 등)에서 아래 순서대로 실행하는 방식을 권장합니다.

### 1. API 키 확인 없이 수집 계획 먼저 점검 (`--dry-run`)

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=major-cities --dry-run
node scripts/fetch-vworld-hdmap.mjs --preset=korea --dry-run
```

출력되는 권역별 타일 수와 총 WFS 요청 수를 확인해 일일 호출 한도에 맞는 `--max-requests` 값을 정합니다.

### 2. 서울 전역 먼저 수집 (이어받기 활성화)

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=seoul --resume
```

실행 중 네트워크가 끊기거나 Ctrl+C로 중단되어도 같은 명령을 다시 실행하면 완료된 타일은 자동으로 건너뛰고 남은 타일만 받아 `raw/ngii-hdmap/vworld/seoul.json`에 병합합니다.

### 3. 전국 17개 주요 도시 수집

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=major-cities --resume
```

특정 도시만 먼저 받으려면 `--region=busan,daegu --resume`처럼 지정할 수 있습니다.

### 4. 전국 도시 + 고속도로 축 분할 수집 (일일 한도 대응)

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=korea --resume --max-requests=5000
```

지정한 요청 수에 도달하면 현재까지 수집한 권역 JSON, `checkpoint.json`, `index.json`을 안전하게 저장한 뒤 종료 코드 `0`으로 끝납니다. 다음 날 같은 명령을 다시 실행하면 중단 지점부터 이어서 수집합니다. 고속도로 축만 별도로 빠르게 수집할 때는 `--tile=0.01`을 함께 줄 수 있습니다.

권역 JSON에서 `partLengths`는 분리된 선마다 정점 수, `ringsPerPolygon`은 다중 면마다 링 개수입니다. 선 사이에 새 선분을 만들거나 두 번째 면을 첫 번째 면의 구멍으로 취급하지 마세요. `id`로 도로를 연결하고 `wfsId`로 수집 객체를 식별합니다.

8개 레이어를 받으려면 `--layers=all`을 추가합니다. `--resume`은 같은 권역 경계와 타일 크기를 요구합니다. 한 응답이 요청 상한이나 1,000건에 도달하거나 예고한 총수보다 적으면 해당 타일을 미완료로 둡니다. 이때는 종료 코드 2가 우선합니다. 더 작은 `--tile`과 새 출력 위치로 다시 수집합니다. `complete`는 요청 완료 여부이며 높이나 지역 수록률을 보장하지 않습니다. 이전 변환에서 버린 객체는 원본을 다시 읽어야 복구됩니다.

### 5. Google Drive로 결과물 전달

수집이 끝나면 `raw/ngii-hdmap/vworld/` 폴더에 다음 파일이 생성됩니다:
- `<regionId>.json` (예: `seoul.json`, `busan.json`, `corridor-gyeongbu-north.json`)
- `index.json` (권역별 완료율과 피처 통계 요약)
- `checkpoint.json` (타일별 완료 기록, 추후 추가 수집 시 필요)

전달 절차:
1. `.env` 파일이나 `VWORLD_API_KEY`가 폴더 안에 포함되지 않았는지 확인합니다.
2. `raw/ngii-hdmap/vworld/` 폴더를 그대로 또는 압축(`tar -czf vworld-hdmap.tar.gz -C raw/ngii-hdmap vworld`)해서 프로젝트 공용 Google Drive 폴더에 업로드합니다.
3. 파일명과 `index.json`의 완료 범위를 공유합니다. 권역 JSON은 조사와 대조용입니다. 아래 재현 절차에서 요구하는 원본 묶음과 구별합니다.

## 방법 B. 국토정보플랫폼 SHP 파일 직접 임포트

1. 국토정보플랫폼(https://map.ngii.go.kr/)에서 정밀도로지도(HD Map, 공공누리 제1유형 KOGL Type 1) 벡터 SHP를 내려받습니다.
2. 압축을 풀어 `raw/ngii-hdmap/` 아래에 넣습니다 (하위 폴더도 자동으로 찾습니다).
3. 지원하는 표준 레이어:
   - `A1_NODE`: 도로 노드 (PointZ)
   - `A2_LINK`: 차로 중심선, 3D 고도(Z), 차로 번호(`LaneNo`), 제한속도(`MaxSpeed`), 고가/지하차도 구분(`RoadType`, `LinkType`) (PolyLineZ)
   - `B2_SURFACELINEMARK`: 차선 및 정지선(`Kind=530`) (PolyLineZ)
   - `B3_SURFACEMARK`: 횡단보도(`Kind=5321`, `532`), 회전 화살표 등 노면표시 (PolygonZ)
   - `C1_TRAFFICLIGHT`: 3D 신호등 위치, 종류, 연결 링크 ID (PointZ)

실행 방법:

```bash
node scripts/import-ngii-hdmap.mjs
```

옵션:
- `--dir=<경로>`: 입력 SHP 폴더 (기본값: `raw/ngii-hdmap`)
- `--out=<경로>`: 출력 JSON 파일 (기본값: `<dir>/hdmap.json`)
- `--srs=EPSG:5186`: 좌표계 강제 지정 (생략 시 `.prj` 또는 좌표 범위로 `EPSG:5186`, `EPSG:5179`, `EPSG:5185`, `EPSG:5187`, `EPSG:5188`, `EPSG:4326` 자동 판별)
- `--encoding=euc-kr`: DBF 문자 인코딩 지정 (생략 시 `.cpg` 우선, 기본 `euc-kr`/CP949)
- `--bbox=S,W,N,E`: WGS84 위경도 영역 필터 (예: `--bbox=37.48,127.01,37.52,127.06`)

## 출력 형식

출력 JSON은 `source` (`"vworld-wfs-hdmap"` 또는 `"ngii-hdmap"`), `license: "KOGL Type 1"`, `measured: true` 출처 표시와 요약 통계(`nodes`, `links`, `stopLines`, `crosswalks`, `turnArrows`, `signals`, `speedBumps`, `elevRange`), 그리고 KO-OP 서울 원점(`37.5665, 126.9780`) 기준 3D 로컬 좌표(`pos`, `pts`, `rings`)를 담습니다.

---

# NGII Precision Road Map (HD Map) Fetch and Import Guide

For existing roads start with the [3D survey and query examples](../data/ngii/README.md) and the [field and API guide](ROAD-SOURCES.md#english). The game HDR1 tiles, the offline 3D survey and regional JSON from the WFS collector each have a different format.

These tools fetch or convert National Geographic Information Institute (NGII) Precision Road Map data into provenance-tagged JSON using KO-OP local 3D coordinates (`x, y, z`). Keep raw downloads and generated files locally under `raw/ngii-hdmap/` and do not commit them (`raw/` is gitignored).

To reproduce the processed data from the archived snapshot, extract all nine KO-OP-NGII ZIP files into the same empty `raw/ngii-hdmap/` directory. The build reads the local files and writes game tiles to `public/data/hd/`. Keep the source archives outside version control.

## Lane markings

The road mesh supplies a common distance for dashed lines. Compatible sections keep the same spacing across changes in survey direction and small changes in road width. Short turning branches yield to through lanes. Ordinary white lines use B2 styles on the road's lane boundaries. Double dividers, expressway stripes and stop lines use surface projection. Lane positions, side street openings, forks and median joins are estimates. The paint pass preserves traffic and pedestrian paths.

In Seoul, [T-GIS OA-15537](https://data.seoul.go.kr/dataList/OA-15537/S/1/datasetView.do) supplies missing styles from ground-level centre lines, lane dividers and lane change restrictions. Central bus lane gaps under 20 m are painted only when both adjacent bus lanes and a city marking agree. The spatial file was published in 2021 and may be outdated. Mixed markings with uncertain direction and parking restrictions are excluded. The renderer reads nearby entries using a 500 m grid in each 4 km pack. The [SLN1 index](../public/data/seoul-lines/index.json) records source hashes and counts.

Extract `A058_L_차선.zip` to `raw/a058/` and run `node scripts/build-seoul-lines.mjs raw/a058 --write`. Omit `--write` to verify the files.

Seoul also uses A058 guide lines (012), keep-clear areas (014) and central bus lanes (017). Four matching sides establish a yellow box with inward ticks. The renderer suppresses an estimated zebra inside the box only with additional HD stop line evidence. Guide spacing and the corner island shapes are estimates. Aerial images serve as visual references only.

## Regional road build

The [road name address map](https://business.juso.go.kr/jst/jstAddressCuration) supplies centre lines (TL_SPRD_MANAGE) and footprints (TL_SPRD_RW). Footprints constrain the curve samples. They have no lane count or level. Only road bridges in the NGII N3A_A0070000 layer support a deck. Heights, approach grades and the fit of underpasses are estimates. Some tunnels are separated in the graph without a fully excavated bore.

Motorway geometry, direction, nodes and road attributes come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived road database is under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The fit checks A2 lanes and estimates missing widths and counts. A ramp must agree with the direction of travel to connect to the outside lane. Changes to the carriageway also update the traffic path and collision surface.

Use the [Geofabrik Korea extract](https://download.geofabrik.de/asia/south-korea.html) `south-korea-261217.osm.pbf` and Python osmium 4.4.0. Under `raw/juso/<region code>/` place the SHP and DBF for both address layers, keeping the five-digit directories. The first input is the original SKRR pack set. Keep the intermediate directory separate to avoid fitting the same approaches twice.

원본 SKRR 도로 묶음에서 시작합니다. 위의 Geofabrik 파일과 Python osmium 4.4.0을 사용합니다. 두 주소 레이어의 SHP와 DBF는 `raw/juso/` 아래 다섯 자리 지역 코드 폴더에 함께 둡니다. 같은 도로에 보정을 두 번 적용하지 않도록 중간 결과를 별도 폴더에 보관합니다.

```sh
mkdir -p raw/base raw/first
git archive be0147b90ab3a9aa8f5899a95d42623199c8c1e7 'public/korea/r_*.bin' | tar -x -C raw/base
python scripts/extract-regional-ways.py raw/south-korea-261217.osm.pbf raw/roads.jsonl.gz
node --max-old-space-size=4608 scripts/fit-korea-roads.mjs --source=raw/base/public/korea --out=raw/first --bridges=raw/N3A_A0070000.zip --juso-dir=raw/juso --write
node --max-old-space-size=5100 scripts/fit-regional-surfaces.mjs --source=raw/first --bridges=raw/N3A_A0070000.zip --osm=raw/roads.jsonl.gz --widths=raw/juso --check
node --max-old-space-size=5200 scripts/build-road-paint.mjs --check
node scripts/audit-regional-approaches.mjs --all
node --max-old-space-size=4608 scripts/audit-regional-clearance.mjs --bridges=raw/N3A_A0070000.zip --out=raw/clearance.json
```

To replace the runtime packs, use `--write` in place of both `--check` flags in order, then repeat the checks. The audits test modelled abutment continuity and surface separation. They cannot certify real clearance or traffic regulations.

게임용 파일을 교체할 때는 두 `--check`를 순서대로 `--write`로 바꿔 실행한 뒤 다시 검사합니다. 두 검사는 게임 속 교량 끝의 단차와 노면 사이 높이 차이를 측정합니다. 실제 통과 높이나 통행 규제를 보증하지 않습니다.

### 서울 접속부와 지하차도

사당역 고가도로와 한강대교 양안은 [저장한 차로 단면](../data/roads/approach-sections.json)을 씁니다. A2의 진행 방향과 연결 노드를 따라 20m마다 차로 위치를 읽고, 사당역 아래의 회전 동선은 4m 간격으로 읽습니다. 한강대교 본선 아래로 강변북로와 올림픽대로가 지나갑니다. 원효대교 쪽 진입로는 강변북로를 위로 건넌 뒤 다섯 차로 중 1차로가 됩니다. 이촌동에서는 분기 차로와 직진 차로를 따로 잇습니다. 상대 높이는 참고값입니다. 상판 두께, 절대 표고, 갓길 폭과 접속 경사는 게임 지형에 맞춘 추정입니다.

[이촌로64길 끝의 통로](https://www.openstreetmap.org/way/412420687)는 OSM의 지하 구간입니다. 강변북로 아홉 차로와 평면으로 만나던 조각을 빼고 공원 쪽까지 걸어서 지나갈 수 있게 했습니다. 남단에서 이어지는 차도와 차량 통행 허용 여부는 확인되지 않았습니다. 입구 경사, 바닥 높이와 통로 폭은 추정값입니다.

작업자는 `git fetch origin data-hdmap` 뒤 `node scripts/sample-approach-lanes.mjs --check`로 고정된 원본 버전과 비교할 수 있습니다. 기준을 바꿀 때는 새 출처와 노드 순서를 검토한 다음 `--write`로 단면을 생성합니다. 게임과 일반 CI는 가공된 단면만 읽습니다. 마포대교 북단과 천호대교 남단은 B2의 상대 경사로 지형을 맞춥니다. 아래 두 보정기는 `--check`로 재생성 차이를 확인할 수 있습니다.

사당역은 교차로 바깥의 B3 3229, 3230, 3250, 3251 네 구간을 사용합니다. 교차로 안의 짧은 연결로 양끝에 횡단보도를 추정해 넣지 마세요. 제방과 하부도로를 다시 만들 때는 `scripts/lib/approach-grade.mjs`에서 같은 단면을 참조합니다. 제방 검사에서 보호한 위치는 하부도로 보정기로 다시 검사합니다.

서울대입구처럼 지도 축과 주행 궤적이 어긋난 일반도로는 정방향과 역방향의 도형을 먼저 대조합니다. 누락된 A2 1차로와 2차로를 복원하려면 같은 단면에서 양쪽 번호와 진행 방향이 맞고 전체 길이의 절반 이상이 확인돼야 합니다. 차로 사이 거리는 실측에서, 게임의 중앙선 위치는 양쪽 연석에서 추정합니다. 한쪽에 두 개 이상의 점선 자리가 있는 구간, 버스전용차로와 고가도로에 같은 기준을 일괄 적용하지 마세요. `node tests/hd-traffic.mjs`와 `node tests/hd-paint.mjs`가 각각 주행과 화면 표시를 확인합니다.

한강 북단의 월드컵대교, 성산대교, 양화대교, 영동대교는 지형과 진입로 길이, OpenStreetMap의 교차 순서와 접속점을 사용합니다. 높이와 경사, 구조물 치수는 추정입니다. 망원나들목 표지의 3.0m는 차량 제한 높이입니다. 상하부 도로의 노면 간격으로 실제 통과 높이를 알 수는 없습니다.

지형과 도로를 바꾼 뒤에는 아래 영문 절의 순서로 굽습니다. 보행 통로와 차량 통로는 구분합니다. 차선 자료나 측량 높이가 새로 들어오면 접속부를 다시 검사합니다.

전국 도로를 굽기 전에 서울 청크와 지형을 확정합니다. 여의하류 IC를 다시 만들 때는 `node scripts/fit-yeoui-interchange.mjs --write`, `node scripts/link-map-road-gaps.mjs`, `node scripts/build-deck-ends.mjs`, `node scripts/build-pier-veto.mjs` 순서로 실행합니다. 통로의 높이와 기둥 간격은 추정값입니다. A2로 확인한 차로와 추정한 구조물 사이의 여유를 `node tests/yeoui-interchange.mjs`로 검사합니다.

전국 도로 보정 단계가 서울 경계에서 원본 도로의 진행 방향과 지나는 층을 비교해 두 자료를 잇습니다. `node scripts/join-seoul-edge-roads.mjs --check`는 구운 결과만으로 경계 양쪽의 노면이 닿는지 검사합니다. 도로 중심선이 일치하는지와 모든 회전이 가능한지는 별도의 검사가 필요합니다. 오류가 있으면 원본 연결을 확인하고 위의 전국 도로와 차선 생성 단계를 다시 실행합니다.

### Seoul boundaries and underpasses

At Sadang and on both banks of Hangang Bridge, the road fit uses [A2 cross sections](../data/roads/approach-sections.json) every 20 m and 4 m samples along the turning paths under Sadang. Both expressways run below Hangang Bridge. At Wonhyo the ramp crosses above Gangbyeonbuk-ro, then becomes the inside lane of five. The Ichon exit and through lanes have separate connections. The survey provides relative elevation evidence. Deck thickness, absolute heights, shoulders and tie-in slopes are game estimates.

[The passage at the end of Ichon-ro 64-gil](https://www.openstreetmap.org/way/412420687) is mapped as a tunnel in OpenStreetMap. Its walkable floor passes under nine motorway lanes. A vehicle connection at the park end and vehicle access are unverified. Entrance slopes, floor level and width are estimated.

After `git fetch origin data-hdmap`, use `node scripts/sample-approach-lanes.mjs --check` to compare with the pinned revision. Review changed link IDs, directions and joins before refreshing with `--write`. Normal builds and CI use the committed sections. At Mapo north and Cheonho south, the terrain fit uses B2 relative grades. Both fitters below also accept `--check`.

At Sadang the two pairs of B3 crosswalks (3229, 3230, 3250 and 3251) sit outside the junction. Keep the short connectors inside the box free of estimated crossings. The levee generator uses the same fitted ground profiles as the lower roads in `scripts/lib/approach-grade.mjs`. The levee test also checks both fitters.

Around Seoul National University Station, a shifted map axis can hide an outer A2 lane. Match reversed road shapes first. To recover a pair, the two directions must agree on lane numbers 1 and 2 at the same sections over at least half the road length. The survey sets lane spacing. The game estimates the centre from the kerbs. Use `node tests/hd-traffic.mjs` for vehicle paths and `node tests/hd-paint.mjs` for the markings. The single divider rule applies to ordinary streets with two lanes each way. Extra divider slots, bus lanes and raised decks need their own checks.

The north approaches of World Cup, Seongsan, Yanghwa and Yeongdong bridges use the terrain, ramp lengths, OpenStreetMap crossing order and shared nodes. Elevations, grades and structural dimensions are estimates. The observed 3.0 m limit at Mangwon applies to vehicles. Surface separation does not establish real headroom. Keep the pedestrian and vehicle bores separate. Recheck connections when new lane or elevation surveys arrive.

```sh
node scripts/build-han-bridges.mjs
node scripts/fit-seongsan-approach.mjs --write
node scripts/fit-mangwon-underpass.mjs --write
node scripts/build-side-roads.mjs
node scripts/build-roundabouts.mjs
node scripts/fit-approach-lanes.mjs --write
node scripts/grade-river-lanes.mjs --write
node scripts/build-hd-elevated.mjs
node scripts/build-deck-ends.mjs
node scripts/build-deck-profiles.mjs --write
node scripts/build-pier-veto.mjs
node scripts/build-road-paint.mjs --write
node tests/han-north-ramps.mjs
node tests/mangwon.mjs
node tests/sadang-overpass.mjs
node tests/hd-zebra-clearance.mjs
node tests/han-levee.mjs
node tests/han-bank-clearance.mjs
node tests/noryang-rail-crossing.mjs
node tests/deck-seams.mjs
node tests/road-structures.mjs
node tests/road-continuity.mjs
node tests/autopilot-drive.mjs
node tests/hd-traffic.mjs
node tests/road-paint.mjs
```

Finish the Seoul chunks and terrain before fitting regional roads. For Yeouiharyu IC run `node scripts/fit-yeoui-interchange.mjs --write`, `node scripts/link-map-road-gaps.mjs`, `node scripts/build-deck-ends.mjs` and `node scripts/build-pier-veto.mjs` in order. Headroom and pillar spacing are estimates. Run `node tests/yeoui-interchange.mjs` to check the clearance between the A2 lane envelopes and the modelled structures.

The regional fit compares the source direction and level at the Seoul boundary. Run `node scripts/join-seoul-edge-roads.mjs --check` to test pavement contact in the packed geometry. Centre line alignment and legal turns require separate checks. If a seam fails, inspect the source connection and rerun the regional and paint builds above.

## Option A. Check V-World WFS availability

Test a small area first to check layer coverage. The fetcher requests WFS 1.1.0 GetFeature from `https://api.vworld.kr/req/wfs`. HTTP 503 leaves both key validity and layer availability undetermined.

1. Set `VWORLD_API_KEY` in your shell environment or `.env` file (never commit or print the key).
   - V-World validates the key against the HTTP Referer (the service URL registered with the key). Without a Referer it answers `INCORRECT_KEY` even when `domain` is right. The fetcher sends `--domain` (or `VWORLD_DOMAIN`) as the Referer, so set it to the URL registered with your key.
   - Cloud servers abroad may be blocked from `api.vworld.kr`. Fetch from a Korean PC (browser or Node).
2. Run the fetcher for your target area and layers:

```bash
npm run fetch-vworld-hdmap -- --bbox=37.492,127.020,37.504,127.036 --layers=links,surfaceLines,surfaceMarks,signals
```

Options:
- `--preset=<name>`: select a built-in Korean region preset (`gangnam`, `seoul-core`, `seoul`, `major-cities`, `korea`)
  - `gangnam`: Gangnam / Teheran-ro test patch (`37.492,127.020,37.506,127.040`)
  - `seoul-core`: Central Seoul (`37.48,126.88,37.60,127.12`)
  - `seoul`: Full Seoul (`37.425,126.764,37.702,127.184`)
  - `major-cities`: 17 major Korean cities (`seoul`, `busan`, `daegu`, `incheon`, `gwangju`, `daejeon`, `ulsan`, `sejong`, `suwon`, `changwon`, `cheongju`, `jeonju`, `cheonan`, `gangneung`, `wonju`, `pohang`, `jeju`)
  - `korea`: all 17 major cities plus primary highway and national-road corridors (Gyeongbu, Yeongdong, Seohaean, Honam, Jungbu, Namhae) so ocean and deep mountain areas are skipped
- `--region=<ids>`: fetch specific region IDs directly (for example `--region=busan` or `--region=seoul,busan`)
- `--bbox=S,W,N,E`: custom WGS84 bounding box (default: Gangnam Station area `37.492,127.020,37.504,127.036`)
- `--layers=<list>`: comma-separated short layer names or `all` (default: `links,surfaceLines,surfaceMarks,signals`)
  - `nodes` (`lt_p_a1node`, A1_NODE)
  - `links` (`lt_l_a2link`, A2_LINK)
  - `surfaceLines` (`lt_l_b2surfacelinemark`, B2_SURFACELINEMARK)
  - `surfaceMarks` (`lt_c_b3surfacemark`, B3_SURFACEMARK)
  - `signals` (`lt_p_c1trafficlight`, C1_TRAFFICLIGHT)
  - `driveways` (`lt_c_a3drivewaysection`, A3_DRIVEWAYSECTION)
  - `sidewalks` (`lt_c_a4subsidiarysection`, A4_SUBSIDIARYSECTION)
  - `speedBumps` (`lt_c_c4speedbump`, C4_SPEEDBUMP)
- `--tile=0.005`: tile size in degrees to stay under the 1,000-feature WFS cap (default `0.005`; sparser highway corridors can also use `--tile=0.01`)
- `--out=raw/ngii-hdmap/vworld-hdmap.json`: output JSON path for single `--bbox` runs
- `--out-dir=raw/ngii-hdmap/vworld`: output directory for presets, multi-region runs, or `--split-by-region` (writes `<regionId>.json`, `checkpoint.json`, and `index.json`)
- `--split-by-region`: write per-region files under `--out-dir` even for a single region
- `--resume`: read existing `checkpoint.json` and `<regionId>.json`, skip already-completed tiles, and merge deduplicated new features
- `--dry-run`: print the exact region list, tile counts, layer list, and total WFS request count without needing `VWORLD_API_KEY` or making network calls
- `--max-requests=N`: optional per-run request cap (for example `--max-requests=5000`); stops cleanly, saves checkpoint and partial outputs, prints a resume command, and exits 0
- `--domain=http://localhost:5199`: registered V-World API domain (default: `VWORLD_DOMAIN` or `http://localhost:5199`)

`measured` indicates that source geometry was received. Missing elevations remain `null`. Check `elevationComplete`, `stats.missingZ` and the vertical datum. Invalid responses or entirely empty results leave existing files untouched. Verify each layer’s terms before redistributing.

## Korean PC / Local Agent (Claude Code, etc.) Nationwide Collection Guide

Because `api.vworld.kr` is reliable and fast from inside South Korea, run nationwide collection on a Korean PC (directly in a shell or via a local coding agent such as Claude Code) using the resumable workflow below.

### 1. Preview the plan without an API key (`--dry-run`)

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=major-cities --dry-run
node scripts/fetch-vworld-hdmap.mjs --preset=korea --dry-run
```

Review the per-region tile counts and total WFS request counts before starting so you can pick a safe `--max-requests` budget for your daily V-World quota.

### 2. Collect Full Seoul with resumable checkpointing

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=seoul --resume
```

If interrupted by network timeouts or Ctrl+C, re-running the exact same command skips completed tiles and merges newly fetched features into `raw/ngii-hdmap/vworld/seoul.json`.

### 3. Collect all 17 major cities

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=major-cities --resume
```

To target specific cities first, pass `--region=busan,daegu --resume`.

### 4. Collect nationwide cities and highway corridors across daily quota runs

```bash
node scripts/fetch-vworld-hdmap.mjs --preset=korea --resume --max-requests=5000
```

When the run hits `--max-requests`, it flushes the current region JSON, updates `checkpoint.json` and `index.json`, prints the resume command, and exits with code 0. Run the same command the next day to continue from the saved checkpoint.

In regional JSON, split multipart `pts` by `partLengths` and group `rings` by `ringsPerPolygon`. This keeps separate paths and interior rings intact. Use `id` for network joins and `wfsId` to identify source features.

Add `--layers=all` for all eight layers. Resume with identical bounds and tile size. Pages reaching the requested limit or 1,000 records, and short pages with a higher advertised total, stay pending and cause exit code 2 even at the request budget. Choose a smaller tile in a new output location. The `complete` flag covers requests. It makes no claim about local coverage or valid elevations. Recover previously discarded features by rereading the source.

### 5. Hand off `raw/ngii-hdmap/vworld/` via Google Drive

After collection finishes (or after a major milestone such as Seoul or `major-cities`), `raw/ngii-hdmap/vworld/` contains:
- `<regionId>.json` (for example `seoul.json`, `busan.json`, `corridor-gyeongbu-north.json`)
- `index.json` (summary of completed tiles and feature counts per region)
- `checkpoint.json` (tile completion ledger for future `--resume` runs)

Handoff steps:
1. Verify that `.env` and `VWORLD_API_KEY` are not inside `raw/ngii-hdmap/vworld/`.
2. Upload the `raw/ngii-hdmap/vworld/` folder directly, or archive it first (`tar -czf vworld-hdmap.tar.gz -C raw/ngii-hdmap vworld`), to the shared project Google Drive folder.
3. Share the archive name and the completed regions in `index.json`. Regional JSON is for inspection. The snapshot build reads a separate delivery format.

## Option B. Import NGII vector SHP files directly

1. Download NGII Precision Road Map vector SHP files (KOGL Type 1) from https://map.ngii.go.kr/.
2. Extract them into `raw/ngii-hdmap/` (subdirectories are scanned recursively).
3. Supported standard layers:
   - `A1_NODE`: road nodes (PointZ)
   - `A2_LINK`: 3D lane centrelines with Z elevation, `LaneNo`, `MaxSpeed`, and overpass/underpass `RoadType` / `LinkType` (PolyLineZ)
   - `B2_SURFACELINEMARK`: lane markings and stop lines (`Kind=530`) (PolyLineZ)
   - `B3_SURFACEMARK`: crosswalks (`Kind=5321`, `532`) and turn arrows (PolygonZ)
   - `C1_TRAFFICLIGHT`: 3D traffic signal positions, types, and linked link IDs (PointZ)

Run the importer:

```bash
node scripts/import-ngii-hdmap.mjs
```

Options:
- `--dir=<path>`: input SHP directory (default: `raw/ngii-hdmap`)
- `--out=<path>`: output JSON file (default: `<dir>/hdmap.json`)
- `--srs=EPSG:5186`: override source CRS (auto-detected from `.prj` or coordinate bounds for `EPSG:5186`, `EPSG:5179`, `EPSG:5185`, `EPSG:5187`, `EPSG:5188`, `EPSG:4326`)
- `--encoding=euc-kr`: override DBF character encoding (uses `.cpg` when present, otherwise `euc-kr`/CP949)
- `--bbox=S,W,N,E`: WGS84 bounding box filter (for example `--bbox=37.48,127.01,37.52,127.06`)

## Output

The output JSON records `source` (`"vworld-wfs-hdmap"` or `"ngii-hdmap"`), `license: "KOGL Type 1"`, `measured: true`, summary counts (`nodes`, `links`, `stopLines`, `crosswalks`, `turnArrows`, `signals`, `speedBumps`, `elevRange`), and 3D local coordinates relative to the KO-OP Seoul origin (`37.5665, 126.9780`).
