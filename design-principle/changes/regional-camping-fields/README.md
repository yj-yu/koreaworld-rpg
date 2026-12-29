# 사계절 캠핑 도장 / Four seasons camping passport

휴대폰의 지역 여행에서 여행 코스, 사계절 캠핑 도장을 선택하세요. 한 계절에 한 곳씩 서로 다른 시군구를 방문합니다. 지상에서 걸어서 120 m 안에 도착하면 도장을 받을 수 있습니다. 방문 지점끼리는 240 m 넘게 떨어져야 합니다. 계절은 게임에서 선택할 수 있습니다.

[한국문화정보원 캠핑 조사](https://www.data.go.kr/data/15111395/fileData.do)와 [한국관광공사 야영장 등록 현황](https://www.data.go.kr/data/15037499/fileData.do)을 이름, 주소 및 행정구역으로 대조했습니다. 서울 밖 138개 시군구 1,079곳이며 군 지역은 658곳입니다. 운영 계절과 시설은 2022년 기록입니다. 현재 영업이나 실제 출입 가능 여부는 보장하지 않습니다.

Choose a province to load a single page. The largest page is 14,272 bytes (5,667 gzip). Changing the season, type, district or amenity reuses the page. Each view shows at most four results. Closing the phone cancels loading. No new storage, tick work or map layers. Only four stamps and one target persist for the current game. Source and reproduction notes are in docs/CAMP-FIELDS.md.

## Phone measurements

Cost: Median 6.90 ms for the first local camping page to layout, 3.194 MB JS heap with the camping page open.

Desktop Chrome touch emulation 360 x 680. Three alternating pairs using a local server, two animation frames before forced GC, median JS heap bytes, DOM nodes and listeners. Filter times include layout and exclude painting. Each timing column shows median / p90 in ms over 150 events following eight warm-ups per context. Physical device and remote network performance were not measured.

| Path | Trail list | Search | First page | Filter | Visit 25 | After closing |
|---|---|---|---|---|---|---|
| Existing sports before | [2977276, 267, 47] | 0.35 / 0.70 | [3280624, 438, 41] | 1.05 / 1.30 | [3843896, 438, 41] | [3647672, 27, 30] |
| Existing sports after | [2974040, 269, 48] | 0.40 / 0.70 | [3278056, 438, 41] | 1.10 / 1.30 | [3843092, 438, 41] | [3646740, 27, 30] |
| Camping after | [2974040, 269, 48] | 0.45 / 0.70 | [3194224, 294, 41] | 0.30 / 0.30 | [3770648, 294, 41] | [3647108, 27, 30] |

The matched control repeats the same sports activity in both builds. The new camping activity has no equivalent in the old build. Its additional 24 openings and filtering exercise on-demand code. Camping heap after the first six reopens was 3,630,852 bytes. After closing, retained heap was +0.673 MB relative to the initial trail list. The ordinary list requested no camping files. The 25 camp selections made 25 data requests and loaded three JavaScript modules once. Neither filter made network requests.

## Screen comparison

Before c27944e4f04afc2c27dfa54634384111ba8f6478, After 6b8d7ce1f901ea704d2e9fdb93db714af1410396

The same regional phone panel at latitude 37.5 and longitude 127, with a fresh game in Korean or English. PC 1280 x 720 and mobile 320 x 640. The old build remains at the trail picker for the four new screens. The new build selects Gangwon, opens the nearest spring destination and checks in at the marker.

| View | Before | After | Diff |
|---|---|---|---|
|picker-ko pc|![picker-ko pc before](picker-ko/pc-before.png)|![picker-ko pc after](picker-ko/pc-after.png)|![picker-ko pc diff](picker-ko/pc-diff.png)|
|picker-ko mobile|![picker-ko mobile before](picker-ko/mobile-before.png)|![picker-ko mobile after](picker-ko/mobile-after.png)|![picker-ko mobile diff](picker-ko/mobile-diff.png)|
|passport-ko pc|![passport-ko pc before](passport-ko/pc-before.png)|![passport-ko pc after](passport-ko/pc-after.png)|![passport-ko pc diff](passport-ko/pc-diff.png)|
|passport-ko mobile|![passport-ko mobile before](passport-ko/mobile-before.png)|![passport-ko mobile after](passport-ko/mobile-after.png)|![passport-ko mobile diff](passport-ko/mobile-diff.png)|
|region-ko pc|![region-ko pc before](region-ko/pc-before.png)|![region-ko pc after](region-ko/pc-after.png)|![region-ko pc diff](region-ko/pc-diff.png)|
|region-ko mobile|![region-ko mobile before](region-ko/mobile-before.png)|![region-ko mobile after](region-ko/mobile-after.png)|![region-ko mobile diff](region-ko/mobile-diff.png)|
|detail-ko pc|![detail-ko pc before](detail-ko/pc-before.png)|![detail-ko pc after](detail-ko/pc-after.png)|![detail-ko pc diff](detail-ko/pc-diff.png)|
|detail-ko mobile|![detail-ko mobile before](detail-ko/mobile-before.png)|![detail-ko mobile after](detail-ko/mobile-after.png)|![detail-ko mobile diff](detail-ko/mobile-diff.png)|
|stamp-ko pc|![stamp-ko pc before](stamp-ko/pc-before.png)|![stamp-ko pc after](stamp-ko/pc-after.png)|![stamp-ko pc diff](stamp-ko/pc-diff.png)|
|stamp-ko mobile|![stamp-ko mobile before](stamp-ko/mobile-before.png)|![stamp-ko mobile after](stamp-ko/mobile-after.png)|![stamp-ko mobile diff](stamp-ko/mobile-diff.png)|
|picker-en pc|![picker-en pc before](picker-en/pc-before.png)|![picker-en pc after](picker-en/pc-after.png)|![picker-en pc diff](picker-en/pc-diff.png)|
|picker-en mobile|![picker-en mobile before](picker-en/mobile-before.png)|![picker-en mobile after](picker-en/mobile-after.png)|![picker-en mobile diff](picker-en/mobile-diff.png)|
|passport-en pc|![passport-en pc before](passport-en/pc-before.png)|![passport-en pc after](passport-en/pc-after.png)|![passport-en pc diff](passport-en/pc-diff.png)|
|passport-en mobile|![passport-en mobile before](passport-en/mobile-before.png)|![passport-en mobile after](passport-en/mobile-after.png)|![passport-en mobile diff](passport-en/mobile-diff.png)|
|region-en pc|![region-en pc before](region-en/pc-before.png)|![region-en pc after](region-en/pc-after.png)|![region-en pc diff](region-en/pc-diff.png)|
|region-en mobile|![region-en mobile before](region-en/mobile-before.png)|![region-en mobile after](region-en/mobile-after.png)|![region-en mobile diff](region-en/mobile-diff.png)|
|detail-en pc|![detail-en pc before](detail-en/pc-before.png)|![detail-en pc after](detail-en/pc-after.png)|![detail-en pc diff](detail-en/pc-diff.png)|
|detail-en mobile|![detail-en mobile before](detail-en/mobile-before.png)|![detail-en mobile after](detail-en/mobile-after.png)|![detail-en mobile diff](detail-en/mobile-diff.png)|
|stamp-en pc|![stamp-en pc before](stamp-en/pc-before.png)|![stamp-en pc after](stamp-en/pc-after.png)|![stamp-en pc diff](stamp-en/pc-diff.png)|
|stamp-en mobile|![stamp-en mobile before](stamp-en/mobile-before.png)|![stamp-en mobile after](stamp-en/mobile-after.png)|![stamp-en mobile diff](stamp-en/mobile-diff.png)|
