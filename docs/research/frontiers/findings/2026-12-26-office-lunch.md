# 직장인의 점심 / Lunch at work

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [사회학](../topics/sociology.md), [경제학](../topics/economics.md)

## 문제

전국 인구 표본에서 낮에 일하는 사람은 모두 점심에 거리로 나와 30분을 보냈다. 평일 12시 15분에는 일하는 사람의 34%가 한꺼번에 밖에 있었다. 실제로는 절반이 구내식당이나 도시락으로 건물 안에서 먹는다.

## 자료

- [잡코리아 2020년 7월, 직장인 731명](https://www.foodbank.co.kr/news/articleView.html?idxno=59934): 주로 구내식당 38.1%, 회사 밖 음식점 34.5, 편의점 음식 14.0, 싸 온 도시락 5.7.
- 견줄 값: [엠브레인 2024년 11월, 1,000명](https://www.khan.co.kr/article/202501091125001). 구내식당이 있는 회사 60.3%, 그 가운데 거의 매일 41.2%, 주 3~4회 29.9, 주 1~2회 13.1. 곱하면 점심의 40%가 구내식당으로, 앞의 38.1%와 거의 같다.

## 결과

| 일하는 사람의 점심 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 회사 밖 음식점 | 100 | 36.0 | 34.5 |
| 편의점 | 0 | 13.6 | 14.0 |
| 안에서 (구내식당, 도시락, 배달) | 0 | 50.3 | 51.5 |

평일 12시 15분에 밖에 있는 직장인은 34%에서 19%가 된다. 저녁까지 일하는 사람의 저녁 끼니도 같은 규칙을 따른다. 안에서 먹는 사람의 일과에도 끼니가 남아 배고픔은 그대로 풀린다.

## 어떻게 넣었나

`lunchPlace`, `EAT_OUT`, `mealRows`(public/npc/population-clock.js). 부호에서 정해지므로 사람마다 먹는 곳이 늘 같고 구운 파일은 바뀌지 않는다.

## 한계

- 밖에 있는 시간(음식점 45분, 편의점 15분)은 추정이다. 2020년 7월은 코로나19 때라 구내식당과 편의점이 평소보다 많았을 수 있다. 11시 무렵에 출근하는 사람은 점심을 먹고 온다고 본다.
- 날마다 다른 곳에서 먹지 않고, 구내식당에서 먹은 뒤의 산책과 커피는 없다. 직업이나 회사 크기에 따른 차이도 없다.
- 밤새 일하는 사람의 끼니와 학교 급식은 따로 적지 않는다.

## 재현

`node tests/population-stream.mjs`

## English

In the national sample everyone who works by day went out to the street for half an hour at lunch, so 34% of all workers were outside at 12:15. In a JobKorea survey of 731 employees (July 2020) 34.5% mainly eat at a restaurant outside, 14.0% eat convenience store food, 38.1% use the company canteen and 5.7% bring lunch. A 2024 survey of 1,000 employees gives about 40% for canteens when canteen ownership (60.3%) is multiplied by how often people use them, so the two agree. Now 36.0% go out to eat, 13.6% make a short trip to a convenience store and 50.3% eat inside, and 19% of workers are outside at 12:15. Those who eat inside keep a meal in their day. The minutes spent outside are estimates, July 2020 fell in the pandemic, each person always eats in the same kind of place, and walks after a canteen lunch are missing.
