# 참고문헌 (SeoulSim, 경제, 인구, 시정, 사회문제 실험실, 만약에, 뉴스)

시뮬레이션 층이 기대는 논문, 공식 통계, 기준을 한곳에 모은 목록입니다. 각 문서의 본문은 여기 번호 없이 저자와 연도로 가리킵니다.
점검 결과와 고친 내용은 [AUDIT-2026-12.md](AUDIT-2026-12.md)에 있습니다. 어느 줄이 어느 코드에 쓰였는지는 괄호 안에 적었습니다.

## 이동, 합성 인구, 접촉망 (research/seoulsim/engine.mjs)

- Wilson, A. G. (1967). A statistical theory of spatial distribution models. *Transportation Research* 1(3), 253 to 269. (목적지 중력 모형과 균형 계수 A_g)
- Simini, F., González, M. C., Maritan, A., Barabási, A.-L. (2012). A universal model for mobility and migration patterns. *Nature* 484, 96 to 100. (중력 모형의 대안, 비교 후보)
- González, M. C., Hidalgo, C. A., Barabási, A.-L. (2008). Understanding individual human mobility patterns. *Nature* 453, 779 to 782. (회전 반경 지표)
- Deming, W. E., Stephan, F. F. (1940). On a least squares adjustment of a sampled frequency table when the expected marginal totals are known. *Annals of Mathematical Statistics* 11(4), 427 to 444. (반복 비례 맞춤, 산업 배정)
- Mossong, J. et al. (2008). Social contacts and mixing patterns relevant to the spread of infectious diseases. *PLoS Medicine* 5(3), e74. (POLYMOD, 하루 접촉 수 비교)
- Son, W.-S., Chae, M.-K., Hwang, D.-U., Nah, K., Kim, M., Kim, J.-H., Lee, J. et al. (2025). Social contact patterns in South Korea: an analysis of a survey conducted in 2023-2024. *BMC Infectious Diseases* 25, doi:10.1186/s12879-025-10706-y. (하루 평균 접촉 4.81명, 접촉률 맞춤 목표)
- Prem, K., Cook, A. R., Jit, M. (2017). Projecting social contact matrices in 152 countries using contact surveys and demographic data. *PLoS Computational Biology* 13(9), e1005697. (한국 접촉 행렬 비교 후보)
- Kerr, C. C. et al. (2021). Covasim: an agent-based model of COVID-19 dynamics and interventions. *PLoS Computational Biology* 17(7), e1009149. (가구, 직장, 학교, 지역 층 접촉 구조)
- Ferguson, N. M. et al. (2006). Strategies for mitigating an influenza pandemic. *Nature* 442, 448 to 452. (층별 접촉 모형)
- Newman, M. E. J. (2003). Mixing patterns in networks. *Physical Review E* 67, 026126. (나이 동류성)
- Grimm, V. et al. (2020). The ODD protocol for describing agent-based and other simulation models: a second update. *Journal of Artificial Societies and Social Simulation* 23(2), 7. (SEOULSIM-ODD.md 형식)

## AI 사회 층 (research/seoulsim/society)

- Park, J. S., O'Brien, J. C., Cai, C. J., Morris, M. R., Liang, P., Bernstein, M. S. (2023). Generative Agents: Interactive Simulacra of Human Behavior. *UIST 2023*. (기억 흐름, 최근성 0.995 감쇠, 중요도 합 150에서 회고)
- Park, J. S. et al. (2024). Generative Agent Simulations of 1,000 People. arXiv:2411.10109. (인터뷰 기반 페르소나, 정규화 정확도)
- Deffuant, G., Neau, D., Amblard, F., Weisbuch, G. (2000). Mixing beliefs among interacting agents. *Advances in Complex Systems* 3, 87 to 98. (제한 신뢰 의견 모형)
- Hegselmann, R., Krause, U. (2002). Opinion dynamics and bounded confidence: models, analysis and simulation. *JASSS* 5(3). (비교 후보 모형)
- Kempe, D., Kleinberg, J., Tardos, É. (2003). Maximizing the spread of influence through a social network. *KDD 2003*. (독립 연쇄 소문 전파)
- Pfister, R., Schwarz, K. A., Janczyk, M., Dale, R., Freeman, J. B. (2013). Good things peak in pairs: a note on the bimodality coefficient. *Frontiers in Psychology* 4, 700. (양봉 계수, 기준 0.555)
- Altera.AL (2024). Project Sid: Many-agent simulations toward AI civilization. arXiv:2411.00114. (병렬 모듈 구조 로드맵)

