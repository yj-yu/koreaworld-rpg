# 지역 버스 시간표 가져오기 / Regional bus timetable import

## 한국어

재배포가 허용된 [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/) ZIP 또는 압축 해제 폴더에서 특정 운행일의 버스 시간표를 만듭니다. Python 3.10 이상 표준 라이브러리만 사용합니다. 원본을 내려받거나 게임에 자동 등록하지 않습니다.

저장소 루트에서 아래 예시의 파일명, 날짜, 지역 ID, 이름, 출처를 실제 값으로 바꾸세요. 출처에는 제공 기관, 이용 조건, 버전, 필수 표기 사항을 적습니다.

```sh
python -B scripts/regional-gtfs/build.py feed.zip --date 20261228 --output work/gtfs --id county --name "County" --kind rural --source "Publisher, license, version"
node tests/regional-gtfs.mjs
```

- `calendar.txt`와 `calendar_dates.txt`를 적용한 하루만 저장합니다. 이 날짜의 배차가 게임 안에서 반복됩니다. 전날과 다음 날 시간표가 다르면 자정 근처 결과가 달라질 수 있습니다.
- `--route-id`를 반복해 대상 버스 노선만 선택합니다. 번호가 같아도 정류장 순서, 방향, 행선지, 정차 시각 간격이 다르면 별도 경로로 저장합니다. 운수사가 방향을 확인해 준 경우에만 `--direction-0 up` 또는 `--direction-0 down`을 사용합니다.
- 중간 정류장에서는 출발 시각, 종점에서는 도착 시각을 사용합니다. 초 단위는 분으로 버리며, 이 변환이나 정차 시간 차이로 인해 정확도가 떨어진 시각은 추정으로 표시합니다.
- 빈 시각, 이용 제한이 있는 중간 정류장, 배차 간격 기반 운행은 자동으로 보완하지 않고 오류를 냅니다. 실제 운행 정보로 보완한 뒤 다시 실행하세요.
- 파일 크기 기본 한도는 지역별 2,000,000바이트입니다. 기존 ID를 갱신할 때는 `--replace`를 사용합니다. 별도 출력 폴더의 `index.json`과 지역 JSON에서 좌표, 출처, 운행일, 노선 중복을 확인한 뒤 게임 카탈로그에 반영합니다. 같은 지역의 기존 데이터와 자동으로 병합되지 않습니다.

## English

Compile one service date from a local [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/) ZIP or unpacked directory using Python 3.10 or newer. Use only feeds licensed for redistribution. No downloads or automatic deployment occur. In the example above, substitute the local feed, date, region ID, display name and attribution, including provider, license, version and required notices.

- The snapshot applies both the weekly calendar and date exceptions. The game repeats that service day. Previous and next day differences can affect overnight results.
- Repeat `--route-id` to select a subset of bus routes. Patterns distinguish stop order, direction, destination and timing. Set `--direction-0 up` or `--direction-0 down` only for a mapping verified with the operator.
- Intermediate stops use departures and the terminus uses arrival. The importer truncates seconds and flags uncertainty from rounding, dwell and approximate source times.
- Missing times, restricted intermediate calls and frequency templates fail validation. Resolve them from operator data before importing.
- The default limit is 2,000,000 bytes per pack. Use `--replace` to update an existing ID. Review coordinates, attribution, date and duplicates in the staging directory before integrating its region JSON and index entry into the game catalog. There is no automatic reconciliation with overlapping data.
