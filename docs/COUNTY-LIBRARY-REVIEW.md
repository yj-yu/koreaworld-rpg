# 군 도서관 이동 대상과 장서 자료 검토

지도 검색에서 아래 네 지점을 보류합니다. 공공데이터 원본과 핀 번호를 보존합니다. 새 위치와 이름을 추정하지 않으며 재개관과 폐관을 구분합니다. 인근 시설, 이름, 초성, 영문 검색의 기존 페이지 분할을 유지하고 결과를 쓸 때 같은 대상만 제외합니다.

- [영양도서관 연혁](https://www.gbelib.kr/yy/html.do?menu_idx=98)에 따르면 2026년 3월 11일 이전 개관했습니다. [시설현황](https://www.gbelib.kr/yy/html.do?menu_idx=110)과 총람 1220행은 동서대로 93-6을 가리킵니다. 2025년 등록된 경상북도교육청 영양도서관과 영양공공도서관은 팔수로 538의 같은 기관입니다. 옛 주소의 두 지점과 해당 위치에 남은 장서 이동 안내 한 건을 제외합니다.
- [칠곡군립도서관 위치 안내](https://library.chilgok.go.kr/cg/html.do?menu_idx=343)와 총람 1271, 1272행의 북삼도서관, 석적도서관 주소가 포털 등록 명칭과 서로 바뀌어 있습니다. 게임 좌표의 읍 경계를 대조하면 해당 이름이 가리키는 읍에서 각각 약 1,779m, 3,808m 벗어납니다. 위치를 맞바꾸지 않고 두 지점을 보류합니다.
- 총람 1273행과 군립도서관 안내의 왜관읍 칠곡군립도서관은 같은 좌표와 수량을 2025-09-16과 2026-08-19에 중복 제출했습니다. 기존 지도 핀에 뒤의 기준일을 사용해 열람석 582석과 장서 94,567권을 연결합니다. 합산하지 않습니다. 두 날짜의 이름, 좌표, 관할, 수량, 상태가 정확하게 맞아야 합니다. 다른 기관에는 같은 이름이나 가까운 좌표로 예외를 적용하지 않습니다. 현재 개관 상태나 잔여 좌석을 보장하지 않습니다.

## 자료와 이용 조건

- [전국도서관표준데이터](https://www.data.go.kr/data/15013109/fileData.do)의 이용허락범위는 제한 없음입니다. 별도 기관 페이지는 이전 사실과 소재지 대조에만 사용합니다. 사진과 안내문, 연락처 및 원본 웹페이지를 저장하거나 배포하지 않습니다.
- [문화체육관광부 2026 전국 문화기반시설 총람](https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pDataCD=0417000000&pSeq=2208&pType=02)의 공공도서관 시트 명칭과 주소를 대조했습니다. [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do)에 따라 출처를 표시합니다.
- [통계청 SGIS](https://sgis.kostat.go.kr) 공공누리 제1유형 행정동 경계를 [vuski/admdongkor](https://github.com/vuski/admdongkor)가 가공한 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko) 자료로 기존 경계와 게임 지점의 직선 거리를 비교했습니다. [가공 방식과 한계](REGIONAL-AREAS.md)를 따릅니다.

## 재검증

1. 자료가 갱신되면 python scripts/regional-services/review-county-libraries.py로 표준자료 여덟 행과 기관 페이지 세 곳을 대조합니다. 총람 판본이 달라지면 위 시트 행을 다시 검토합니다.
2. python tests/public-library-classification.py와 node --test tests/county-library-holds.test.mjs로 부적합한 날짜, 다른 분관, 좌표 이동, 이름 겹침, 같은 위치의 다른 시설이 잘못 합쳐지지 않는지 검사합니다.
3. python scripts/regional-services/import-public-libraries.py와 지역 자료 생성기를 실행한 뒤 node scripts/journey/reading-bake.mjs로 장서 자료를 생성합니다. 원본 핀은 그대로 유지합니다.
4. 분류기와 장서 생성기의 --check, node tests/reading-catalog.mjs, node tests/connection-libraries.mjs 및 node tests/regional-civic-libraries.mjs로 파생 자료를 확인합니다.
