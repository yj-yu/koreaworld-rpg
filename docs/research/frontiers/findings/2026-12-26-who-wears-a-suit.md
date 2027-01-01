# 누가 정장을 입고 나오나 / Who wears a suit on the street

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [사회학](../topics/sociology.md), [도시 설계](../topics/urban-design.md)

## 문제

기본 거리에 서는 전국 표본 시민은 30~64세이면 모두 정장 차림이었다(남성 현장직 일부의 작업복만 예외). 토요일 오후에 장을 보러 나온 사람도, 주부도, 일을 쉬는 사람도 마찬가지였다. 쉬는 날 정장을 줄이는 기존 규칙(`OFFICE_REST`)은 표본 시민에게 닿지 않았다.

## 자료

[잡코리아가 직장인 1,117명에게 물은 평소 출근복](https://www.slist.kr/news/articleView.html?idxno=35237)(2018년 5월 31일 보도, 복수 응답): 정장 14.7%(남 19.7, 여 10.6), 세미 정장 26.1%, 청바지 51.5%. 복장 규정이 없다는 응답은 52.0%.

## 어떻게 넣었나

`inSuit`(public/npc/npc-sim.js). 사무, 전문, 관리직은 출퇴근길과 점심에 정장과 세미 정장을 더한 몫(남 45.8%, 여 36.7%)만큼 재킷을 입는다. 다른 직업은 15%, 볼일을 보는 사람과 일하지 않는 사람은 8%다(뒤의 둘은 추정). 나머지는 이미 있는 평상복 모델을 입는다. 새 에셋은 없다.

| 거리에 나온 30~64세 가운데 재킷 차림 (%) | 남 | 여 |
|---|---:|---:|
| 전 (모든 시각, 현장 작업복을 뺀 사람) | 100 | 100 |
| 수요일 8시 | 30 | 27 |
| 수요일 12시 15분 | 27 | 22 |
| 수요일 19시 30분 | 23 | 19 |
| 토요일 14시 30분 | 8 | 9 |

브라우저에서 강남역의 수요일 점심과 토요일 오후를 보았다. 토요일에 40대 두 명이 평상복과 겨울 겉옷으로 서 있었다.

## 한계

- 설문은 8년 전 것이고 복수 응답이라 두 몫의 합은 위쪽 값이다. 직업별 값은 없다.
- 남성 평상복 모델에는 책가방이 붙어 있어 40~60대 남성도 가방을 멘다.
- 같은 사람이 퇴근길에는 재킷, 저녁 볼일에는 평상복일 수 있다.
- 전국 표본을 읽지 못할 때 쓰는 예비 서울 모형은 그대로다.

## 재현

`node tests/population-stream.mjs`

## English

Everyone aged 30 to 64 from the national sample wore a suit on the street, on Saturdays and without a job too. Now desk workers wear a jacket on the way to work and at lunch at the rate of a 2018 JobKorea survey of 1,117 workers (suit plus semi suit: men 45.8%, women 36.7%, multiple answers, so an upper value). Other jobs use 15%, errands and people without a job 8% (estimates). Others wear the existing casual models. In jackets at 14:30 on a Saturday: 8% of men and 9% of women. The male casual model has a backpack, so middle-aged men carry one too.
