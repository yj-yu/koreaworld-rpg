# 고장 퀴즈 추가 자료 / Additional local quiz records

9개 도 153개 시군에 세 곳씩 더했다. 원래 퀴즈는 그대로 둔다. 추가 문제는 [기존 출처 목록](../README.md)의 전통시장, 도서관, 도시공원, 박물관과 미술관, 자연휴양림, 관광지 자료에서 골랐다. 영문 지명은 게임용 번역이다. 수치와 요금은 자료 기준일의 기록이다. 현재의 영업, 입장, 숙박이나 빈 주차 공간은 보장하지 않는다.

Each of the 153 municipalities gets three more places. The base quiz is unchanged. The [source list](../README.md) links to the six public registers used here. English names are game translations. Figures and fees reflect the reference date. They do not guarantee current access, admission, accommodation or available parking.

## 자료 대조 / Evidence

각 게임 행의 마지막 두 필드는 같은 도 `audit` 행의 첫 두 필드와 같다. 시군은 주소에서 확인한다. 출처와 식별자가 같아도 값이나 좌표가 충돌하면 제외한다. 관광지로 등록된 박물관처럼 현실에서 여러 범주에 속하는 곳은 해당 기록의 분류를 따른다.

Match the final two game fields to the first two audit fields by source and reference. The administrative address determines the municipality. Conflicting candidate records are excluded. A museum listed as a tourist attraction follows the register used for that question.

| 등록부 / Register | 식별자 뒤의 항목 / Fields after the key |
| --- | --- |
| 전통시장 / Markets | ESTBL_YEAR, MRKT_ESTBL_CYCLE, MRKT_TYPE |
| 도서관 / Libraries | BOOK_CO, SEAT_CO |
| 도시공원 / Parks | PARK_AR, PARK_SE, year of APPN_NTFC_DATE |
| 박물관 / Museums | FCLTY_TYPE, address, ADULT_CHRGE, CHILD_CHRGE |
| 휴양림 / Forests | RCRFRST_TYPE, address, STAYNG_POSBL_YN, optional ACEPTNC_CO |
| 관광지 / Attractions | TRRSRT_SE, address, PRKPLCE_CO |

## 갱신 / Refresh

Python 3.10 이상을 사용한다. 새 원본을 받으면 이전 기준일과 달라질 수 있다. 검증 실패 시 원본의 기관 코드, 주소, 이름, 좌표를 대조한다. 후보 목록을 검토하고 영문 이름을 채운 뒤 반영한다. 원본과 검토용 파일은 배포하지 않는다.

Use Python 3.10 or newer. A fresh download may have different reference dates. Check agency codes, addresses, names and coordinates when verification fails. Review the shortlist and complete its English names before publishing. Raw snapshots and drafts stay out of the game.

```sh
python scripts/local-quiz/bake.py --fetch
python scripts/local-quiz/bake.py --suggest
# 후보 검토와 번역 / Review and translate raw/civic/preview.json
python scripts/local-quiz/bake.py --approved raw/civic/preview.json
# 원본과 대조만 수행 / Verify existing packs without rewriting
python scripts/local-quiz/bake.py
```
