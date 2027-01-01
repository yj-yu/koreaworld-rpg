# 누가 일자리를 찾나 / Who is looking for work

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [경제학](../topics/economics.md), [사회학](../topics/sociology.md)

## 문제

전국 인구 표본(40만 명)에는 '전직 ..., 현재 구직중'인 사람이 있다. 60대는 경제활동을 하는 사람의 6%가 넘게 일자리를 찾고 있었는데, 조사의 60세 이상 실업률은 1.2%다. 또 거리에서는 55세 아래의 '무직'이 모두 일자리를 찾는다고 말했다. 실제로는 그냥 쉬는 사람(254만 명)이 실업자(66만 명)보다 네 배 가까이 많다.

## 자료

[경제활동인구조사, 2025년 11월 고용동향](https://mods.go.kr/boardDownload.es?bid=210&list_no=442326&seq=9): 나이별 실업률, 쉬었음 인구.

## 결과

| 실업률 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 20대 | 7.3 | 5.6 | 5.5 |
| 30대 | 3.4 | 2.9 | 2.9 |
| 40대 | 1.9 | 1.8 | 1.8 |
| 50대 | 1.8 | 1.4 | 1.4 |
| 60세 이상 | 5.1 | 1.2 | 1.2 |
| 15세 이상 남 / 여 | 3.8 / 3.5 | 2.3 / 2.2 | 2.4 / 2.0 |

거리의 대화에서는 구직 중이라고 적힌 사람만 일자리 이야기를 하고, 다른 '무직'은 누구에게나 맞는 공통 이야기를 한다.

## 어떻게 넣었나

`SEEK_FIT`(public/npc/population-clock.js)이 타일을 읽을 때 나이마다 일부만 구직자로 남긴다. 나머지는 `idleJob`(public/npc/npc-sim.js)에 따라 대학생, 가사, 은퇴, 무직이 된다. 대화는 `storyRole`(public/npc/npc-story.js)이 정한다.

## 한계

- 나이별 실업률은 남녀를 합한 값에 맞췄다. 20대 남자는 6.5%, 여자는 4.7%로 남는다.
- 15~19세는 표본에 취업자가 거의 없어 고치지 않았다.
- 실업자로 세지 않는 취업준비자(60만 명)는 따로 두지 않았다.
- 60세 이상 안에서 60대와 70대를 같은 비율로 줄였다.

## 재현

`node tests/population-stream.mjs`

## English

In the national sample more than 6% of the labour force in their 60s was looking for work, against 1.2% at 60 and over in the November 2025 labour force survey. `SEEK_FIT` now keeps only part of the job seekers at each age, and the rest become students, homemakers, retired or not working. Unemployment is 5.6, 2.9, 1.8, 1.4 and 1.2% from the twenties to 60 and over (survey: 5.5, 2.9, 1.8, 1.4 and 1.2%). On the street, only people recorded as looking for work talk about looking for a job: before, everyone without a job under 55 did, although people who are simply resting outnumber the unemployed almost four to one. The rates are fitted for both sexes together, and ages 15 to 19 are left alone.
