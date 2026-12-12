# 플레이어 성격 추정 모형: 근거, 방법, 검증

게임 모듈: `public/god/b5.js`(추정과 예측, DOM 없음), `public/god/me.js`(리포트, 문항 카드, 분신 NPC), `public/god/playlog.js`(플레이 기록).
검증: `node research/player-b5/validate.mjs [N]`, 시험: `node tests/player-b5.mjs` (test:oss에 포함).

결과는 모형 추정입니다. 진단이나 표준화된 심리 검사가 아니며, 행동 지표의 효과 크기와 문항 규준에는 가정치가 들어 있습니다(아래 5절).
모든 기록은 플레이어 브라우저의 localStorage에만 남고 어디에도 보내지 않습니다.

## 1. 무엇을 추정하는가

플레이어의 성격 5요인(개방성 O, 성실성 C, 외향성 E, 친화성 A, 정서 민감성 N)을 인구 대비 z 점수로 추정하고,
사후분포(평균과 공분산)를 그대로 들고 다닙니다. 화면에는 백분위와 80% 신용구간, 추정 확신도(1 - 사후분산)를 보입니다.
그다음 이 분포를 시민 마음 모형(docs/research/PSYCHE.md)에 넣어 삶의 만족, 외로움, 사회적 고립, 스트레스, 대인 신뢰를 예측합니다.

## 2. 증거 세 갈래와 측정 모형

잠재 특성 theta ~ N(mu0, I). mu0는 0이고, 플레이어가 연령대와 성별을 고르면 psyche.json b5의 문헌 평균 이동을 씁니다.
관측은 모두 선형 가우스 형태 y = h . theta + e, e ~ N(0, R)이며, 관측 하나마다 칼만 갱신(정확한 베이즈 갱신)을 합니다(Bishop 2006, 2.3절).
상관이 r인 표준화 지표는 이변량 정규에서 y = r theta + e, R = 1 - r^2 입니다.

| 갈래 | 관측 | 부하 h | 근거 |
|---|---|---|---|
| Mini-IPIP 20문항 | (응답 - 3.2) / 1.0, 역채점은 6 - 응답 | lambda 0.6 | Donnellan 외 2006. 네 문항 척도 alpha 약 0.70에서 평균 문항 간 상관 0.37, 부하 약 0.6으로 역산. IPIP 문항은 공개(Goldberg 외 2006) |
| 깃든 하루 장면 선택 (상황판단 문항) | 고른 선택지 열쇠 - 장면 선택지 평균, 장면 안 표준편차로 나눔 | r 0.2 | Mussel 외 2018: 성격 SJT 척도와 자기보고 수렴 r 0.4~0.5. 열 문항 남짓 척도에서 문항 하나의 타당도 약 0.2로 역산 |
| 플레이 기록 (20분 이후) | 지표를 가정 평균, 표준편차로 표준화, 3 이내로 자름 | r 0.08~0.15 | Yee 외 2011 (WoW 행동과 성격), Shen 외 2012 (다중 시점 추론), Azucar 외 2018 메타분석(여러 디지털 흔적을 합친 모델 r 약 0.3~0.4이므로 지표 하나는 그보다 작게) |

장면 선택지 열쇠는 `public/data/god/vignettes.json`의 `b5` 필드입니다(51개 선택지, 연구자 판단, 실증 검증 전).
열쇠는 +1(그 특성 쪽 행동), -1(반대쪽), 0.5(약하게)이며, 장면 안 평균과 비교하므로 선택지가 한쪽으로 치우쳐도 편향이 생기지 않습니다.

플레이 기록 지표(`b5.js` FEATS):

| 지표 | 특성과 r | 방향의 근거 |
|---|---|---|
| 시간당 새로 가 본 500m 칸 | O +0.15 | 탐험 행동과 개방성 (Yee 외 2011, Shen 외 2012) |
| 써 본 기능 종류 (권능) | O +0.12 | 새 경험 추구 |
| 시간당 시민 대화, 정 나누기 | E +0.15, A +0.08 | 사회적 놀이와 외향성 |
| 함께하기 시간 비율 | E +0.12 | 집단 놀이와 외향성 |
| 시간당 돕기 (선물, 구급과 소방 임무) | A +0.12 | 친사회 행동 |
| 시간당 수배, 차 빼앗기 | A -0.15, C -0.10 | PvP 공격성과 낮은 친화성 (Yee 외 2011) |
| 시간당 퀘스트, 보상 완료 | C +0.10 | 성취 지향 |

