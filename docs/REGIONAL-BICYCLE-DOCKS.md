# Regional bike share / 지역 공공자전거

[English](#english) | [한국어](#한국어)

## English

Open Bike share on the in-game phone. Outside the Seoul station area the list shows up to five rentals less than 2 km away. The map shows up to 16 within 600 m. Select a station for directions. Approach within 30 m to rent on foot or return a bike.

### Coverage and limits

The current directory contains 913 stations in 64 SGIS areas across 15 regional groups. Fifteen of the areas are counties, including Hwacheon, Geochang and Wando. The records have reference dates from 2020-09-14 to 2026-11-25. A station may have moved or closed since its record was published. The game simulates prices and inventory. It cannot confirm operating hours, availability or safe access.

The source is the Korean Public Data Portal’s [national bicycle rental register](https://www.data.go.kr/data/15017319/standard.do). The importer checks the [terms](https://www.data.go.kr/data/15017319/fileData.do) for “이용허락범위 제한 없음” on each download. The separate [bicycle storage register](https://www.data.go.kr/data/15017318/standard.do) in the shared archive cannot qualify a site for rental.

1. `data/amenities/regional-bicycles.json` contains 1,296 rental coordinates outside Seoul. The name importer matches the reference date and both coordinates rounded to millionths of a degree. It keeps 931 official names with province and district tokens. It excludes ambiguous duplicates, unrecognized operators, closure notices and labels containing contact or address details. Where a parenthesized cadastral address follows the venue name, only the name remains.
2. The bake checks rental eligibility, game terrain and the SGIS region and district. Sejong addresses give a neighbourhood after the city, so only the city is matched there. It removes duplicate game positions and excludes a 2 km buffer around the Seoul station rectangle. The existing Seoul directory covers the inside of that rectangle.
3. The phone requests `public/data/regional-docks.json` only when the regional bike screen needs it. The current file is 39,528 bytes before compression, below the 64 KiB limit. The flat triples contain game x, game z and name, sorted by z then x. Leaving the screen releases the lookup and cancels any pending data request.

### Refresh and review

Run the commands below from the repository root. The first two commands access the portal. The first checks the shared archive without overwriting it. If the archive has changed, review the rental and storage changes together before updating it with `python -B scripts/regional-amenities/import-bicycles.py --download`. Keep raw portal responses out of the repository.

```sh
python -B scripts/regional-amenities/import-bicycles.py --download --check
python -B scripts/regional-amenities/import-dock-names.py --download
node scripts/regional-amenities/bake-docks.mjs
```

Use `--check` with the name download to compare against the saved projection. Review changes to coverage and names, then run the offline checks.

```sh
python -B tests/regional-dock-names-import.py
node scripts/regional-amenities/bake-docks.mjs --check
node --test tests/regional-docks.test.mjs
```

With Playwright and Chrome installed, run `node tests/phone-docks.mjs` to check the phone rental and return flow, interrupted downloads and the Seoul data path.

## 한국어

게임 속 휴대폰에서 공공자전거를 열면 서울 대여소 권역 밖에서는 2km 미만의 가까운 대여소를 최대 5곳까지 보여 줍니다. 지도에는 600m 미만의 대여소가 최대 16곳까지 표시됩니다. 목록에서 목적지를 선택해 길 안내를 받고, 대여소에서 30m 이내로 접근해 도보 상태에서 빌리거나 이용 중인 자전거를 반납하세요.

### 수록 범위와 한계

현재 15개 권역의 SGIS 행정구역 64곳에 대여소 913곳을 수록했습니다. 화천군, 거창군, 완도군 등 군 지역 15곳이 포함됩니다. 자료 기준일은 2020년 9월 14일부터 2026년 11월 25일까지로, 이후 대여소가 이전하거나 폐쇄됐을 수 있습니다. 요금과 남은 자전거 수는 게임에서 정합니다. 실제 운영 시간, 대여 가능 여부와 진입로 안전은 확인할 수 없습니다.

출처는 공공데이터포털의 [전국자전거대여소표준데이터](https://www.data.go.kr/data/15017319/standard.do)입니다. 내려받을 때마다 [이용 조건](https://www.data.go.kr/data/15017319/fileData.do)이 ‘이용허락범위 제한 없음’인지 확인합니다. 공통 자료에 함께 담긴 [전국자전거보관소표준데이터](https://www.data.go.kr/data/15017318/standard.do)만으로는 대여소에 포함하지 않습니다.

1. `data/amenities/regional-bicycles.json`의 서울 외 대여소 좌표 1,296곳과 기준일, 위도와 경도 소수점 여섯째 자리까지 모두 일치하는 자료를 찾습니다. 동일 지점에 상충하는 이름이 있거나 관리 주체를 확인하기 어렵거나 폐쇄 안내가 있는 항목은 제외합니다. 명칭 뒤 괄호에 붙은 지번은 떼고, 연락처나 상세 주소가 남는 이름은 제외합니다. 이 과정을 거친 공식 명칭 931개와 좌표, 시도 및 행정구역만 저장합니다.
2. 게임 좌표로 바꾼 뒤 대여소 등록 여부와 지형, SGIS 시도 및 시군구 경계를 대조합니다. 세종시는 시 이름 다음에 읍면동이 오므로 시만 비교합니다. 같은 게임 좌표는 한 번만 쓰고 서울 대여소 권역을 둘러싼 사각형에서 2km까지는 제외합니다. 사각형 안에서는 기존 서울 자료를 사용합니다.
3. 웹에서는 휴대폰의 지역 공공자전거 화면에 필요할 때만 `public/data/regional-docks.json`을 요청합니다. 압축 전 39,528바이트로 상한은 64KiB입니다. 게임 좌표 x, z와 이름을 한 묶음으로 저장하고 z, x 순으로 정렬합니다. 화면을 벗어나면 검색 자료 참조를 해제하고 진행 중인 데이터 요청을 취소합니다.

### 갱신 및 점검

위 영문 절의 첫 번째 명령 묶음을 저장소 최상위 폴더에서 실행합니다. 처음 두 명령은 포털에 접속합니다. 첫 명령은 공통 자료를 덮어쓰지 않고 변경 여부만 확인합니다. 차이가 있으면 보관소와 대여소 변경 사항을 함께 검토하고 `python -B scripts/regional-amenities/import-bicycles.py --download`로 공통 자료를 갱신한 다음 이름과 게임용 파일을 다시 만듭니다. 원본 응답은 저장소에 넣지 않습니다.

이름을 내려받는 명령에 `--check`를 추가하면 저장한 명칭 자료와 비교할 수 있습니다. 지역별 수록 범위와 명칭 변경을 검토하고 위 두 번째 명령 묶음으로 오프라인 검사를 실행합니다.

Playwright와 Chrome이 설치돼 있으면 `node tests/phone-docks.mjs`로 휴대폰에서 자전거를 빌리고 반납하는 과정과 다운로드 중단 시 처리, 서울 자료 불러오기를 확인합니다.
