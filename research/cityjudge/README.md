# City-as-a-Judge

Grades forecasts of a city against what its people really did. [한국어](#한국어)

Seoul publishes how many people were in each 250 m cell, hour by hour, four days late. This folder turns that file into a
judge: for an event (a match, a street concert, a countdown) it measures how many more people came than on an ordinary day,
when they came, which cells they filled and which nearby streets emptied. Forecasters of any kind (a rule, a past event, a
language model, a world model) are scored on the same sheet.

The numbers are model estimates made by the publisher from mobile phone signals, not a count of heads at a gate. The main file
counts Korean nationals. Two more files count foreigners, those who live in Korea and those on a short stay; with all three,
`--people all` judges everybody, which matters at a concert or a national match.

## Run it

```bash
python3 fetch.py --out raw 2603                        # one month, about 400 MB; daily files: 261224
python3 fetch.py --out raw --who residents 2603        # optional, and --who visitors: the foreigners, about 60 MB each
python3 build.py npz/2603.npz raw/2603*.zip            # the zip files of a month to one array file
python3 score.py --data npz --out results.json         # every event whose month is built; --people all for everybody
python3 live.py lock  --data npz data/live/NAME.targets.json
python3 live.py patch --data npz data/live/NAME.patches.py
python3 live.py check --data npz data/live/NAME.lock.json
python3 -m unittest discover -s tests                  # made-up city, no download
```

Needs Python 3.11 or newer and NumPy. Downloaded files stay on your machine; nothing from them is committed.

| File | What it does |
|---|---|
| `grid.py` | cell names to metres and degrees (EPSG:5179) |
| `fetch.py`, `build.py` | download and pack the published files |
| `judge.py` | the ordinary day, the crowd above it, days when the whole city was odd |
| `arms.py` | six forecasters that need no training |
| `score.py` | size, hour, field and stay-away scores, oldest event first, so nobody sees the future |
| `patches.py` | city patches: forecasts written as small programs that edit the ordinary day, cell by cell and hour by hour |
| `live.py` | writes forecasts with a hash before the day is published, checks them afterwards |
| `data/events.json` | 76 events with sources, the official and announced head counts |
| `data/live/` | locked forecasts: numbers and words in `.lock.json`, the programs in `.patches.py` and what they said in `.patches.lock.json` |

## Asking a language model and the residents

`asking/` puts the same events to an open language model (Gemma 4, 26B, Apache 2.0) and grades its answers with the same judge.
The model reads the plan of an event, alone or with what the city did before, and gives the size, the hour and the change in the
streets around. It also plays the 125 residents of KO-OP's city simulation, who read the notices of a day in Korean and say
whether they keep a plan for the afternoon. A notice about Busan, made up as a control, shows whether they react to the city or to
any notice at all.

```bash
python3 asking/grade.py                                # the tables, from the answers in asking/data: no model, no download
python3 asking/ask.py 26b answers.npz                  # ask again: about 100 GB is read from Google's bucket, none is kept
python3 asking/grade.py keep answers.npz
```

| File | What it does |
|---|---|
| `openlm.py`, `openlm.c` | runs Gemma 4 on a processor without a graphics card, layer by layer, in 11 GB of memory |
| `sheet.py` | reads each answer as a whole distribution, so nothing depends on a random draw |
| `words.py`, `residents.py` | the questions |
| `grade.py` | the comparison with the measured city |
| `data/facts.json`, `data/answers.json` | what was known and measured for 43 events, and what was answered |

`openlm.py` needs a processor with AVX512-BF16, gcc, and the packages `tensorstore`, `sentencepiece`, `requests` and `mkl`. Its
answers were compared with Google's own implementation: the log probabilities differ by at most 0.0002 for the 26B
model in exact mode. The faster mode that `ask.py` uses moves a probability of the two small models by at most 0.013.

The training data of Gemma 4 end in January 2025, so only the 26 events after that count as a test. The answers are a model's
estimates. They are given at once, without long reasoning, and the residents were tested on two Saturdays only. What came out: about nine in
ten residents give up a visit on both days, in the center and far from it, while the city lost people on one day only and in the center only.

## City patches

`patches.py` lets a forecast be a small program. A coding agent reads the plan and writes one function per place; the function
says how many people to add to or take from each cell in each hour of the ordinary day. `live.py patch` runs the functions and
locks what they say with a hash. Once the day is published, `live.py check` scores them beside a plain copy of the last event.

## How the ordinary day is defined

The median of the same weekday within five weeks, without public holidays and without other listed events at the place, times
how the rest of the city (more than 6 km away) moved in that hour. A rainy Saturday is compared with a rainy Saturday's
total, not with a dry one. A public holiday is compared with Sundays, whatever weekday it falls on.

## How far to trust it

- Ticketed events at Seoul World Cup Stadium are the ruler: the judge's crowd is compared with the ticket count of each.
- Days without an event at the stadium show the noise.
- `suspect_days` names days when the whole city was more than twice as far from ordinary as usual (a file fault, a long
  weekend). Scores on such days carry a warning.
- The field score has a floor, which is what ordinary days score against each other. No forecast can go below it.
- The hours in `arms.py` during which the plan-based patch lets people in and out were set after looking at stadium data. They
  are an assumption, not a result.

## Source of the data

Source: Seoul Metropolitan Government, KT, Seoul telecom data (living population by 250 m cell: Korean nationals
[OA-22784](https://data.seoul.go.kr/dataList/OA-22784/F/1/datasetView.do), foreign residents
[OA-22785](https://data.seoul.go.kr/dataList/OA-22785/F/1/datasetView.do), foreign visitors
[OA-22786](https://data.seoul.go.kr/dataList/OA-22786/F/1/datasetView.do)). Each event in `data/events.json` names the
page its numbers come from.

---

## 한국어

도시에 대한 예측을 실제로 사람들이 한 일로 채점합니다.

서울시는 250 m 칸마다 매시간 몇 명이 있었는지를 나흘 늦게 공개합니다. 이 폴더는 그 파일을 심판으로 바꿉니다. 경기, 거리
공연, 카운트다운 같은 행사마다 평소보다 몇 명이 더 왔는지, 언제 왔는지, 어느 칸을 채웠는지, 근처 어느 거리가 비었는지를
잽니다. 규칙, 지난 행사, 언어 모델, 월드모델 등 어떤 예측기든 같은 표로 점수를 받습니다.

숫자는 공개 기관이 휴대전화 신호로 추정한 값이며 입구에서 센 수가 아닙니다. 기본 파일은 내국인만 셉니다. 국내에 사는 외국인과
잠깐 머무는 외국인 파일이 따로 있어서, 셋을 함께 넣으면 `--people all`로 모든 사람을 셉니다. 공연이나 국가대표 경기에서는 이
차이가 큽니다.

### 실행

```bash
python3 fetch.py --out raw 2603                        # 한 달, 약 400 MB. 하루 파일은 261224처럼
python3 fetch.py --out raw --who residents 2603        # 선택: 국내 거주 외국인. --who visitors는 단기 체류 외국인. 각각 약 60 MB
python3 build.py npz/2603.npz raw/2603*.zip            # 한 달 zip들을 배열 파일 하나로
python3 score.py --data npz --out results.json         # 받아 둔 달의 모든 행사. 외국인까지 세려면 --people all
python3 live.py lock  --data npz data/live/이름.targets.json
python3 live.py patch --data npz data/live/이름.patches.py
python3 live.py check --data npz data/live/이름.lock.json
python3 -m unittest discover -s tests                  # 지어낸 도시로 확인, 내려받기 없음
```

Python 3.11 이상과 NumPy가 필요합니다. 받은 파일은 내 컴퓨터에만 두고 저장소에 넣지 않습니다.

### 언어 모델과 시민에게 묻기

`asking/`은 같은 행사를 공개 언어 모델(Gemma 4, 26B, Apache 2.0)에게 묻고 같은 심판으로 채점합니다. 모델은 행사 계획만 읽거나 지난
행사 기록까지 읽고 규모, 시각, 주변 거리의 변화를 답합니다. 같은 모델이 KO-OP 도시 시뮬레이션의 시민 125명도 맡습니다. 시민은 그날의
공지를 한국어로 읽고 오후 계획을 지킬지 답합니다. 대조용으로 지어낸 부산 공연 공지는 시민이 도시에 반응하는지, 아니면 아무 공지에나
반응하는지를 보여 줍니다.

```bash
python3 asking/grade.py                                # asking/data의 답으로 표를 출력. 모델도 내려받기도 없음
python3 asking/ask.py 26b answers.npz                  # 다시 묻기: 구글 저장소에서 약 100 GB를 읽고 하나도 남기지 않음
python3 asking/grade.py keep answers.npz
```

`openlm.py`는 그래픽 카드 없이 메모리 11 GB로 모델을 층마다 읽어 돌립니다. AVX512-BF16을 지원하는 프로세서, gcc,
`tensorstore`, `sentencepiece`, `requests`, `mkl`이 필요합니다. 구글의 공식 구현과 비교한 로그 확률 차이는 26B 정밀 모드에서 0.0002
이하입니다. `ask.py`가 쓰는 빠른 모드는 작은 두 모델의 확률을 최대 0.013 움직입니다. 학습 자료가 2025년 1월에 끝나므로 그 뒤의 26건만 시험으로 칩니다. 답은 모델의 추정이고, 긴 추론 없이 바로 답한 것이며,
시민은 토요일 두 번으로만 시험했습니다. 결과는 이렇습니다. 시민은 두 날 모두, 도심이든 먼 동네든 열에 아홉이 외출을 접었습니다. 실제
서울은 그중 하루에만, 도심에서만 사람이 줄었습니다.

### 도시 패치

`patches.py`는 예측을 작은 프로그램으로 적는 방법입니다. 코딩 에이전트가 행사 계획을 읽고 장소마다 함수 하나를 씁니다. 함수는
평소 도시에서 칸마다, 시간마다 몇 명을 더하고 뺄지를 돌려줍니다. `live.py patch`가 함수를 실행해 숫자를 해시와 함께
`.patches.lock.json`에 적고, 결과가 공개된 뒤 `live.py check`가 지난 행사를 그대로 베낀 예측과 나란히 채점합니다.

### 평소를 정하는 법

앞뒤 5주 안의 같은 요일 가운데 공휴일과 그 장소의 다른 행사일을 뺀 날들의 중앙값에, 그 시각 도시의 나머지 지역(6 km 밖)이
움직인 비율을 곱합니다. 비 오는 토요일은 비 오는 토요일의 도시 전체 인원에 맞춰 비교합니다. 공휴일은 무슨 요일이든 일요일과
비교합니다.

### 얼마나 믿을 수 있나

- 서울월드컵경기장의 유료 경기가 자입니다. 심판이 잰 인원을 경기마다 공식 관중 수와 맞춰 봅니다.
- 경기가 없는 날들이 잡음의 크기를 보여 줍니다.
- `suspect_days`는 도시 전체가 평소보다 두 배 넘게 달랐던 날(파일 오류, 긴 연휴)을 알려 주고, 그런 날의 점수에는 경고가
  붙습니다.
- 칸별 점수에는 바닥이 있습니다. 평소 날끼리 비교했을 때의 점수로, 어떤 예측도 그 아래로 내려갈 수 없습니다.
- `arms.py`의 예측기 여섯 개 가운데 계획 기반 모델이 사람을 들이고 내보내는 시간은 경기장 자료를 본 뒤에 정했습니다. 결과가 아니라 가정입니다.

### 자료 출처

출처: 서울특별시, KT, 서울시 통신데이터 (250 m 격자 생활인구: 내국인
[OA-22784](https://data.seoul.go.kr/dataList/OA-22784/F/1/datasetView.do), 장기체류 외국인
[OA-22785](https://data.seoul.go.kr/dataList/OA-22785/F/1/datasetView.do), 단기체류 외국인
[OA-22786](https://data.seoul.go.kr/dataList/OA-22786/F/1/datasetView.do)). `data/events.json`의 행사마다 숫자가 나온 페이지를
적었습니다.
