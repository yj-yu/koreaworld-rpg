# 저녁과 밤에 일하는 거리 시민 / Evening and night shifts in the national sample

- 날짜: 2026-12-24
- 등급: 측정 (전체, 장치조작, 서비스의 비율은 조사, 나머지 직업과 근무 시각은 추정)
- 주제: [경제학](../topics/economics.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

브라우저의 거리에 서는 전국 인구 표본(40만 명)은 모두 같은 낮 근무였다. 경비원도 식당 직원도 저녁 8시 반이면 일터를 떠났고, 밤 10시부터 새벽까지 일하는 사람도 거리를 걷는 사람도 한 명이 없었다.

## 값

통계청 생활시간조사 2024를 분석한 한국노동연구원 노동리뷰 2026년 6월호: 평일 밤 10시부터 아침 6시 사이에 일한 취업자는 14.2%(216만 5천 명)다(뉴시스 NISX20260627_0003686199, 오마이뉴스 A0003293391).

| 밤 10시 뒤에도 일하는 취업자 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 전체 | 0 | 14.8 | 14.2 |
| 장치, 기계 조작과 조립 | 0 | 29.5 | 29.0 |
| 서비스 | 0 | 24.3 | 24 |
| 사무 (추정) | 0 | 6.3 | |

밤을 새우는 사람은 5.9%, 저녁까지 일하는 사람은 8.9%다. 이 나눔은 추정이다.

평일 표본 전체에서 거리에 있거나 이동하는 사람의 몫은 이렇게 바뀐다.

| 시각 | 8시 | 12시 | 18시 | 20시 | 22시 | 23시 |
|---|---:|---:|---:|---:|---:|---:|
| 전 (%) | 18.5 | 27.1 | 26.8 | 14.6 | 0 | 0 |
| 후 (%) | 16.6 | 24.1 | 25.9 | 14.3 | 1.0 | 3.0 |

## 어떻게 넣었나

- `scripts/bake-work-hours.mjs`가 직업 이름으로 근무 시간대를 정해 `clock.bin`의 셋째 줄에 한 바이트씩 적는다. 파일은 51 KB 늘고 타일은 그대로다.
- 저녁조는 13:30~14:45에 시작해 22:15~23:00에, 야간조는 21:30~22:15에 시작해 이튿날 6:30~7:15에 끝난다(추정). 자정을 넘는 근무는 어제와 오늘의 근무에서 잘라 이어 붙인다. 금요일 밤에 나간 사람은 토요일 아침에 돌아온다.
- 한 시각의 계산은 부호 768가지만 하면 되어 0.1밀리초쯤이고, 화면과 다른 작업 스레드에서 돈다.

## 남은 것

- 조사는 밤에 10분이라도 일한 사람을 센다. 집에서 하는 야근도 들어 있어, 모형의 근무조가 조금 많을 수 있다.
- 교대 근무자는 실제로 낮과 밤을 번갈아 일한다. 모형은 한 사람이 한 시간대에만 있다.
- 새벽에 나가는 청소원과 버스 첫차 기사(4~5시 출근)가 없다.
- 평일에 낀 공휴일 다음 날 새벽은 어제가 쉬는 날이었는지 모르고 요일로만 본다.
- 밤에 일이나 이동 말고 놀러 나온 사람은 여전히 없다. 표본의 외출은 밤 9시 반에 끝난다.

## 재현

`node scripts/bake-work-hours.mjs --check`, `node tests/population-stream.mjs`

## English

All workers in the national sample had the same day shift, so nobody worked or walked after 22:00. A shift byte per person, chosen by job name, now puts 14.8% of the employed at work between 22:00 and 06:00 (survey 14.2%), 29.5% of machine operators (29.0%) and 24.3% of service workers (24%). Shift hours, the split between evening and all night, and all other occupations are estimates. The survey counts any ten minutes of night work, and real shift workers rotate; the model does neither.
