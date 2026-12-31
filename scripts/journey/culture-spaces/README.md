# 지역 공연과 축제 기록에서 보는 문화공간

지역 공연과 축제 기록에서 시도를 고르고 시군구를 선택한 뒤 **문화공간 기록**을 누르세요. 공연 월별 통계와 독립된 2026년 1월 1일 기준 자료입니다. 양수로 보고된 객석 수와 공간 종류만 표시합니다. 빈칸이나 0은 이용 가능 여부나 공간의 부재를 의미하지 않습니다. 해당 행사 개최지, 개관 여부, 대관 가능 여부는 확인할 수 없습니다.

선택 가능한 문화공간은 180개 시군구 457곳이며, 이 중 73개 군에 156곳이 있습니다. 강원 홍천군, 경남 고성군, 사천시, 함안군, 경북 영덕군, 전남 여수시는 공연 통계가 없어도 문화공간을 조회할 수 있습니다. 이 경우 월별 수치나 도시 이동 지점을 추가하지 않습니다.

## Source and reuse

[문화체육관광부, 2026 전국 문화기반시설 총람](https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pDataCD=0417000000&pSeq=2208&pType=02), XLSX as of 1 January 2026. The ministry releases this workbook under [공공누리 제1유형 / KOGL Type 1](https://www.kogl.or.kr/info/licenseType1.do), requiring attribution. This is a filtered, translated and regrouped selection. It carries no endorsement. The Korean Ministry of Culture, Sports and Tourism is the source of the register and facility fields.

The five worksheets cover community arts centres, arts centres, local cultural institutes, houses of culture and literature centres. The reviewed selection omits Seoul, museums, galleries, matching existing local destinations, four performing arts venues under separate development, names indicating closure, ambiguous addresses, records without usable positive measures, and repeated names or street numbers within the remaining candidates. This is a partial directory. We do not distribute telephone numbers, staff, street addresses, event descriptions, the source workbook or map coordinates.

The district check uses the game's existing boundaries, adapted from [Statistics Korea SGIS](https://sgis.kostat.go.kr) under KOGL Type 1 by [vuski/admdongkor](https://github.com/vuski/admdongkor) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The calendar uses the combined name 전남광주. The register keeps Gwangju boroughs separate from Jeonnam cities and counties. Sejong city uses one key.

## Reproduce and review

Run from the repository root with Python 3.10 or later.

```
python -B scripts/journey/culture-spaces/build.py --download --check
node tests/culture-spaces.mjs
node scripts/journey/culture-calendar-smoke.mjs
```

Use --xlsx PATH in place of --download for a local copy of the same workbook. Omit --check only when rebuilding the regional files. The downloader verifies the posted reuse terms, filename and release digest. The selected worksheet row numbers in reviewed.json refer only to this edition. Recheck names, districts, source headings, duplication and closures before accepting another version.

Each regional file stores its source date and rows in this order.

| Sheet | Category | Fields after district, name, worksheet and source row |
|---|---|---|
| 5 | 생활문화센터 | Positive area flags for social, soundproof, community and special spaces |
| 6 | 문예회관 | Large, medium and small hall seat counts, exhibition space and classroom counts |
| 7 | 지방문화원 | Positive area flags for meetings, auditorium, exhibition and reading rooms |
| 8 | 문화의집 | Positive area flags for viewing, creative studio, hobby classroom and resource room |
| 9 | 문학관 | Exhibition rooms and event, learning or activity spaces |

Only an explicit action loads the cultural space modules and a single regional file. The view retains only matching district records and shows up to four cards. Changing districts or closing the panel cancels the outstanding request. The largest file is 4,230 bytes decoded and 1,280 bytes gzip. A 5,120 byte decoded limit also applies to streamed responses. No new background polling, coordinates, rewards or persistent state are introduced.
