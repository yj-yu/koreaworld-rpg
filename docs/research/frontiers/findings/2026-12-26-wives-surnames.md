# 부부의 성씨 / Wives keep their own surname

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [한국학](../topics/korean-studies.md), [인구학](../topics/demography.md)

## 문제

기본 거리에 서는 전국 인구 표본(40만 명)에서 부부 97,538쌍의 성이 100% 같았다. 표본을 만들 때 한 집 식구에게 같은 성을 준 탓이다. 한국은 결혼해도 성을 바꾸지 않으므로, 이웃과 이야기하거나 가족 관계를 보면 바로 어색했다.

## 어떻게 고쳤나

배우자가 있는 여성의 성을 2015 인구주택총조사의 성씨 비율(이미 쓰던 `SUR` 표)대로 다시 뽑는다(`ownSurname`, public/npc/npc-sim.js). 이름, 남편과 아이의 성은 그대로다. 사람마다 늘 같은 성이 나오고, 38 MB의 표본 파일은 바꾸지 않았다.

| | 전 | 후 |
|---|---:|---:|
| 성이 같은 부부 (%) | 100 | 9.3 |

9.3%는 성씨 비율대로 우연히 만났을 때의 값이다(김, 이, 박이 많다). 같은 성씨 부부의 실제 비율은 찾아보지 않았다. 동성동본 혼인을 꺼리는 관습을 넣으면 이보다 조금 낮을 수 있다.

## 한계

- 배우자 없이 자녀와 사는 어머니 7,283명은 여전히 자녀와 성이 같다. 한 사람의 줄에는 자녀가 있다는 표시가 없어서 읽을 때 고칠 수 없다.
- 이미 저장된 인연의 이름은 옛 성으로 남을 수 있다.

## 재현

`node tests/population-stream.mjs`

## English

All 97,538 couples in the national sample shared one surname, because everyone in a household got the same one. Koreans keep their surname when they marry. Married women now draw their own from the 2015 census surname shares when a row is read; given names, husbands and children do not change. Couples sharing a surname fall from 100 to 9.3%, the value expected by chance; the real share was not looked up. 7,283 mothers without a spouse still share their children's surname, because a row does not say that somebody is a mother.