## 생활 욕구와 일과 (research/seoulsim/autonomy.mjs, 게임 NPC)

- Mark, D. (2009). *Behavioral Mathematics for Game AI*. Course Technology. (효용 곡선 기반 행동 선택)
- 통계청 (2025-07-28). 2024년 생활시간조사 결과. (10세 이상 평균 수면 8시간 1분, 연구 키트의 유일한 실측 목표)

## 인구 동태 (research/seoulsim/demography.mjs)

- Billari, F. C., Prskawetz, A. (eds.) (2003). *Agent-Based Computational Demography*. Physica-Verlag. (미시 인구 모의 방법)
- 통계청 2024년 생명표 (2025-12-03), 2024년 출생통계 (잠정 2025-02-26, 확정 2025-08-27), 2024년 출생,사망통계 잠정 (서울 조사망률 5.7, 2025-02-26), 2024년 혼인,이혼통계 (2025-03-20), 2024년 국내인구이동통계 (2025-01-24), 2022년 기준 시도별 장래인구추계 (2024-05-28). 값과 표는 `research/seoulsim/data/demography-targets.json`.

## 경제 (public/economy/econ-core.js, research/seoulsim/economy.mjs)

- Taylor, J. B. (1993). Discretion versus policy rules in practice. *Carnegie-Rochester Conference Series on Public Policy* 39, 195 to 214. (자동 금리 규칙)
- Friedman, M. (1968). The role of monetary policy. *American Economic Review* 58(1), 1 to 17. (기대 반영 필립스 곡선)
- Galí, J., Gambetti, L. (2019). Has the U.S. wage Phillips curve flattened? A semi-structural exploration. NBER Working Paper 25476. (임금 기울기 0.4의 범위)
- 송상윤, 배기원 (2022). 지역별 자료를 이용한 필립스곡선의 추정. 한국은행 이슈노트 2022-47; 오삼일 외 (2022). 최근 임금 흐름에 대한 평가 및 가격전가율 추정. 한국은행 이슈노트 2022-44.
- 통계청 (2025-10-23). 2024년 기업생멸행정통계(잠정): 소멸률 전체 10.5%, 숙박음식점업 14.7%, 예술스포츠여가 13.5%, 도소매업 13.0%. (가게 폐업, 창업률)
- Petrongolo, B., Pissarides, C. A. (2001). Looking into the black box: a survey of the matching function. *Journal of Economic Literature* 39(2), 390 to 431. (실업과 빈 일자리 탄력성 0.5의 매칭 함수)
- Huff, D. L. (1963). A probabilistic analysis of shopping center trade areas. *Land Economics* 39(1), 81 to 90. (가게로 가는 소비 흐름)
- Mayo, S. K. (1981). Theory and estimation in the economics of housing demand. *Journal of Urban Economics* 10(1), 95 to 116. (주거 수요 소득 탄력성)
- Hanushek, E. A., Quigley, J. M. (1980). What is the price elasticity of housing demand? *Review of Economics and Statistics* 62(3), 449 to 454.
- 한국은행 추정, 기준금리 0.25%p 인하 시 그해 GDP 0.05%, 소비자물가 0.03% 상승 (머니투데이 2015-09-17 보도). (금리 민감도 점검)
- 주택임대차보호법 (2년 계약, 갱신 시 5% 상한), 상가건물 임대차보호법 (최대 10년 갱신, 5% 상한). (월세 재계약 속도)
- 한국은행 기준금리 3.25% (2026-11-26 금융통화위원회), 2026년 최저임금 시간당 10,320원, 2026년 기초연금 기준연금액 월 349,700원.

## 시정 (public/gov/gov-model.js)

- Paulley, N. et al. (2006). The demand for public transport: the effects of fares, quality of service, income and car ownership. *Transport Policy* 13(4), 295 to 306. (요금 탄력성 -0.3)
- Abramowitz, M., Stegun, I. A. (1964). *Handbook of Mathematical Functions*, 7.1.26. (정규 누적분포 근사)

## 사회문제 실험실 (public/social/social-model.js, research/seoulsim/social.mjs)