정서 민감성(N)에 대해서는 믿을 만한 게임 행동 지표를 찾지 못해 넣지 않았습니다. N은 문항과 일부 장면(스트레스 장면)으로만 추정합니다.

## 3. 예측 모델

사후분포에서 theta를 1,500번 뽑아(촐레스키) 시민 마음 모형과 같은 식에 넣습니다. 연령대 절편과 성별 차이는 통계청, 질병관리청 공표치에 보정된 값이고,
성격 기울기는 메타분석 문헌값입니다(PSYCHE.md 1절, 4절). 삶의 만족에는 개인 잔차(표준편차 1.45)까지 넣어 예측 구간을 만들고,
같은 조건(연령대, 성별, 1인 가구)의 인구 평균과 공통 난수로 비교합니다. 소득과 아는 사람 수는 연령대 중앙값과 2명으로 둡니다.

## 3.5 플레이가 문항 답을 대신하기 (적응형 검사)

20문항을 다 묻지 않습니다. 문항 i의 답은 측정 모형상 `x = 3.2 + 0.6 x 열쇠 x theta_k + e` 이므로, 장면 선택과 플레이 기록으로 만든 사후분포 N(mu, S)만으로
그 문항의 답 분포를 미리 계산할 수 있습니다(`itemPredict`, 반올림한 1~5 다섯 칸 확률). 예측이 가장 높은 칸이 "플레이로 예측한 답"입니다.

- 다음에 물을 문항: 한 문항이 그 특성의 사후 분산을 줄이는 양 `l^2 v^2 / (l^2 v + 1 - l^2)` (l = 0.6, v = 현재 분산)이 가장 큰 것(`nextItem`, 최대 정보 선택).
- 그만 묻기: 특성의 사후 SD가 0.65 아래로 내려가면 그 특성은 더 묻지 않습니다. 모든 특성이 내려가면 깜짝 질문 카드가 뜨지 않습니다.
- 폰의 심리검사 앱(🧠)은 꼭 필요한 문항을 앞에, 이미 짐작되는 문항을 뒤에 두고, 예측한 답을 초록으로 표시합니다. "예측 답이 맞으면 한 번에 확정"은 예측 확률 38% 이상인 문항에 예측 답을 넣습니다.
  이렇게 확정한 답(`s.b.pc`)은 장면과 기록에서 온 정보를 되비춘 것이라 추정의 증거로 다시 세지 않고, 척도 점수와 "더 묻지 않기"에만 씁니다. 직접 고른 답만 사후분포를 좁힙니다.
- 결과에는 Mini-IPIP 척도 점수(답한 문항 평균, 역문항 뒤집음)와 모형 백분위, 80% 구간을 함께 보입니다.

아래 표의 적응형 두 줄이 그 결과입니다. 장면 30번과 기록 2시간이 있으면 평균 9.8문항으로, 문항만 쓸 때(15.0문항)보다 적게 묻고 비슷한 정확도(약 0.77)에 닿습니다.

## 3.55 정밀 검사와 답 고치기

더 알고 싶은 사람을 위해 폰 앱에서 IPIP 5요인 표지 50문항(Goldberg 1992, 공개 문항)을 열 수 있습니다. Mini-IPIP 20문항이 이 50문항의 부분집합이라 나머지 30문항(특성마다 6개)만 더합니다.
10문항 척도의 알파 약 .8~.9는 문항 부하 약 .6~.65에 해당하므로 같은 측정 모형(lambda .6)을 씁니다. 깜짝 질문과 적응형 선택은 계속 Mini-IPIP 20문항 안에서만 고릅니다(`MINI`).
정밀 검사에서는 특성을 골라 그 특성 문항만 답할 수 있고, 각 특성의 80% 구간 반폭을 보여 줘서 어디를 더 답하면 좋을지 고를 수 있습니다.
답한 문항은 언제든 다른 값으로 바꾸거나 지울 수 있고, 추정은 지금 남아 있는 답으로 다시 계산됩니다(칼만 갱신이 아니라 매번 전체 증거로 다시 풀기 때문).

