# 동대구역에서 환승 없는 열차 찾기 / Direct trains from Dongdaegu

전국 검색에서 동대구역을 찾아 일정의 첫 장소로 넣었다. 새 시간표 버튼을 누르면 직통 도착역별 편수와 선택된 요일이 표시된다. 월요일 각계역을 선택하면 무궁화호 4301편과 1192편이 보인다. 2026년 9월 8일부터 11월 13일까지의 자료를 쓰며 실시간 운행 정보는 제공하지 않는다.

Search for 동대구역 and start the itinerary there. The new timetable button shows direct destinations, departure counts and the selected day. Select 각계역 (Gakgye) on Monday to see Mugunghwa 4301 and 1192. The schedule uses the September 8 to November 13, 2026 dataset and provides no live updates.

기존 화면에서는 도착역 목록과 시간표를 열 수 없어 두 비교 모두 같은 일정 화면을 기준으로 삼았다. 터치 화면의 도착역 목록은 아래로 스크롤된다.

The previous itinerary had no destination picker or timetable, so both comparisons use the same itinerary as the baseline. The destination list scrolls vertically on touch screens.

| 화면 / View | 기기 / Device | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- | --- |
| 일정 / Itinerary | PC | [Before](itinerary/pc-before.png) | [After](itinerary/pc-after.png) | [0.19%](itinerary/pc-diff.png) |
| 일정 / Itinerary | Touch | [Before](itinerary/mobile-before.png) | [After](itinerary/mobile-after.png) | [11.49%](itinerary/mobile-diff.png) |
| 도착역 / Destinations | PC | [Before](destinations/pc-before.png) | [After](destinations/pc-after.png) | [5.05%](destinations/pc-diff.png) |
| 도착역 / Destinations | Touch | [Before](destinations/mobile-before.png) | [After](destinations/mobile-after.png) | [8.94%](destinations/mobile-diff.png) |
| 시간표 / Timetable | PC | [Before](timetable/pc-before.png) | [After](timetable/pc-after.png) | [4.60%](timetable/pc-diff.png) |
| 시간표 / Timetable | Touch | [Before](timetable/mobile-before.png) | [After](timetable/mobile-after.png) | [8.66%](timetable/mobile-diff.png) |

- Before (origin/main) 90065502c2cee61868dec0f0c1d66a8a5b3f8745
- After 440a1d0a0326e6086f496e74c518ae5b4fccabcc

같은 브라우저 테스트 환경에서 실제 검색 창과 공용 패널 스타일을 불러왔다. 위치와 검색어를 고정하고 외부 지도와 3D 장면을 제외했다.

Both runs use the production search DOM and shared panel styles in the regional browser fixture with the same position and query. The external map and 3D renderer are excluded.

Chromium, npm run ui:visual, ko-KR, Asia/Seoul, PC 1280 × 720, touch 390 × 844, device scale 1.
