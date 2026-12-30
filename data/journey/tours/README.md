# 전국 시티 투어 / Nationwide city tours

시군별 파일에는 기존 투어가 없던 지역의 방문지만 저장합니다. 각 행은 도시 ID, 장소명, 위도, 경도, 종류, 출처 코드, 원자료 식별자 순서입니다. 경위도는 WGS84입니다. 주소와 기준일 또는 관리번호가 출처 확인용으로 남습니다. 공공데이터 원본과 연락처는 게임에 배포하지 않습니다.

Each provincial file contains only stops for cities without a legacy loop. Rows store city ID, name, WGS84 latitude and longitude, kind, source and reference. A reference is a record ID or a date and location for tracing a source row. Raw downloads and contacts stay out of the game.

## 자료 / Sources

- 국가유산청 Korea Heritage Service, [국가유산 목록 / Heritage catalogue](https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1) (`khs`, ccbaCpno)
- 소상공인시장진흥공단 SEMAS, [전통시장 / Traditional markets](https://www.data.go.kr/data/15012894/standard.do)
- 지자체와 교육청 Local governments and education offices, [박물관과 미술관 / Museums](https://www.data.go.kr/data/15017323/standard.do), [도서관 / Libraries](https://www.data.go.kr/data/15013109/standard.do), [도시공원 / Parks](https://www.data.go.kr/data/15012890/standard.do)
- 지자체 등 Public agencies, [관광지 / Attractions](https://www.data.go.kr/data/15021141/standard.do), [관광안내소 / Visitor centres](https://www.data.go.kr/data/15013112/standard.do), [휴양림 / Recreation forests](https://www.data.go.kr/data/15013111/standard.do), [보호수 / Protected trees](https://www.data.go.kr/data/15013194/standard.do)
- [공공데이터포털 이용정책 / Portal reuse terms](https://www.data.go.kr/ugs/selectPortalPolicyView.do). 숫자 코드는 표준데이터 번호입니다. Numeric codes identify each data standard. Per-row issuer codes and dates are retained where available.
- 기존 게임의 도시, 사진, 먹거리 자료는 각각 `city`, `photo`, `food`로 표시합니다. Existing journey records retain their source module and city/name key. See [LICENSE-DATA.md](../../../LICENSE-DATA.md) for underlying maps and terrain.

## 검증 / Verification

저장소 최상위에서 아래 명령으로 원본 다운로드 없이 재검사합니다. 첫 명령의 `--check`를 빼면 배포용 표를 다시 생성합니다.

Run from the repository root without downloads. Omit `--check` to regenerate the runtime table.

```sh
node scripts/bake-regional-tours.mjs --check
node tests/tour-access.mjs
node tests/tour-source-audit.mjs
node tests/tour-picker.mjs
node tests/regional-tours.mjs
node tests/city-tour.mjs
```

새 코스는 3~5곳을 연결합니다. 도착 반경이 겹치지 않도록 정류장 간격은 240m를 넘기고, 120m 안의 일반 도로와 그 사이 지표를 확인합니다. 인제는 대청봉 대신 인제읍, 울릉은 바다 위 평균점 대신 울릉도 중심을 사용합니다. 반경은 그대로입니다. 기존 27개 코스는 별도로 보존합니다. 실제 개방 시간, 출입권, 도보 연결성, 자동 주행 성공 여부를 보증하지 않습니다. 표시 거리는 정류장 사이 직선거리의 합입니다.

New loops connect three to five stops, each more than 240 m apart. The bake checks for an ordinary road within 120 m and samples the terrain between it and the stop. Tour anchors use Inje town instead of a mountain peak and Ulleungdo instead of a point at sea. Radii stay unchanged. The 27 legacy loops retain their original rules. These checks cannot establish public admission, hours, traversable paths or automatic driving success. Lengths sum straight segments between stops.

## 갱신 / Refresh

원본은 무시되는 raw 폴더에 둡니다. 후보를 먼저 검토하고 선별 명령에 `--write`를 추가해 반영한 뒤 다시 굽습니다. 원자료 갱신 시 기존 저장 키와 이름 변경도 확인합니다.

Downloads stay under ignored raw directories. Review the shortlist in raw/tour-sources/selected.json before adding `--write` to the selection command. Check save keys and changed names, then bake and test again.

```sh
python scripts/tour-sources/civic.py --fetch
python scripts/tour-sources/civic.py --fetch --extra
python scripts/tour-sources/heritage.py --fetch
python scripts/tour-sources/heritage-trees.py --fetch
node scripts/tour-sources/markets.mjs
node scripts/tour-sources/select.mjs
node scripts/tour-sources/audit.mjs --check-raw
```
