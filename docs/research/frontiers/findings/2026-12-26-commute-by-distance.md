# 전국 시민의 출퇴근 / Commutes that follow distance

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [교통](../topics/mobility-transport.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

전국 인구 표본(40만 명)의 편도 출근은 평균 59분이었다. 30분, 60분, 90분 가운데 하나를 날마다 새로 뽑아서, 집에서 500 m 떨어진 일터에도 90분이 걸리고 같은 사람의 출근 시간이 날마다 바뀌었다.

또 예전 기록은 "출근 7시대 31.5%"를 "7시 전 31.5%"로 잘못 읽었다. 그 값에 맞춰 열에 셋이 6시대에 집을 나섰고 9시 이후에 나서는 사람은 없었다.

## 자료

- [통계청 통근 근로자 이동 특성 2024](https://www.newsis.com/view/NISX20241220_0003004409)(통신 3사 자료, 보도로 읽음): 출근 36.5분, 퇴근 37.4분. 출근 6시대 15.7%, 7시대 31.5%, 8시대 28.7%. 퇴근 17시대 25.5%, 18시대 28.5%, 19시대 19.0%.
- [2020 인구주택총조사 보도자료](https://kiri.or.kr/PDF/weeklytrend/20211206/trend20211206_8.pdf) 표 30: 통근 15분 미만 22.0%, 15~45분 57.0%, 45~60분 5.7%, 60~90분 11.2%, 90분 이상 4.2%, 평균 30.8분.

## 결과

| | 전 | 후 | 통계 |
|---|---:|---:|---:|
| 편도 출근 시간 (분) | 59 | 37 | 36.5 |
| 15분 안에 닿는 사람 (%) | 0 | 21 | 22 |
| 6시대, 7시대, 8시대에 나섬 (%) | 31, 36, 33 | 16, 32, 27 | 15.7, 31.5, 28.7 |
| 17시대, 18시대, 19시대 퇴근 (%, 한 해 평균) | 30, 29, 13 (하루) | 26, 28, 18 | 25.5, 28.5, 19.0 |
| 일터가 1 km 안인 사람, 12 km 넘는 사람의 편도 (분) | 59, 59 | 15, 99 | |

## 어떻게 넣었나

- `LEAVE_HOUR`, `COMMUTE`, `staySlots`(public/npc/population-clock.js). 통근 시간은 사람마다 고정이다.
- 일터가 먼 사람에게 긴 통근 부호를 주려고 `scripts/bake-work-hours.mjs`가 같은 근무끼리 부호를 맞바꾼다. 부호의 수는 그대로다.

## 한계

- 발표의 '출근 시간'이 집을 나선 시각인지 일터에 닿은 시각인지 보도에는 없다. 집을 나선 시각으로 읽었다.
- 9시대, 5시대, 10시대에 나서는 몫은 남녀 값과 나머지에서 어림했다. 근무지 체류는 9.6시간으로 발표(9.1시간)보다 길다.
- 교통수단을 보지 않고 직선거리 순서로만 시간을 나눴다. 표본의 직장까지 직선거리는 평균 4.2 km로 실제보다 짧아 보이며, 고치지 않았다.

## 재현

`node scripts/bake-work-hours.mjs --check && node tests/population-stream.mjs`

## English

One way commutes in the national sample averaged 59 minutes, were drawn again every day and ignored distance: a workplace 500 m away could take 90 minutes. An earlier note had also read "31.5% go to work in the 7 o'clock hour" as "before 7". Commutes now follow the 2020 census time bands (mean 37 minutes; mobile phone data: 36.5), stay the same for a person, and grow with distance (15 minutes under 1 km, 99 over 12 km). Hours of leaving home and work follow the 2024 commuter statistics within about 2 points. We read "commute time" in that release as leaving home; the shares outside the published hours are estimates; time at work (9.6 h) is longer than published (9.1 h); straight line distances to work in the sample (mean 4.2 km) look short and were not changed.
