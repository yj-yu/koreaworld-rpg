# 시군별 나들이 / District outings

지방 여행 수첩에서 권역을 고른 뒤 시군과 방문지 이름으로 찾거나 주제를 고릅니다. 시군별 도장에서 한 시군을 고르면 그곳을 지나는 코스가 나옵니다. 이웃 코스는 양쪽 시군 기록에 들어가지만 전체 도장은 하나입니다.

Filter by district, stop, theme, remaining trips or the stamp book. A linked route counts in both districts but awards one stamp. The next target is restored by ID and stop index. New outings use passOutings so completing them never evicts a legacy passStamps entry.

## 형식 / Schema

`public/journey/regional-pass/outings/<region>.json` stores the stable save ID, theme, Korean and English district pairs, ordered stops and the provider group per row. Stops are [Korean name, English name, WGS84 latitude, longitude]. Preserve IDs and order for active trips. Only the selected region is fetched.

이 폴더의 같은 이름 파일은 행별로 저장 ID와 방문 순서대로 출처 코드와 원자료 키를 담습니다. 수집 당시 명칭과 발행기관 코드, 관리번호 또는 기준일과 주소로 대조할 수 있습니다. 게임은 원본 파일과 연락처를 받지 않습니다.

Each evidence row here starts with the itinerary ID. Each subsequent pair identifies the source and its record in stop order. The reference is a catalogue number, management ID, or issuer and date with a name or address.

## 자료 / Sources

- 국가유산청 Korea Heritage Service, [국가유산 목록 / Heritage catalogue](https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1) (`khs`, ccbaCpno)
- 소상공인시장진흥공단 SEMAS, [전통시장 / Traditional markets](https://www.data.go.kr/data/15012894/standard.do)
- 지자체와 교육청 Local governments and education offices, [박물관과 미술관 / Museums](https://www.data.go.kr/data/15017323/standard.do), [도서관 / Libraries](https://www.data.go.kr/data/15013109/standard.do), [도시공원 / Parks](https://www.data.go.kr/data/15012890/standard.do)
- 지자체 등 Public agencies, [관광지 / Attractions](https://www.data.go.kr/data/15021141/standard.do), [관광안내소 / Visitor centres](https://www.data.go.kr/data/15013112/standard.do), [휴양림 / Recreation forests](https://www.data.go.kr/data/15013111/standard.do)
- [공공데이터포털 이용정책 / Portal reuse terms](https://www.data.go.kr/ugs/selectPortalPolicyView.do). 숫자 코드는 표준데이터 번호입니다. Numeric codes identify each data standard. Per-row issuer codes and dates are retained where available.

## 검수 / Checks

9개 도의 153개 시군마다 다른 시군으로 넘어가지 않고 완주할 수 있는 코스가 있습니다. 단일 시군 310개와 이웃 시군 113개를 합쳐 423개입니다. 시군 안에서는 세 곳을 잇고 구간별 직선거리 10km 이하와 총 15km 이하로 골랐습니다. 이웃 코스는 각 시군 두 곳씩, 시군 안에서 5km 이내, 시군 간 32km 이내입니다.

신안군 코스는 흑산도 안에서 예리항 관광안내소, 진리 지석묘군, 흑산성당을 잇습니다. 영덕군은 해맞이길의 관광안내소에서 출발합니다. 동명 안내소와 구분하기 위해 출처에 도로명 주소를 함께 기록했습니다.

All 153 districts across the nine provinces have at least one self-contained outing. The 310 local routes and 113 links share some stops. The Sinan course stays on Heuksando. The Yeongdeok information centre is identified by street address because the source includes another centre with the same name.

The initial screen compared six-decimal coordinates and district addresses against source extracts and checked for an ordinary game road within 120 m with dry terrain samples. This cannot guarantee admission, opening hours or road connectivity. Distances sum straight segments. Recheck the source and map before replacing a stop.

```sh
node tests/regional-pass.mjs
node tests/outings-ui.mjs
node tests/district-outings.mjs
```
