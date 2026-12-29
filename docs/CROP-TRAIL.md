# 농산물 산지 탐방 / Crop trail

도시 탐방에서 품목이나 시군을 검색해 한 품목을 고릅니다. 해당 시군의 인증번호가 세 개 이상인 품목만 표시합니다. 괄호 안의 수는 후보 시군 수이며 생산량, 농가 수, 판매량이나 현재 인증 여부를 나타내지 않습니다. 한 시군에서 같은 인증번호가 여러 행에 걸쳐 나타나도 같은 품목에는 한 번만 셉니다.

같은 시군의 게임 안내판을 목적지로 사용합니다. 안내판이 있는 읍면 자체에서 재배한다는 뜻이 아니며, 농가 주소나 판매장을 안내하지 않습니다. 게임 속 직선거리는 실제 도로 거리와 다릅니다. 지도 표시 또는 기존 이동 기능을 사용하거나 직접 걸어갈 수 있습니다. 안내판 35m 안에서 도보로 이 화면을 열고 도착을 기록하세요. 서로 다른 시군 세 곳을 방문하면 완료합니다. 후보가 한두 곳뿐이면 그곳만 방문하면 됩니다. 캐릭터를 바꾸거나 탐방을 종료하거나 페이지를 다시 열면 수집 기록이 사라질 수 있습니다.

## 출처와 제외 기준 / Sources and exclusions

[국립농산물품질관리원 GAP 인증농가 현황](https://www.data.go.kr/data/15050404/fileData.do), [농림축산식품 공공데이터 포털](https://data.mafra.go.kr/opendata/data/indexOpenDataDetail.do?data_id=20181019000000000974), [공공데이터포털 이용허락범위](https://www.data.go.kr/catalog/15050404/fileData.json). 2026-09-14 CSV, 파일 번호 10, 이용허락범위 제한 없음. 위 링크는 제작 자료이며 플레이 중 외부 사이트를 조회하지 않습니다.

- 원본 623,371행을 순차 처리합니다. 소재지에서 시군구까지만 추출하고 세종시와 전남광주통합특별시는 게임의 시군 구분으로 변환합니다. 주소 원문, 인증번호 원문, 면적, 생산계획량은 산출물에 넣지 않습니다.
- 인증번호 표기와 소재지 형식이 유효한 행에서 품목명을 그대로 구분합니다. 같은 작물의 세부 품목을 임의로 합산하지 않습니다. 인증번호 세 개 이상인 152개 지역, 134개 품목, 984개 조합을 추렸습니다.
- 게임에 이미 있는 읍면 안내판을 SGIS 경계에 대조합니다. 해당 시군 내에 일치하는 안내판이 없는 17개 지역, 73개 조합은 제외합니다. 13개 시도, 135개 시군(79개 군), 128개 품목, 911개 조합이 남습니다. 자료에 보이지 않는 지역에서 재배하지 않는다는 뜻은 아닙니다.

The National Agricultural Products Quality Management Service register reports GAP certification records. Counts are distinct IDs for one exact product name in a district in the September 14, 2026 release. A certificate can cover multiple rows. The register cannot establish current certification status, farm counts, yields or availability. The public portal reports unrestricted use for this release. The English crop labels are editorial translations specific to this guide.

Only the 135 districts with both qualifying records and matching in-game boards appear. Each meeting point comes from the existing town placement reader and SGIS boundary check. It represents its district, without identifying a farm, seller or production location within the district. The default is an eup board where available, then town name and coordinates in ascending order. A district search prioritizes the matching district on the trail. Distances are straight lines in the game.

Open Crop trail in the city explorer, choose a crop, use the map or travel controls, then reopen on foot within 35 m to check in. Visit up to three distinct districts. Crops with fewer districts require all of them. A single trail lives in the current character session. Reloading, ending the trail or switching characters may clear it. The feature adds no saved rewards, permanent map layer or background polling.

## 재생성과 검사 / Reproduction

```sh
python -B scripts/regional-services/crop-register.py --download --check
python -B tests/crop-register.py
node scripts/regional-services/crop-trail.mjs --check
node tests/crop-trail.mjs
node tests/crop-trail-ui.mjs
```

The first command checks the live license, release link, file digest, headers and aggregate. The rest run offline. Remove the check flag to regenerate each output in order. Review the release, license, pinned metadata, scoped English names and board eligibility when updating. The game reads only the small derived JSON after opening this guide. The public source links and district aggregates stay outside the web build.
