# 60세가 되면 사라지던 일자리 / Jobs that vanished at sixty

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [경제학](../topics/economics.md), [사회학](../topics/sociology.md)

## 문제

전국 인구 표본(40만 명)에서 일하는 남자의 비율은 55~59세 82.7%에서 60~64세 49.8%로 뚝 떨어졌다. 여자는 70.8%에서 34.1%였다. 실제로는 정년 뒤에도 많은 사람이 일한다.

## 자료

[경제활동인구조사 고령층 부가조사, 2026년 5월](https://www.newsis.com/view/NISX20260805_0003737146)(보도로 읽음).

## 결과

| 일하는 사람의 비율 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 55~64세 | 59.5 | 70.8 | 71.5 |
| 65~79세 | 38.2 | 47.0 | 47.8 |
| 55~79세 남 | 57.2 | 68.5 | 68.1 |
| 55~79세 여 | 41.8 | 50.6 | 51.5 |

12,811명이 새로 일한다. 남자는 건물 경비원, 하역 종사원, 여자는 건물 청소원, 주방 보조원이 가장 많다.

## 어떻게 넣었나

`hireOlder`(public/npc/population-clock.js)가 타일을 읽을 때 일하지 않는 60~74세의 일부에게, 같은 4 km 타일에서 일하는 같은 성별의 60~79세가 하는 일과 일터를 빌려준다. 6천 개가 넘는 타일 파일은 그대로다. 하루 부호(`clock.bin`)만 다시 구웠다.

## 한계

- 5세 묶음(60~64, 65~69, 70~74세)으로 나눈 몫은 추정이다. 조사는 55~64세와 65~79세, 남녀 합계만 확인했다.
- 새 일터는 집에서 평균 1.1 km로 가깝다. 고령 취업자의 통근 거리 자료는 찾지 못했다.
- 한 일터에 많게는 10명이 더해진다.
- 60대 구직자의 비율(남 5%)은 실제보다 높아 보이지만 고치지 않았다. 20~24세 취업도 높고 25~29세는 낮다. (덧붙임: 20대부터 50대까지는 [나이와 성별에 맞는 일자리](2026-12-26-jobs-by-age.md)에서 고쳤고, `hireOlder`는 `fitJobs`가 되었다.)

## 재현

`node scripts/bake-work-hours.mjs --check && node tests/population-stream.mjs`

## English

In the national sample the share of men at work fell from 82.7% at 55 to 59 to 49.8% at 60 to 64 (women 70.8 to 34.1%). When a tile is read, part of the residents aged 60 to 74 without a job now borrow the job and workplace of someone of the same sex aged 60 to 79 who works in the same 4 km tile. Employment is now 70.8% at 55 to 64 and 47.0% at 65 to 79 (survey: 71.5 and 47.8%), and 68.5% for men and 50.6% for women aged 55 to 79 (survey: 68.1 and 51.5%). The tile files are unchanged; only the day codes were rebaked. The split into five year bands is an estimate, and the borrowed workplaces are close to home (mean 1.1 km).
