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

일반 차로의 점선은 한 차도에서 같은 누적 거리로 그립니다. 지도가 여러 조각으로 나뉘어도 진행 방향, 차로 수와 폭이 맞는 구간은 점선 간격을 이어갑니다. 지상 도로에서 중앙 또는 가로변 버스차로 지정만 달라지면 점선의 거리와 접합 방향을 유지합니다. 파란색은 각 구간의 버스차로 지정을 따릅니다. 고가도로와 따로 기록한 연결 정보는 구분합니다. 한 방향으로 도는 짧은 분기에는 본선 전체 차로 수를 복제하지 않습니다. 노면 표시 위치와 골목 입구, 분기, 중앙부의 연결은 추정입니다. 선만 그릴 때에는 경로를 바꾸지 않습니다. 아래 전국 도로 생성 단계에서 차도와 차량 경로를 함께 보정합니다.

서울은 [서울시 차선 관련 정보 OA-15537](https://data.seoul.go.kr/dataList/OA-15537/S/1/datasetView.do)의 지상 중앙선, 차선과 진로변경제한선으로 빈 곳의 선 종류를 보완합니다. 20 m 미만으로 끊긴 중앙버스전용차로는 양쪽에 같은 방향의 전용차로가 이어지고 서울시 선형이 일치할 때만 표시합니다. 2021년 게시된 공간 자료여서 현재 상태와 다를 수 있습니다. 방향이 불확실한 혼합선과 주차 규제선은 쓰지 않습니다. 4 km 단위로 저장하고 500 m 격자 색인으로 근처 선만 읽습니다. 입력 해시와 집계는 [SLN1 색인](../public/data/seoul-lines/index.json)에 있습니다.

`A058_L_차선.zip`을 `raw/a058/`에 풀고 `node scripts/build-seoul-lines.mjs raw/a058 --write`로 생성합니다. 같은 명령에서 `--write`를 빼면 기존 파일을 검증합니다.

서울의 교차로는 A058의 유도선(012), 정차금지지대(014), 중앙버스전용차로(017)도 읽습니다. 네 변이 맞는 정차금지지대에만 황색 테두리와 안쪽 짧은 선을 그립니다. 정밀지도 정지선과 함께 위치가 확인되면 그 안을 가로지르는 추정 횡단보도를 제외합니다. 유도선의 점선 간격과 모서리의 안전지대 모양은 추정입니다. 항공사진은 모양을 눈으로 대조할 때만 사용합니다.

강남역사거리의 안전지대 네 곳은 B2 안전지대(531) 중 황색 실선(111)을 사용합니다. 두 직선이 정지선 앞에서 끊긴 경우 각각 2.3 m 이내의 교점을 구합니다. 곡선은 실측 경계를 따릅니다. 50 cm 이하 간격으로 같은 높이의 A2 차로와 대조합니다. 내부 빗금의 간격과 동쪽 두 곳의 빈 차도 보완 범위는 추정입니다. `node scripts/build-junction-areas.mjs ../data-hdmap/survey-3d`로 대조하고 변경할 때는 `--write`를 추가한 후 역 주변 보정을 다시 생성합니다.

#### 3D 지도에서 읽는 교차로 유도선

국토지리정보원 정밀도로지도 [data-hdmap의 survey-3d](https://github.com/yj-yu/koreaworld-rpg/tree/657649b55/survey-3d)에서 B2 유도선(525)과 유턴 구역선(502)을 읽습니다. A2 지상 차로와 다섯 지점의 상대 높이를 대조합니다. 높이의 기준면이 다를 수 있어 실제 표고를 그대로 적용하지 않습니다. [도로 표시 색인](../public/data/hd-guides/index.json)은 원본 색인 해시와 출처, 집계를 담습니다. 별도 체크아웃에서 `node scripts/build-hd-guides.mjs ../data-hdmap/survey-3d`로 대조하고 `--write`로 생성합니다.

교차로 유도선의 위치와 색은 조사 자료에서 가져옵니다. 선 폭 20 cm와 칠한 부분 1 m, 빈 부분 1 m는 추정값입니다. 고가 상판, 노면이 없는 부분, 횡단보도와 정지선은 피합니다. 기존 서울시 유도선은 새 자료를 적용할 수 없는 곳에 남습니다. 강남역에서 서울시 중앙버스전용차로 두 줄과 같은 위치로 확인한 유도선은 파란색으로 표시합니다.

도엽에 따라 같은 흰 유도선도 갱신일과 점선 시작점이 다릅니다. 한강대교 남단에서 B223AC719002와 B223AD700920의 시작점은 약 88 cm 떨어져 있습니다. 둘 다 그리면 빈칸이 거의 사라집니다. 생성기는 A2 검사에 통과한 흰 유도선(525/212)끼리 비교해 더 최근 선을 남깁니다. 같은 진행 방향, 양 끝점 차 1.5 m 이내, 길이비 90% 이상, 공통 구간의 정점 투영 거리 15 cm 이내와 높이 차 45 cm 이내가 모두 필요합니다. 이 수치는 중복 판정 기준입니다. 같은 날짜, 다른 층, 옆 차로와 일부만 겹치는 선은 이 단계에서 지우지 않습니다.

HGP2 파일은 같은 날 조사한 횡단보도(5321)와 나란한 B3 자전거횡단보도(534)를 추가로 담습니다. 두 면의 위치, 방향, 높이와 폭이 맞고 게임에서도 인접한 횡단보도와 차도가 확인될 때만 그립니다. 붉은 색과 흰 점선의 간격은 추정값입니다. 534는 보행 경로를 만들지 않습니다. 광화문 KT 앞은 서울시 이단 횡단보도와 나란한 붉은 구간을 표현하되 원본의 5321 분류를 유지합니다.

HGP3 파일은 양방향 중앙버스전용차로의 공통 기준선을 담습니다. 같은 갱신일의 A2 지상 버스전용차로(차로 기능 코드 4)와 B2 중앙선(501)을 95 cm 이하 간격으로 대조합니다. 1줄(111)과 2줄(121) 표시는 방향별 기록이 있으면 한 쌍으로 묶습니다. 높이 차가 35 cm를 넘거나 A4 보도 또는 자전거도로가 기준선에서 2.7 m 이내에 있으면 제외합니다.

게임에서는 양쪽 차도 방향과 기존 중앙선 자료가 맞는 곳에서만 안쪽 끝을 이어 줍니다. 차도 폭과 점선의 진행 방향은 같은 기준선에서 계산합니다. 버스차로 폭은 A2 중심과 B2 경계의 거리로 추정합니다. 정지선과 교차로 사이의 짧은 포장 연결도 추정입니다. 차도의 바깥쪽 가장자리와 차량 경로는 유지합니다.

HGP4는 중앙버스정류장의 양쪽 연석을 최대 1.5 m 간격으로 담습니다. A4 보도 양옆에 같은 날 조사한 지상 버스차로와 일반차로가 같은 방향으로 지나고, 중앙선도 버스차로 안쪽에 있어야 합니다. 이 조건을 단면의 60% 이상에서 확인합니다. 승강장 식별과 연석 높이, 횡단보도 앞 경사는 추정입니다.

HGP5는 중앙선에서 양쪽으로 차도를 넓힐 수 있는 거리를 따로 기록합니다. 같은 날 조사한 지상 일반차로의 중심과 승강장 외 보도, 자전거도로에서 35 cm를 남기고 최대 10.5 m로 제한합니다. 필요한 승강장 좌표가 빠지면 보도를 넘겨 확장하지 않습니다. 연속된 구간에서 선 간격이 서서히 바뀌는 짧은 부분은 살리고, 조사가 끊긴 구간은 별개로 다룹니다. 이 거리와 차로 폭은 렌더링을 위한 추정치입니다.

양쪽 501의 간격이 1.95 m 이내이고 각 방향 A2 버스차로와 맞아야 합니다. A2와 B2의 분할 위치가 어긋나면 같은 노드의 차로가 방향, 높이, 조사일까지 맞을 때에만 A2를 최대 60 cm 연장해 확인합니다. B2가 없는 구간은 이 방식으로 잇지 않습니다. 큰길의 버스차로 분류만 바뀌어도 횡단보도는 유지합니다. 형상, 통행 방향, 정지선이나 횡단보도 원본이 바뀌면 다시 계산합니다.

HGP6는 B3 고원식 횡단보도(533)를 한 줄 또는 두 줄 단위로 저장합니다. 같은 날 조사한 평행한 두 면은 높이, 폭, 간격을 확인한 뒤 한 묶음으로 전송합니다. 양쪽 경사면(544)은 위치 확인에만 씁니다. 인접한 일반 횡단보도(5321), 정류장 주변의 실측 표시, 정지선과 겹치지 않도록 검사합니다.

게임에서는 진행 방향이 일치하는 지상 차도 한 곳에 맞춰 양 끝을 연석까지 조절합니다. 두 줄의 폭과 사이 간격은 조사값을 쓰고, 도로 중간에서 끊기거나 다른 층에 걸리는 쌍은 모두 보류합니다. 삼각형의 표시 좌표와 보행 경로는 화면에 쓰는 같은 단정밀도 정점을 기준으로 계산합니다. 높이와 경사로는 추정해 올리지 않고 기존 지형을 따릅니다.

HGP7은 서울시 대각선 횡단보도 주변에서 비스듬히 만나는 B3 5321의 윤곽을 보완합니다. 두 대각선의 조사일은 같아야 합니다. 주변 횡단보도는 높이가 가깝고 HDR1에 한 건씩 대응될 때만 반영합니다. 조사일이 다르면 같은 해에 조사했고 대각선과 도색 범위가 겹치는 경우에만 각자의 모서리를 복원합니다. 직사각형을 70% 이상 82% 미만 채우는 원본은 볼록 껍질의 98% 이상을 채울 때 기존 횡단보도 모서리에만 씁니다.

8번 레코드는 구역 중심 기준 2 cm 단위 위치, 도색 키와 모서리별 법선 각도(1만분의 1 라디안), 원점에서의 거리(mm)를 담습니다. 원본의 볼록 껍질과 기존 직사각형이 겹치는 영역 안에서 차도 삼각형을 자릅니다. 줄무늬의 방향은 유지합니다. 오목한 부분과 연석에 닿는 끝은 근사값입니다.

한강공원입구 남동쪽 두 줄은 두 대각선과 네 윤곽이 모두 확인될 때만 비스듬한 차도에 맞춥니다. 가락대림사거리 중심은 마주 보는 정지선의 안쪽 끝을 이은 두 선의 교점으로 추정합니다. 정밀도로 파일을 만든 뒤 `node scripts/fit-crossing-arms.mjs --check`로 확인합니다. 중심을 갱신할 때는 `--write`를 사용하고 역 주변 도색, 차선 및 연결로도 다시 생성합니다.

#### 중앙선과 역 주변 횡단보도

하나의 횡단보도가 여러 B3 면으로 나뉘면 가장 긴 횡단 구간에서 시작해 이웃한 면을 찾습니다. 방향 차이, 높이, 폭, 중심 간격을 확인한 뒤 흰색 칸의 방향과 96 cm 간격을 공유합니다. 보행 경로와 각 면의 끝점은 그대로 둡니다. 높이가 다르거나 중간이 멀리 떨어진 구간은 각각 그립니다.

지상 유턴 구역선(502)은 차도 방향과 맞을 때만 해당 구간의 황색 중앙선을 흰색 점선으로 바꿉니다. 분리되지 않은 차도에서는 좌우 차로 폭을 유지합니다. 서로 겹치는 두 차도에서는 중앙버스전용차로와 가로변 버스전용차로 구간도 같은 기준을 씁니다. 좁은 차도는 복선이 확인되어야 하며, 그 양 끝은 같은 두 차도가 겹치는 범위에서 최대 14 m까지 보완합니다.

강남역 동서쪽처럼 정지선과 유턴 구역 사이에 짧은 황색 복선이 있으면 먼저 실측한 유턴선에 차로를 맞춥니다. 두 중앙선(501)이 서로 다른 유도선(525)과 이어지고 정지선(530)과 직교하는지 확인합니다. 양방향 차도에서 보정된 기준선이 모두 유턴선에 닿을 때 교차로 도색 처리로 가려진 두 줄을 함께 그립니다. 선 폭 15 cm와 정지선 앞의 여백은 추정치입니다.

마주 보는 일방통행 차도가 겹치면 양쪽에서 같은 중앙선을 먼저 구하고 차선을 배치합니다. B2 중앙선이 양쪽에 있으면 그 사이를 기준으로 삼습니다. 자료가 끊기는 지점의 연결 기울기와 차로 폭은 추정입니다. 교차로와 유턴 허용 구간, 중앙섬을 가로질러 황색선을 잇지 않습니다.

[서울시 횡단보도 시설 자료](../data/ngii/README.md)의 점은 위치와 종류만 알려 줍니다. 정밀도로 B3가 빠진 일부 지점에서는 차도 폭과 정지선을 이용해 방향, 폭, 두 줄 사이의 간격을 추정합니다. 이단 횡단보도는 두 줄 모두 같은 높이의 차도 위에 놓일 때만 적용합니다. 보행 경로는 실제 그려진 횡단보도에서 계산합니다. 대각선의 양 끝을 확인할 수 없는 곳은 자동으로 연결하지 않습니다.

답십리역은 양쪽 정지선과 교차로 사이가 깁니다. 이단 횡단보도 밑에서 차도를 잇고, 양쪽 중앙선 끝과 두 방향의 정밀도로 A2 직진 경로가 함께 맞을 때 교차로 안쪽까지 노면을 연장합니다. 이때 중앙선과 차선은 칠하지 않습니다. 한쪽 차도에 빠진 이단 횡단보도는 반대편 실측 띠의 간격, 두 등록점과 정지선으로 추정했습니다. 네 방향에서 실제로 그려진 횡단보도가 둘러싼 안쪽은 같은 높이의 긴 추정 표시만 걷어냅니다.

강동역, 강서보건소 앞 두 곳, 광장사거리, 시민교회 앞은 횡단보도 면이 빠져 있습니다. 서울시 이단 횡단보도 두 점의 방향과 양쪽 정지선, 중앙버스차로의 두 중앙선 끝을 함께 대조했습니다. 공중사진으로 두 띠의 배치를 확인하고 폭과 깊이는 도로 자료에서 추정합니다. 구역 경계에서 차도가 나뉘면 끝점과 폭, 방향이 맞는 지상 차도만 이어서 높이를 검사합니다. 횡단보도 한 쌍과 보행 경로는 한 구역에만 두고 이웃 구역에서도 흰 줄 아래의 차선을 비웁니다.

중앙 승강장 끝 37곳은 양쪽에 서울시 이단 횡단보도가 있고 각각 B3 띠 두 개가 맞습니다. 네 띠의 자료가 그대로 있고 해당 쪽 두 띠가 노면에 그려졌을 때만 같은 방향의 추정 표시를 걷어냅니다. 옆 구역에 두 띠가 모두 있는 경우에는 반대쪽 쌍도 확인합니다. 다른 등록점 근처의 표시는 그 골목의 횡단보도가 그려질 때까지 남깁니다.

큰길 바깥쪽으로만 난 골목 앞뒤로 정밀도로의 중앙버스차로가 12 m 이상 이어지면 갓길 선만 엽니다. 다른 도로가 가로지르면 교차로 처리를 유지합니다. 골목 양옆의 긴 자동 생성 횡단보도는 양쪽 차선이 맞고 등록점, 정지선, 실측 횡단보도와 짧은 횡단보도가 모두 없을 때 쌍으로 걷어냅니다.

골목 입구에 일단 횡단보도 한 곳만 등록된 경우에는 정지선이 중앙선 어느 쪽에 있는지 확인합니다. 큰길을 건넌다는 근거가 없으면 골목의 B3를 먼저 찾습니다. B3가 빠진 곳은 골목 폭과 3.6 m 구간의 양 끝으로 방향과 길이를 추정하고, 휘어진 도로에서 가운데 지점의 오차가 20 cm를 넘거나 큰길을 침범하면 그 자리를 피합니다. 이렇게 맞춘 18곳과 B3가 있는 4곳에서는 같은 높이의 노면에 골목 횡단보도가 실제로 그려져야 큰길의 중복 표시를 지웁니다. 폭 6 m 미만 골목은 기존 SXWK가 큰길에 붙인 표시도 확인합니다. 도로 또는 측량 자료가 바뀌면 다시 계산해야 합니다.

골목 12곳은 등록점을 도로에 맞추고 큰길을 침범하지 않는 가장 가까운 곳을 찾습니다. 국민연금 북부지사 근처 한 곳은 항공사진에서 횡단보도를 확인했지만 두 자료에는 없습니다. 이곳의 중심은 OSM 도로의 첫 번째 분기 후 정점으로 추정했습니다. 골목 폭은 지형에 맞춰 자르기 전의 도로에서 읽고 실제 노면에 표시가 이어지는지 검사합니다.

삼성역 공사 구간에는 조사 시기가 다른 선이 겹칩니다. 서울시 횡단보도 위치와 보행섬에 맞는 2020년 조사 묶음을 사용하고, 2023년 우회로 표시는 함께 그리지 않습니다. 유도선 20개의 끝점, 회전 반경, 정지선과 횡단보도 폭은 게임 속 공사 구역과 차도 폭에 맞춘 추정값입니다. 현재 공사 진행 상태와 다를 수 있습니다.

서울시 대각선 횡단보도와 같은 날짜에 실측한 B3 5321 두 띠를 대조합니다. 등록점에서 5 m 이내에 두 띠만 있고, 두 면의 평균 높이 차가 80 cm 이하이고, 방향이 충분히 다르면 후보로 둡니다. `build-hd-guides.mjs`는 134쌍을 `data/roads/diagonal-crossings.json`에 저장합니다. 각 줄은 관리번호의 뒷자리와 두 띠의 [X, Z, U, V, 반폭, 반깊이]입니다. 좌표와 길이는 cm, 단위 방향은 10,000배입니다.

안암역과 기독회관처럼 가운데가 빈 교차부에서 보행 경로는 두 방향으로 이어집니다. 가운데 테두리의 두께와 흰 띠의 간격은 추정입니다. 작업 스레드는 두 방향이 모두 실제 노면에 이어지는지 띠마다 세 단면을 검사합니다. 교량, 높이 단차, 정지선이나 방지턱과의 충돌, 자료 누락 등으로 한쪽이라도 통과하지 못하면 원래 도색을 유지합니다.

교차로 바깥쪽에 서울시 등록점만 있는 경우 `build-station-paint.mjs`는 같은 교차로 관리번호의 일단 또는 이단 횡단보도를 찾습니다. 띠의 방향과 길이는 한 지상 도로의 방향과 폭에서 추정합니다. 대각선, 정지선, 방지턱, 기존 횡단보도를 피해 등록점에서 3.5 m 안에 들어갈 때만 후보로 둡니다. 두 대각선과 대체할 띠가 모두 노면에 이어져야 겹친 표시를 지웁니다. 한가운데의 짧은 보행 표시는 교차로 양쪽의 대체 띠가 모두 있어야 지웁니다.

`node scripts/build-station-paint.mjs`로 원본과 도로 구역을 대조합니다. 원본이 바뀌면 차선, 정지선, 보행섬의 위치를 다시 확인하고 `--write`로 생성합니다. 구역의 차도나 정지선, 횡단보도가 달라지면 보정값을 쓰지 않습니다. `node tests/road-paint.mjs`와 `node tests/hd-zebra-clearance.mjs`로 그려진 면과 선 사이의 간격을 검사합니다.

광화문광장과 건너편의 보도 다섯 곳, 남북 교차로의 보행섬 세 곳은 A4 보도 경계(세부 유형 3)를 따릅니다. 차도에 닿는 경계를 50 cm 간격으로 읽고 표본에서 오차가 10 cm 이내가 되도록 단순화했습니다. 종로 쪽 모퉁이에서는 두 도로가 같은 A4 꼭짓점에서 만납니다. 모퉁이의 건물 쪽 가장자리와 보행섬 경사, 높이는 게임 지형에 맞춘 추정값입니다. `node scripts/build-sejong-kerbs.mjs ../data-hdmap/survey-3d`로 두 타일에 걸친 원본 여덟 건을 대조합니다. 도형의 중심을 기준으로 타일이 나뉘므로 동쪽 보도 A423BF057007은 이웃 타일 `0_-1`에서 읽습니다.

광화문광장 북쪽의 유턴 입구는 B2 501의 양 끝, A2 회전 경로와 B3 화살표 두 개로 확인합니다. 이 사이의 흰 점선만 추정하며 노란 중앙선을 잇지 않습니다. 횡단보도 쪽 짧은 501은 도색 중심이 보행 구역에서 11 cm 떨어지도록 양 끝을 맞췄습니다. 같은 방향의 B2 503 두 조각은 3.77 m 떨어져 있어 이 틈을 점선의 빈 구간에 넣었습니다. B2 515는 보행섬 테두리를 돌아갑니다. 동쪽 골목의 횡단보도 두 곳은 서울시 위치와 도로 방향으로 축을 잡고 A4 보행섬과 양쪽 보도 경계에서 길이를 정합니다. 중앙 2 m 폭에 빈틈이 생기지 않도록 도색 양끝을 곡선 연석 아래로 12 cm씩 겹쳤습니다. 겹치는 길이는 추정값입니다. Esri World Imagery Wayback 공개본 32553, 64001, 12718에서 보이는 도로 형태를 비교했습니다. 공사 중인 부분은 촬영 시점과 실측 시점이 달라 최신 상태를 단정할 수 없습니다.

광장 남단부터 KT 앞까지는 B2 501 두 줄 사이를 기준으로 삼고 양쪽 A2 차로의 방향, 높이, 순서로 흰 선을 검증합니다. 경계에서 같은 선이 여러 구역을 지나면 도로 메시의 실제 이음매에서 나눕니다. 점선의 시작 위치는 추정값입니다. Esri World Imagery Wayback의 2026년 2월 26일 공개본으로 차로가 하나 늘어나는 구간과 횡단보도, 모퉁이를 대조했습니다. 공개일은 촬영일과 다를 수 있습니다.

KT 앞에서 동쪽 회전교차로로 들어가는 길은 A4 보도 사이와 두 정지선의 바깥 끝을 모두 덮도록 도로 폭을 잡습니다. 12.6m는 이 단면들을 잇는 추정 폭입니다. 한쪽으로 치우친 B2 501 두 줄과 그 끝을 먼저 연결하고, 506 차선이 530 정지선에 닿는지 확인합니다. 515 사이의 531은 차도 쪽 경계만 씁니다. Esri World Imagery Wayback에서 비스듬한 횡단보도와 골목 입구를 대조했습니다. B3 폭 8.2m인 입구에서 양쪽만 넓히고 흰 줄은 원래 6.5m 통로의 경사를 따릅니다. 지도 구역이 바뀌어도 보도 모퉁이가 이 입구를 덮지 않아야 합니다.

원본이 바뀌면 보도 검사에 `--write`를 추가하고 `node scripts/fit-median-routes.mjs --root=../data-hdmap/survey-3d --write`와 `node scripts/build-station-paint.mjs --write`를 차례로 실행합니다. `tests/helpers/sejong.mjs`에서 웹의 삼각형과 PC 구역 파일을 같은 지점에서 확인합니다.

강남역 동쪽 테헤란로에서는 보행섬 양쪽 B2 501을 먼저 잇고, 그 직각 단면에서 양방향 A2와 각 차선을 대조합니다. 502 유턴 경계 중 역순으로 중복된 두 쌍은 각각 한 번만 그립니다. 정밀도로지도에서 남쪽 접속로의 세 선이 한꺼번에 약 0.5 m씩 튀는 구간은 반대편 1차로로 검증 높이만 보간합니다. 게임은 실제 노면에 선을 붙입니다.

같은 명령이 `data/roads/teheran-lines.json`에 B3 횡단보도 27개의 중심과 차선을 기록합니다. 보행섬 끝과 교차로 안쪽 흰 이중선은 B2, B3와 Esri World Imagery Wayback 공개본 32553에서 보이는 모양을 기준으로 추정했습니다. 두 차도 사이가 실제로 열린 유턴 구간은 비워 둡니다. `node scripts/fit-station-crossings.mjs --write`로 서울시 표식도 맞춘 뒤 `tests/helpers/teheran.mjs`의 같은 지점에서 웹과 PC의 최상단 면을 비교합니다.

도로 폭이나 정점이 달라지면 `node scripts/build-playgrounds.mjs`로 운동장 입력 기록을 갱신하고 `node scripts/build-road-paint.mjs --write`로 차선 길이를 다시 계산합니다. `node tests/regress-playgrounds.mjs`로 운동장 배치를 확인합니다. 중앙선 보정에 쓰이는 도로가 바뀌면 `scripts/build-road-medians.mjs`로 결과를 비교한 뒤 보정 자료를 갱신합니다.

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

The road mesh supplies a common distance for dashed lines. Compatible sections keep the same spacing across changes in survey direction and small changes in road width. A change of median or kerbside bus designation alone preserves this distance and the shared bearing on surface streets. Each section retains its own blue paint. Decks and explicit continuation bits stay distinct. Short turning branches yield to through lanes. Ordinary white lines use B2 styles on the road's lane boundaries. Double dividers, expressway stripes and stop lines use surface projection. Lane positions, side street openings, forks and median joins are estimates. The paint pass preserves traffic and pedestrian paths.

In Seoul, [T-GIS OA-15537](https://data.seoul.go.kr/dataList/OA-15537/S/1/datasetView.do) supplies missing styles from ground-level centre lines, lane dividers and lane change restrictions. Central bus lane gaps under 20 m are painted only when both adjacent bus lanes and a city marking agree. The spatial file was published in 2021 and may be outdated. Mixed markings with uncertain direction and parking restrictions are excluded. The renderer reads nearby entries using a 500 m grid in each 4 km pack. The [SLN1 index](../public/data/seoul-lines/index.json) records source hashes and counts.

Extract `A058_L_차선.zip` to `raw/a058/` and run `node scripts/build-seoul-lines.mjs raw/a058 --write`. Omit `--write` to verify the files.

Seoul also uses A058 guide lines (012), keep-clear areas (014) and central bus lanes (017). Four matching sides establish a yellow box with inward ticks. The renderer suppresses an estimated zebra inside the box only with additional HD stop line evidence. Guide spacing and the corner island shapes are estimates. Aerial images serve as visual references only.

The four corner markings at Gangnam Station use single yellow B2 safety lines (531, type 111). Where the two arms stop short of a corner, their intersection must lie within 2.3 m of both ends. Keep the measured bend. Check clearance against same-level A2 lanes every 50 cm or less. Hatch spacing and the extent of two pavement fills on the east are estimates. Run `node scripts/build-junction-areas.mjs ../data-hdmap/survey-3d` to check the fit. To apply reviewed changes, add `--write` and rebuild the station fit.

### Junction guides from the 3D survey

The NGII [survey-3d data on data-hdmap](https://github.com/yj-yu/koreaworld-rpg/tree/657649b55/survey-3d) supplies B2 guides (525) and U-turn lines (502). Compare relative heights with ground A2 lanes at five samples. The vertical datum may differ from the game's. The [paint index](../public/data/hd-guides/index.json) records the input index hash, source and totals. With a separate checkout, run `node scripts/build-hd-guides.mjs ../data-hdmap/survey-3d` to verify, adding `--write` to rebuild.

Guide paths and colours come from the survey. Stroke width (20 cm) and timing (1 m paint, 1 m gap) are estimates. The paths avoid decks, gaps in the pavement, crossings and stop bars. Existing city guides cover missing areas. Two matching Gangnam Station bus guides take their blue colour from the Seoul median bus lane survey.

A resurvey can shift the start of a dashed guide. South of Hangang Bridge, B223AC719002 and B223AD700920 start about 88 cm apart. Painting both fills most of the gaps. After A2 validation, the offline builder keeps the later white guide (525/212) only when directions agree, both ends match within 1.5 m, lengths agree within 10%, and vertex projections over the shared reach differ by at most 15 cm horizontally and 45 cm vertically. These are matching tolerances. This step preserves same-date paths, other levels, adjacent lanes and partial overlaps.

HGP2 packs add B3 bicycle crossings (534) beside pedestrian bands (5321) from the same survey date. Check position, heading, height and width. Draw only on a continuous street surface next to a visible pedestrian crossing. The red colour and border dash spacing are estimates. A 534 polygon creates no pedestrian route. Near KT at Gwanghwamun the red strip next to the registered double crossing retains its source classification (5321).

HGP3 packs add a shared axis for opposing dedicated bus lanes. Sample ground A2 bus lanes (LinkType 4) and B2 centre markings (501) at intervals of at most 95 cm. Require matching update dates. Both single (111) and double (121) lines can have a record for each direction. Pair them once. Exclude height differences over 35 cm and axes within 2.7 m of an A4 footway or cycleway.

Extend only the inside edge where the road directions and existing centre survey agree. Both strips use that axis for stripe placement and dash alignment. Bus lane widths are estimated from A2 centres and B2 boundaries. Short pavement joins from stop bars to crossing streets are estimates. Keep outer kerbs and vehicle paths in place.

HGP4 stores the two edges of median bus platforms at intervals up to 1.5 m along the platform axis. Require ground-level bus and general lanes from the same survey date, travelling in the same direction on either side of an A4 footway. Check for a centre line inside the bus lane. Require agreement on at least 60% of sections. Platform identification, kerb lifts and ramps at crossings are estimates.

HGP5 records separate limits for pavement extensions on each side of the centre. Leave 35 cm before the outer ground traffic lane centre from the same survey date and before any other footway or cycleway. Cap each side at 10.5 m. Require the referenced platform coordinates before extending beneath a platform. Keep short changes of stripe spacing within a continuous run and separate runs across breaks in the survey. These distances and lane widths are display estimates.

Pair two 501 boundaries up to 1.95 m apart only with an A2 bus lane on each side. If the A2 and B2 splits differ, allow up to 60 cm of A2 overhang at a shared node with a matching heading, height and survey date. Keep gaps in B2. A change in bus designation alone on a wide road preserves fitted crossings. Rebuild the fits when the road geometry, direction, stop bars or crossing survey change.

HGP6 stores one or two B3 raised pedestrian bands (533) together. Pair parallel shapes from the same survey only after checking height, width and spacing. Adjacent ramp shapes (544) provide supporting evidence. Check for conflicts with ordinary 5321 crossings, surveyed station markings and stop bars.

At runtime, fit both ends to the kerbs of one compatible ground approach. Keep the measured band depths and gap. Reject the entire pair if one strip breaks or meets another level. Use the same Float32 positions for paint coordinates and pedestrian paths. The surface follows the terrain, with no added height or ramp geometry.

HGP7 refines oblique B3 5321 outlines around registered diagonal crossings in Seoul. The two diagonals must share a survey date. Match nearby bands at the same level to unique HDR1 rows. If the sheet dates differ, recover individual corners only where the boxes overlap and the surveys fall in the same year. A ring filling at least 70% but less than 82% of its box can trim an existing arm only if it fills at least 98% of its convex hull.

Record 8 holds the position in 2 cm units from the cell centre, the marking key and up to twelve pairs of normal angle (1/10000 radian) and distance (mm). Clip the road triangles to the intersection of the original box and the convex hull of the ring, preserving stripe direction. Concavities and kerb coverage are approximate.

The southeast pair at the Hangang Park entrance uses an oblique fit only with two live diagonals and four matching outlines. At Garak Daelim, intersect the two lines between opposing stop bars' inner ends to estimate a common road node. After building the survey packs run `node scripts/fit-crossing-arms.mjs --check`. To update the node use `--write` and regenerate station paint, road paint and traffic links.

### Centre lines and station crossings

When one crossing spans several B3 polygons, start at the widest span and follow adjacent bands. Check heading, elevation, width and centre spacing before sharing the stripe direction and 96 cm pitch. Keep the pedestrian coordinates and clipped ends of each polygon. Separate levels and distant bands keep independent stripe grids.

Ground U-turn markings (502) replace the yellow centre with white dashes only along aligned sections. Undivided roads keep both lane widths. Opposing roads with a median or kerbside bus lane share the same centre reference. Narrow pairs require a confirmed double line. At its ends the fit can extend up to 14 m along the same overlapping pair.

For short double yellow lines between a stop and a U-turn, as on the east and west sides of Gangnam Station, fit the lanes to the surveyed opening first. The two 501s must meet distinct 525 guides beside a perpendicular 530 stop line. Restore both masked strokes together only when both approaches still line up with the U-turn after smoothing. The 15 cm width and the clearance before the stop are estimates.

Where opposing one-way carriageways overlap, the renderer aligns their centre before placing dividers. A pair of B2 centre lines supplies a common reference. The taper between observations and the lane width are estimates. Junctions, confirmed U-turn openings and islands interrupt the yellow line.

The [Seoul crossing register](../data/ngii/README.md) supplies a point and a crossing type. At selected sites missing from B3, the fit estimates bearing, width and band spacing from road sections and stop lines. Both bands of a double crossing must fit continuous pavement at the same level. Walking paths come from the visible triangles. A point alone cannot establish the endpoints of a diagonal crossing.

At Dapsimni Station, a wide gap separates the bus stops from the transverse street. Continue the pavement beneath paired B3 bands. Match the two 501 endpoints and through A2 lanes in both directions before extending far into a junction. Leave the centre and lane lines off this extension. Use two municipal points, a stop bar and the spacing on the measured carriageway to fit the missing pair. Within a checked perimeter, retire long estimates only when placed bands enclose them on all four sides at the same level.

Five crossings near Gangdong Station, Gangseo Health Center, Gwangjang Junction and Simin Church lack B3 polygons. Match two registered split crossing points, opposing stops and a gap between measured bus medians. Aerial imagery checks the layout. Road data supplies the estimated width and depth. At a tile cut, verify the shared ground endpoint, direction, width and height. One tile draws both bands and supplies the walking route. Clear the underlying lines on the continuation in the adjacent tile as well.

At 37 platform ends, each of two registered split crossings agrees with two B3 bands. Require all four source bands and a painted pair on the relevant side before retiring a parallel estimate. If both bands fall in the adjacent tile, check the opposite pair locally. Keep estimates near other registered points until their side street crossing has been drawn.

Where a side street runs outward and a surveyed median bus lane continues for at least 12 m on each side, open only the kerb line. An intersecting through street can still clear the junction. Retire paired long estimates where both sides fit and no register point, stop bar, measured crossing or short crossing protects them.

For a single registered crossing at a street mouth, check which carriageway each stop bar serves. If there is no evidence of a walk across the avenue, look for an existing B3 on the branch. Where B3 is missing, estimate the band from the street width and the chord over its 3.6 m depth. Reject positions that enter the through lanes or deviate from the bend by more than 20 cm at the midpoint. At 18 estimated and four measured sites, remove conflicting marks only once this crossing reaches the same deck. On branches narrower than 6 m, also check for SXWK points snapped to the avenue. Rebuild after changes to roads or survey geometry.

Fit 12 registered side crossings to the nearest clear position outside the through lanes. A further crossing by the northern National Pension Service office is visible in aerial imagery but absent from both registers. Its estimated centre uses the first OSM road node beyond the junction. Read widths from the uncut road and verify continuous coverage on the actual terrain triangles.

Surveys overlap during construction at Samseong. The fit uses the 2020 approach layout consistent with the registered crossings and islands and excludes the 2023 diversion there. The endpoints and radii of 20 guide paths, the stops and the crossing widths are estimates fitted to the game carriageways and work site. The current construction stage may differ.

Match a registered diagonal facility to exactly two B3 5321 bands within 5 m. Require distinct directions, the same survey date and centre heights within 80 cm. `build-hd-guides.mjs` records 134 candidates in `data/roads/diagonal-crossings.json`. Each row contains the numeric suffix of the registration and two [X, Z, U, V, half-width, half-depth] tuples. Positions and distances are in centimetres. Unit directions are scaled by 10,000.

Keep two walking axes through the clear centre seen at Anam Station and Jongno Christian Hall. The outline width and stripe spacing are estimates. Check three sections across each band on the live road mesh. Preserve the original paint if either band fails, including at a change of level, a bridge, a conflicting stop or hump, or an incomplete load.

For an arm missing from B3, `build-station-paint.mjs` looks up a single or split crossing under the same city junction ID. Estimate its direction and length from one ground street. Keep the centre within 3.5 m of the record, clear of both diagonals, stops, humps and existing crossings. Replace overlapping estimates only after both diagonals and the replacement band have landed on the pavement. A short pad at the very centre requires replacements on both sides.

Run `node scripts/build-station-paint.mjs` to check the fit. If a source changes, inspect the road sections, stops and islands, then regenerate with `--write`. A changed road, stop or crossing invalidates the tile's fit. Run `node tests/road-paint.mjs` and `node tests/hd-zebra-clearance.mjs` to check the surface and paint clearances.

Five footways and three refuges around Gwanghwamun Square use A4 footway boundaries (subtype 3). Sample the kerb every 50 cm and simplify within 10 cm of those samples. At the turn onto Jong-ro both halves share one A4 vertex. The back of the corner, ramp slopes and island heights are estimates. Run `node scripts/build-sejong-kerbs.mjs ../data-hdmap/survey-3d` to check all eight records in two tiles. Polygon ownership places the eastern pavement A423BF057007 in the adjacent tile `0_-1`.

North of the square, the ends of the B2 501s, an A2 turn and two B3 arrows establish the U-turn opening. The white dashes across that opening are estimated. Both ends of the short transverse 501 share a centreline clearance of 11 cm from the crossing. A 3.77 m interruption between two B2 503s falls inside the blank part of a dash period. The B2 515 wraps around the refuge. On the side street, use the two city crossing locations and the road directions for the axes, then fit each band to the A4 kerbs. An estimated 12 cm overlap beneath the curved kerbs keeps the middle 2 m of the crossing continuous. We compared the layout with Esri World Imagery Wayback releases 32553, 64001 and 12718. Construction and survey dates differ, so those views cannot confirm the present layout.

From the south end of the square to KT, start at the pair of B2 501 lines. Verify the white dividers against the direction, height and order of adjacent A2 lanes. Split continuous lines at the actual mesh seam between cells. Dash phase is estimated. The lane opening, crossings and corner were compared with the 26 February 2026 release of Esri World Imagery Wayback. The capture date may differ from the release date.

East of KT, use the A4 kerbs and the outside ends of the two offset stops at the rotary to estimate a common 12.6 m road width. Connect the off-centre pair of B2 501s and their cap first, then check the 506 divider against the 530 stop. Use the traffic side of the 531 between the two 515s. Esri World Imagery Wayback shows the skewed crossing and the alley entrance. Flare only the two edges of the 6.5 m aisle to cover the 8.2 m B3 band. The bars follow the slope of the original aisle. A corner from the adjacent tile must keep clear of the opening.

To publish reviewed changes, add `--write` to the kerb check. Then run `node scripts/fit-median-routes.mjs --root=../data-hdmap/survey-3d --write` and `node scripts/build-station-paint.mjs --write` in that order. The probes in `tests/helpers/sejong.mjs` check the web triangles and the PC region at the same positions.

On Teheran-ro east of Gangnam Station, join the two B2 501s on either side of each refuge first. Check the A2 travel paths and the other stripes in the same transverse sections. Two pairs of 502s trace the U-turn boundary in opposite directions. Draw each pair once. On the southern approach, three records share a step of about half a metre. Interpolate only the validation heights from the opposing first lane. The actual road mesh supplies the paint heights.

The same commands write the stripes and 27 B3 area centroids to `data/roads/teheran-lines.json`. The refuge ends and the double white outline inside the junction are estimates based on B2, B3 and Esri World Imagery Wayback release 32553. Leave the U-turn opening clear. Run `node scripts/fit-station-crossings.mjs --write` to realign the municipal marks too. The probes in `tests/helpers/teheran.mjs` check the top surface at the same locations on the web and PC.

When the road width or vertices change, run `node scripts/build-playgrounds.mjs` to refresh the field placement inputs and `node scripts/build-road-paint.mjs --write` to recalculate stripe distances. Check field placement with `node tests/regress-playgrounds.mjs`. For roads with surveyed medians, compare the results of `scripts/build-road-medians.mjs` before updating the fit.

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

돈화문로는 `node scripts/fit-jongmyo-street.mjs --check`로 검사합니다. 양방향 A2 연결과 높이를 확인하고 직진 차로와 회전 차로의 바깥 중심을 따라 포장 축을 정합니다. 도로 폭과 종묘입구 동서 도로의 접속부는 추정입니다. B2 501 중앙선과 503, 506 차로 경계는 `data/roads/donhwamun-lines.json`에 보관합니다. 기존 경로 번호를 유지하고 빠졌던 두 연결만 뒤에 붙입니다.

종묘입구에서는 서울시 대장과 B3를 대조합니다. 대각선 두 방향과 남북의 고원식 횡단보도는 실측 자료에서 가져옵니다. 동서 횡단보도는 대장의 위치와 현지 차도 폭으로 추정합니다. 보도에 맞춘 고원식 횡단보도가 대각선에 조금 겹칠 때만 안쪽을 최대 50cm 줄입니다. 바깥 끝과 정지선은 움직이지 않습니다. 두 띠로 나뉜 횡단보도에는 적용하지 않습니다.

새문안로 서울역사박물관에서 구세군회관 앞까지는 `node scripts/fit-median-routes.mjs --check`로 확인합니다. 원본은 아래 고정 버전의 `data-hdmap`이며 로컬 사본은 `--root=../data-hdmap/survey-3d`로 지정합니다. 양방향 B2 501 사이에서 직각으로 단면을 잡고 양쪽 A2 버스차로와 일반차로 세 개의 방향, 연결 노드, 상대 높이를 확인합니다. 승강장에서 더 넓은 쪽은 맨 바깥 차로로 경계를 정합니다. 501이 끝나는 교차로 안에서는 A2로 도로 형태만 연결합니다. 차도와 주행 지도, 골목, 보행로의 접점을 함께 수정합니다.

구세군회관 앞의 남북 길은 2024년 A2 양쪽 바깥 차로와 B2 530 정지선을 따라 접속합니다. 도로 폭과 조사 범위 밖의 연결 곡선은 추정값입니다. 북쪽 B3 533과 남쪽 서울시 등록점 51281의 횡단보도가 모두 노면에 놓인 경우에만 교차로 안의 추정 표시를 제거합니다. Esri Wayback 항공사진은 도로와 횡단보도 배치의 시각 검토에만 사용했습니다.

같은 명령으로 서울경찰청 앞 네 방향과 경복궁역 사직로도 검사합니다. 방향별로 B2 501 중앙선과 503, 506 차로 경계를 묶어 한 방향의 자료가 달라져도 나머지는 유지합니다. 도로를 양쪽으로 나눌 때는 중앙선이 벌어지는 구간과 502 유턴 허용 구간을 구분합니다. 차도 폭과 접속 곡선은 추정입니다.

경복궁역 서쪽 유턴은 A2 `A221AG060300`을 따라 B2 502 `B221AG060692`의 개구부를 지납니다. 지도 경로 364는 안쪽 한 차로로 유지하고 기존 양방향 포장면을 그대로 씁니다. 유턴용 포장을 중복해서 깔면 점선이 교차로로 판정되어 사라집니다. 차로 폭 3.8 m는 추정치입니다. `node tests/hd-zebra-clearance.mjs`로 포장면과 경로를 함께 확인하세요.

사직로에서는 양방향 차도의 폭이 달라지는 구간까지 실측 501 두 줄의 공통 축을 따릅니다. 정지선 `B221AG060007`의 남쪽 끝은 연석 `B221AG060688`과 `B221AG060580`이 만나는 지점입니다. 두 타일의 차도와 보도 끝판을 함께 확인합니다. 정지선 바깥 여유 약 7 cm와 접속 경사는 추정치입니다.

한강대교 남단 노들로는 `node scripts/fit-approach-lanes.mjs --check`와 `node tests/han-road-approaches.mjs`로 확인합니다. A2 진행 방향에 맞춘 하부 진출로 10480과 서행 고가 10481은 평면상 가까워도 서쪽 합류점까지 서로 갈아탈 수 없습니다. 합류점 10549에서 지상 차는 오른쪽 끝으로, 고가 차는 기존 차로 순서로 들어옵니다. A2가 두 차로로 좁아지면 지상 차가 고가 바깥 차로와 합류합니다. 동행 10485를 포함해 자른 상판과 전체 차량 경로의 대응은 `routedDecks`에 있고, 높이를 이어 주는 구간은 `bridgeExits`에 있습니다. 차도 폭은 B2 경계에서 추정했습니다. 게임 상판의 높이와 경사는 연결부에 맞춘 값이며 측량 고도가 아닙니다.

경복궁역 서쪽 횡단보도는 두 띠를 한 구역에서 처리합니다. 좁은 우회전 차로에서는 B3의 짧은 변이 차도를 가로지르므로 A2 진행 방향에 두 중심을 투영합니다. 사직로 서쪽 골목의 횡단 위치는 SXWK 점과 골목 폭으로 추정합니다. 폭 6m 미만의 도로를 제외하는 SXWK 변환 과정에서 점이 대로에 붙을 수 있습니다. 골목에 표시가 그려진 뒤에만 대로의 중복 표시를 지웁니다.

중구청 앞은 `node scripts/fit-crossing-arms.mjs --check`로 검사합니다. 동서 중앙선 끝, 북쪽 정지선과 남쪽 네 차로의 바깥 두 중심으로 차도 접점을 추정합니다. B3의 대각선 두 방향과 바깥 네 쌍이 모두 그려지면 같은 곳에 서울시 위치점으로 추정한 횡단보도를 덧붙이지 않습니다.

회전 차로가 열리는 비대칭 구간에서는 도로 폭의 중간과 B2 501을 따로 계산합니다. 양쪽에서 같은 선을 기록했으면 하나만 남기고, 합류점에서 갈라지는 두 줄은 보존합니다. B2 503과 506의 방향과 높이를 인접한 A2와 대조합니다. 정지선, 횡단보도, 과속방지턱에서 선을 자르되 점선의 간격은 이어집니다. 선 폭 16cm와 점선의 칠한 길이 3m, 빈 길이 5m는 추정값입니다. 도로와 조사 자료를 확인한 후 `scripts/fit-median-routes.mjs`의 `--write`로 `data/roads/saemunan-lines.json`을 만들고 `node scripts/build-station-paint.mjs --write`로 반영합니다. 구간 전체를 같은 도로 면에 놓을 수 없으면 기본 차선을 유지합니다.

같은 명령이 `data/roads/saemunan-entrances.json`에 여섯 진입부의 횡단보도 위치도 기록합니다. B3 5321과 533의 중심, 방향과 폭을 차도에 맞춥니다. 동쪽 한 쌍은 폭이 서로 달라 양쪽 544 경사로의 위치도 확인합니다. 누락된 짧은 입구는 A2 015와 081이 같은 노드에서 끝나고 082가 반대쪽에서 출발하는 범위까지 복원했습니다. 차도 폭과 굽은 구간의 연결, 끝부분 여유 30cm는 추정값입니다. 해당 도로의 경로와 폭이 맞으면 정밀도로 파일이 늦게 도착해도 입구를 보도로 막지 않습니다.

형상을 다시 만들 때는 같은 명령의 `--write`로 적용하고 `node scripts/build-station-paint.mjs --write`, `node scripts/build-road-paint.mjs --write`를 차례로 실행합니다. `node tests/road-paint.mjs`로 굽은 구간의 노면, 중앙선 두 줄과 버스전용차로 양쪽 선을 1m 간격으로 검사합니다.

염창 올림픽대로 분기점(37.55505, 126.87407)은 `node scripts/fit-yeomchang.mjs --check`로 확인합니다. [A2 기반 상판](../scripts/lib/viaduct-controls.mjs)의 시작 높이 17.42m를 유지합니다. 지상 진입부와 갈림길 뒤 80m의 경사는 기존 지형을 연결한 추정값입니다. 지형을 다시 만들 때는 가공된 1m 격자에 `--write`를 적용하고 `node tests/road-ramps.mjs`를 실행합니다. 분기점 양쪽 경로의 중심과 좌우 3m에서 20cm마다 노면 높이를 읽습니다. 상판 끝이 둥글어 중심선 접점보다 앞에서 바퀴가 상판에 닿을 수 있습니다.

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

Check Donhwamun-ro with `node scripts/fit-jongmyo-street.mjs --check`. Check the A2 connections and elevations in both directions, then use the outside through and turning lanes to locate the pavement axis. Widths and the two side street transitions at the Jongmyo entrance are estimates. Store the independent B2 centre line (501) and lane boundaries (503 and 506) in `data/roads/donhwamun-lines.json`. Append the two missing road links without renumbering existing routes.

At the Jongmyo entrance, compare the Seoul register with B3. Both diagonals and the two raised crossings on the north and south arms use survey data. Estimate the east and west bands from the register and local road widths. If fitting a single raised zebra brings its inner edge just inside a diagonal, trim at most 50 cm from that edge. Keep its outer edge and the stop line fixed. Never trim a split pair.

Check the Saemunan-ro bend between Seoul Museum of History and the Salvation Army with `node scripts/fit-median-routes.mjs --check`. The script reads `data-hdmap` revision `657649b55caa501460f009686f20dc0753d8617b` through the local survey reader. Use `--root=../data-hdmap/survey-3d` for an unpacked copy. Take normals to the paired B2 501s. Validate the direction, nodes and relative heights of each A2 bus lane and its three adjacent through lanes. The outermost lane allows a wider section at the boarding island. In the unmarked junction only the road shape follows the connecting A2 links. Keep road, graph, alley and pedestrian endpoints together.

At Salvation Army Hall, the north and south arms follow the outer A2 lanes and B2 530 stop markings surveyed in 2024. Widths and transitions beyond the survey are estimates. Keep the inner junction pads until both the northern B3 533 crossing and the southern city crossing 51281 land on the pavement. Esri Wayback imagery served only as a visual check of the layout.

The same command checks all four approaches at Seoul Police Headquarters and Sajik-ro at Gyeongbokgung Station. Group B2 501 centre lines and 503 and 506 lane boundaries by approach so one stale group leaves the others intact. Distinguish a diverging pair of centre lines from a 502 U-turn opening. Pavement widths and transitions are estimates.

For the return west of Gyeongbokgung Station, A2 `A221AG060300` crosses through B2 502 opening `B221AG060692`. Route 364 uses the inside lane and the existing pavement on both sides. A separate strip of asphalt would trigger the junction mask over the dashes. The 3.8 m width is an estimate. Check the surface and route together with `node tests/hd-zebra-clearance.mjs`.

On Sajik-ro both widening carriageways follow the shared axis of the two measured 501 lines. The southern end of stop bar `B221AG060007` meets kerbs `B221AG060688` and `B221AG060580`. Check the asphalt and both sidewalk ends across the tile seam. The roughly 7 cm allowance beyond the bar and the taper are estimates.

South of Hangang Bridge, run `node scripts/fit-approach-lanes.mjs --check` and `node tests/han-road-approaches.mjs`. The lower exit 10480 and westbound viaduct 10481 approach each other in plan but only meet at the western merge. At 10549 the ground lane joins on the right. The upper lanes keep their order. When A2 narrows to two lanes the ground lane merges into the outer through lane. Follow the A2 direction. Use `routedDecks` to match sliced spans to complete routes, including eastbound 10485, and `bridgeExits` for grade transitions. Widths are estimates from B2 boundaries. Deck heights and slopes fit the game approaches and do not represent surveyed elevations.

One tile owns both bands west of Gyeongbokgung Station. On the narrow slip lane, the short B3 side spans the road. Project the two centres onto the A2 direction. Farther west the crossing on the side street is an estimate based on an SXWK point and the side street width. SXWK skips streets narrower than 6 m, so a point can snap to the avenue. Remove the misplaced marks only once the side crossing has been painted.

Check Jung-gu Office with `node scripts/fit-crossing-arms.mjs --check`. Estimate the road junction from the east and west yellow endpoints, the northern stop line and the outer two of four departing lanes. Keep both B3 diagonals and four outer pairs. Skip a city estimate when a pair already occupies that approach.

On the asymmetric approach, keep the pavement midpoint independent of the B2 501 while the turn pocket opens. Collapse duplicate observations of the same stripe. Retain both traces that diverge at the tip. Check B2 503 and 506 against the adjacent A2 directions and elevations. Clip around stops, crossings and humps while keeping dash phase. The 16 cm stroke and 3 m painted, 5 m unpainted pattern are estimates. After inspecting the road and survey, use `--write` on `scripts/fit-median-routes.mjs` to generate `data/roads/saemunan-lines.json`, then run `node scripts/build-station-paint.mjs --write`. If the complete set cannot fit on the matched road surface, retain the default paint.

The same commands store six entrances in `data/roads/saemunan-entrances.json`. Fit B3 5321 and 533 centres, axes and widths to the pavement. The eastern pair has unequal widths, so check both outer 544 ramps as well. For the missing short approach, A2 015 and 081 end at the same node with 082 starting on the opposite side. Road widths, interpolated bends and a 30 cm margin past the endpoints are estimates. If the road path and width match, keep the entrance open even when a survey pack loads late.

To regenerate, run the same command with `--write`, then `node scripts/build-station-paint.mjs --write` and `node scripts/build-road-paint.mjs --write`. Run `node tests/road-paint.mjs` to probe the surface, both yellow stripes and both bus boundaries at 1 m intervals.

At the Olympic-daero fork by Yeomchang (37.55505, 126.87407), run `node scripts/fit-yeomchang.mjs --check`. Keep the 17.42 m starting height of the [deck fitted to A2](../scripts/lib/viaduct-controls.mjs). The approach and the 80 m vertical alignment on the surface branch interpolate the existing terrain. These grades are estimates. After rebuilding the 1 m ground grid, apply `--write` and run `node tests/road-ramps.mjs`. It samples both arms every 20 cm at the centre and 3 m either side. A wheel can reach the rounded end of the deck before reaching the centreline joint.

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
