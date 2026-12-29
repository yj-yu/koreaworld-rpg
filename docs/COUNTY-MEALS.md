# 착한가격 메뉴 퍼즐

도시 도장의 오늘과 지역 탐방에서 시도와 시군구를 선택한다. 해당 지역의 공개 메뉴를 낮은 가격부터 다섯 건씩 보여준다. 한글 업소명과 메뉴 검색, 업종 선택, 가격 상한을 함께 적용할 수 있다. 분량과 주문 조건이 다를 수 있다.

이 지역 예산 맞추기를 누르면 현재 시군구 전체에서 4~6장의 메뉴 카드가 나온다. 필터가 하나의 메뉴만 가리켜도 플레이할 수 있다. 두 장의 가격을 합쳐 목표 금액과 일치시키면 성공한다. 같은 합계를 만드는 다른 조합도 인정한다. 한 장 힌트를 누르면 가능한 조합 중 한 장이 선택된다. 결제, 주문, 방문 인증이나 게임 재화 변경은 없다.

## 출처와 처리

[행정안전부 착한가격업소 현황](https://www.data.go.kr/data/3045247/fileData.do) 2026년 3분기 자료. [공공데이터포털 이용 조건](https://www.data.go.kr/catalog/3045247/fileData.json)은 이용허락범위 제한 없음이다. 공개 CSV의 SHA-256 및 열 이름을 확인한다. 새 분기 자료를 반영할 때는 분류, 행정구역명, 가격 단위 및 이용 조건부터 검토한다.

전체 12,935행에서 서울을 빼고 한식, 중식, 일식, 양식, 기타요식업과 베이커리 8,207행을 골랐다. 메뉴와 가격이 모두 없는 285행을 제외했다. 0원 두 건과 한 자릿수 세 건을 독립 상품 가격으로 사용하지 않았다. 임의로 천 원을 곱하지 않았다. 그 결과 한 행은 남은 메뉴가 없어 빠졌다. 업소명과 분류, 같은 지역의 전체 메뉴 및 가격이 일치하는 중복도 한 행 제외했다. 동명 업소에 다른 메뉴가 있다면 서로 다른 기록으로 보존한다.

최종 15개 광역 구분과 205개 기초 구분에 7,920행, 메뉴 가격 16,653건이다. 82군의 기록 1,611행이 포함된다. 전남광주통합특별시 등 원자료의 지역 표기를 따른다. 업소명과 메뉴는 수량 및 조건을 보존하기 위해 원문으로 표시한다. 주소, 연락처, 길안내, 현재 영업 정보는 제공하지 않는다.

## 조회 비용

지역 선택 색인에 각 소스 JSON의 SHA-256 앞 16자리를 기록한다. 주소에 그 값을 사용하며 빌드는 파일 내용과 주소가 일치하는지 확인한다. 따라서 205개 세부 파일의 이름을 초기 HTML의 요청 목록에 보내지 않는다. 시군구를 선택한 후에만 한 지역의 가격 자료를 요청한다.

## 재현

- `python -B -X utf8 scripts/local-meals/bake.py --download --check`로 원자료와 지역 선택 목록, 지역별 자료를 비교한다. 갱신할 때는 검토 후 `--check`만 뺀다.
- `python -B -X utf8 tests/local-meals-source.py`로 입력 처리와 중복 행을 확인한다.
- `node tests/local-meals.mjs`로 205개 지역의 모든 메뉴와 합계 문제, 대체 정답 및 전송량을 확인한다.
- `node tests/local-meals-ui.mjs`로 두 언어의 터치 조작, 재시도, 검색 복귀와 이전 동작의 무효화를 확인한다.

## English

Choose a district to load only its Q3 2026 Good Price records. Search names and menu descriptions in Korean. Filters apply to the list. The puzzle draws from the entire district and accepts any two cards that match the target. These historical quotes may include different portions and order conditions. Playing spends no game money.
