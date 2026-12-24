# 주말 오후의 거리 / Weekend outings in the national sample

- 날짜: 2026-12-24
- 등급: 측정 (견준 대상은 조사가 아니라 생활인구에 맞춘 우리 모형)
- 주제: [도시 설계](../topics/urban-design.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

전국 인구 표본(40만 명)의 쉬는 날은 모두 같은 틀이었다. 아침 8시 반~오후 2시 45분에 시작해 75분, 저녁에 한 시간씩 모두가 두 번 나갔다. 그래서 오전 10시에 가장 붐비고 오후 4시 반에는 나와 있는 사람이 1~2%뿐이었다.

서울 6만 명 모형의 주말 외출(`WEEKEND`, public/npc/citizen-sim.js)은 주말 생활인구에 맞춰 둔 값이다. 표본에도 같은 분포를 넣었다.

| 토요일에 나와 있거나 이동하는 사람 (%) | 9시 반 | 13시 반 | 16시 반 | 19시 반 | 21시 반 |
|---|---:|---:|---:|---:|---:|
| 전 | 21 | 14 | 2 | 23 | 6 |
| 후 | 10 | 34 | 21 | 26 | 16 |
| 서울 모형 | 9 | 40 | 27 | 35 | 18 |

오전 6시부터 밤 11시까지 시각별 차이의 평균은 토요일 10.9에서 3.7포인트, 일요일 11.2에서 4.1포인트로 줄었다.

## 어떻게 넣었나

- `restDay`(public/npc/population-clock.js). 77%가 낮에(평균 12시 10분, 1.9~5.5시간), 36%가 저녁에(평균 18시 45분, 1.9~3.5시간) 나간다. 여섯에 하나는 하루 종일 집에 있다.
- 한 집에 사는 사람은 부호가 같아 여전히 함께 나간다.
- 두 시간 넘는 외출은 장보기, 카페, 공원으로 나눈다. 순서와 길이는 추정이다.
- 거리에 서는 사람 수는 다른 곡선이 정하므로 그대로다. 바뀌는 것은 그 자리에 서는 사람이 표본의 시민인지다.

## 한계

- 외출 분포는 서울 생활인구에 맞춘 것을 전국에 썼다.
- 구별 자료로는 낮 외출 비율이 잘 정해지지 않는다는 앞선 기록이 있다(fit-weekend).
- 나이와 상관없이 같은 분포를 쓴다.

## 재현

`node tests/population-stream.mjs`

## English

On days off everyone in the national sample went out twice for about an hour, so streets peaked at 10:00 and only 1 to 2% were out at 16:30. The sample now uses the outing distribution that our Seoul model already fitted to weekend living population data. The mean hourly gap between the two falls from 10.9 to 3.7 points on Saturday and 11.2 to 4.1 on Sunday. The yardstick is our own fitted model, not a survey, and Seoul's pattern is applied nationwide. Households still go out together.
