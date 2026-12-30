# 산지 장터 / Rural trade

## 한국어

휴대폰의 지역 여행에서 산지 장터를 열고 산지와 품목을 고른다.
거점에서 170m 안으로 들어오면 도매, 오일장 또는 일부 섬으로 화물을 맡을 수 있다.
목적지에 도착한 뒤 다시 장터를 열고 납품한다. 도매 거래는 상시 접수한다.
제주에서 육지로 출하할 때는 제주항과 목포항에 차례대로 들른다.
완도에서 청산도, 고흥에서 거문도, 제주에서 추자도로 보내는 의뢰도 있다.
승선은 별도다. 빠른 이동으로도 도착할 수 있어 이 기록은 실제 승선 증명이 아니다.

### 거래 비교

산지 비교에서 이번 운반 수단과 작업자 교대, 배정량에 맞는 최대 짐을 비교한다.
지금 열린 곳만 보거나 납기 전에 열리는 장까지 포함할 수 있다.
보상순은 조합 포인트, 거리당 보상순은 현재 위치에서 출발해 산지와 각 거점을 거쳐
판매처로 가는 직선 거리의 합을 기준으로 한다. 도로 사정, 운임, 배를 기다리는 시간과
이동 시간은 제외하므로 영업 종료가 가까우면 장날을 다시 확인해야 한다.
의뢰 선택은 예약이 아니다. 산지 도착 시 실제 여건에 맞게 상차 한도를 다시 계산한다.

지역 통계의 5일 전망은 같은 시각에 새로 출하할 때의 가격과 물량이다.
반면 납품일별 예상 보상은 한 번 맡은 짐을 보관한 뒤 팔 때의 예상치다.
오일장은 개장일만 보여 주고 보관 중에는 품질이 낮아진다. 출하 후 달이 바뀌어도
화물의 종류와 수확 일손 보상은 바뀌지 않는다.

### 영수증과 주간 실적

영수증에는 최근 납품 12건의 실제 게임 정산 결과가 남는다. 생산자 판매액은 품질 조정 후
단가에 수량을 곱한다. 판매 수수료는 판매액 1천 원당 1점이며 소수점은 버린다.
같은 산지와 판매처 조합의 거리 보상은 정산일마다 첫 납품에만 적용한다.
첫 정산에서는 판매액의 1천 원 미만 잔액도 거리 3 km당 1점과 합산해 버림 처리한다.
수확에 참여한 경우에는 상자당 2점이 추가된다. 이전 경로를 다시 열어도 보상은 생기지 않는다.

지역 통계의 7일 차트는 해당 품목의 거점 공급 중 내 화물이 차지한 비중을 보여 준다.
납품을 마친 화물을 최초 출하일에 집계해 보관 후 판매한 물량도 같은 날의 공급량과 비교한다.
과거 누계에 날짜를 소급하지 않는다. 영수증과 주간 실적은 서로 독립적으로 갱신한다.

### 데이터와 추정

