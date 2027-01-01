// KO-OP 신의 시선 컨텍스트 빌더 (번들 밖 모듈, 브라우저와 Node 테스트 모두 동작).
// 저장소 실측 통계와 모형 추정(public/data/repo-context.json)에 현재 게임 상태를 결합해
// Claude, GPT, Gemini, OpenAI 호환 에이전트, RTX 5080 서버 백본, 오프라인 진단에 넘깁니다.

export const SCOPES = [
  { id: 'nation', label: '국가', icon: '🇰🇷', title: '대한민국 국가 시선' },
  { id: 'city', label: '도시', icon: '🏙️', title: '현재 도시와 서울 시선' },
  { id: 'repo', label: '리포', icon: '🧰', title: 'KO-OP 저장소 컨텍스트' },
];

export const QUICK_PROMPTS = {
  nation: [
    '한국의 핵심 구조 문제 3가지를 데이터로 짚어 줘',
    '지역소멸과 의료 접근성 격차가 가장 큰 곳은?',
    '2045~2052년 인구 시나리오 차이를 설명해 줘',
    '수도권 집중과 임금, 주거 격차를 어떻게 풀 수 있을까?',
  ],
  city: [
    '지금 내가 있는 곳의 도시 문제를 짚어 줘',
    '서울 25개구 주야간 인구 격차와 베드타운 문제는?',
    '반지하 침수와 고립 가구, 응급 의료 과제를 정리해 줘',
    '오늘 날씨와 생활 환경에서 살필 점은?',
  ],
  repo: [
    '이 리포에서 실제 한국과 아직 다른 한계는 뭐야?',
    'KO-OP 시뮬레이션과 디지털 트윈 구조를 설명해 줘',
    'RTX 5080 GPU 서버 백본과 AI를 어떻게 연결해?',
    '다음에 저장소에서 우선 고치면 좋을 과제를 제안해 줘',
  ],
};

const fmtNum = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '-');
const fmtMan = n => (Number.isFinite(n) ? `${Math.round(n / 1e4).toLocaleString('en-US')}만` : '-');

export function collectLiveWorld(G, doc = globalThis.document) {
  const O = G?.manifest?.origin;
  const P = G?.st?.pos;
  const lat = O && P ? Number((O.lat - P.z / O.kz).toFixed(4)) : null;
  const lon = O && P ? Number((O.lon + P.x / O.kx).toFixed(4)) : null;
  const where = doc?.getElementById?.('where')?.textContent?.trim() || '서울';
  const rawHour = typeof G?.clockH === 'function' ? G.clockH() : null;
  const hour = Number.isFinite(rawHour) ? Number((rawHour % 24).toFixed(2)) : null;

  const W = G?.weather;
  const L = W?.liveData || {};
  const weather = {
    mode: W?.mode || 'clear',
    label: W?.skyLabel || W?.label || '',
    tempC: Number.isFinite(L.tempC) ? Number(L.tempC.toFixed(1)) : null,
    pm25: Number.isFinite(L.pm25) ? Math.round(L.pm25) : null,
    pm10: Number.isFinite(L.pm10) ? Math.round(L.pm10) : null,
    live: !!L.live,
  };

  const npc = typeof G?.npc === 'function' ? G.npc() : G?.npc;
  const me = npc?.life?.n || null;
  const possessed = me ? {
    age: Number.isFinite(+me.age) ? +me.age : null,
    occupation: me.occupation || '',
    district: me.districtShort || me.district || '',
    housingType: me.housing_type || '',
    familyType: me.family_type || '',
  } : null;

  const nsStatus = typeof G?.nationsim?.status === 'function' ? G.nationsim.status() : null;
  const activeNews = (G?.news?.active || []).filter(e => e?.n && !e.minor).slice(0, 4).map(e => e.n);
  const godState = globalThis.window?.__god?.s || {};
  const powersCount = Object.keys(godState.a || {}).filter(k => godState.a[k]).length;

  return {
    where,
    lat,
    lon,
    gameHour: hour,
    weather,
    possessed,
    activeNews,
    nationsim: nsStatus ? {
      mode: nsStatus.mode,
      connected: !!nsStatus.connected,
      wsUrl: nsStatus.wsUrl || '',
      tiles: nsStatus.tiles || 0,
    } : null,
    godPowersAwakened: powersCount,
  };
}

