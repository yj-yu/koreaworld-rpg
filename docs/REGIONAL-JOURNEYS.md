# 지역 여행 / Local trips

## 한국어

**내 일정**에서 일정 시작을 누르면 다른 탭에서도 다음 목적지를 볼 수 있습니다. 방문 순서대로 산지는 화물 접수, 항구는 방문 확인이나 승하선, 여행 코스는 해당 구간 완주로 기록됩니다. 이전에 완주한 같은 버전의 구간은 상세 화면을 열어 확인할 수 있습니다. 진행 종료는 목록을 남겨 두고 일정의 진행 표시만 지웁니다. 이 표시는 별도 보상을 지급하지 않습니다.

발자취에서 **내 일정**을 열어 캐릭터마다 최대 8곳을 순서대로 저장할 수 있습니다. 첫 장소는 현재 위치에서, 그 뒤에는 마지막으로 담은 곳에서 가까운 순서로 추천합니다. 번호와 색은 순서와 활동 종류를 나타냅니다. 거리는 직선으로 재므로 실제 도로 거리나 항해 경로로 해석할 수 없습니다. 두 항구를 연달아 담고 첫 항구를 열면 연결 가능한 경우 다음 항구까지 미리 선택합니다. 일정 변경은 진행 중인 거래나 여객선 승선을 취소하지 않습니다.

산지 비교에서 장날과 품질 하락을 고려한 보상을 비교합니다. 거리당 보상은 운임이나 대기 시간을 빼지 않습니다. 지역 통계에는 5일 전망이 있습니다. 여행 코스에서 연결된 구간을 고르면 출발 전에 다음 구간 자동 기록을 선택할 수 있습니다. 다음 구간의 시작점이 이어지고 미방문 상태일 때만 기록을 넘깁니다.

휴대폰(I)의 생활 폴더에서 지역 여행을 엽니다. 산지 장터는 가까운 산지를 먼저 표시합니다. 완도에서 다시마를 골라 섬 배송을 맡고 완도항에서 인계한 다음 섬과 항구 탭을 열어 청산도 도청항으로 이동해 보세요. 도착하면 휴대폰에서 하선하고 장터에서 화물을 정산합니다. 선박 자체의 소포와 조합 출하는 별개입니다.

여행 코스는 구간을 선택한 후 출발점에서 시작합니다. 걷거나 자전거로 이동할 때 휴대폰을 닫아도 진행을 확인합니다. 캐릭터를 바꾸면 추적을 중지합니다. 새로 접속하면 여행 코스에서 걷던 구간을 선택하세요. 발자취는 최근 48개의 활동과 장소 조합을 이 기기에 저장합니다. 발자취에서 다시 길 안내를 받아도 보상은 생기지 않습니다.

[산지 장터](RURAL-TRADE.md)와 [경로 자료](trails.md)를 참고하세요. 실제 교통이나 등산 안내로 사용할 수 없습니다. 운항 시간은 모두 추정치입니다. 기항지 사이의 해상 궤적은 그리지 않습니다.

### 두루누비 선택 입력

현재 배포 자료는 OSM 기반입니다. [한국관광공사 두루누비](https://www.data.go.kr/data/15101974/openapi.do)에서 인증키로 취득한 GPX를 추가하려면 현재 통행 가능 여부와 이용 조건을 검토한 뒤 아래 형식으로 검토 파일을 만듭니다. GPX와 같은 폴더에 두고 아래 명령으로 다시 만듭니다. 예시는 입력 형식이며 실제 코스나 출입 허가를 증명하지 않습니다. 생성 후 새 이름을 영어 사전에 추가하고 전체 구간 검사를 실행합니다.

## English

Choose **Start trip** in My itinerary to see the next stop across tabs. Stops advance in order on shipment pickup, a pier check-in or boarding and landing, or completion of a trail stage. Open the details of a previously completed stage to confirm its certificate for the same revision. End trip clears progress while preserving the stop list. This checklist never pays a second reward.

Open **My itinerary** in the Journal to save up to eight stops per character. Suggestions use the current location for the first stop and the last planned stop thereafter. Numbers show visit order and colors distinguish activities. Distances are straight-line estimates. Two consecutive ports can preselect a connection when you open the first port. Editing a plan does not cancel active shipments or ferry trips.

Compare shipment rewards after market dates and quality loss. Points per kilometre exclude waiting times and fares. See the five-day outlook under regional statistics. Trail tracking can continue onto the next unvisited stage when its start meets the current endpoint. Select this option before recording.

Open Local trips in the Life folder on the phone (I). Try a cooperative island shipment from Wando. Transfer the shipment at Wando Port and use Islands to travel to Cheongsando. Reopen the app to disembark and return to Produce to settle the shipment. Ferry parcels have their own stamp book.

Select a trail stage and start at the trailhead. Tracking continues with the phone put away. Switching characters stops tracking. After a reload, resume from unfinished stages. Journal keeps the last 48 distinct activity and place pairs on this device. Its navigation links confer no rewards.

See [produce](RURAL-TRADE.md) and [trail data](trails.md). Times are estimates, no marine tracks are drawn and this is not a real travel guide.

### Optional Durunubi input

The shipped stages use OSM. The optional importer takes GPX acquired via the authenticated [Korea Tourism Organization API](https://www.data.go.kr/data/15101974/openapi.do). Check current access and reuse terms, particularly in the border area. Put the reviewed manifest alongside the GPX outside the repository. The following illustrates the format only. Use the actual digest, add English names for newly published stages and run the full replay. Do not store keys in the manifest.

```json
{
  "source": "https://www.data.go.kr/data/15101974/openapi.do",
  "courses": [{
    "crsKorNm": "남파랑길 1코스",
    "file": "course.gpx",
    "publicAccessReviewed": true,
    "sha256": "<digest of the reviewed file>"
  }]
}
```

```sh
python -B tests/trails-gpx.py
python -B scripts/trails/bake.py CACHE --durunubi REVIEW.json
node tests/regional-trails.mjs --full
node tests/regional-itinerary.mjs
node tests/regional-progress.mjs
node tests/island-connections.mjs
node tests/regional-phone.mjs
node scripts/i18n-extract.mjs --check
```
