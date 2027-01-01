# 서해 섬 여행 / West coast island journeys

Before 7096fe2687f0fe53932d2001485fa5b6d2731bbb, After 0598fccc4447e13c564548869ec782bd6dba1548

영광 향화도에서 송이도와 하낙월도로 가거나, 도초도에서 배를 갈아타고 우이도로 갈 수 있습니다. 인천과 대부도 양쪽에서 덕적도로 연결됩니다. 서해 섬 8곳과 항로 9개를 추가했습니다. 버스 데이터 4개 권역에는 승차와 하차가 모두 가능한 선착장 연결 5건을 반영했습니다.

The journal now shows six cards at a time. Search and filters cover all islands, including later pages. The phone shows the existing game ticket counters at Incheon, Sammok and Jangbong when loaded.

[해양수산부 항로](https://www.data.go.kr/data/15134237/fileData.do)와 [한국해양교통안전공단 선박](https://www.data.go.kr/data/15042771/fileData.do) 자료로 항로와 선종을 대조했습니다. 시각과 간격은 게임용 추정치입니다. 선착장 표시는 게임 속 육지 도로의 만남 지점으로, 실제 승선이나 차량 선적을 보장하지 않습니다.

See docs/WEST-COAST-ISLANDS.md for sources and limitations.

## 휴대폰 비교 / Phone comparison

게임 휴대폰을 별도 화면에서 열고 영광 향화도 위치와 10시 30분으로 고정했습니다. 기존 화면에는 이 출발지가 없어 가까운 기존 항구와 빈 검색 결과가 표시됩니다. 도감의 이전, 다음 전환과 항구명 검색 후 경로 선택을 양 언어에서 확인했습니다.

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
| before | 16 | 4698864 | 408 | 82 | 92744 | 3.75 | 7.30 |
| after | 6 | 4670584 | 240 | 64 | 56328 | 2.00 | 3.90 |
