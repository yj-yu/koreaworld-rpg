# 구직자의 하루와 직업별 월급 / Job seekers' days and pay by job name

- 날짜: 2026-12-24
- 등급: 측정 (직업 이름을 대분류로 읽는 규칙은 이름만 보고 정한 추정)
- 주제: [경제학](../topics/economics.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

브라우저의 거리에 서는 전국 인구 표본(`public/population-v1`, 40만 명)을 전부 읽어 잰 값이다.

## 구직자가 매일 출근했다

직업이 "전직 ..., 현재 구직중"인 사람에게도 표본은 직장을 적어 둔다. 그래서 직장이 있는 216,874명 가운데 8,388명(3.9%)은 일자리를 찾는 중인데도 평일마다 예전 직장으로 출근했고, 일하는 사람처럼 말했다.

- `clock.bin`에서 이 사람들의 평일 부호를 '출근'에서 '동네'로 바꿨다. 8,388명 말고는 한 사람도 바뀌지 않는다. 타일 파일은 그대로다.
- `censusRow`는 이들의 직장을 비운다. 직업 칸의 글은 그대로 보인다.
- `storyRole`은 55세 아래면 구직 중인 사람으로 말하게 한다.
- 표본을 다시 굽는 `scripts/bake-population.py`에도 같은 규칙을 넣었다. 원본 자료가 없어 그 파일은 돌려 보지 못했다.

| 고용률 (%) | 전 | 후 | 2026년 5월 조사 |
|---|---:|---:|---:|
| 30대 | 82.5 | 79.6 | 83.9 |
| 40대 | 81.1 | 79.6 | 82.4 |
| 50대 | 78.3 | 76.8 | 79.9 |

고용률은 조사에서 1.5~2.9포인트 더 멀어졌다. 앞선 기록의 "조사와 맞는다"는 구직자를 취업자로 센 값이었다. 구직자를 출근시켜 숫자를 맞추는 것보다 직업 칸과 하루가 맞는 쪽을 골랐다. 모자란 취업자는 표본 자체의 차이로 남는다.

## 여섯 가운데 한 명은 직업과 상관없는 월급을 받았다

월급은 직업 대분류의 평균 임금을 따른다(`occOf`, public/lib/kr-wage.js). 주방 보조원, 우편집배원, 산업 안전원, 배관공, 요양 보호사처럼 이름에 익숙한 낱말이 없는 직업은 아무 데도 들지 않아 모두의 평균을 받았다.

| | 전 | 후 |
|---|---:|---:|
| 대분류를 찾지 못한 일하는 사람 (%) | 16.4 | 1.3 |

남은 1.3% 가운데 대부분은 군인이다. 군인은 대분류가 따로이고 여기 쓰는 임금표에 없어 평균 그대로 둔다.

글자 일부가 겹쳐 잘못 읽히던 이름도 고쳤다. 청소년 지도사와 소아청소년과 의사는 '청소'로, 포장기 조작원은 '포장'으로, 사무용 전자기기 수리원과 총무 관리자는 '사무'로 읽히고 있었다.

일하는 사람의 평균 월급은 379만 원에서 383만 원, 중앙값은 301만 원에서 304만 원이 되었다. 전체 분포는 거의 같고, 누가 얼마를 받는지가 직업에 맞게 바뀐 것이다.

## 남은 것

- 표본의 일하는 사람은 모두 같은 낮 근무다. 야간, 가게, 주말 근무가 없다.
- 군인의 월급.

## 재현

`node tests/population-stream.mjs`(구직자의 부호와 말), `node tests/life-pay.mjs`(직업 이름 읽기).

## English

The national sample gives a workplace to people described as "formerly X, now looking for work", so 8,388 of 216,874 workers (3.9%) commuted every weekday to a job they no longer had. They now spend weekdays around home and talk as job seekers. This moves employment 1.5 to 2.9 points further from the survey: the earlier match counted job seekers as employed. Separately, 16.4% of workers had a job name that matched no occupation group and were paid the overall average; now 1.3% (mostly soldiers) are. The name rules are our own reading of the labels, an estimate.