- [제주특별자치도 권역별 농산물산지유통센터 현황](https://www.data.go.kr/data/15110828/fileData.do),
  2022년 11월 3일 기준, 이용허락범위 제한 없음. CSV 39행의 번호와 위도, 경도만 사용했다.
  18번과 32번의 좌표가 같아 18번만 남겼다. 원본 번호를 유지하고 사업자명, 주소, 지도 링크는 제외했다.
  21번이 기본 집하점이다. 현 영업 여부나 감귤 취급을 확인한 자료는 아니다.
- 오일장은 기존 `journey/market-data.js`의 시장명, 날짜 끝자리, 추정 좌표와 영업시간을 쓴다.
  항구는 `journey/islands/piers.js`의 육상 접점이다. 항로별 화물 취급을 보장하지 않는다.
- 품목은 기존 `countryside/roadside/crops.js`의 노점 작물과 지역 특산물을 참고했다.
  출하 가능 월은 월 단위 추정이며 노점 판매 기간과 다르다. 농장과 출하 담당자는
  `npc/population-clock.js`의 일과 규칙을 쓰는 가상 작업자다. 어장과 축사는 별도 추정 교대다.
  지도에 새로운 인물이나 건물을 배치하지 않는다.
- 산지 18곳과 도매 소비지는 지역 중심의 가상 인수 구역이다. 일별 생산, 이월 물량,
  수요, 가격, 작황 피해, 운송 보수와 기한은 게임 모형이다. 실제 재해나 시세 안내가 아니다.
  소비지의 수요와 산지의 공급이 가격을 바꾸고 배송이 늦어지면 품질 할인이 붙는다.
  판매액은 생산자 몫이다. 조합 포인트는 이 활동에만 쌓이고 생활비로 쓸 수 없다.

### 저장과 확인

화면을 열거나 갱신하고 거래할 때만 계산한다. 이월 재고는 앞선 이틀까지만 본다.
`seoulworld-rpg.rural.v1`에 몸별 배정량, 화물 한 건, 지역별 누계와 포인트를 기록한다.
구버전 게임에서 키가 없으면 빈 장부로 시작한다. 손상됐거나 지원하지 않는 버전은 덮어쓰지 않는다.
보상은 현재 위치, 날짜, 작업 시간, 순서, 장날을 검사한 뒤 산출한다.
브라우저의 로컬 기록이므로 직접 수정한 저장 파일까지 인증할 수는 없다.

## English

Open the rural market in Regional Travel on the phone. Choose a source and product.
Within 170 m, accept a wholesale, five-day market or island delivery. Reopen the market
at the destination to settle. Wholesale accepts deliveries at all hours. Mainland loads
from Jeju require check-ins at Jeju and Mokpo in order. Island options link Wando to
Cheongsando, Goheung to Geomundo and Jeju to Chujado. Boarding is separate. Fast travel
also counts, so a check-in does not prove passage.

### Comparing orders

Compare uses current vehicle capacity, shifts and unclaimed stock to rank full loads.
Filter for buyers open now or those opening before the deadline. The points-per-km
ranking includes the approach to pickup and all stops, using direct distances.
It excludes travel time, traffic, fares and ferry waits. Check closing times before
departing. Choosing a load does not reserve it. The loading limit is checked again
on arrival.

The five-day forecast in Regional statistics compares new pickups at the same time
each day. The delivery-date breakdown instead compares holding one lot. It shows
only eligible market days and applies quality losses while keeping the original
product and harvest bonus across month boundaries.

### Receipts and weekly totals

Receipts retain the last 12 completed sales at their actual game settlement values.
The quality-adjusted unit price times the quantity is the producer's revenue. The
commission awards one point per whole 1,000 won. The first delivery per origin and
buyer channel each settlement day also earns one point per 3 km. Fractional commission
and distance points are combined before rounding down on this first delivery.
Harvesting earns two additional points per crate. Reviewing a route never pays again.

The regional chart compares delivered kilograms to the same product's depot supply
over seven days. Completed deliveries count toward the original pickup date, even
after a hold. No dates are inferred from legacy lifetime totals. Weekly amounts are
tracked separately from the shorter receipt list.

### Data and estimates

- [Jeju Province agricultural distribution centres](https://www.data.go.kr/data/15110828/fileData.do),
  2022-11-03 snapshot, unrestricted use. Only row ID and coordinates were retained from
  39 CSV rows. Rows 18 and 32 coincide, so 18 represents both. The default is 21.
  Names, addresses and external map links are omitted. Current operations and citrus
  handling were not verified.
- Market names, date digits and estimated locations and hours come from
  `journey/market-data.js`. Port arrivals use the onshore points in
  `journey/islands/piers.js`. Freight acceptance on these routes is fictional.
- Local specialities include existing roadside products from
  `countryside/roadside/crops.js`. Estimated shipping months differ from roadside sales.
  Representative farm leaders and clerks use schedules from `npc/population-clock.js`.
  Fisheries and livestock have separate estimated rotations. No world actors or buildings
  are spawned.
- The 18 origins and wholesale destinations are simulated collection areas.
  Daily production, carryover, demand, weather losses, prices, fees and deadlines are
  game estimates. No live price or disaster feed is used. Supply and destination demand
  influence rates. Late arrivals before expiry receive a quality discount. Producers keep
  the proceeds. Co-op points belong to this activity only.

### Persistence and replay

Only opening, refreshing or interacting with the panel evaluates the model. Carryover
looks back at most two days. `seoulworld-rpg.rural.v1` stores one active lot, daily
allocations, points and cumulative regional totals per body. Missing keys start empty.
Invalid and unsupported files are left untouched. Position, date, shift, stop order
and market hours are checked before settlement. A local ledger cannot authenticate
manually edited saves.

Run `node tests/rural-economy.mjs` for deterministic replays and
`node tests/rural-handset.mjs` with Playwright Chromium for a synthetic phone session.
Set `RURAL_CHROME` to a local Chrome executable if the bundled browser is unavailable.
