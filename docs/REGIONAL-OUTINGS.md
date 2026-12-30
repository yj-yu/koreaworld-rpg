# 지역 여행 추천 일정 / Suggested local trips

## 한국어

휴대폰의 지역 여행에서 발자취, 내 일정, 추천 일정 찾기를 차례로 연다. 지명이나 품목으로 검색한다. 마지막 장소가 새 일정의 첫 장소와 같으면 나머지만 추가한다. 이미 담은 장소를 다시 거치거나 8곳을 초과하는 조합은 제외한다. 최근 방문 제외는 이 기기에 남은 최근 발자취를 기준으로 한다.

- 완도를 검색해 완도, 완도항, 청산도 도청항을 한꺼번에 담는다. 일정 시작 후 산지를 열면 양쪽 항구가 일치할 때만 섬 배송이 선택된다. 물량과 기한은 거래 시점에 다시 확인한다. 항구 방문과 실제 화물 정산은 별개다.
- 산지 61곳에서 33개 품목을 취급한다. 일반 화물 외에 지원 품목은 얼음 무게를 더한 보냉과 하루 뒤 인수하는 산지 가공을 선택할 수 있다. 접수 전 수수료와 기한을 비교한다. 일일 처리 한도는 취소해도 돌아오지 않는다.
- 섬 나들이는 게임 시각으로 30분간 머물고 돌아오는 예시를 보여 준다. 귀항은 자동 예약되지 않는다. 섬과 항구 탭에서 환승, 막배, 육지로 나가는 경로와 기상 상태를 확인한다. 모든 시각은 게임 추정값이다.
- 걷기와 자전거는 같은 코스의 연속된 2~3구간 중 총 25km 이하를 찾는다. 여행 코스 탭의 하루 일정은 실제 게임 경로의 연결을 검사하고 오르막, 속도, 휴식과 시간에 맞춰 나눈다. 하루 목표만 달성하면 추적이 멈춘다. 구간 완주를 대신하지 않는다.

거리순 정렬은 직선거리 기준이다. 활동 사이의 이동 경로, 통행 가능 여부, 실제 배편과 시간을 보장하지 않는다. 휴대폰을 닫거나 캐릭터를 바꿔도 추천 목록에서 임의로 거래와 이동을 시작하지 않는다.

### 도매권별 생산 전망

산지 장터의 지역 통계에서 전국 생산과 장날 전망을 연다. 오늘부터 7일 중 하루를 고르고 도매권 14곳, 생산 분야, 품목을 바꿔 본다. 제철 생산량은 전체 생산량의 일부다. 이월 재고와 기상 피해량은 생산량에 다시 더하지 않는다. 품목마다 한 상자의 무게가 달라 합계는 원물 kg으로 표시한다. 월별 숫자는 제철인 산지와 품목 조합의 수다.

첫 배송 우선은 지금까지 정산한 적 없는 산지를 먼저 보여 준다. 장날 우선은 선택한 날짜와 현재 게임 시각을 기준으로 비교한다. 산지 통계 열기는 오늘의 개별 보고서로 돌아가며 화물 접수를 대신하지 않는다.

## English

Open Local trips, then the journal and itinerary. Search suggestions by place or product. The planner appends stops in one write, excluding repeats except a shared starting point. The recent filter checks this character's last 48 local entries. Suggestions never award money or certify a visit.

The Wando delivery pairs its origin with two specific ports. The trade screen verifies that pair before selecting island shipping. Compare ice weight, packing quotas, processing delay, payment and expiry before pickup. The island board estimates return windows and connections in game time. A return preview is not a booking. For walking and cycling, open the course to split a connected route into days. A day goal pauses tracking and cannot grant a full section certificate.

### Data and cost

The 43 additional meeting areas reuse settlement clusters in `public/data/kr-dong-points.json` (V-World GIS buildings, KOGL Type 1, Overture Maps and OpenStreetMap contributors, ODbL 1.0, and vuski/admdongkor 2025-04-01). See [data credits](../LICENSE-DATA.md). Seasonal crop groups come from the existing roadside calendar, fisheries from the game's harbour regions. These are simulated products and meeting areas, not measured output or surveyed facilities.

Suggestions load on demand and use the section catalog only. The day planner reads a bounded run and keeps the revision and settings in the existing character journal. On a stale revision, preview the route again. No new nationwide background update or subscription is required.

The optional national report groups production by 14 wholesale hubs and calculates only the selected day. The monthly calendar counts in-season origin and product pairs. Cargo comparisons include ice in carrying weight, while sales and production use net contents. When the five-day market theme is present, a matching active market can also accept a delivery within the original handoff radius. Name, province and trading days must all agree. Original game destinations, prices and saved deadlines remain valid.
