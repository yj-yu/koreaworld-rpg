# 평일 오후의 이웃 / Weekday outings of people without a job

- 날짜: 2026-12-26
- 등급: 측정 (견준 대상은 조사가 아니라 우리 서울 모형)
- 주제: [도시 설계](../topics/urban-design.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

전국 인구 표본(40만 명)에서 일하지 않는 사람은 평일마다 꼭 두 번 나갔다. 오전에 75분, 저녁에 한 시간이다. 하루 종일 집에 있는 사람이 한 명도 없었고, 오후 4시 반에는 나와 있는 사람이 없었다. 일하는 사람의 저녁 볼일도 모두 밤 8시 45분부터 9시 반 사이에 몰렸다.

| 평일에 볼일이나 산책으로 나와 있는 사람 (%) | 9시 반 | 12시 반 | 15시 반 | 16시 반 | 19시 반 | 20시 반 | 21시 반 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 전 | 9 | 24 | 2 | 1 | 10 | 10 | 3 |
| 후 | 4 | 23 | 5 | 6 | 10 | 9 | 7 |
| 서울 모형 | 1 | 23 | 4 | 5 | 6 | 5 | 4 |

오전 6시부터 밤 11시까지 시각별 차이의 평균은 수요일과 금요일 모두 2.9에서 2.3포인트로 줄었다.

## 어떻게 넣었나

- 일하지 않는 사람(`WEEKDAY_OUT`, public/npc/population-clock.js): 62%가 오전 10시 반쯤, 30%가 오후 3시쯤, 37%가 저녁 6시쯤 나간다. 셋은 따로 정하므로 한 번도 안 나가는 사람이 11%다. 몫은 서울 모형의 은퇴한 사람과 주부의 가운데 값이고 시각은 더 넓게 흩었다(추정).
- 일하는 사람과 학생의 저녁 볼일: 나가는 몫 셋에 하나는 그대로 두고, 집에 온 지 1~3시간 뒤에 45분~1시간 45분 나간다(추정).
- 주말 일과는 한 칸도 바뀌지 않았다.

## 한계

- 하루 종일 집에 있는 사람의 비율이나 시각별 외출률의 공표값은 찾지 못했다. 서울 모형의 평일 외출도 조사에 맞춘 값이 아니다.
- 밤 8시 반과 9시 반은 여전히 서울 모형보다 3~4포인트 많다.
- 거리에 서는 사람 수는 다른 곡선이 정하므로 그대로다. 브라우저에서 보지는 않았다.

## 재현

`node tests/population-stream.mjs`

## English

In the national sample every person without a job went out exactly twice each weekday, so nobody stayed home all day and nobody was out at 16:30. All evening errands of workers fell between 20:45 and 21:30. Outings are now three independent chances (62% late morning, 30% mid afternoon, 37% early evening), 11% stay home, and workers' errands start one to three hours after they get home. The mean hourly gap to our Seoul model falls from 2.9 to 2.3 points on weekdays; weekends do not change. The shares come from that model and the spread is an estimate: no survey value for staying home all day or for outings by hour was found.
