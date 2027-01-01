# 여수공항 도착 후 검색 / Searching after arrival at Yeosu Airport

- Before `114a414c55b41a9a395ad388696d1f27fa9dc7e1`
- After `6e7d600ae86047dd443a43db5a076bc0417104ad`
- Desktop 1280 × 720, touch emulation 390 × 844, Chrome, DPR 1.

여수공항 출구에서 역 탭을 선택하고 검색창을 닫았다가 다시 엽니다. 한국어로 `RSU 여행`, 영어로 `RSU trip`을 입력합니다. 이전에는 역 탭이 남아 결과가 없었습니다. 이제 전체 탭에서 순천만 명소 세 곳을 볼 수 있습니다. 창을 열기만 하거나 이번에 직접 역 탭을 선택하면 기존 필터를 유지합니다.

At the Yeosu Airport exit, select Station, KTX, close search and reopen it. Enter `RSU 여행` in Korean or `RSU trip` in English. The carried-over station filter used to hide all three Suncheon Bay stops. The complete itinerary query now shows them under All. Reopening alone or explicitly selecting Stations in this visit keeps the filter.

| 언어 / Language | 화면 / Device | Before | After | Diff |
| --- | --- | --- | --- | --- |
| 한국어 | Desktop | [Before](ko/pc-before.png) | [After](ko/pc-after.png) | [Diff](ko/pc-diff.png) |
| 한국어 | Touch | [Before](ko/mobile-before.png) | [After](ko/mobile-after.png) | [Diff](ko/mobile-diff.png) |
| English | Desktop | [Before](en/pc-before.png) | [After](en/pc-after.png) | [Diff](en/pc-diff.png) |
| English | Touch | [Before](en/mobile-before.png) | [After](en/mobile-after.png) | [Diff](en/mobile-diff.png) |

두 버전의 검색창과 스타일, 검색 모듈을 동일한 지역 데이터로 분리 실행해 `ui:visual`로 비교했습니다. 결과 목록의 가로 넘침은 없었습니다. 좁은 영문 탭 줄에서 마지막 탭 일부가 화면 밖으로 나오는 기존 동작은 유지됩니다. 게임 배경과 실제 휴대폰 키보드는 비교하지 않았습니다.

The ui:visual scenario isolated the search markup, styles and modules for both revisions using the same local data. Neither result list overflowed horizontally. The last tab remains partially offscreen on the narrow English tab strip. The scene behind the panel and physical phone keyboards were outside this comparison.