export function diagnoseIssues(repoCtx, live, scope = 'nation') {
  const k = repoCtx?.koreaIssues || {};
  const ext = k.extinctionAndAging?.measured || {};
  const demo = k.extinctionAndAging?.estimatedModel?.scenarios || {};
  const econ = k.regionalEconomyAndCommute?.measuredAndModeled || {};
  const seoul = k.seoulCityStructure?.measured || {};
  const facts = seoul.publicSafetyAndCareFacts || {};
  const twin = repoCtx?.digitalTwin?.measured || {};
  const limits = repoCtx?.digitalTwin?.knownLimits || [];

  if (scope === 'city') {
    const topIn = seoul.topDaytimeInflowGus?.[0];
    const topBed = seoul.bedroomGus?.[0];
    return [
      {
        tag: '실측',
        title: '서울 주야간 생활인구 불균형',
        summary: topIn && topBed
          ? `${topIn.name}는 주간 인구가 야간의 ${topIn.dayNightRatio}배(${fmtMan(topIn.dayPop)}명)인 반면, ${topBed.name}는 ${topBed.dayNightRatio}배로 출퇴근 편차가 큽니다.`
          : '도심 업무지구와 외곽 주거지 사이의 주야간 인구 편차가 큽니다.',
        lab: 'gov',
      },
      {
        tag: '실측',
        title: '반지하 침수와 고립, 응급 안전망',
        summary: `서울 반지하 ${fmtNum(facts.semiBasementHouseholdsSeoul)}가구 중 시간당 100mm 강우 시 ${fmtNum(facts.semiBasementFlood100mm)}가구 침수 우려, 스마트 안부확인 고립위험 ${fmtNum(facts.smartCheckInHouseholdsSeoul)}가구입니다.`,
        lab: 'social',
      },
      {
        tag: '실측',
        title: '현재 위치와 생활 환경',
        summary: `${live?.where || '서울'}${live?.weather?.tempC != null ? `, 기온 ${live.weather.tempC}도` : ''}${live?.weather?.pm25 != null ? `, PM2.5 ${live.weather.pm25}` : ''}. 동네에 시설을 더했을 때의 변화는 만약에 타임머신에서 시험할 수 있습니다.`,
        lab: 'whatif',
      },
    ];
  }

  if (scope === 'repo') {
    return [
      {
        tag: '실측',
        title: '디지털 트윈 실측 대 추정 경계',
        summary: `건물 ${fmtNum(twin.buildings)}개, 도로 ${fmtNum(twin.roads)}개, 등록 랜드마크 ${fmtNum(twin.landmarksRegistered)}곳. 건물 높이 실측 비율은 ${twin.heightSurveyedSharePct ?? '-'}%이며 ${fmtNum(twin.heightEstimatedCount)}개는 추정치입니다.`,
        lab: 'twin',
      },
      {
        tag: '한계',
        title: '저장소에 기록된 핵심 한계 5가지',
        summary: limits.slice(0, 2).map(l => l.ko).join(' ') || '도로 폭 기본값, 실시간 교통 API 미연결 등이 과제로 남아 있습니다.',
        lab: 'fix',
      },
      {
        tag: '설계',
        title: 'RTX 5080 서버 백본과 AI 에이전트',
        summary: live?.nationsim?.connected
          ? `실시간 백본 서버 연결됨 (타일 ${live.nationsim.tiles}개). /api/world, /api/context, /api/oracle로 시뮬레이션을 질의합니다.`
          : '워크스테이션 RTX 5080에서 backbone.py를 실행하면 브라우저 부담 없이 실시간 시뮬레이션과 AI 백본을 연결할 수 있습니다.',
        lab: 'twin',
      },
    ];
  }

  // Default: nation
  const base = demo.baseline || {};
  const topRisk = ext.highestRiskSamples?.[0];
  const seoulSum = econ.seoulSummary || {};
  return [
    {
      tag: '실측',
      title: '초고령화와 지역소멸 위험',
      summary: `전국 ${ext.sigunguCount ?? 228}개 시군구 중 ${ext.extinctionRiskUnits ?? '-'}곳이 소멸위험, ${ext.highRiskUnits ?? '-'}곳이 고위험입니다. 65세 이상 비율 ${ext.age65SharePct ?? '-'}%, 0~4세 ${ext.age0to4SharePct ?? '-'}%입니다.${topRisk ? ` 최저 지수 표본: ${topRisk.name}(${topRisk.riskIndex}).` : ''}`,
      lab: 'social',
    },
    {
      tag: '실측',
      title: '필수 의료 접근성 격차',
      summary: `공개 지도 기준 병원 0곳 시군구가 ${ext.zeroOvertureHospitalUnits ?? '-'}곳이며, 도서지역(${(ext.islandUnits || []).join(', ')})과 농어촌은 응급 이송 부담이 큽니다. 전국 심정지 생존율 ${facts.cardiacSurvivalKorea2025Pct ?? '-'}%, 일반인 CPR ${facts.bystanderCprKorea2025Pct ?? '-'}%입니다.`,
      lab: 'social',
    },
    {
      tag: '모형 추정',
      title: '장기 인구 감소와 수도권 집중',
      summary: `KO-OP 기본 모형 추정(예언 아님)에서 인구는 ${base.yearStart ?? 2025}년 ${fmtMan(base.popStart)}명에서 ${base.yearEnd ?? 2052}년 ${fmtMan(base.popEnd)}명으로 줄고, 서울은 순통근 유입이 ${fmtNum(seoulSum.netCommute)}명입니다.`,
      lab: 'gov',
    },
  ];
}

