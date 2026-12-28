# 지방 탐방과 도착역 이동 / Regional outings

Before `fc637ab328fe55bb361a2b53f6b78ead022cc334`

After `7d314f3fe92161c0d6a433392fcdceb7b29028a7`

두 버전 모두 같은 지역 도장 화면에서 시작합니다. 한국 시간 2026년 12월 12일 오전 10시로 고정했습니다. 문경역에서 나주역을 검색하고, 문경 코스를 완주한 기록으로 추가 산책을 확인한 뒤 주문진종합시장으로 이동합니다. 실제 게임 모듈과 데이터를 사용하며 이동은 좌표로 재현합니다. 데스크톱은 1280×720, 터치 화면은 390×844입니다. 변경 전에는 도착역에서 바로 연계 버스를 볼 수 없어 해당 단계에 철도 화면이 유지됩니다.

| 화면 | 기기 | 변경 전 | 변경 후 | 차이 |
|---|---|---|---|---|
| 나주역 도착 | pc | ![나주역 도착 pc before](rail-arrival/pc-before.png) | ![나주역 도착 pc after](rail-arrival/pc-after.png) | ![나주역 도착 pc diff](rail-arrival/pc-diff.png) |
| 나주역 도착 | mobile | ![나주역 도착 mobile before](rail-arrival/mobile-before.png) | ![나주역 도착 mobile after](rail-arrival/mobile-after.png) | ![나주역 도착 mobile diff](rail-arrival/mobile-diff.png) |
| 도착역 버스 | pc | ![도착역 버스 pc before](rail-onward/pc-before.png) | ![도착역 버스 pc after](rail-onward/pc-after.png) | ![도착역 버스 pc diff](rail-onward/pc-diff.png) |
| 도착역 버스 | mobile | ![도착역 버스 mobile before](rail-onward/mobile-before.png) | ![도착역 버스 mobile after](rail-onward/mobile-after.png) | ![도착역 버스 mobile diff](rail-onward/mobile-diff.png) |
| 문경 산책 | pc | ![문경 산책 pc before](walks/pc-before.png) | ![문경 산책 pc after](walks/pc-after.png) | ![문경 산책 pc diff](walks/pc-diff.png) |
| 문경 산책 | mobile | ![문경 산책 mobile before](walks/mobile-before.png) | ![문경 산책 mobile after](walks/mobile-after.png) | ![문경 산책 mobile diff](walks/mobile-diff.png) |
| 주문진 장날 | pc | ![주문진 장날 pc before](market-calendar/pc-before.png) | ![주문진 장날 pc after](market-calendar/pc-after.png) | ![주문진 장날 pc diff](market-calendar/pc-diff.png) |
| 주문진 장날 | mobile | ![주문진 장날 mobile before](market-calendar/mobile-before.png) | ![주문진 장날 mobile after](market-calendar/mobile-after.png) | ![주문진 장날 mobile diff](market-calendar/mobile-diff.png) |

# 추천 일정 / Suggested trips

Before #2240 at 9b61b520a0c03b278bcf0ad58a817c27ffe799e5
After 43722fb050c59638f80c86702a6debe9fea0c815

완도에서 오전 10시 30분에 새 캐릭터로 발자취의 내 일정을 열었다. 기존 검색에서는 완도 산지와 항구를 개별로 담는다. 추천 일정에서 산지에서 섬까지를 고르고 완도를 찾으면 청산도 도청항까지 한 번에 담는다. 돌아오는 배는 예약하지 않는다.

The regional phone fixture in Chromium starts at Wando, game time 10:30. Search for 완도 in the existing itinerary, then compare with the same query in island delivery suggestions. Mobile is 390 × 844 and PC is 1280 × 720. Orange pixels mark changes. The original comparison against main is included with #2240.
