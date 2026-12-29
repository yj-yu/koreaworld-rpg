# 읍면 마을과 생활시설 버스 연결 / Rural bus connections

Before 6de4021f38b678397b948b58cb3cb454a3c91966, After 927eb044ef69d49b2432948f8b083fe733ab4794

기차역과 터미널 연계 버스에서 읍면 생활권 버스를 연 다음 마을 어귀, 민박과 생활시설 보기를 선택하세요. 함평 터미널에서는 월야면 민박 간판으로, 함평역에서는 함평읍 체육시설로 이어지는 버스를 찾을 수 있습니다.

57개 시군구 288개 읍면의 1,018곳에 7,936개 방향별 노선 선택지를 추가했습니다. 이 중 20개 군에 264곳이 있습니다. 822곳은 같은 환승 지점에 평일 양방향 노선이 있습니다. 당일 귀가나 실제 영업은 보장되지 않습니다.

The new directory covers seven categories. Each link uses a documented stop sequence. The last stop must be in the same township and district as the pin for outbound trips. The first stop must meet the same condition for returns. Distances are straight lines on the game map. The existing 771 destinations and their 7,821 choices are unchanged. See docs/TOWNSHIP-BUSES.md for data sources and exclusions.

The 1,018 pins comprise 369 auto repair signs, 242 village entrances, 213 guesthouse signs, 98 sports facilities, 37 historical fishing sites, 30 community facilities and 29 farm equipment rental yards. The largest of the 202 files is 21,576 bytes or 6,631 bytes gzip.

A local Node check parsed each hub file, decoded its links and applied a weekday departure filter 20 times after four warm-ups. Over 4,040 runs the median was 0.012 ms and p90 was 0.044 ms. This check excludes disk reads, network, DOM and painting.

## 화면 비교 / Screen comparison

함평 터미널에서 2026년 5월 4일 정오로 고정했습니다. 기존 화면에서는 같은 터미널의 안내판과 상점을, 변경 화면에서는 마을과 생활시설을 선택했습니다.

Korean and English, Chrome at 1280 x 720 and touch emulation at 360 x 680. The fixture uses the game dialog, directory, stylesheet and data without rendering the world.

| View | Before | After | Diff |
|---|---|---|---|
| directory-ko pc | ![directory-ko pc before](directory-ko/pc-before.png) | ![directory-ko pc after](directory-ko/pc-after.png) | ![directory-ko pc diff](directory-ko/pc-diff.png) |
| directory-ko mobile | ![directory-ko mobile before](directory-ko/mobile-before.png) | ![directory-ko mobile after](directory-ko/mobile-after.png) | ![directory-ko mobile diff](directory-ko/mobile-diff.png) |
| routes-ko pc | ![routes-ko pc before](routes-ko/pc-before.png) | ![routes-ko pc after](routes-ko/pc-after.png) | ![routes-ko pc diff](routes-ko/pc-diff.png) |
| routes-ko mobile | ![routes-ko mobile before](routes-ko/mobile-before.png) | ![routes-ko mobile after](routes-ko/mobile-after.png) | ![routes-ko mobile diff](routes-ko/mobile-diff.png) |
| boarding-ko pc | ![boarding-ko pc before](boarding-ko/pc-before.png) | ![boarding-ko pc after](boarding-ko/pc-after.png) | ![boarding-ko pc diff](boarding-ko/pc-diff.png) |
| boarding-ko mobile | ![boarding-ko mobile before](boarding-ko/mobile-before.png) | ![boarding-ko mobile after](boarding-ko/mobile-after.png) | ![boarding-ko mobile diff](boarding-ko/mobile-diff.png) |
| directory-en pc | ![directory-en pc before](directory-en/pc-before.png) | ![directory-en pc after](directory-en/pc-after.png) | ![directory-en pc diff](directory-en/pc-diff.png) |
| directory-en mobile | ![directory-en mobile before](directory-en/mobile-before.png) | ![directory-en mobile after](directory-en/mobile-after.png) | ![directory-en mobile diff](directory-en/mobile-diff.png) |
| routes-en pc | ![routes-en pc before](routes-en/pc-before.png) | ![routes-en pc after](routes-en/pc-after.png) | ![routes-en pc diff](routes-en/pc-diff.png) |
| routes-en mobile | ![routes-en mobile before](routes-en/mobile-before.png) | ![routes-en mobile after](routes-en/mobile-after.png) | ![routes-en mobile diff](routes-en/mobile-diff.png) |
| boarding-en pc | ![boarding-en pc before](boarding-en/pc-before.png) | ![boarding-en pc after](boarding-en/pc-after.png) | ![boarding-en pc diff](boarding-en/pc-diff.png) |
| boarding-en mobile | ![boarding-en mobile before](boarding-en/mobile-before.png) | ![boarding-en mobile after](boarding-en/mobile-after.png) | ![boarding-en mobile diff](boarding-en/mobile-diff.png) |

## 모바일 측정 / Touch measurements

Cost: +0.4506 MB largest difference between median post-GC JS heap readings for the ordinary list, new list or closed dialog.

Three alternating pairs of isolated desktop Chrome contexts. Heap, DOM nodes and listeners are medians after forced collection. Each filter sample includes input handling and layout. Each row pools 150 samples after eight warm-ups in each context. These figures exclude screen paint and physical phone network conditions.

| List | Heap (B), nodes, listeners | Filter median / p90 (ms) |
|---|---|---|
| Before | [2667392, 1514, 88] | 0.80 / 1.20 |
| Existing list after | [2671040, 1516, 89] | 0.80 / 1.00 |
| Village list | [2780536, 1198, 69] | 0.80 / 0.90 |

The first village selection took a median 6.70 ms, measured from hub selection to card layout with a local server. The original list requested no village files. One optional catalog and one hub file were fetched on first use. Filtering issued no requests. After 12 additional switches and hub selections the village list measured [3242952, 1194, 68]. The control repeated the original hub selection and filters the same number of times. After closing the dialog the values were [2743616, 16, 26] before and [3194260, 16, 26] after. These paths differ because the old version has no village directory. In a separate stress check that used DOM clicks and repeated the village sequence 48 times, median heap after 12 and 48 repetitions was 3.19 and 3.21 MB. The median after close was 3.17 MB with 16 nodes and 26 listeners. The feature has a measurable first-use memory cost. These numbers do not establish physical device performance.