export function buildContextDigest(repoCtx, live, scope = 'nation') {
  const k = repoCtx?.koreaIssues || {};
  const ext = k.extinctionAndAging?.measured || {};
  const demo = k.extinctionAndAging?.estimatedModel?.scenarios || {};
  const econ = k.regionalEconomyAndCommute?.measuredAndModeled || {};
  const gov = k.nationalGovernance?.measuredAndModeled || {};
  const seoul = k.seoulCityStructure?.measured || {};
  const facts = seoul.publicSafetyAndCareFacts || {};
  const twin = repoCtx?.digitalTwin?.measured || {};
  const limits = repoCtx?.digitalTwin?.knownLimits || [];

  const lines = [
    `[KO-OP 저장소 개요]`,
    `- 프로젝트: ${repoCtx?.repo?.name || 'koreaworld-rpg'} (${repoCtx?.repo?.repository || ''})`,
    `- 목표: ${repoCtx?.repo?.missionKo || ''}`,
    `- 현재 게임 위치: ${live?.where || '서울'}${live?.lat != null ? ` (${live.lat}, ${live.lon})` : ''}, 게임 시각: ${live?.gameHour != null ? `${live.gameHour}시` : '미확인'}`,
    `- 날씨: ${live?.weather?.label || live?.weather?.mode || '맑음'}${live?.weather?.tempC != null ? ` ${live.weather.tempC}도` : ''}${live?.weather?.pm25 != null ? `, PM2.5 ${live.weather.pm25}` : ''} (${live?.weather?.live ? '실황 모형' : '평년 추정'})`,
  ];

  if (live?.possessed) {
    const p = live.possessed;
    lines.push(`- 현재 깃든 시민(합성 페르소나): ${p.age ?? '?'}세, ${p.occupation || '주민'}, ${p.district || ''}, ${p.housingType || ''}, ${p.familyType || ''}`);
  }
  if (live?.nationsim) {
    lines.push(`- RTX 5080 백본 상태: mode=${live.nationsim.mode}, connected=${live.nationsim.connected}, tiles=${live.nationsim.tiles}`);
  }
  if (live?.activeNews?.length) {
    lines.push(`- 오늘 도시 소식: ${live.activeNews.join(', ')}`);
  }

  lines.push(
    '',
    `[대한민국 실측 통계와 모형 추정 (KO-OP 저장소 데이터)]`,
    `- 전국 시군구: ${ext.sigunguCount ?? 228}곳, 총인구 ${fmtNum(ext.totalPop)}명, 65세 이상 ${fmtNum(ext.age65Plus)}명(${ext.age65SharePct ?? '-'}%), 0~4세 ${fmtNum(ext.age0to4)}명(${ext.age0to4SharePct ?? '-'}%) [실측]`,
    `- 지역소멸 위험: 위험 ${ext.extinctionRiskUnits ?? '-'}곳, 고위험 ${ext.highRiskUnits ?? '-'}곳, Overture 기준 병원 0곳 ${ext.zeroOvertureHospitalUnits ?? '-'}곳 [실측]`,
    `- 고위험 표본: ${(ext.highestRiskSamples || []).slice(0, 5).map(u => `${u.name}(지수 ${u.riskIndex}, 65세+ ${u.share65Pct}%, 병원 ${u.hospitals}곳)`).join(', ')}`,
    `- 의료 접근 장시간 표본: ${(ext.longestHospitalAccessSamples || []).slice(0, 4).map(u => `${u.name}(${u.hospitalMin}분, 병원 ${u.hospitals}곳)`).join(', ')}`,
    `- 인구 시나리오 [모형 추정, 공식 추계 아님]: ${Object.entries(demo).map(([id, s]) => `${s.label || id} ${s.yearStart}년 ${fmtMan(s.popStart)} -> ${s.yearEnd}년 ${fmtMan(s.popEnd)} (65세+ ${s.share65EndPct}%)`).join(' / ')}`,
    `- 지역 경제와 통근: 서울 월평균임금 ${fmtNum(econ.seoulSummary?.meanWageMonth)}원, 순통근 유입 ${fmtNum(econ.seoulSummary?.netCommute)}명, 원룸 기준 ${fmtNum(econ.oneRoomBaseWon)}원, CPI ${econ.cpiYoYBasePct ?? '-'}%`,
    `- 상위 임금 시도: ${(econ.topWageProvs || econ.topWageProvinces || []).slice(0, 4).map(p => `${p.sido}(${fmtMan(p.meanWageMonth)}원, 임대비율 ${p.rentRatio})`).join(', ')}`,
    `- 하위 임금 시도: ${(econ.lowWageProvs || econ.lowWageProvinces || []).slice(0, 4).map(p => `${p.sido}(${fmtMan(p.meanWageMonth)}원, 임대비율 ${p.rentRatio})`).join(', ')}`,
    `- 국가 재정 기준: 예산 ${fmtNum(gov.budgetBase)} (${gov.budgetSource || ''}), 공공서비스(${(gov.services || []).join(', ')})`,
  );

  if (scope === 'city' || scope === 'nation') {
    lines.push(
      '',
      `[서울 25개구와 도시 안전 지표]`,
      `- 주간 유입 상위 구: ${(seoul.topDaytimeInflowGus || []).slice(0, 4).map(g => `${g.name}(주/야 ${g.dayNightRatio}배, 주간 ${fmtMan(g.dayPop)}명)`).join(', ')}`,
      `- 베드타운 성향 구: ${(seoul.bedroomGus || []).slice(0, 4).map(g => `${g.name}(주/야 ${g.dayNightRatio}배, 병원 ${g.hospitals}곳)`).join(', ')}`,
      `- 도시 안전 실측: 서울 심정지 119 이송 ${fmtNum(facts.cardiacArrestTransported2022)}명(가정 ${facts.cardiacArrestHomeSharePct}%), 전국 생존율 ${facts.cardiacSurvivalKorea2025Pct}%, 일반인 CPR ${facts.bystanderCprKorea2025Pct}%, 무더위쉼터 ${fmtNum(facts.coolingSheltersSeoul2025)}곳, AI 안부확인 ${fmtNum(facts.smartCheckInHouseholdsSeoul)}가구, 서울 반지하 ${fmtNum(facts.semiBasementHouseholdsSeoul)}가구(100mm 침수우려 ${fmtNum(facts.semiBasementFlood100mm)}가구, 반복상위 ${(facts.semiBasementRepeatTopGus || []).join(', ')})`,
    );
  }

  lines.push(
    '',
    `[KO-OP 디지털 트윈과 저장소 한계]`,
    `- 실측 범위: 건물 ${fmtNum(twin.buildings)}개, 도로 ${fmtNum(twin.roads)}개, 높이 실측 ${twin.heightSurveyedSharePct ?? '-'}%(추정 ${fmtNum(twin.heightEstimatedCount)}개), 랜드마크 ${fmtNum(twin.landmarksRegistered)}곳, 출처 ${twin.publicDataSourcesCount ?? '-'}종`,
    `- 인게임 실험실: ${(repoCtx?.repo?.inGameLabs || []).map(l => `${l.name}(${l.shortcut})`).join(', ')}`,
    `- 알려진 한계: ${limits.map((l, i) => `${i + 1}) ${l.ko}`).join(' ')}`,
    `- 아키텍처: 번들(${repoCtx?.repo?.architecture?.clientBundle || ''}), 지연모듈(${repoCtx?.repo?.architecture?.lazyModules || ''}), GPU서버(${repoCtx?.repo?.architecture?.gpuServerBackbone || ''})`,
  );

  return lines.join('\n');
}

