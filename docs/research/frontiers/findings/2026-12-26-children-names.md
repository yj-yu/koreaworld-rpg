# 아이들의 이름 / Children's names by birth year

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [사회학](../topics/sociology.md), [한국학](../topics/korean-studies.md)

## 문제

전국 인구 표본의 0~19세(약 6만 명)는 부모 세대의 이름을 갖고 있었다. 0~9세 여자아이의 1~3위가 유진, 민지, 서연이고 남자아이는 지훈, 현우였다. 2024년에 가장 많이 지은 이서, 서아, 이준은 거의 없었다.

## 자료

- 대법원 전자가족관계등록시스템의 해마다 상위 출생신고 이름. 2008, 2012, 2016, 2020, 2024년 1~60위와 건수를 [baby-name.kr](https://baby-name.kr/annalRanking/2008/)에서 읽었다.
- 상위 20개 이름의 몫: 2008년 남 13.3%, 여 18.9%에서 2025년 22.7%, 21.9% ([seq.kr](https://seq.kr/blog/baby-name-top20-share-rising)).

## 결과

| 나이 | 전 (0~9세) | 후 |
|---|---|---|
| 0~4세 남 | 지훈, 현우, 민재 | 이준, 하준, 도윤 |
| 0~4세 여 | 유진, 민지, 서연 | 이서, 서아, 하린 |
| 13~16세 남, 여 | | 민준, 서준 / 서연, 민서 |
| 상위 60위 안 이름의 합 (2024년 무렵 출생, 남, 여) | 9%, 14% | 43%, 44% (자료에서 셈한 몫과 같게 맞춤) |

## 어떻게 넣었나

`public/npc/kid-names.js`의 `kidName`. 표본 파일은 그대로 두고 읽을 때 바꾼다. 성은 그대로다. 바뀌는 아이는 37.8%다.

## 한계

- 60위 밖의 이름은 자료가 없어 표본의 이름을 그대로 둔다.
- 두 사이트의 2008년 건수가 서로 달라, 건수는 이름끼리의 비율로만 썼다. 2024년 상위 20개의 몫은 2020년과 2025년에서 어림했다.
- 형제의 이름이 겹치는 집이 17,989집 가운데 0집에서 16집으로 늘었다.
- 서울 모형(6만 명)과 20세 이상은 바꾸지 않았다.

## 재현

`node tests/population-stream.mjs`

## English

Children aged 0 to 19 in the national sample carried names of their parents' generation: the top names of girls under ten were 유진 and 민지, while 이서 and 서아, the top names of 2024, hardly appeared. Names are now redrawn at read time from the Supreme Court's yearly lists of registered newborn names (ranks 1 to 60 for 2008, 2012, 2016, 2020 and 2024). The share of the listed names among children born around 2024 rose from 9 and 14% (boys, girls) to 43 and 44%, the level implied by the published top 20 shares. Rarer names are kept from the sample because no data covers them. Families with two children of the same name went from 0 to 16 of 17,989.
