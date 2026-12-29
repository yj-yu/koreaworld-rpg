# 읍면 무인택배함 우편번호 분류

게임 속 읍면 안내판과 무인택배함이 함께 보이는 곳에서 안내판을 읽고 택배함 우편번호 분류를 고른다. 해당 시군의 공개 우체국 주소에 적힌 우편번호가 나온다. 한 번에 서로 다른 번호 두 개에서 다섯 개를 작은 순서로 누른다. 틀린 카드는 다시 고를 수 있고 힌트를 누르면 다음 코드로 이동한다. 새로운 문제를 고를 때 지역 자료를 다시 받지 않는다.

실제 무인택배함의 좌표, 우편물 분류 방식, 배달 순서와 관계없는 게임이다. 게임 내 기존 우편 창구의 접수와 요금, 배달 기록은 사용하지 않는다.

## 자료 출처

[과학기술정보통신부 우정사업본부 우정정보관리원](https://www.data.go.kr/data/15070368/fileData.do)의 2026년 8월 31일자 우체국 현황 자료를 사용했다. [공공데이터포털 이용 조건](https://www.data.go.kr/catalog/15070368/fileData.json)은 이용허락범위 제한 없음이다.

3,307행에서 우체국과 취급국만 골랐다. 운영중지, 임시청사, 군사, 교정 관련 표기 등은 제외했다. 원문에 운영 상태 표기가 없는 기록도 현재 운영을 보장하지 않는다. 시도와 시군이 모두 일치해야 한다. 전남광주통합특별시의 전남 소재 시군은 게임의 전남 구분을 쓴다. 원자료의 전화번호, 주소, 총괄국과 담당자 정보는 저장하지 않는다. 다섯 자리 코드의 앞자리 0은 보존한다.

게임의 기존 읍면 1,838곳에서 안내판과 택배함을 함께 배치하도록 계획된 후보는 255곳이다. 군 단위에 속하는 후보는 143곳이다. 관련 시군 121곳의 자료 1,751건 중 68군이 723건이다. 서로 다른 우체국의 주소가 같은 우편번호일 수 있어 같은 문제에서는 한 번호를 한 번만 뽑는다.

## 현장 조건과 비용

- 기존 안내판과 택배함의 지형 검사 및 그리기가 모두 성공했을 때만 버튼을 붙인다. 후보 개수가 실제 활성 지점 개수를 뜻하지 않는다.
- 캐릭터가 도보로 안내판 반경 5m 안에서 버튼을 누른 뒤에만 모듈과 하나의 지역 파일을 요청한다. 열세 파일 중 최대 크기는 10,886바이트이며 gzip으로 2,890바이트다.
- 안내판 교체, 출발, 캐릭터 변경 시 이전 동작은 무효다. 창 종료와 지역 해제 때 진행 중인 요청을 취소한다. 별도 프레임 갱신이나 새 공간 검색을 추가하지 않는다.

## 검증

- `python -B -X utf8 scripts/postal-game/bake.py --download --check`로 공식 자료와 기존 읍면 배치 규칙을 이용해 모든 지역 파일을 재검증한다. 새 자료를 반영할 때는 해시, 기준일과 원자료 열 이름부터 검토한다.
- `python -B -X utf8 tests/postal-game-source.py`로 운영 중지 및 관할 지역 필터를 확인한다.
- `node tests/town-board.mjs`로 택배함이 가려진 안내판과 접근 조건을 확인한다.
- `node tests/postal-game.mjs`로 전체 지역 코드, 다른 시도와 이름이 같은 군, 코드 중복, 힌트와 완료 조건을 확인한다.
- `node tests/postal-game-ui.mjs`로 한국어 및 영어 320px 터치 조작, 재시도, 캐릭터 전환 및 떠난 뒤 취소를 확인한다.

## English

Read a town board beside a rendered locker and select Sort postcodes. Choose the lowest remaining number first. These are historical Korea Post office address codes. The fictional lockers do not indicate real-world locations or services. The game neither sends mail nor charges a fee.
