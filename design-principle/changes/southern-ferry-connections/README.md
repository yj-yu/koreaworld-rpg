# 남해, 제주와 묵호 여객선 / Southern crossings and Mukho

Before 9e2525453cfc19167a24f45cd7651ef4ffaf0ab2, After 2a852946af95cc1625959567857fd784c1c1ea17

통영 가오치항에서 사량도 금평항으로 가거나 여수 신기항에서 금오도 여천항으로 이동할 수 있습니다. 제주에서는 운진항과 산이수동항 두 곳에서 마라도로 갑니다. 울릉도 사동항과 저동항을 육로로 연결해 묵호에서 들어가 강릉이나 포항으로 돌아올 수도 있습니다.

Nine sailing links, three on-island transfers and five bidirectional bus connections. The journal computes arrival times and leg counts without copying full paths for every destination.

[해양수산부 항로](https://www.data.go.kr/data/15134237/fileData.do), [기항지](https://www.data.go.kr/data/15147764/fileData.do), [한국해양교통안전공단 선박](https://www.data.go.kr/data/15042771/fileData.do) 자료를 대조했습니다. 시각과 배차 간격은 게임용 추정치입니다. 실제 운항과 차량 선적 가능 여부는 확인할 수 없습니다.

See docs/SOUTHERN-FERRIES.md for data limits and reproduction commands.

## 휴대폰 비교 / Phone comparison

통영 가오치항에서 오전 10시 30분으로 고정하고 출발지, 도감, 가오치 검색 결과를 촬영했습니다. 변경 후 사량도까지의 출발지가 가오치로 선택되는지 확인했습니다.

Chrome at 1280 x 720 and touch emulation at 360 x 680. Same player position, clock, languages and viewports. The neutral background isolates the phone. World rendering and physical devices are outside this comparison.

| View | Before | After | Diff |
|---|---|---|---|
| pier-ko pc | ![pier-ko pc before](pier-ko/pc-before.png) | ![pier-ko pc after](pier-ko/pc-after.png) | ![pier-ko pc diff](pier-ko/pc-diff.png) |
| pier-ko mobile | ![pier-ko mobile before](pier-ko/mobile-before.png) | ![pier-ko mobile after](pier-ko/mobile-after.png) | ![pier-ko mobile diff](pier-ko/mobile-diff.png) |
| journal-ko pc | ![journal-ko pc before](journal-ko/pc-before.png) | ![journal-ko pc after](journal-ko/pc-after.png) | ![journal-ko pc diff](journal-ko/pc-diff.png) |
| journal-ko mobile | ![journal-ko mobile before](journal-ko/mobile-before.png) | ![journal-ko mobile after](journal-ko/mobile-after.png) | ![journal-ko mobile diff](journal-ko/mobile-diff.png) |
| search-ko pc | ![search-ko pc before](search-ko/pc-before.png) | ![search-ko pc after](search-ko/pc-after.png) | ![search-ko pc diff](search-ko/pc-diff.png) |
| search-ko mobile | ![search-ko mobile before](search-ko/mobile-before.png) | ![search-ko mobile after](search-ko/mobile-after.png) | ![search-ko mobile diff](search-ko/mobile-diff.png) |
| pier-en pc | ![pier-en pc before](pier-en/pc-before.png) | ![pier-en pc after](pier-en/pc-after.png) | ![pier-en pc diff](pier-en/pc-diff.png) |
| pier-en mobile | ![pier-en mobile before](pier-en/mobile-before.png) | ![pier-en mobile after](pier-en/mobile-after.png) | ![pier-en mobile diff](pier-en/mobile-diff.png) |
| journal-en pc | ![journal-en pc before](journal-en/pc-before.png) | ![journal-en pc after](journal-en/pc-after.png) | ![journal-en pc diff](journal-en/pc-diff.png) |
| journal-en mobile | ![journal-en mobile before](journal-en/mobile-before.png) | ![journal-en mobile after](journal-en/mobile-after.png) | ![journal-en mobile diff](journal-en/mobile-diff.png) |
| search-en pc | ![search-en pc before](search-en/pc-before.png) | ![search-en pc after](search-en/pc-after.png) | ![search-en pc diff](search-en/pc-diff.png) |
| search-en mobile | ![search-en mobile before](search-en/mobile-before.png) | ![search-en mobile after](search-en/mobile-after.png) | ![search-en mobile diff](search-en/mobile-diff.png) |

## 반복 측정 / Repeated checks

Chrome에서 기존판과 변경판을 번갈아 세 번씩 열었습니다. 도감을 8번 열고 닫은 뒤 50번 반복했습니다. 반복 중 추가 네트워크 요청은 없었습니다. 실제 기기의 입력 지연은 측정하지 않았습니다.

Median post-GC JS heap and DOM counters across three sessions. Opening time measures the journal button handler through forced layout, excluding painting. Each timing sample pools 150 opens. The closing delta compares 58 cycles with eight warm-ups.

| Version | Cards | Journal heap (B) | Nodes | Listeners | Closing delta (B) | Median (ms) | p90 (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| before | 6 | 4697344 | 244 | 64 | 63340 | 1.50 | 2.00 |
| after | 6 | 4706624 | 242 | 64 | 63324 | 1.30 | 1.60 |

Cost: +0.0093 MB median post-GC JS heap with the island journal open in Chrome touch emulation.
