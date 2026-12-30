# 고장 이야기 출처 / Local quiz sources

9개 도 153개 시군에서 각각 장소 세 곳을 골랐다. 원자료의 시군과 위치가 확인되는 후보에서 종류가 다른 곳을 우선했다. 실제 영업이나 입장, 도로 연결을 보장하지 않는다. 해설은 등록 당시의 사실을 간추렸고 영어 지명은 게임용 번역이다. 국가유산 지정 연도와 공원 고시 연도는 건립 연도와 다를 수 있다. 시장 유형과 장날 표기가 다를 때에는 개설 주기 필드를 따른다. 도서관 수치는 자료 기준일 당시의 값이다.

Three places per municipality cover 153 cities and counties across nine provinces. Selection favored distinct categories among candidates with matching jurisdiction and coordinates. Records do not guarantee opening hours, access or road connectivity. Explanations summarize recorded facts. English names are game translations. Designation years and park notices do not date construction. Market dates follow the cycle field where the type label differs. Library counts are snapshots.

## 대조 방법 / Checking a record

같은 도의 게임 파일과 이 폴더의 행을 출처와 식별자로 연결한다. 날짜나 기관 코드가 바뀌면 원래 이름, 주소와 좌표를 다시 대조한다. 긴 설명과 사진, 연락처는 보관하지 않는다.

Match the last two fields in each public pack to the first two in its corresponding audit file. If the date or provider code changes, recheck the original name, address and coordinates. Full descriptions, images and contact data are omitted.

- [국가유산청 / Korea Heritage Service](https://www.khs.go.kr/cha/SearchKindOpenapiList.do) uses ccbaCpno. The next fields give ccbaKdcd, ccbaCtcd, ccbaAsno for [detail lookup](https://www.khs.go.kr/cha/SearchKindOpenapiDt.do), designation category and year. Cross-check ccmaName, ccbaAsdt and content.
- [전통시장 / Markets](https://www.data.go.kr/data/15012894/standard.do) uses reference date and road address. Compare ESTBL_YEAR, MRKT_ESTBL_CYCLE and MRKT_TYPE.
- [도시공원 / Parks](https://www.data.go.kr/data/15012890/standard.do) uses MANAGE_NO. Compare PARK_AR in square meters, PARK_SE and the year of APPN_NTFC_DATE.
- [도서관 / Libraries](https://www.data.go.kr/data/15013109/standard.do) uses provider code, reference date and name. Compare BOOK_CO and SEAT_CO.
- [보호수 / Protected trees](https://www.data.go.kr/data/15013194/standard.do) uses provider code, reference date and APPN_NO. Compare TREE_KND and NRSTR_APPN_DATE.
- [박물관과 미술관 / Museums](https://www.data.go.kr/data/15017323/standard.do), [관광지 / Attractions](https://www.data.go.kr/data/15021141/standard.do) and [자연휴양림 / Forests](https://www.data.go.kr/data/15013111/standard.do) use provider code, reference date and name. Compare category, address and FCLTY_INTRCN, TRRSRT_INTRCN or MAIN_FCLTY_NM.

공공데이터포털의 자료별 제공 기관과 이용 조건은 각 링크를 참조한다. See the individual public data records for publishers and [reuse terms](https://www.data.go.kr/ugs/selectPortalPolicyView.do).
