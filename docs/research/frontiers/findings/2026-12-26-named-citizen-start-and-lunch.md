# 이름 있는 시민의 출근 시각과 직장 점심 / Start times and work lunches of the named citizens

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [교통](../topics/mobility-transport.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

1. 이름 있는 시민(125명과 난수 사본 5,000명)은 절반 넘게(54.1%) 8시대에 집을 나섰다. 6시대는 3.1%뿐이었다.
2. 출근 시각을 사람마다 옮길 때 점심도 같이 밀려서, 어떤 사람은 10시에, 어떤 사람은 14시 반에 직장 점심을 먹었다.

## 결과

| | 전 | 후 | 통계 |
|---|---:|---:|---:|
| 6시대, 7시대, 8시대에 집을 나섬 (%) | 3, 26, 54 | 12, 34, 31 | 15.7, 31.5, 28.7 |
| 집을 나서는 평균 시각 | 8:17 | 8:05 | 8:10 |
| 17시대, 18시대, 19시대 퇴근 (%) | 26, 26, 2 | 24, 16, 7 | 25.5, 28.5, 19.0 |
| 11시 반 전이나 13시 이후에 직장 점심을 먹는 사람 (64명 가운데) | 28 | 21 | |
| 수면 시간이 조사와 다른 정도 (20대 ~ 50대, 시간) | 0.05 ~ 0.08 | 0.02 ~ 0.04 | |

통계: [통계청 통근 근로자 이동 특성 2024](https://www.newsis.com/view/NISX20241220_0003004409)(보도로 읽음).

## 어떻게 넣었나

`OFFICE_START`, `LUNCH_TILT`, `LUNCH_AFTER`(public/npc/work-day.js). 일찍 일어나는 사람이 늘어 줄어든 잠은 취침 기준(`BED_AGE`, public/npc/daily-life.js)을 6~9분 앞당겨 맞췄다.

## 한계

- 18시대 퇴근은 26%에서 16%로 통계에서 더 멀어졌다. 출근만 흩어지고 근무 시간은 그대로라 퇴근도 같이 흩어진 탓이다. 여섯 값의 차이를 모두 더하면 64에서 35로 줄었다.
- 점심이 앞뒤 35분 안에서 흩어지는 폭은 추정이다. 10시 반 뒤에 출근하는 서비스직의 늦은 점심은 그대로 두었다.
- 점심 규칙 없이 출근만 펴면 정오에서 벗어난 사람이 28명에서 39명으로 늘었다. 그래서 둘을 함께 고쳤다.
- 통계는 전국, 시민은 서울이다.

## 재현

`node tests/work-day.mjs && node tests/bed-hour.mjs && node scripts/measure-routine-rules.mjs`

## 추가 (186회차): 18시대 퇴근

출근이 이른 사람은 조금 오래, 늦은 사람은 조금 짧게 일하게 했다(하루 앞뒤 45분 안, `STAY_MID`, `STAY_TILT`, `STAY_MAX`, `STAY_MIN`). 하루 8 ~ 10.5시간 일하는 사무직 등에만 적용한다.

| | 185회차 | 186회차 | 통계 |
|---|---:|---:|---:|
| 17시대, 18시대, 19시대 퇴근 (%) | 24, 16, 7 | 26, 25, 3 | 25.5, 28.5, 19.0 |
| 취업자의 하루 평균 근무 (시간, 모든 요일) | 4.99 | 5.05 | 5.08 |
| 주 36시간 미만 (%) | 31.0 | 31.0 | 30.8 |

19시대 퇴근은 여전히 훨씬 적다. 일찍 나온 사람이 더 오래 일한다는 규칙은 자료가 아니라 퇴근 시 분포에 맞춘 추정이다.

## English

Over half (54%) of the named citizens' departures fell in the 8 o'clock hour and only 3% in the 6 o'clock hour (published: 28.7% and 15.7%). Start times are now spread, and departures match within about 4 points. Work lunches used to move with the start time (10:00 for some, 14:30 for others); they now stay within 35 minutes of noon unless work starts too late. Quitting in the 18 o'clock hour moved away from the published share (26 to 16%; published 28.5%), because hours worked did not change; the summed gap over the six published hours still fell from 64 to 35 points. Bedtimes by age were refitted. The lunch spread is an estimate.

Follow-up (round 186): early starters now stay up to 45 minutes longer and late starters up to 45 minutes shorter, so quitting in the 17, 18 and 19 o'clock hours is 26, 25 and 3% (published 25.5, 28.5, 19.0). Work per employed person rose from 4.99 to 5.05 hours a day (survey 5.08). The tilt is fitted to the quitting hours, not observed; too few people still quit in the 19 o'clock hour.