- Valenzuela, T. D., Roe, D. J., Cretin, S., Spaite, D. W., Larsen, M. P. (1997). Estimating effectiveness of cardiac arrest interventions: a logistic regression survival model. *Circulation* 96(10), 3308 to 3313. (생존 확률 식, 2026-12-11부터 그대로 사용)
- Larsen, M. P., Eisenberg, M. S., Cummins, R. O., Hallstrom, A. P. (1993). Predicting survival from out-of-hospital cardiac arrest: a graphic model. *Annals of Emergency Medicine* 22(11), 1652 to 1658.
- Hasselqvist-Ax, I. et al. (2015). Early cardiopulmonary resuscitation in out-of-hospital cardiac arrest. *New England Journal of Medicine* 372, 2307 to 2315. (목격자 심폐소생술 효과 비교)
- Ringh, M. et al. (2015). Mobile-phone dispatch of laypersons for CPR in out-of-hospital cardiac arrest. *New England Journal of Medicine* 372, 2316 to 2325. (시민 응답자 앱)
- Andelius, L. et al. (2020). Smartphone activation of citizen responders to facilitate defibrillation in out-of-hospital cardiac arrest. *Journal of the American College of Cardiology*. (코펜하겐, 구급차보다 먼저 도착 42%)
- Sarkisian, L. et al. (2020). Global positioning system alerted volunteer first responders arrive before emergency medical services in more than four out of five emergency calls. *Resuscitation*, doi:10.1016/j.resuscitation.2019.12.010.
- 질병관리청, 소방청 (2026-12-03). 2025년 급성심장정지조사 통계 (생존율 9.5%, 일반인 심폐소생술 33.8%); (2025-12-09) 2024년 통계 (시행 14.4%, 미시행 6.1%).
- Church, R., ReVelle, C. (1974). The maximal covering location problem. *Papers of the Regional Science Association* 32, 101 to 118. (새 시설 자리 고르기)
- Nemhauser, G. L., Wolsey, L. A., Fisher, M. L. (1978). An analysis of approximations for maximizing submodular set functions. *Mathematical Programming* 14, 265 to 294. (탐욕 선택의 근사 보장)
- Luo, W., Wang, F. (2003). Measures of spatial accessibility to health care in a GIS environment. *Environment and Planning B* 30(6), 865 to 884. (2단계 이동 집수 방법, 보육과 소아과 접근)
- Rennó, C. D. et al. (2008). HAND, a new terrain descriptor using SRTM-DEM. *Remote Sensing of Environment* 112(9), 3469 to 3481. (침수 취약 지점)
- Semenza, J. C. et al. (1996). Heat-related deaths during the July 1995 heat wave in Chicago. *New England Journal of Medicine* 335, 84 to 90. (홀로 사는 노인, 냉방 공간 접근)
- Bouchama, A. et al. (2007). Prognostic factors in heat wave related deaths: a meta-analysis. *Archives of Internal Medicine* 167(20), 2170 to 2176.
- Holt-Lunstad, J., Smith, T. B., Layton, J. B. (2010). Social relationships and mortality risk: a meta-analytic review. *PLoS Medicine* 7(7), e1000316. (사회적 고립의 건강 위험)

## 시민 심리 (public/npc/psyche.js, research/seoulsim/psyche-fit.mjs)

전체 출처 목록은 [PSYCHE.md](PSYCHE.md) 7절에 있습니다. 나이별 절편은 공표 값에 맞추고, 기울기는 메타분석에서 가져옵니다. 개인 값은 모두 합성 추정치입니다.

- 통계청 통계개발원, 국민 삶의 질 2024 보고서 (2025-02), 국민 삶의 질 2025 보고서 (2026-03); 통계청, 2024 한국의 사회지표 (2025-03, 외로움 21.1%); 질병관리청, 2024 국민건강통계 스트레스 인지율.
- Steel, P., Schmidt, J., Shultz, J. (2008). Refining the relationship between personality and subjective well-being. *Psychological Bulletin* 134(1), 138 to 161.
- Buecker, S., Maes, M., Denissen, J. J. A., Luhmann, M. (2020). Loneliness and the Big Five personality traits: a meta-analysis. *European Journal of Personality* 34(1), 8 to 28.
- Kahneman, D., Deaton, A. (2010). High income improves evaluation of life but not emotional well-being. *PNAS* 107(38), 16489 to 16493; Killingsworth, M. A., Kahneman, D., Mellers, B. (2023). Income and emotional well-being: a conflict resolved. *PNAS* 120(10), e2208661120. (정서의 로그 소득 항)
- Stevenson, B., Wolfers, J. (2013). Subjective well-being and income: is there any evidence of satiation? *American Economic Review* 103(3), 598 to 604.
- Soto, C. J., John, O. P., Gosling, S. D., Potter, J. (2011). Age differences in personality traits from 10 to 65. *Journal of Personality and Social Psychology* 100(2), 330 to 348.
- Hawkley, L. C., Cacioppo, J. T. (2010). Loneliness matters. *Annals of Behavioral Medicine* 40(2), 218 to 227; Masi, C. M. et al. (2011). A meta-analysis of interventions to reduce loneliness. *Personality and Social Psychology Review* 15(3), 219 to 266.
- 정(情)과 눈치: 한국 토착 심리학의 해석 틀로만 쓰며 측정 척도가 아닙니다 (PSYCHE.md L9).

