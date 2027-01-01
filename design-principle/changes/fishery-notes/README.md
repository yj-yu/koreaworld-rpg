# 어장 학습 도감 / Fishing ground notes

Before e9068bb6a7d08faebf7d2a6804e858cfaec7976a, After 7918948e87cd7a599967ed66b6ce59c27a79d57f

게임 속 해안 소품에 걸어서 다가가 E 키나 터치로 어장 학습 도감을 엽니다. 지역별 어업 종류와 품목 예시, 자료 개정 연도별 행 수를 비교합니다. 비교하는 두 수가 같으면 문제를 만들지 않습니다. 버튼을 두 번 눌러도 같은 문제를 중복 집계하지 않습니다.

해양수산부 국립해양조사원의 [어장정보](https://www.data.go.kr/data/15130109/fileData.do)를 [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do)에 따라 게임용으로 집계하고 번역했습니다. 자료 설명은 2022년 기준이고 개별 행의 개정 연도는 2020년에서 2023년까지입니다. 수록 행 수는 현재 영업 여부, 생산량, 면허나 어장 수를 나타내지 않습니다. 원자료에서 개인 이름, 허가번호, 상세 주소와 어장별 좌표를 게임에 가져오지 않습니다.

The Korea Hydrographic and Oceanographic Agency published this survey under KOGL Type 1. It includes 14,858 rows. Two have no matching game shore district. The guide groups 14,856 records in 62 districts including 28 counties. It reports eight fishery classes and examples from 5,505 rows matching 26 selected single-name labels. Multi-product descriptions do not contribute to examples. The quiz derives one to four unambiguous comparisons per district, 211 total. No currency, saved data or new scene geometry.

The 9,624 shore layout candidates with a matching district include 1,155 flagged for fishing boats. The actual number of prompts is lower and depends on season, local terrain, the visible mesh and other placements. Mapped piers can suppress the game props. Historical records are presented for a whole district. They do not identify real gear, farms or current business status at a particular point.

## 화면 비교 / Screen comparison

Chrome in KO and EN at 1280×720 and emulated touch 360×680. The isolated fixture uses the actual shore builder, at day 165, 11:00, game coordinates (-43446, 374832) in Wando. The comparison uses sampled terrain, placement probes and shore geometry, a fixed camera and simplified lighting. It omits live traffic, surrounding buildings and other streamed gameplay. Before stays on the same view because there is no guide.

| View | Before | After | Diff |
|---|---|---|---|
| prompt-ko pc | ![prompt-ko pc before](prompt-ko/pc-before.png) | ![prompt-ko pc after](prompt-ko/pc-after.png) | ![prompt-ko pc diff](prompt-ko/pc-diff.png) |
| prompt-ko mobile | ![prompt-ko mobile before](prompt-ko/mobile-before.png) | ![prompt-ko mobile after](prompt-ko/mobile-after.png) | ![prompt-ko mobile diff](prompt-ko/mobile-diff.png) |
| notes-ko pc | ![notes-ko pc before](notes-ko/pc-before.png) | ![notes-ko pc after](notes-ko/pc-after.png) | ![notes-ko pc diff](notes-ko/pc-diff.png) |
| notes-ko mobile | ![notes-ko mobile before](notes-ko/mobile-before.png) | ![notes-ko mobile after](notes-ko/mobile-after.png) | ![notes-ko mobile diff](notes-ko/mobile-diff.png) |
| question-ko pc | ![question-ko pc before](question-ko/pc-before.png) | ![question-ko pc after](question-ko/pc-after.png) | ![question-ko pc diff](question-ko/pc-diff.png) |
| question-ko mobile | ![question-ko mobile before](question-ko/mobile-before.png) | ![question-ko mobile after](question-ko/mobile-after.png) | ![question-ko mobile diff](question-ko/mobile-diff.png) |
| answer-ko pc | ![answer-ko pc before](answer-ko/pc-before.png) | ![answer-ko pc after](answer-ko/pc-after.png) | ![answer-ko pc diff](answer-ko/pc-diff.png) |
| answer-ko mobile | ![answer-ko mobile before](answer-ko/mobile-before.png) | ![answer-ko mobile after](answer-ko/mobile-after.png) | ![answer-ko mobile diff](answer-ko/mobile-diff.png) |
| prompt-en pc | ![prompt-en pc before](prompt-en/pc-before.png) | ![prompt-en pc after](prompt-en/pc-after.png) | ![prompt-en pc diff](prompt-en/pc-diff.png) |
| prompt-en mobile | ![prompt-en mobile before](prompt-en/mobile-before.png) | ![prompt-en mobile after](prompt-en/mobile-after.png) | ![prompt-en mobile diff](prompt-en/mobile-diff.png) |
| notes-en pc | ![notes-en pc before](notes-en/pc-before.png) | ![notes-en pc after](notes-en/pc-after.png) | ![notes-en pc diff](notes-en/pc-diff.png) |
| notes-en mobile | ![notes-en mobile before](notes-en/mobile-before.png) | ![notes-en mobile after](notes-en/mobile-after.png) | ![notes-en mobile diff](notes-en/mobile-diff.png) |
| question-en pc | ![question-en pc before](question-en/pc-before.png) | ![question-en pc after](question-en/pc-after.png) | ![question-en pc diff](question-en/pc-diff.png) |
| question-en mobile | ![question-en mobile before](question-en/mobile-before.png) | ![question-en mobile after](question-en/mobile-after.png) | ![question-en mobile diff](question-en/mobile-diff.png) |
| answer-en pc | ![answer-en pc before](answer-en/pc-before.png) | ![answer-en pc after](answer-en/pc-after.png) | ![answer-en pc diff](answer-en/pc-diff.png) |
| answer-en mobile | ![answer-en mobile before](answer-en/mobile-before.png) | ![answer-en mobile after](answer-en/mobile-after.png) | ![answer-en mobile diff](answer-en/mobile-diff.png) |

## 측정 / Measurements

시군구 자료와 도감 화면은 플레이어가 도감을 선택할 때만 읽습니다. 화면을 닫거나 해당 소품을 떠날 때 진행 중인 요청을 취소합니다.

Three alternating fresh Chrome contexts per side, 360×680. The isolated control repeatedly builds a shore spot and leaves. After also opens the survey, starts the quiz and answers once. Direct DOM actions over loopback with request interception, no 3D renderer in the benchmark. JavaScript heap is measured after forced GC. Figures do not characterize real phones, mobile networks or frame presentation.

| First approach | Median ms | Heap increase (B) | Survey requests |
|---|---:|---:|---:|
| before | 4.90 | 172,532 | 0 |
| after | 5.80 | 184,712 | 0 |

Cost: +0 draws, +0 triangles, +0.468 MB retained post-GC after 64 cycles, +0.00050 ms per nearby scan including interaction lookup (360×680, Wando, 1,000 calls per context). Survey JSON on demand, 6,338 B raw / 2,669 B gzip.

Stationary shore scan median 0.00100 ms before and 0.00150 ms after. The per-scan comparison follows the 64 cycles and rebuilds the shore once, then keeps the prop in view.

Separate one-off interactions. Median first guide 15.30 ms, quiz 0.20 ms and answer 0.10 ms. One registered reader per interaction scene and at most one active marker reference for that reader.

| Route | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| before | home | 1,800,388 | 23 | 13 |
| before | start | 1,972,920 | 23 | 13 |
| before | loaded | 1,972,920 | 23 | 13 |
| before | closed | 1,965,732 | 21 | 13 |
| before | turn8 | 2,087,028 | 21 | 13 |
| before | turn16 | 2,094,144 | 21 | 13 |
| before | turn32 | 2,123,548 | 21 | 13 |
| before | turn48 | 2,133,880 | 21 | 13 |
| before | turn64 | 2,157,560 | 21 | 13 |
| after | home | 1,803,736 | 23 | 13 |
| after | start | 1,988,448 | 24 | 14 |
| after | loaded | 2,090,220 | 51 | 20 |
| after | closed | 2,090,312 | 21 | 13 |
| after | turn8 | 2,279,748 | 21 | 13 |
| after | turn16 | 2,289,184 | 21 | 13 |
| after | turn32 | 2,585,572 | 21 | 13 |
| after | turn48 | 2,596,412 | 21 | 13 |
| after | turn64 | 2,625,528 | 21 | 13 |

## 기기 비용과 한계 / Device cost and limits

The harbour index grows by 4,025 source bytes (1,617 bytes comparing separately gzipped modules). Its reader stores at most one active site per interaction scene. A small marker object is associated with each qualifying loaded prop group. No new mesh or global shore scan. The guide, comparison and quiz modules together add 4,012 gzip bytes on demand, plus the survey JSON and existing directory helpers when uncached. Module sizes are estimates from source, not transferred bytes.

The initial alternating sample during packaging measured 5.40 ms before and 6.00 ms after for the first shore build and interaction scan. Its incremental first approach heap delta was +12,180 B. At 64 cycles the median post-GC heap difference was +397,504 B. The table above gives the separate repeat run with the browser slot isolated. This fixture does additional work on the After side, including the prompt and an entire quiz interaction. It does not demonstrate zero impact on handsets.

The repeated shore rebuild and scan took a median of 1.20 ms before and 1.30 ms after across 192 visits per side. Reopening the guide took 2.80 ms. Post-GC median heap difference at turn 64 was +467,968 B. Median growth from turn 48 to 64 was +23,680 B before and +29,116 B after. The number of nodes and listeners after closing stayed the same through turn 64 in each context. JavaScript heap includes loaded modules, compilation, caches and test overhead.

## 지형 표본 / Placement sample

Day 165 at 11:00, fishing boat candidates first, up to three existing shore points per district. Stop at the first eligible approach. Of the 90 tested candidates, 29 terrain windows had conflicting tile-edge heights and were excluded. In 55 districts, including 24 counties, at least one prop and nearby standing point passed. Seven districts remain unconfirmed in this sample (Gunsan, Yeongdeok, Ulsan Dong-gu, Sinan, Jangheung, Yangyang and Haeundae).

This offline check uses game terrain tiles, the local overview and land cover, triangular height sampling, static road and building clearances, prop collisions and 16 standing directions at 1.75, 2.25, 3 and 4 metres. The initial coarse 40 m land cover lookup could not reproduce the shore props. The corrected pass reads nearest-cell cover from decoded 10 m game tiles. It omits streamed sea walls, remote terrain, temporary obstacles and player routing. It does not establish public access or year-round availability. Runtime still requires a qualifying visible prop and a walking player within five metres.

실제 게임 부두 자료와 대조한 뒤 54개 시군구에서 소품과 인근 대기 지점이 겹치지 않음을 확인했습니다. 모든 지역에서 언제든 접근할 수 있다는 뜻은 아닙니다.

The static shoreline store was then queried for the 55 preliminary markers and standing positions using its actual decoded pier, breakwater and quay tiles. Six districts had a mapped feature within 100 metres. One sample in Seo-gu, Incheon was excluded for overlap, leaving **54 sampled districts including 24 counties**. The Wando scene had no such overlap. This additional check does not imply full in-game accessibility.

## 접근 비용 분리 / First approach breakdown

A separate instrumented run of ten alternating fresh context pairs during asset packaging split the same isolated 360×680 route into stages. Each context approached once and rebuilt eight more times without opening the guide. No survey, quiz, records module or survey JSON request occurred. Timing resolution was about 0.1 ms, so a zero median can hide work. The individual medians need not add up to the total.

| Stage | Before ms | After ms |
|---|---:|---:|
| First whole approach | 5.40 | 5.90 |
| Initial coast list | 0.50 | 0.50 |
| Existing prop generation including final marker check | 4.65 | 4.75 |
| Rescan after build including first registration | 0.00 | 0.20 |
| Fixture prompt DOM update | 0.10 | 0.20 |
| Whole approach after warmup, 80 per side | 1.50 | 1.60 |
| Prop generation after warmup | 1.40 | 1.50 |

Registration waits for a nearby prop. The scene reuses the same interaction provider. Most measured time goes to the existing geometry generator. The fixture builds synchronously for comparison. In the game the generator yields between pieces. Both the cold approach and repeat medians were higher with the feature, and the sample cannot establish identical latency on real phones.


## 검증 / Validation

- Official archive download and byte comparison, two Python source contract tests and the local bilingual district and visitor tests passed. The source table digest is pinned. The aggregate contains no address or permit data.
- Hosted ci:plan selected 18 Node tests and both UI languages. The first related run passed 16. The two shore tests needed three inputs omitted by the local sparse checkout. After restoring piers.json.gz, shore.json.gz and marinas.json.gz from the exact commit, both passed independently. No thresholds changed. The shore checks covered 8,957 sites and reproduced 2,953 runs and 946 items.
- After integrating main, the dictionary check identified a duplicate answer-count key. The existing translation was retained. The final i18n check passed for 32,613 extracted strings. The 320×640 touch tests passed in Korean and English, including cancellation, retry, stale clicks, all four Wando questions and disposal.
- ui:visual completed all 16 pairs. perf:quick passed.

- ui:verify passed the self-test, both Korean viewports and English mobile. The English desktop run stopped at the 200-frame vehicle boarding check. The same threshold and script passed on an isolated English desktop retry with node scripts/ui-overlap-check.mjs --verify --lang en --vp pdesk. No changes to the driving path or test. Smoke passed. The general UI report still includes advisory small-font warnings.
- Validation used the integrated base 15cee3e50363. The before fixture used main e9068bb6a7d0 available at capture time. The later main 1cbe06f7caf4 merges cleanly with this feature. Its changed dictionary keys do not appear on the original prop-only screen.
