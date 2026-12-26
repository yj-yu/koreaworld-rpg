# 일요일 예배 / Sunday worship

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [사회학](../topics/sociology.md), [한국학](../topics/korean-studies.md)

## 문제

전국 인구 표본의 일요일은 토요일과 똑같았다. 예배나 미사에 가는 사람이 없어, 11시 앞뒤로 거리에 사람이 모였다 흩어지는 일요일의 흐름도 없었다.

## 자료

- [한국리서치 2025년 종교인식조사](https://hrcopinion.co.kr/archives/34782): 18세 이상 전국 웹 조사 22회(회마다 2,000명)를 합친 값. 개신교 20%, 불교 16%, 천주교 11%, 종교 없음 51%. 매주 종교 활동을 하는 사람은 개신교 63%, 천주교 34%, 불교 3%.
- 셈: 0.20 x 0.63 + 0.11 x 0.34 = 16.3%.

## 결과

| 일요일 | 전 | 후 | 조사로 셈한 값 |
|---|---:|---:|---:|
| 예배와 미사에 가는 사람 (%) | 0 | 16.5 | 16.3 |
| 11시에 예배당 안에 있는 사람 (%) | 0 | 12.4 | - |
| 11시 30분에 거리에 있는 사람 (%) | 27.4 | 23.5 | - |
| 12시 15분에 거리에 있는 사람 (%) | 33.0 | 36.1 | - |
| 하루에 한 번이라도 거리에 나온 사람 (%) | 78.5 | 79.7 | - |

예배 동안에는 거리가 조금 비고, 끝나는 12시에 사람이 쏟아진다. 토요일과 평일은 그대로다. 집 밖에 있는 시간은 일요일 3.29시간, 토요일 3.19시간이다.

## 어떻게 넣었나

`believer`, `BELIEVER`, `sunday`(public/npc/population-clock.js). 가족은 쉬는 날 부호가 같아 함께 간다. 일요일에 일하는 사람과 저녁조, 야간조는 가지 않으므로 가족의 몫을 .19로 두어 전체가 16.3%에 맞게 했다. 구운 파일은 바뀌지 않는다.

## 한계

- 4분의 1이 9시, 나머지가 10시 반에서 11시에 시작하는 것, 75분 동안 머무는 것, 끝난 뒤의 바깥일은 추정이다.
- 조사의 '매주 종교 활동'에는 온라인 예배가 들어 있을 수 있어 실제로 가는 사람은 더 적을 수 있다. 반대로 한 달에 한두 번 가는 사람은 넣지 않았다.
- 나이가 많을수록 종교인이 많지만(18~29세 28%, 70세 이상 71%) 부호가 가족마다 하나라 나이별 차이는 없다. 토요일 저녁 미사와 절에 가는 사람도 없다.
- 어느 교회에 가는지는 자료에 없다. 집 둘레를 걷고, 이 사람에게 깃들면 일과에는 예배가 아니라 이웃을 만나는 일로 보인다.

## 재현

`node tests/population-stream.mjs`

## English

Sunday in the national sample was the same as Saturday: nobody went to church. The 2025 religion survey by Hankook Research (22 pooled web surveys of adults) has 20% Protestants and 11% Catholics, of whom 63% and 34% take part every week, which gives 16.3% of people. Now 16.5% go on a Sunday, families together. At 11:00, 12.4% are inside at a service, the street is a little emptier until it ends (27.4 to 23.5% at 11:30) and fuller at 12:15 (33.0 to 36.1%). Saturdays and weekdays are unchanged. The hours of the services, the 75 minutes inside and the errands afterwards are estimates. Weekly participation may include online services, while people who go once or twice a month are left out. Differences by age, Saturday evening mass, temples and the position of each person's church are missing, and a possessed churchgoer sees the hour as meeting neighbours, not as a service.