export function buildSystemPrompt(repoCtx, live, scope = 'nation') {
  const scopeInfo = SCOPES.find(s => s.id === scope) || SCOPES[0];
  const digest = buildContextDigest(repoCtx, live, scope);
  return [
    '당신은 KO-OP(koreaworld-rpg) 한국 디지털 트윈 시뮬레이터 안에서 "신의 마음"으로 도시와 나라, 그리고 이 저장소를 함께 읽는 조언자입니다.',
    `현재 관점: ${scopeInfo.title} (${scopeInfo.id}).`,
    '답변 원칙:',
    '1. 제공된 KO-OP 저장소 데이터와 현재 게임 상태를 근거로 구체적인 수치를 들어 설명하세요.',
    '2. 실측 공개 통계와 시뮬레이션 모형 추정치를 반드시 구분하고, 모형 결과를 확정 예언처럼 말하지 마세요.',
    '3. 실존 정치인 이름, 정당명, 상용 자동차 브랜드, 근거 없는 최상급 표현은 쓰지 마세요.',
    '4. 문제를 짚을 때는 (a) 데이터가 보여 주는 현실, (b) 구조적 원인과 트레이드오프, (c) KO-OP 안에서 바로 시험하거나 저장소에서 고칠 수 있는 행동(만약에 타임머신 Shift+Y, 시정 국정 Shift+I, 사회문제 실험실 Shift+U, 디지털 트윈 Shift+T, 세상 고치기 O)을 함께 제안하세요.',
    '5. 문장은 담백하고 읽기 쉽게 한국어(사용자가 영어로 물으면 영어)로 답하고, 특수 대시나 가운뎃점 대신 쉼표를 쓰세요.',
    '',
    digest,
  ].join('\n');
}

