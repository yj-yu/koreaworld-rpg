# 관광안내소에서 도로명과 등록 서비스 찾기

지방 여행 수첩의 관광안내소 찾기에서 **도로명과 부가서비스 보기**를 누릅니다.
홍성군의 남당항로213번길 1-1을 입력하면 기존 남당항 관광안내소의 2026-06-30 등록 정보로
휠체어 대여와 휴대기기 충전을 확인할 수 있습니다. 표시된 날짜는 안내소의 자료 기준일입니다.
현장 상황과 무장애 경로, 예약 성공은 보장되지 않습니다. 서비스 미기재는 제공 불가를 뜻하지 않습니다.

## 출처와 처리

- [공공데이터포털 전국관광안내소표준데이터 15013112](https://www.data.go.kr/data/15013112/standard.do)를
  [이용허락범위 제한 없음](https://www.data.go.kr/data/15013112/fileData.do) 조건에서 가공했습니다.
  기존 핀의 공백을 제외한 명칭, 소수점 여섯 자리 위경도, 기준일과 일치하는 유일한 원문만 사용합니다.
  전화번호, 담당자, 원문 설명과 세부 호수는 저장하지 않습니다.
- 통계청 [SGIS](https://sgis.kostat.go.kr) 행정동 경계는 공공누리 제1유형입니다.
  [vuski/admdongkor](https://github.com/vuski/admdongkor)가 가공한
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 자료를 사용했습니다.
  [저장소 경계 자료](../../docs/REGIONAL-AREAS.md)로 원 좌표와 게임 격자의 소속이 같은지 확인합니다.
  시도와 시군구가 어긋나는 행, 2025년 이전 기록, 같은 날 같은 좌표로 등록된 여러 창구와
  기존 핀 사이에서 건물 주소가 겹치는 안내소는 제외했습니다.
  읍면까지 일치하는 도로명과 건물번호만 남기며 주소에서 새 좌표를 추정하지 않습니다.
- 부가서비스 문구에서 정확히 일치하는 16개 유형만 비트로 변환합니다. 전동휠체어 충전과
  휠체어 대여, 통역 예약과 통역 서비스는 구분합니다. 중단이나 폐쇄가 적힌 문구는 제외합니다.
- 기존 525곳 중 147개 시군구 399곳을 보완했습니다. 이 중 52개 군에 136곳이 있습니다.
  367곳은 도로명, 116곳은 서비스가 확인되며 두 항목이 겹칠 수 있습니다.
  기존 이름과 지역 검색을 우선하고 결과가 없을 때 완전한 도로명이나 건물번호를 포함한 주소를 대조합니다.
  기존 정렬과 핀은 유지합니다. 선택 전에는 부가정보 모듈과 자료를 요청하지 않습니다.

## Reproduction

The Python command requires Python 3.10 or newer and a network connection to the official
portal. It checks the reuse terms before reading the public export. Omit the final
`--check` from each generation command only for a reviewed refresh. Review the exact source
and coverage changes together before publishing a new edition.

```sh
python tests/tourism-desks-source.py
python scripts/regional-services/desk_support.py --download --check
node scripts/journey/desk-register.mjs --check
node --test tests/regional-desks.mjs tests/regional-desks-ui.mjs tests/desk-services.mjs tests/desk-services-ui.mjs
```

The offline builder resolves name, coordinates and survey day to indices in the existing
register. A revision of the ordered register prevents joining a cached supplement to a
different directory. The optional file is limited to 16 KiB decoded and 6,500 bytes gzipped.
No public portal request is made by the game.
