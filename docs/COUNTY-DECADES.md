# 읍면 건립 연대 퀴즈

도시 도장의 마을회관 찾기에서 퀴즈를 엽니다. 경로당의 공개 건립 기록을 읍면별로 읽고 세 문제를 풉니다. 가장 많은 연대가 여럿이면 동률을 모두 정답으로 보여 줍니다. 표의 빈 연대는 수집한 자료에 해당 기록이 없다는 뜻입니다. 이 수치를 전체 경로당 수로 보거나 현재 영업 또는 방문 가능 여부로 해석하면 안 됩니다.

## 기록 범위

[전국마을회관및경로당표준데이터](https://www.data.go.kr/data/15114136/standard.do) 공개 파일의 [이용허락범위 제한 없음](https://www.data.go.kr/catalog/15114136/fileData.json)을 확인합니다. 2026년 12월 28일 갱신 표시, 2024년부터 2026년까지의 개별 자료 기준일을 사용했습니다. 공개 파일의 5만 행은 전체 등록 자료의 일부입니다.

| 제외 사유 | 행 |
|---|---:|
| 경로당 단독 유형 또는 원본 영업 상태 조건 불일치 | 11,403 |
| 경로당 표시 누락 또는 마을회관 혼합 표기 | 4,921 |
| 기존 읍면 목록 및 시도 대응표와 불일치 | 17,524 |
| 도로명과 지번에서 읽은 읍면 불일치 | 5 |
| 건립일 또는 기준일 범위 불일치 | 84 |
| 같은 읍면에서 공백을 뺀 시설명과 건립일이 같음 | 637 |
| 같은 읍면과 시설명에 건립일이 여럿 존재 | 622 |
| 5건 미만인 읍면 | 91 |

남은 14,713건은 10개 시도, 58개 시군구, 495개 읍면입니다. 시군구에는 일반구가 포함됩니다. 25개 군에 6,506건이 있습니다. 한 시설에 대한 중복 신고나 다른 시설의 동명 가능성이 있어 기록 건수로 표기합니다. 주소는 게임 읍면 명칭과 대조할 때만 사용합니다. 배포 파일에는 읍면과 연대별 집계만 남깁니다.

## Reproduce

The public file export is capped at 50,000 rows. Local government submissions can change between runs. A missing area may be absent from this sample, lack usable dates, or fail the area checks. The district total includes non-autonomous districts. The game does not direct players to buildings.

```
python -B -X utf8 scripts/regional-services/community-decades.py --download --check
python -B -X utf8 tests/community-decades-source.py
node tests/community-decades.mjs
node tests/community-decades-ui.mjs
```

The standard table reader checks the table identity, unrestricted licence, size and every batch. It streams each page through the in-memory projection without saving raw rows. For an intentional update, omit `--check`, inspect the sample counts and date bounds, and review the page list and test expectations together.

The village hall directory imports the quiz when the player chooses it. Only the selected province is fetched, with at most 145 townships per page in this snapshot. Changing province aborts the previous request. Closing either dialog cancels pending work. The quiz uses no game-loop listener, map markers, currencies or persistent save fields.
