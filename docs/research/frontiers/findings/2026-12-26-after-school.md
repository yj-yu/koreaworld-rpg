# 학생의 오후 / After school

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [사회학](../topics/sociology.md), [경제학](../topics/economics.md), [한국학](../topics/korean-studies.md)

## 문제

전국 인구 표본의 학생은 7세도 18세도 똑같이 오후 2시에서 5시 사이에 학교를 나섰고, 아무도 학원에 가지 않았다. 서울 6만 명 모형에는 학원이 있지만 거리의 시민은 전국 표본에서 온다. 그래서 저녁 8시에 학원에서 돌아오는 고등학생이 한 명도 없었다.

## 자료

2025년 초중고 사교육비 조사(2026-03-12 발표)의 학교급별 [참여율](https://www.etoday.co.kr/news/view/2564640)과 [주당 참여시간](https://m.seoul.co.kr/news/2026/03/12/20260312500156). 서울 모형(`KID_ACAD`, `STU_ACAD`)이 이미 쓰는 값과 같다.

## 결과

| 학기 중 | 초등 | 중등 | 고등 |
|---|---:|---:|---:|
| 하교 (평균, 전) | 15:19 | 15:19 | 15:19 |
| 하교 (평균, 후) | 14:06 | 15:54 | 16:54 |
| 학원에 다님 (%, 전) | 0 | 0 | 0 |
| 학원에 다님 (%, 후) | 84 | 73 | 63 |
| 조사 | 84.4 | 73.0 | 63.0 |
| 한 주 학원 시간 (모든 학생 평균, 후) | 7.2 | 7.0 | 6.5 |
| 조사 | 7.4 | 7.2 | 6.6 |

평일 저녁 8시 45분에는 고등학생의 절반이 아직 학원에 있고, 밤 10시 전에 집으로 걸어온다. 방학에는 같은 학생이 낮에 다닌다.

## 어떻게 넣었나

`pupil`, `pupilDay`, `ACADEMY_JOIN`(public/npc/population-clock.js). 쓰이지 않던 부호 둘에 중학생과 고등학생을 적고 `scripts/bake-work-hours.mjs`가 나이로 정한다. 누가 다니는지는 사람마다 정해져 있고 평일 닷새 가운데 나흘 간다.

## 한계

- 하교 시각과 학원에 가는 시각, 요일은 추정이다. 학년마다 다른 하교는 사람마다 다른 시각으로 뭉뚱그렸다.
- 학원의 위치가 자료에 없어 집 가까이에 있다고 둔다. 집으로 오는 과외와 온라인 강의도 학원에 간 것으로 친다.
- 야간자율학습, 주말 학원, 대학생의 수업은 없다.

## 재현

`node scripts/bake-work-hours.mjs --check && node tests/population-stream.mjs`

## English

In the national sample every pupil from 7 to 18 left school between 14:00 and 17:00 and nobody went to an academy (hagwon). The 60,000 person Seoul model already had academies, but the people on the street come from the national sample. Elementary, middle and high school pupils now leave at 14:06, 15:54 and 16:54 on average, and 84, 73 and 63% attend an academy for 7.2, 7.0 and 6.5 hours a week, against 84.4, 73.0 and 63.0% and 7.4, 7.2 and 6.6 hours in the 2025 private education survey. Half of the high school pupils are still in class at 20:45 on a weekday and walk home before 22:00. In the holidays the same pupils go during the day. Clock times and weekdays are estimates, academies are placed near home because the sample has no locations for them, and evening self study, weekend classes and university classes are left out.
