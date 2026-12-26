# 아침 산책하는 어르신 / Morning walks in the national sample

- 날짜: 2026-12-26
- 등급: 측정 (몫은 조사에서 빌린 추정, 견준 대상은 우리 서울 모형)
- 주제: [도시 설계](../topics/urban-design.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

전국 인구 표본(40만 명)에서 일하지 않는 사람은 아침 8시 반이 되어야 처음 집을 나섰다. 평일 6시 반 거리에는 출근하는 사람만 있고 산책하는 사람이 한 명도 없었다.

| 볼일이나 산책으로 나와 있는 사람 (%) | 수 6시 반 | 수 7시 반 | 토 6시 반 | 토 7시 반 |
|---|---:|---:|---:|---:|
| 전 | 0 | 0 | 0 | 1 |
| 후 | 3 | 1 | 3 | 4 |
| 서울 모형 | 4 | 6 | 2 | 6 |

## 어떻게 넣었나

- 일하지 않는 65세 이상 가운데 59.5%(32,470명)가 산책하는 사람이다(`WALKERS`, scripts/bake-work-hours.mjs). 70세 이상이 주 1회 이상 생활체육에 참여하는 비율을 빌렸다([이로운넷이 전한 국민생활체육조사](https://www.eroun.net/news/articleView.html?idxno=71333), 전체 참여율 62.9%).
- 이틀에 하루꼴로 6~7시에 나가 45~75분 걷는다(`morningWalk`, public/npc/population-clock.js). 날의 몫, 시각, 길이는 추정이다.
- clock.bin의 크기와 부호의 수는 그대로다. 일이 없는 사람에게는 쓰이지 않던 저녁조 부호를 산책 표시로 쓴다.

## 한계

- 나이별로 하루 중 언제 운동하는지의 공표값은 찾지 못했다. 생활체육에는 걷기 말고 다른 운동과 다른 시간대도 들어 있으므로 산책하는 사람의 몫은 높은 쪽 추정일 수 있다.
- 서울 모형은 은퇴한 사람의 60%가 평일 아침마다 산책한다고 둔다. 그 값도 조사로 확인된 적이 없어 그대로 옮기지 않았다.
- 계절, 해 뜨는 시각, 비를 보지 않는다.
- 거리에 서는 사람 수는 다른 곡선이 정하므로 그대로다. 브라우저에서는 광진구 한 곳의 6시 반만 보았다(산책하는 67세 시민 한 명, 오류 없음).

## 재현

`node scripts/bake-work-hours.mjs --check && node tests/population-stream.mjs`

## English

Nobody without a job left home before 8:30 in the national sample, so at 6:30 on a weekday the street held commuters only. Now 59.5% of non-working people aged 65 and over (the share of people aged 70+ who take part in sport at least weekly) are walkers, and go out for 45 to 75 minutes between 6:00 and 7:00 on half of their days. The share of the sample out at 6:30 on a Wednesday goes from 0 to 3% (our Seoul model: 4%). The share of days, the hour and the length are estimates: no published figure by age and time of day was found. Season and rain are ignored.
