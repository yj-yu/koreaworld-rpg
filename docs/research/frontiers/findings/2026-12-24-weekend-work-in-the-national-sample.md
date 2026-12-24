# 주말에 일하는 거리 시민 / Weekend work in the national sample

- 날짜: 2026-12-24
- 등급: 측정 (주말에 일하는 사람의 몫과 직업별 확률은 추정)
- 주제: [경제학](../topics/economics.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

브라우저의 거리에 서는 전국 인구 표본(40만 명)에서는 주말과 공휴일에 일하는 사람이 한 명도 없었다. 요리사, 경비원, 간호사, 버스 기사도 모두 집과 동네에만 있었다. 앞서 이름 있는 시민과 6만 명 모형에는 주말 근무를 넣었지만 이 표본에는 닿지 않았다.

## 값

2023년 근로환경조사에서 토요일에 일하는 취업자는 26.9%, 일요일은 10.7%다(2025년 노동리뷰 3월호 인용). 6차 조사(2020~2021년)를 쓴 논문은 토요일이나 일요일에 한 달 하루 이상 일하는 사람을 30.5%, 직원 25.2%, 자영업자 56.9%로 센다(aoemj.org, 10.35371/aoem.2025.37.e31, 묶음별 비율은 표의 인원으로 계산).

"한 달에 하루 이상"은 어느 토요일 하루에 일하는 사람보다 많다. 모형은 같은 사람이 토요일마다 일하는 것으로 두므로 26.9%가 아니라 이름 있는 시민과 같은 약 18%에 맞췄다. 추정이다. 일요일과 토요일의 비 .4는 조사를 따른다.

| 그날 일하는 취업자 (%) | 일 | 월 | 화 | 수 | 목 | 금 | 토 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 전 | 0 | 100 | 100 | 100 | 100 | 100 | 0 |
| 후 | 7.1 | 94.1 | 95.8 | 96.0 | 94.8 | 95.0 | 17.3 |

한 사람이 일주일에 일하는 날은 평균 5일 그대로다. 토요일에 일하면 평일 하루를, 일요일에도 일하면 이틀을 쉰다. 평일인 공휴일에는 일요일에 일하는 사람만 나온다.

## 누가 일하나

직업 이름으로 정한다. 경비원과 소방관, 주방 보조원과 미용사 .5, 서비스와 판매 .55, 버스 기사와 철도 .4, 간호와 돌봄 .35, 사무 .03처럼 다르다. 직업별 공표값은 찾지 못해 모두 추정이다(`scripts/bake-work-hours.mjs`).

## 어떻게 넣었나

사람마다 하루 부호 한 바이트를 쓰는 `clock.bin`에서, 아무도 구별하지 않던 역할 3(미취학)을 '주말에도 일하는 사람'으로 바꿔 썼다. 파일 크기는 25 KB 늘고, 타일 파일과 매 순간의 계산량은 그대로다. 가족이 쉬는 날 함께 나가는 부호도 그대로다. `schedule`은 요일을 하나 더 받는다.

## 남은 것

- 근무 시간대는 모두 같은 낮이다. 밤에 일하는 경비원과 저녁까지 여는 식당이 없다.
- 격주로 토요일에 일하는 사람이 없다.

## 재현

`node scripts/bake-work-hours.mjs --check`, `node tests/population-stream.mjs`

## English

Nobody in the 400,000 person national sample worked on weekends or holidays. Now 17.3% of the employed work on a Saturday and 7.1% on a Sunday, chosen by job name, and they take the same number of weekdays off, so the mean stays at five days a week. The survey's 26.9% and 10.7% count people who work at least one such day a month, so the level (set equal to the named citizens) and the per job probabilities are estimates; only the Sunday to Saturday ratio follows the survey.
