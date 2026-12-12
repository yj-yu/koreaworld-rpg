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

## 4. 검증 (합성 플레이어)

`validate.mjs`는 성격을 아는 합성 플레이어를 만들고, 추정 모형과 일부러 다른 생성 모형으로 증거를 만듭니다.
문항은 1~5 정수로 반올림하고, 장면 선택은 효용(열쇠 . theta x 계수) + 굼벨 잡음의 이산 선택입니다.
계수는 장면 하나의 표준화 점수와 특성의 상관이 문헌 가정 0.2가 되도록 이분 탐색으로 맞춥니다.

| 증거 | O | C | E | A | N | 80% 구간 적중 | 평균 사후 SD |
|---|---:|---:|---:|---:|---:|---:|---:|
| 장면 10번 | 0.40 | 0.38 | 0.41 | 0.44 | 0.20 | 81% | 0.92 |
| 장면 30번 | 0.60 | 0.59 | 0.65 | 0.64 | 0.37 | 79% | 0.81 |
| 플레이 기록 2시간 | 0.18 | 0.16 | 0.19 | 0.18 | 정보 없음 | 80% | 0.99 |
| 장면 30번 + 기록 2시간 | 0.60 | 0.60 | 0.64 | 0.64 | 0.41 | 80% | 0.80 |
| 문항 20개 | 0.82 | 0.82 | 0.81 | 0.82 | 0.81 | 78% | 0.55 |
| 문항 20개 + 장면 30번 + 기록 2시간 | 0.85 | 0.84 | 0.85 | 0.85 | 0.82 | 78% | 0.51 |

합성 플레이어 3000명, 장면 선택 효용 계수 0.511 (장면 하나의 타당도 0.2에 맞춤), 시드 2026.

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
