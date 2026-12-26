# 누가 살림을 하나 / Who keeps house

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [사회학](../topics/sociology.md), [경제학](../topics/economics.md)

## 문제

전국 인구 표본(40만 명)은 일하지 않는 어른을 모두 '무직'으로 적는다. 게임은 이를 대학생, 가사, 은퇴, 무직으로 나누는데([누가 거리에 서 있나](2026-12-24-who-stands-on-the-street.md)), 65세가 넘은 여성을 모두 은퇴로 불렀다. 그래서 일하지 않는 여성 가운데 살림하는 사람이 27.7%뿐이었다.

## 자료

[경제활동인구조사 비임금근로 및 비경제활동인구 부가조사, 2025년 8월](https://mods.go.kr/boardDownload.es?bid=210&list_no=439131&seq=5): 성별 활동상태.

## 결과

일하지도 일자리를 찾지도 않는 15세 이상을 100으로 놓은 몫이다.

| 여성 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 가사, 육아 | 27.7 | 63.9 | 64.2 |
| 재학 | 15.7 | 15.7 | 16.0 |
| 은퇴 (조사는 연로) | 38.8 | 9.8 | 10.1 |
| 그 밖 | 17.8 | 10.6 | 9.8 |

| 남성 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 가사, 육아 | 1.0 | 3.7 | 3.8 |
| 재학 | 28.0 | 28.0 | 26.9 |

거리에서 만난 70세 여성은 이제 넷 가운데 셋이 "집안일 하고 장 보는 게 제 일이에요"라고 말한다.

## 어떻게 넣었나

`idleJob`(public/npc/npc-sim.js)의 `IDLE_HOME`(30세부터, 식구와 사는 사람), `HOME_ALONE`(혼자 사는 사람), `HOME_OLD`(여성 65세, 남성 60세부터). 표본 파일은 그대로다.

## 한계

- 조사는 성별 합계만 알려 준다. 나이와 가구로 나눈 몫은 합계에 맞춘 추정이다.
- 남성은 '쉬었음'(33.9%)과 '연로'(23.7%)를 나누지 않고 60세부터 은퇴로 부른다.
- 20대 여성의 육아와 가사는 넣지 않았다.

## 재현

`node tests/population-stream.mjs`

## English

The national sample marks every adult without work as not working, and the game splits them into students, homemakers, retired and not working. All women over 65 were called retired, so only 27.7% of inactive women kept house, against 64.2% in the August 2025 supplement of the labour force survey. Now 63.9% keep house, 9.8% are retired (survey, old age: 10.1%) and 15.7% are in school (16.0%). For men, housework goes from 1.0 to 3.7% (3.8%). The survey gives totals by sex only, so the split by age and household is an estimate, and men who said they were just resting are still called retired from age 60.
