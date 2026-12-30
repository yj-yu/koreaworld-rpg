# 저수지 기록과 물길 퍼즐

도시 도장의 오늘과 지역 탐방에서 저수지와 물길 퍼즐을 고른다. 시도를 선택하면 해당 자료를 한 번 읽는다. 시군구와 시설을 바꾸거나 같은 곳을 다시 플레이할 때 다른 시도 자료는 읽지 않는다. 퍼즐을 열면 왼쪽 위의 물 공급원은 고정된다. 나머지 칸을 누르면 시계 방향으로 회전한다. 이웃한 두 칸의 수로가 맞닿아야 물이 흐른다. 16칸이 모두 연결되면 끝난다. 한 칸 힌트와 초기화를 지원한다.

## 원자료와 범위

[한국농어촌공사 시설기본정보](https://www.data.go.kr/data/15117184/fileData.do) 2025년 12월 31일 기준 3,424건. [공공데이터포털 이용조건](https://www.data.go.kr/catalog/15117184/fileData.json)은 이용허락범위 제한 없음이다. CSV 원문을 그대로 배포하지 않는다. 갱신 전 공개 첨부파일의 SHA-256, 열 순서, 자료 단위 및 이용 조건을 검토한다.

[행정안전부 법정동코드](https://www.code.go.kr/stdcode/regCodeL.do) 전체자료로 10자리 소재지 코드를 확인했다. 폐지 코드에 해당하는 1,608건은 원자료와 대응하는 예전 이름을 유지한다. 시군구에는 시의 일반구도 포함된다. 16개 시도의 160개 지역 중 75군에 2,125건이 있다. 동명 저수지는 별도 행으로 두고 선택 목록에서 순번으로 구분한다. 주소 코드, 시설 ID, 좌표는 보내지 않는다.

주수원공 1,919건과 보조수원공 1,505건이다. 유역면적과 수혜면적은 헥타르로, 유효저수량은 천 세제곱미터에서 세제곱미터로 바꿔 보여준다. 원자료의 0은 그대로 표시한다. 시설기본정보만으로 현재 저수율, 실제 급수 상태, 관리 구역 출입이나 찾아가는 길을 판단할 수 없다.

## 게임과 검증

각 기록을 이용해 재현 가능한 가상의 4×4 수로를 만든다. 실제 구조나 제어 절차와 무관하다. 먼저 연결된 나무 구조를 만들고 일부를 회전해 문제를 구성한다. 완성 검사는 시작점에서 통하는 칸 수만 보며 다른 해답도 인정한다. 게임 머니, 캐릭터 기록, 지형 및 시설물은 바뀌지 않는다.

- `python -B -X utf8 scripts/waterways/bake.py --download --check`는 두 공식 자료를 다시 받아 16개 파일을 바이트 단위로 비교한다. 갱신할 때는 원본을 검토한 다음 `--check`만 뺀다.
- `python -B -X utf8 tests/waterways-source.py`는 입력 자료의 코드와 단위를 검사한다.
- `node tests/waterways.mjs`는 전체 자료와 퍼즐의 해답, 회전, 힌트, 초기화 및 페이지 크기를 검사한다.
- `node tests/waterways-ui.mjs`는 한영 320px 터치, 요청 취소, 재시도, 이전 동작 무효화와 완료 화면을 검사한다.

## English

Open Reservoirs and canals from the city stamps overview. Pick one province, then a district and facility. Rotate the pipes to connect every tile to the fixed source. Each fictional puzzle is based on the selected historical record. The display shows capacity, not a current water reading. The register includes historical districts. No route or access information is supplied.
