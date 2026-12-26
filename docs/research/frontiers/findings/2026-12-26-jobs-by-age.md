# 나이와 성별에 맞는 일자리 / Jobs that fit age and sex

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [경제학](../topics/economics.md), [사회학](../topics/sociology.md)

## 문제

전국 인구 표본(40만 명)에서 20~24세와 25~29세가 똑같이 58%쯤 일했다. 실제로는 20대 앞쪽은 학교에 다니는 사람이 많고 뒤쪽은 취업한 사람이 많다. 40대와 50대 남자는 조사보다 적게, 여자는 많이 일했다.

## 자료

[경제활동인구조사, 2025년 11월 고용동향](https://mods.go.kr/boardDownload.es?bid=210&list_no=442326&seq=9). 5세 묶음(20~24, 25~29세)은 남녀를 합한 값, 남녀는 10세 묶음 값만 읽었다.

## 결과

| 일하는 사람의 비율 (%) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 20~24세 | 57.6 | 42.0 | 42.3 |
| 25~29세 | 58.0 | 71.9 | 71.4 |
| 20대 남 / 여 | 65.2 / 49.8 | 56.6 / 60.6 | 57.7 / 61.4 |
| 30대 남 / 여 | 83.7 / 75.1 | 86.9 / 73.9 | 87.0 / 74.0 |
| 40대 남 / 여 | 84.6 / 74.3 | 91.3 / 69.9 | 91.2 / 69.8 |
| 50대 남 / 여 | 82.9 / 70.6 | 87.4 / 68.7 | 87.4 / 68.6 |

20~74세 가운데 20,344명이 집 가까운 일을 얻고 5,481명이 쉰다([60대의 일자리](2026-12-26-older-workers.md)를 포함한 수). 55~64세 70.8%, 65~79세 46.8%는 조사(71.5, 47.8)와 그대로 가깝다.

## 어떻게 넣었나

`JOB_FIT`과 `fitJobs`(public/npc/population-clock.js, 앞의 `hireOlder`를 넓힌 것)가 타일을 읽을 때 나이와 성별마다 모자란 몫에게는 같은 4 km 타일에서 일하는 같은 성별, 비슷한 나이의 일과 일터를 빌려주고, 넘치는 몫은 쉬게 한다. 쉬게 된 20대의 상당수는 `idleJob`에 따라 대학생이 된다. 타일 파일은 그대로이고 하루 부호(`clock.bin`)만 다시 구웠다.

## 한계

- 20대를 앞뒤로 나눈 남녀 각각의 몫은 추정이다. 남녀를 합한 5세 묶음 값과 10세 묶음의 남녀 값에 함께 맞췄다.
- 조사는 복무 중인 병사를 세지 않는다. 표본의 병사는 일하는 사람으로 남아 있다.
- 한 달(11월) 값이라 계절에 따른 차이는 들어 있지 않다.
- 새 일터는 집에서 평균 1.1 km로 가깝다.

## 재현

`node scripts/bake-work-hours.mjs --check && node tests/population-stream.mjs`

## English

In the national sample people aged 20 to 24 and 25 to 29 worked at the same rate (about 58%), while the November 2025 labour force survey has 42.3 and 71.4%. Men in their 40s and 50s worked too little. When a tile is read, `fitJobs` lends a nearby job from someone of the same sex and similar age to the missing share, and lets the surplus share rest (many of the young ones become students). The two halves of the twenties are now 42.0 and 71.9%, and every ten year band from the twenties to the fifties is within 1.1 points of the survey for both sexes. The split by sex inside five year bands is an estimate, conscripts still count as working, and the borrowed workplaces are close to home (mean 1.1 km).
