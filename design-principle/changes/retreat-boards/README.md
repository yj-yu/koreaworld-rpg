# 휴양림과 온천 안내판 / Forest and hot spring notices

Before 9e2525453cfc19167a24f45cd7651ef4ffaf0ab2, After 8bb8a79d223ceed6ccd82ebaa30f9ac1df33dcfe

기존 게임 달력 기준으로 휴양림 입장료와 정기 휴무, 족욕장 운영 여부를 안내합니다. 다른 인물로 전환하거나 현장에서 떠나면 이전 버튼으로 좌석을 차지할 수 없습니다. 요금 자료가 없는 곳은 무료라고 표시하지 않습니다. 게임의 운영 규칙이며 실제 시설의 실시간 안내는 아닙니다.

The existing 185 retreats use the game calendar. The board reads out the applicable forest fee or closure, and public foot bath availability. These are game rules. Unknown fees remain unknown. A stale tap cannot take a closed seat or interrupt another visitor. Leaving a region releases its detailed layouts.

Chrome, PC 1280×720 and touch 360×680. The isolated npm run ui:visual scenario uses the same game data, retreat builder, interaction provider, localization, toast markup and CSS on each side. It displays the toast on a neutral background without the game world. Both views show Wednesday 14 October 2026 at noon KST, with clear weather and low detail. Additional checks exercise a Tuesday closure, free admission and a closed night bath.

같은 위치와 시각을 고정해 유명산과 유성온천 안내문만 비교했습니다. 전체 장면과 실기기 성능을 측정한 결과는 아닙니다.

| View | Before | After | Diff |
|---|---|---|---|
| forest-ko pc | ![forest-ko pc before](forest-ko/pc-before.png) | ![forest-ko pc after](forest-ko/pc-after.png) | ![forest-ko pc diff](forest-ko/pc-diff.png) |
| forest-ko mobile | ![forest-ko mobile before](forest-ko/mobile-before.png) | ![forest-ko mobile after](forest-ko/mobile-after.png) | ![forest-ko mobile diff](forest-ko/mobile-diff.png) |
| forest-en pc | ![forest-en pc before](forest-en/pc-before.png) | ![forest-en pc after](forest-en/pc-after.png) | ![forest-en pc diff](forest-en/pc-diff.png) |
| forest-en mobile | ![forest-en mobile before](forest-en/mobile-before.png) | ![forest-en mobile after](forest-en/mobile-after.png) | ![forest-en mobile diff](forest-en/mobile-diff.png) |
| bath-ko pc | ![bath-ko pc before](bath-ko/pc-before.png) | ![bath-ko pc after](bath-ko/pc-after.png) | ![bath-ko pc diff](bath-ko/pc-diff.png) |
| bath-ko mobile | ![bath-ko mobile before](bath-ko/mobile-before.png) | ![bath-ko mobile after](bath-ko/mobile-after.png) | ![bath-ko mobile diff](bath-ko/mobile-diff.png) |
| bath-en pc | ![bath-en pc before](bath-en/pc-before.png) | ![bath-en pc after](bath-en/pc-after.png) | ![bath-en pc diff](bath-en/pc-diff.png) |
| bath-en mobile | ![bath-en mobile before](bath-en/mobile-before.png) | ![bath-en mobile after](bath-en/mobile-after.png) | ![bath-en mobile diff](bath-en/mobile-diff.png) |
| closed-ko pc | ![closed-ko pc before](closed-ko/pc-before.png) | ![closed-ko pc after](closed-ko/pc-after.png) | ![closed-ko pc diff](closed-ko/pc-diff.png) |
| closed-ko mobile | ![closed-ko mobile before](closed-ko/mobile-before.png) | ![closed-ko mobile after](closed-ko/mobile-after.png) | ![closed-ko mobile diff](closed-ko/mobile-diff.png) |
| closed-en pc | ![closed-en pc before](closed-en/pc-before.png) | ![closed-en pc after](closed-en/pc-after.png) | ![closed-en pc diff](closed-en/pc-diff.png) |
| closed-en mobile | ![closed-en mobile before](closed-en/mobile-before.png) | ![closed-en mobile after](closed-en/mobile-after.png) | ![closed-en mobile diff](closed-en/mobile-diff.png) |
| free-ko pc | ![free-ko pc before](free-ko/pc-before.png) | ![free-ko pc after](free-ko/pc-after.png) | ![free-ko pc diff](free-ko/pc-diff.png) |
| free-ko mobile | ![free-ko mobile before](free-ko/mobile-before.png) | ![free-ko mobile after](free-ko/mobile-after.png) | ![free-ko mobile diff](free-ko/mobile-diff.png) |
| free-en pc | ![free-en pc before](free-en/pc-before.png) | ![free-en pc after](free-en/pc-after.png) | ![free-en pc diff](free-en/pc-diff.png) |
| free-en mobile | ![free-en mobile before](free-en/mobile-before.png) | ![free-en mobile after](free-en/mobile-after.png) | ![free-en mobile diff](free-en/mobile-diff.png) |
| night-ko pc | ![night-ko pc before](night-ko/pc-before.png) | ![night-ko pc after](night-ko/pc-after.png) | ![night-ko pc diff](night-ko/pc-diff.png) |
| night-ko mobile | ![night-ko mobile before](night-ko/mobile-before.png) | ![night-ko mobile after](night-ko/mobile-after.png) | ![night-ko mobile diff](night-ko/mobile-diff.png) |
| night-en pc | ![night-en pc before](night-en/pc-before.png) | ![night-en pc after](night-en/pc-after.png) | ![night-en pc diff](night-en/pc-diff.png) |
| night-en mobile | ![night-en mobile before](night-en/mobile-before.png) | ![night-en mobile after](night-en/mobile-after.png) | ![night-en mobile diff](night-en/mobile-diff.png) |

## 이동 후 정리 / Layout lifetime

Cost: No new requests during the layout pass. After a warm-up, each side visited all 185 retreat centers in six fresh datasets. The test disabled the live scene for this layout-only pass. Heap is the change in Chrome JS heap after forced GC, divided by six. Travel is median time per center across the six trips. Stationary is the median time per call in 30 batches of 200 local queries. These are isolated desktop Chrome measurements using low detail, including a mobile viewport. They do not measure device frame rate.

| View | Revision | Retained pieces | Heap change (bytes) | Travel (ms) | Stationary (ms) | New requests |
|---|---|---:|---:|---:|---:|---:|
| pc | before | 2830 | 617833 | 0.0162 | 0.0150 | 0 |
| pc | after | 0 | 6223 | 0.0054 | 0.0050 | 0 |
| mobile | before | 2830 | 617856 | 0.0162 | 0.0150 | 0 |
| mobile | after | 0 | 6216 | 0.0054 | 0.0050 | 0 |

저사양 모드에서 185곳을 순회한 뒤 참조가 남은 배치 조각은 2,830개에서 0개로 줄었습니다. 여섯 번의 순회 후 GC를 거친 JS 힙 변화량을 회당으로 환산했습니다. 측정 구간에 추가 요청은 없었습니다.

## 검증 / Verification

소스 8bb8a79d를 기준으로 달력, 자리 점유, 방문자 전환과 이동, 현장 안내, 배치 정리 및 영어 사전을 검사했습니다. 통합 검사는 0d14b644 기반이며 위 대조 화면은 별도로 최신 main과 비교했습니다.

Checked the retreat calendar, placements, shapes, countryside game clock and English coverage. Hosted ci:related selected eight checks on 0d14b644. All passed. Local perf:quick, ui:verify in Korean and English and boot smoke passed on the same build. The screen comparison uses the Before revision above.
