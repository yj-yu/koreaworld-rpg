# 지방 공원과 도서관 위치 검증

[전국도시공원정보표준데이터](https://www.data.go.kr/data/15012890/standard.do)의
관리번호, 제공기관명, 모든 기재 주소가 가리키는 지자체와 공표 좌표의
시군구가 일치하는지 대조했다. 불일치가 확인된 9개 지점은 원본에 남기고
지도 검색과 운동장 목적지에서 제외한다. 폐쇄를 뜻하지 않는다.
공식적인 새 좌표 없이 추정 위치로 옮기지 않는다.

| 원문 지자체 | 기준일 | 관리번호 | 좌표상 관할 | 공식 경계까지 게임 내 거리 |
|---|---|---|---|---|
| 경남 양산시 | 2026-11-20 | 48330-00149, 48330-00152부터 48330-00157까지 | 부산 부산진구 6곳, 사상구 1곳 | 9,442~11,093 m |
| 울산 동구 | 2026-07-01 | 31170-00036 | 부산 기장군 | 24,032 m |
| 경북 구미시 | 2026-04-02 | 47190-00175 | 경북 상주시 | 11,649 m |

The [portal metadata](https://www.data.go.kr/catalog/15012890/fileData.json)
specifies 이용허락범위 제한 없음. The reader checks the title, terms and
edition against the archived source. Only park IDs, dates, names and
published coordinates are kept. Never copy contact details or address text.
The district polygons come from the existing Statistics Korea SGIS
administrative boundaries under KOGL Type 1, modified by
[vuski/admdongkor](https://github.com/vuski/admdongkor) under CC BY 4.0.

Only the reviewed IDs are eligible. Reject the refresh if a park is missing,
duplicated, renamed, moved, or if a publisher or recorded address disagrees.
Check both the original and rounded projections. They must land within the
same other district and the original point must be over 2,000 game metres
from every segment of the declared municipality, including islands.
Borderline, reassigned, and ambiguous records require manual review.

## 포항시 도서관

[전국도서관표준데이터](https://www.data.go.kr/data/15013109/standard.do)의
2026-03-05 포항시 자료와 [문화체육관광부 작은도서관 운영 현황](https://www.data.go.kr/data/15152519/fileData.do)의
2026-11-11 자료는 비학산 작은도서관을 모두 북구 신광면으로 기록했다.
두 자료의 도로명 주소는 다르다. 원문 좌표는 반올림 전후 모두 남구 상대동에
있고 신광면 경계에서 약 10,709 게임 미터 떨어져 있다. 새 위치를 추정하지
않고 해당 핀만 검색에서 제외한다. 두 자료 모두 이용허락범위 제한 없음이다.

오류 핀에서 5m 거리에 있던 어린이영어도서관도 중복 판정으로 장서 검색에서
빠져 있었다. [포항시의회 제333회 자치행정위원회 회의록](https://council.pohang.go.kr/mnts/cnts/mnt/mntsViewer.php?schSn=6067)은
이 도서관이 뱃머리 5층에 있다고 확인한다. 도서관 자료 자체의 2026-03-05
등록값 43석과 27,492권을 표시한다. 현재 잔여 좌석이나 대출 가능 수량은 알 수 없다.

## Page impact

The archived rows still determine median splits and name cuts. Remove only
the exact matched rows before emitting leaves, then recalculate bounds,
counts, name ranges, landing checks and directory references. This avoids
moving unrelated destinations between downloads. For the baseline
8795bd9a5940, removing the points before spatial partitioning changed 29
of 32 park pages. Filtering at emission changes only the three containing
disputed parks. The library changes one spatial page. The combined
correction changes eight Korean name pages, eight Latin name pages and
seven initial pages. Only the Busan and Gyeongbuk district totals change.

| Published data | Before | After |
|---|---:|---:|
| Regional entries | 198,041 | 198,031 |
| Parks | 15,075 | 15,066 |
| Library map entries | 2,898 | 2,897 |
| Library collections | 951 | 952 |
| Gyeongbuk collections pack, bytes | 8,381 | 8,465 |
| Sports destinations | 3,551 | 3,547 |
| Busan activity pack, bytes | 3,267 | 3,052 |
| Regional pages | 1,549 | 1,549 |
| Largest regional page, bytes | 32,768 | 32,768 |

Across the 36 changed public files the total falls from 891,797 to
889,653 bytes. The Gyeongbuk collections pack is the only larger file.
Readers request it only after selecting the region. The existing search
and classification rules are unchanged. Korean, romanized and initial
queries for the two libraries still read one leaf each after the catalog.
The retained library uses its original seat and book counts only.

The Busan sports pack loses four exercise equipment targets. The other
15 provinces are unchanged. No consumer needs a new request or an extra
client-side filter. The nine pins have no park bus references.

## Recheck

Run the source comparison with network access. A changed edition needs
review before replacing the evidence. Keep the archived portal data intact.

```sh
python -B scripts/regional-services/review-park-pins.py --download --check
python -B tests/park-evidence.py
python -B scripts/regional-services/review-pohang-library.py --download
python -B tests/public-library-classification.py
node scripts/journey/reading-bake.mjs --check
node --test --test-concurrency=1 tests/regional-library-conflict.test.mjs tests/reading-catalog.mjs tests/search-education.test.mjs tests/connection-libraries.mjs
node scripts/regional-services/build.mjs --check
node scripts/regional-services/sports-pages.mjs --check
node --test --test-concurrency=1 tests/regional-park-conflicts.test.mjs tests/regional-catalog.test.mjs tests/regional-name-pages.test.mjs tests/regional-district-pages.test.mjs tests/search-park-types.test.mjs tests/search-park-play.test.mjs tests/sports-loop.mjs
```

After reviewing a replacement source edition, omit `--check` from the source
reader and both compilers, inspect the changed destinations, and repeat the
checks. If the municipality corrects a point, review removal of that ID
before refreshing the archive. A nearby point with a similar name cannot
serve as its replacement.