export function localOracleReply(question, repoCtx, live, scope = 'nation') {
  const q = String(question || '').trim().toLowerCase();
  const k = repoCtx?.koreaIssues || {};
  const ext = k.extinctionAndAging?.measured || {};
  const demo = k.extinctionAndAging?.estimatedModel?.scenarios || {};
  const econ = k.regionalEconomyAndCommute?.measuredAndModeled || {};
  const seoul = k.seoulCityStructure?.measured || {};
  const facts = seoul.publicSafetyAndCareFacts || {};
  const twin = repoCtx?.digitalTwin?.measured || {};
  const limits = repoCtx?.digitalTwin?.knownLimits || [];

  const asksRepo = scope === 'repo' || /리포|저장소|한계|구조|아키텍처|코드|5080|서버|백본|트윈|고치/.test(q);
  const asksExtinction = /소멸|고령|출산|인구|2045|2052|시나리오|병원|의료/.test(q);
  const asksEcon = /경제|임금|월세|집값|주거|통근|수도권|물가/.test(q);
  const asksCity = scope === 'city' || /서울|지금|여기|동네|자치구|반지하|침수|고립|날씨|베드타운|응급|심정지/.test(q);

  const blocks = [];

  if (asksRepo && !asksExtinction && !asksEcon) {
    blocks.push(
      `[리포 컨텍스트 진단, 오프라인 분석]`,
      `KO-OP는 공공데이터로 다시 지은 한국 시뮬레이터입니다. 현재 디지털 트윈에는 건물 ${fmtNum(twin.buildings)}개, 도로 ${fmtNum(twin.roads)}개, 등록 랜드마크 ${fmtNum(twin.landmarksRegistered)}곳, 공개 출처 ${twin.publicDataSourcesCount ?? '-'}종이 담겨 있습니다 [실측]. 건물 높이 실측 비율은 ${twin.heightSurveyedSharePct ?? '-'}%이고 ${fmtNum(twin.heightEstimatedCount)}개는 추정치입니다.`,
      `저장소에 기록된 주요 한계:`,
      ...limits.map((l, i) => `${i + 1}. ${l.ko}`),
      `서버와 AI 연결: RTX 5080 워크스테이션에서 research/nationsim/backbone.py를 띄우면 /api/world, /api/context, /api/oracle로 시뮬레이션을 공유할 수 있습니다. 위 연결 설정에서 Claude, GPT, Gemini 또는 OpenAI 호환 주소를 넣으면 이 컨텍스트로 깊은 질의응답을 이어갈 수 있습니다.`,
    );
    return blocks.join('\n\n');
  }

  if (asksExtinction) {
    const base = demo.baseline || {};
    const official = demo.official || {};
    const closed = demo.closed || {};
    blocks.push(
      `[인구와 지역소멸, 의료 격차 진단]`,
      `실측 주민등록 기준 전국 ${ext.sigunguCount ?? 228}개 시군구 인구는 ${fmtNum(ext.totalPop)}명이며 65세 이상이 ${ext.age65SharePct ?? '-'}%, 0~4세가 ${ext.age0to4SharePct ?? '-'}%입니다. 소멸위험 시군구는 ${ext.extinctionRiskUnits ?? '-'}곳, 그중 고위험은 ${ext.highRiskUnits ?? '-'}곳입니다 [실측].`,
      `고위험 표본: ${(ext.highestRiskSamples || []).slice(0, 5).map(u => `${u.name}(지수 ${u.riskIndex}, 고령화 ${u.share65Pct}%, 병원 ${u.hospitals}곳)`).join(', ')}.`,
      `의료 접근성: Overture 기준 병원 0곳 시군구가 ${ext.zeroOvertureHospitalUnits ?? '-'}곳이며, 이동시간이 긴 표본은 ${(ext.longestHospitalAccessSamples || []).slice(0, 4).map(u => `${u.name}(${u.hospitalMin}분)`).join(', ')}입니다 [실측].`,
      `장기 시나리오(모형 추정, 예언 아님): 기본 모형은 ${base.yearStart}년 ${fmtMan(base.popStart)}명에서 ${base.yearEnd}년 ${fmtMan(base.popEnd)}명(65세+ ${base.share65EndPct}%), 공식 가정은 ${fmtMan(official.popEnd)}명, 이민 차단 가정은 ${fmtMan(closed.popEnd)}명으로 추정됩니다.`,
      `KO-OP 안에서 시험하기: 사회문제 실험실(Shift+U)에서 전국 시군구 취약지를 비교하고, 시정 국정(Shift+I)에서 의료와 지방재정 배분을 조정해 볼 수 있습니다.`,
    );
    return blocks.join('\n\n');
  }

  if (asksEcon) {
    const s = econ.seoulSummary || {};
    blocks.push(
      `[지역 경제, 임금, 통근과 주거 격차 진단]`,
      `전국 17개 시도 데이터 기준 서울의 월평균 임금은 ${fmtNum(s.meanWageMonth)}원, 일자리 ${fmtMan(s.jobs)}개, 순통근 유입은 ${fmtNum(s.netCommute)}명입니다 [실측+모형]. 전국 원룸 기준 월세는 ${fmtNum(econ.oneRoomBaseWon)}원, 상가 임대 기준은 ${fmtNum(econ.shopRentBaseWon)}원, 기준 CPI는 ${econ.cpiYoYBasePct ?? '-'}%입니다.`,
      `상위 임금 시도: ${(econ.topWageProvinces || []).slice(0, 4).map(p => `${p.sido}(${fmtMan(p.meanWageMonth)}원, 임대비율 ${p.rentRatio})`).join(', ')}.`,
      `하위 임금 시도: ${(econ.lowWageProvinces || []).slice(0, 4).map(p => `${p.sido}(${fmtMan(p.meanWageMonth)}원, 임대비율 ${p.rentRatio})`).join(', ')}.`,
      `핵심 트레이드오프: 일자리와 고임금이 수도권에 몰릴수록 광역 통근 부담과 주거비 압박이 커지고 비수도권 청년 유출이 빨라집니다. 시정 국정(Shift+I)과 경제 앱에서 지역별 파급을 모형 추정으로 비교해 보세요.`,
    );
    return blocks.join('\n\n');
  }

  if (asksCity) {
    const ins = (seoul.topDaytimeInflowGus || []).slice(0, 3).map(g => `${g.name}(${g.dayNightRatio}배)`).join(', ');
    const beds = (seoul.bedroomGus || []).slice(0, 3).map(g => `${g.name}(${g.dayNightRatio}배)`).join(', ');
    blocks.push(
      `[도시 시선 진단: ${live?.where || '서울'}]`,
      `현재 위치는 ${live?.where || '서울'}${live?.weather?.tempC != null ? `, 기온 ${live.weather.tempC}도` : ''}${live?.weather?.pm25 != null ? `, PM2.5 ${live.weather.pm25}` : ''}입니다.${live?.possessed ? ` 현재 깃든 시민은 ${live.possessed.district} ${live.possessed.age}세 ${live.possessed.occupation}입니다.` : ''}`,
      `서울 25개구 구조 [실측]: 주간 인구 집중 상위 구는 ${ins}이고, 베드타운 성향 구는 ${beds}입니다. 주간 집중 구는 교통과 상업 과밀, 베드타운 구는 지역 일자리와 생활 인프라 부족이라는 서로 다른 과제를 안고 있습니다.`,
      `안전과 돌봄 [실측]: 서울 반지하 ${fmtNum(facts.semiBasementHouseholdsSeoul)}가구 중 100mm 강우 침수 우려 ${fmtNum(facts.semiBasementFlood100mm)}가구(반복 상위 ${(facts.semiBasementRepeatTopGus || []).join(', ')}), 스마트 안부확인 고립위험 ${fmtNum(facts.smartCheckInHouseholdsSeoul)}가구, 119 심정지 이송 ${fmtNum(facts.cardiacArrestTransported2022)}명(가정 내 ${facts.cardiacArrestHomeSharePct}%)입니다.`,
      `KO-OP 안에서 시험하기: 만약에 타임머신(Shift+Y)으로 현재 동네에 시설을 추가하거나, 사회문제 실험실(Shift+U)에서 침수, 고립, 응급 취약지를 직접 확인해 보세요.`,
    );
    return blocks.join('\n\n');
  }

  // General nation overview
  const cards = diagnoseIssues(repoCtx, live, scope);
  blocks.push(
    `[신의 시선 요약: ${SCOPES.find(s => s.id === scope)?.title || '대한민국'}]`,
    ...cards.map((c, i) => `${i + 1}. [${c.tag}] ${c.title}: ${c.summary}`),
    `더 깊은 대화를 원하면 위 연결 설정에서 Claude, GPT, Gemini, 로컬 Ollama/vLLM 또는 RTX 5080 서버 백본을 연결하세요. KO-OP 저장소 데이터와 현재 도시 상태가 자동으로 컨텍스트에 실립니다.`,
  );
  return blocks.join('\n\n');
}

export function formatShareablePack(repoCtx, live, scope = 'nation', question = '') {
  const sys = buildSystemPrompt(repoCtx, live, scope);
  const ask = String(question || '').trim() || QUICK_PROMPTS[scope]?.[0] || '이 컨텍스트를 바탕으로 핵심 문제를 짚어 줘.';
  return `# KO-OP AI Context Pack (${scope})\n\n## System Instruction & Verified Context\n\n${sys}\n\n## Question\n\n${ask}\n`;
}