## 3.6 여러 평가를 한 번에 (새 질문 없이 환산)

같은 사후분포를 다른 체계로 옮깁니다(`profiles`). 각 축 점수를 d = w . theta + sqrt(1 - w.w) e 로 두면 P(d > 0) = Phi(w.mu / sqrt(w'Sw + 1 - w.w)) 입니다.
남은 잡음까지 넣었으므로 "그 검사를 실제로 받으면 이쪽이 나올 확률"이고, 네 글자 확률의 곱을 "네 글자가 모두 맞을 확률"로 보입니다.

- MBTI식 4글자 유형: McCrae & Costa(1989)의 NEO-PI와 MBTI 연속 점수 상관(EI와 외향성, SN과 개방성은 절댓값 약 .7, TF와 친화성 약 .44, JP와 성실성 약 .49)을 씁니다. 공식 MBTI 검사가 아니라 환산 추정이라고 화면에 적습니다. 기준점은 중앙값(0)으로 둡니다.
- 직업 흥미 RIASEC: Larson, Rottinghaus, Borgen(2002) 메타분석과 Mount 외(2005)가 보고한 범위 안의 대표값(예술형과 개방성 .48, 진취형과 외향성 .41, 사회형과 외향성 .31, 탐구형과 개방성 .28, 관습형과 성실성 .22)을 씁니다. 상관이 0.2~0.5라 약한 추정이며, 현실형은 성격과 거의 무관합니다.

## 4. 검증 (합성 플레이어)

`validate.mjs`는 성격을 아는 합성 플레이어를 만들고, 추정 모형과 일부러 다른 생성 모형으로 증거를 만듭니다.
문항은 1~5 정수로 반올림하고, 장면 선택은 효용(열쇠 . theta x 계수) + 굼벨 잡음의 이산 선택입니다.
계수는 장면 하나의 표준화 점수와 특성의 상관이 문헌 가정 0.2가 되도록 이분 탐색으로 맞춥니다.

| 증거 | O | C | E | A | N | 80% 구간 적중 | 평균 사후 SD |
|---|---:|---:|---:|---:|---:|---:|---:|
| 장면 10번 | 0.41 | 0.39 | 0.41 | 0.45 | 0.20 | 81% | 0.92 |
| 장면 30번 | 0.60 | 0.61 | 0.63 | 0.63 | 0.37 | 80% | 0.81 |
| 플레이 기록 2시간 | 0.22 | 0.10 | 0.18 | 0.19 | 정보 없음 | 80% | 0.99 |
| 장면 30번 + 기록 2시간 | 0.60 | 0.61 | 0.64 | 0.65 | 0.35 | 80% | 0.80 |
| 문항 20개 | 0.81 | 0.82 | 0.82 | 0.81 | 0.81 | 77% | 0.55 |
| 문항 20개 + 장면 30번 + 기록 2시간 | 0.84 | 0.84 | 0.85 | 0.84 | 0.83 | 77% | 0.51 |
| 정밀 검사 문항 50개 | 0.91 | 0.91 | 0.92 | 0.91 | 0.91 | 77% | 0.39 |
| 문항 50개 + 장면 30번 + 기록 2시간 | 0.91 | 0.92 | 0.92 | 0.91 | 0.92 | 78% | 0.37 |
| 적응형 문항만 (평균 15.0문항) | 0.77 | 0.77 | 0.77 | 0.78 | 0.76 | 78% | 0.61 |
| 장면 30번 + 기록 2시간 + 적응형 문항 (평균 9.8문항) | 0.78 | 0.78 | 0.79 | 0.79 | 0.74 | 79% | 0.61 |

합성 플레이어 2000명, 장면 선택 효용 계수 0.511 (장면 하나의 타당도 0.2에 맞춤), 시드 2026.

읽는 법: 숫자는 실제 특성과 추정값의 상관입니다. 장면만으로는 30번이면 상관 약 0.6이고, 문항 20개가 가장 강한 증거입니다.
80% 구간이 실제 값을 약 80% 담으므로 불확실성 표시가 보정되어 있습니다(문항은 반올림 때문에 조금 과신, 78%).
이 검증은 모형이 가정한 세계에서의 회복력이며, 실제 사람에 대한 타당도를 보인 것이 아닙니다.

## 5. 한계와 가정

- 문항 규준(중심 3.2, 표준편차 1.0)과 행동 지표의 평균, 표준편차는 가정치입니다. 한국 성인 규준으로 바꿔야 합니다.
- Mini-IPIP 한국어 문장은 비공식 번역이며 번역 타당화를 거치지 않았습니다.
- 장면 열쇠와 행동 지표의 효과 크기는 문헌 방향과 크기를 보수적으로 옮긴 것이고, 이 게임에서 실측한 값이 아닙니다.
- 관측 사이의 오차 상관(같은 장면의 여러 특성, 같은 행동이 여러 지표에 걸리는 경우)은 0으로 둡니다.
- 성격 사이의 사전 상관은 0으로 둡니다(척도 간 상관은 크지 않고, 수치를 지어내지 않기 위해).
- 게임 안 행동은 게임 맥락의 영향을 크게 받습니다(Tekofsky 외 2013은 FPS 행동으로 성격 예측이 약하다고 보고).

## 6. 다음 단계 (실측 타당화)

동의한 플레이어에게서 Mini-IPIP 응답(기준)과 익명 플레이 기록 요약을 받으면, 장면 열쇠와 행동 지표의 실제 부하를
교차 검증으로 추정해 가정치를 바꿀 수 있습니다. 그 전까지 리포트는 가정에 기반한 모형 추정으로만 표시합니다.

## 7. 출처

- Donnellan, M. B., Oswald, F. L., Baird, B. M., and Lucas, R. E. (2006). The Mini-IPIP scales: Tiny-yet-effective measures of the Big Five factors of personality. Psychological Assessment, 18(2), 192-203.
- Goldberg, L. R., et al. (2006). The International Personality Item Pool and the future of public-domain personality measures. Journal of Research in Personality, 40, 84-96.
- Mussel, P., Gatzka, T., and Hewig, J. (2018). Situational judgment tests as an alternative measure for personality assessment. European Journal of Psychological Assessment, 34(5), 328-335.
- Yee, N., Ducheneaut, N., Nelson, L., and Likarish, P. (2011). Introverted elves and conscientious gnomes: The expression of personality in World of Warcraft. CHI 2011, 753-762.
- Shen, J., Brdiczka, O., Ducheneaut, N., Yee, N., and Begole, B. (2012). Inferring personality of online gamers by fusing multiple-view predictions. UMAP 2012.
- Azucar, D., Marengo, D., and Settanni, M. (2018). Predicting the Big 5 personality traits from digital footprints on social media: A meta-analysis. Personality and Individual Differences, 124, 150-159.
- Tekofsky, S., Spronck, P., Plaat, A., van den Herik, J., and Broersen, J. (2013). PsyOps: Personality assessment through gaming behavior. FDG 2013.
- Bishop, C. M. (2006). Pattern Recognition and Machine Learning, 2.3절 (가우스 조건부와 주변 분포).
- 시민 마음 모형의 보정 출처는 docs/research/PSYCHE.md 7절.
- Goldberg, L. R. (1992). The development of markers for the Big-Five factor structure. Psychological Assessment, 4(1), 26-42. 문항은 ipip.ori.org 공개.
- McCrae, R. R., & Costa, P. T. (1989). Reinterpreting the Myers-Briggs Type Indicator from the perspective of the five-factor model of personality. Journal of Personality, 57(1), 17-40.
- Larson, L. M., Rottinghaus, P. J., & Borgen, F. H. (2002). Meta-analyses of Big Six interests and Big Five personality factors. Journal of Vocational Behavior, 61(2), 217-239.
- Mount, M. K., Barrick, M. R., Scullen, S. M., & Rounds, J. (2005). Higher-order dimensions of the Big Five personality traits and the Big Six vocational interest types. Personnel Psychology, 58(2), 447-478.