## 만약에 타임머신 (public/whatif/whatif-model.js)

- Crompton, J. L. (2001). The impact of parks on property values: a review of the empirical evidence. *Journal of Leisure Research* 33(1), 1 to 31. (근린공원 주택가격 효과)
- Rindfuss, R. R., Guilkey, D. K., Morgan, S. P., Kravdal, Ø. (2010). Child-care availability and fertility in Norway. *Population and Development Review* 36(4), 725 to 748. (보육과 출산, 효과 크기는 나라마다 다름)

## 뉴스 (public/news/news.js)

- 기상청 기상특보 발표 기준: 폭염주의보 일 최고체감온도 33도 이상 2일 이상, 한파주의보 아침 최저기온 영하 12도 이하 2일 이상 등. 게임 뉴스는 이 이름을 쓰지 않고, 실시간 기온이 기준에 닿을 때만 "기준에 닿을 만큼"이라고 알리며 날씨누리 확인을 안내합니다.

## 소셜 월드 모델, 행동경제학, PPI++ 통계 보정 및 심리측정 감사 (Round 13)

- Peng, Toubia et al. (2026). Digital twins are funhouse mirrors: Five systematic distortions. *Science Advances*, doi:10.1126/sciadv.aeh8260, PMC13537255. (5대 왜곡 거울 감사 프레임워크: 개별화, 고정관념, 대표 형평성, 사회적 바람직성, 초합리성)
- Pourtaheri and Zareei (2026). Behavioral History Outperforms Descriptions of the Person for LLM Synthetic Personas. arXiv:2610.03998. (장기 행동 이력 기반 의사결정 조건부화)
- Wang et al. (2026). When Can LLM Digital Twins Reduce Human Measurement? From Behavioral Fidelity to Statistical Substitutability. arXiv:2609.07987. (통계적 대체 가능성, 표본 절감률)
- Angelopoulos, A. N., Bates, S., Fannjiang, C., Jordan, M. I., Zrnic, T. (2023). Prediction-Powered Inference. *Science* 382(6671), 669 to 674, doi:10.1126/science.adi6000. (PPI 신뢰구간 이론)
- Angelopoulos, A. N., Duchi, J. C., Zrnic, T. (2024). PPI++: Efficient Prediction-Powered Inference. arXiv:2311.01453. (최적 power-tuning 계수 lambda_hat)
- Kim and Cho (2026). Distributional Validity of a Korean Synthetic Persona Panel: Evidence From the Korea Media Panel Survey. arXiv:2608.28615. (한국미디어패널 2024 대비 2025 실측 기준선 경합 및 시계열 드리프트)
- Ozkan (2026). Distribution-First Population Simulation: Collapse, Calibration, and Recall in Non-WEIRD LLM Persona Modeling. arXiv:2607.18310. (O(1) 분포 우선 배정과 과분산 감쇠)
- Lukauskas and Sarkauskaite (2026). Plausible but Not Valid: A Psychometric Audit of LLMs as Synthetic Survey Respondents. arXiv:2608.14606. (역채점 하위 척도 Cronbach alpha 및 구성타당도 감사)
- Kahneman, D., Tversky, A. (1979). Prospect Theory: An Analysis of Decision under Risk. *Econometrica* 47(2), 263 to 291; Tversky, A., Kahneman, D. (1992). Advances in prospect theory: Cumulative representation of uncertainty. *Journal of Risk and Uncertainty* 5(4), 297 to 323. (이질적 손실회피 lambda_i 및 가치곡률)
- Laibson, D. (1997). Golden Eggs and Hyperbolic Discounting. *Quarterly Journal of Economics* 112(2), 443 to 478. (준쌍곡 현재편향 beta-delta 할인)
- Huber, J., Payne, J. W., Puto, C. (1982). Adding Asymmetrically Dominated Alternatives: Violations of Regularity and the Similarity Hypothesis. *Journal of Consumer Research* 9(1), 90 to 98. (비대칭 우위 미끼 효과)

