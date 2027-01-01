# 거리에 서는 시민은 어느 인구인가 / Which population stands on the street

- 날짜: 2026-12-24
- 등급: 측정 (가사의 몫은 조사에 견준 추정, 대학생의 몫은 추정)
- 주제: [경제학](../topics/economics.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 바로잡음

게임에는 서울 거리 시민을 만드는 인구가 둘 있다.

1. 전국 인구 표본(`public/population-v1`, 40만 명). 브라우저에서 거리에 서는 사람은 기본으로 여기서 온다(`censusCitizen`).
2. 서울 6만 명 모형(`person()`, public/npc/npc-sim.js). 표본을 받지 못했을 때, 상황판에서 사람을 찾아갈 때, 시험과 연구에 쓴다.

같은 날과 전날의 기록 가운데 "서울 거리 시민"의 업종, 야간 근무자, 결혼, 혼자 사는 비율, 식구 수, 가게 사장의 나이와 소득, 역할별 나이는 모두 2번을 고친 것이다. 값은 맞지만, 보통 거리에서 만나는 사람에게는 보이지 않는다. 월급과 살림(public/god/body.js)을 고친 기록은 두 인구에 모두 적용된다.

## 전국 표본은 조사와 얼마나 맞나

| 고용률 (%) | 표본 | 2026년 5월 조사 |
|---|---:|---:|
| 30대 | 82.5 | 83.9 |
| 40대 | 81.1 | 82.4 |
| 50대 | 78.3 | 79.9 |

이름도 태어난 해를 따른다(60대 여성은 영숙, 정숙, 10대 남성은 지훈, 현우). 6만 명 모형의 이름은 나이와 상관없이 음절을 섞어 만든다.

재는 법에 함정이 있다. 집과 일터가 다른 타일이면 같은 사람이 두 타일에 들어 있다. `index`로 한 번만 세지 않으면 일하는 사람이 두 번 세어져 고용률이 부풀려진다.

## 무엇을 고쳤나

표본은 일하지 않는 어른을 모두 '무직'으로 적는다. 대사는 55세 아래의 무직을 구직자로 읽으므로, 45세 주부도 24세 대학생도 일자리를 찾는다고 말했다. 타일 셋 중 하나쯤에서 뽑은, 일하지 않는 20세 이상 18,592명으로 잰 값이다.

| 일하지 않는 어른의 이야기 (%) | 전 | 후 |
|---|---:|---:|
| 구직 | 39.8 | 21.9 |
| 살림 | 0 | 19.5 |
| 학생 | 0 | 6.4 |
| 은퇴 | 40.7 | 46.4 |
| 정하지 않음 | 19.5 | 5.7 |

## 어떻게 넣었나

- `idleJob`(public/npc/npc-sim.js): 사람 번호로 정해지므로 다시 만나도 같다. 자료 파일은 그대로다.
- 다시 재기: `node tests/population-stream.mjs`.

## 출처

- 고용률: 2026년 5월 고용동향, mods.go.kr boardDownload bid=210 list_no=445442.
- 가사, 육아를 하는 사람: 경제활동인구조사 2026년 1분기(여성 653.6만, 남성 27.4만 명).

## 한계

- 대학생의 하루는 아직 집과 볼일뿐이다. 학교에 가지 않는다.
- 아파서 쉬는 사람, 취업 준비생, 그냥 쉬는 사람은 모두 무직으로 남는다.

## In English

People on the street come from a 400,000 person national sample by default. The 60,000 person Seoul model that recent findings adjusted is only the fallback, the board's "find this person" walker and the research layer, so those findings do not show on an ordinary street. The sample matches employment by age well. It labels every adult without a job as unemployed, so homemakers and students said they were job hunting. They are now homemakers, students or retired.
