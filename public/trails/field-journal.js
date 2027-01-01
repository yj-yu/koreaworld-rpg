// 세 길 답사기: nine field sections with persistent observations.
// This module deliberately owns only journal state and the phone view. It does
// not patch the trail navigator, so closing the phone cannot leave a guide or
// a map destination behind.

export const JOURNAL_KEY = 'seoulworld-rpg.field-journal.v1';

const sections = [
  ['s1', '한강 물길', '강변의 첫 기록', '물가의 움직임을 먼저 관찰한다', [['water', '물결의 방향', '바람과 수면의 결을 기록했다', 'water'], ['people', '강변 사람들', '운동하는 사람들의 시간을 기록했다', 'people'], ['history', '오래된 제방', '제방의 층위를 기록했다', 'history']]],
  ['s2', '한강 물길', '다리 아래의 목소리', '첫 기록을 따라 다음 징후를 찾는다', [['water', '젖은 난간', '수위 흔적을 발견했다', 'water'], ['people', '자전거 행렬', '서로 양보하는 신호를 발견했다', 'people'], ['history', '교각의 날짜', '보수 흔적의 날짜를 발견했다', 'history']]],
  ['s3', '한강 물길', '강과 도시의 경계', '관찰한 징후 중 하나를 결말의 씨앗으로 남긴다', [['water', '물길을 잇기', '강의 흐름을 도시의 길과 연결했다', 'water'], ['people', '사람을 잇기', '서로 다른 사람의 시선을 연결했다', 'people'], ['history', '시간을 잇기', '옛 흔적과 오늘을 연결했다', 'history']]],
  ['s4', '시장 골목', '아침의 장부', '시장에 들어서서 움직이는 것을 고른다', [['water', '식재료의 물기', '새벽 물류의 흔적을 기록했다', 'water'], ['people', '상인의 손짓', '가격보다 먼저 오가는 신호를 기록했다', 'people'], ['history', '간판의 연대', '간판이 바뀐 순서를 기록했다', 'history']]],
  ['s5', '시장 골목', '골목의 약속', '두 번째 지역에서 기록을 교차 확인한다', [['water', '세척 소리', '물 쓰는 시간이 골목의 박자를 만들었다', 'water'], ['people', '단골의 자리', '사람이 장소를 기억하게 하는 자리를 찾았다', 'people'], ['history', '벽의 메뉴', '사라진 가게의 흔적을 찾았다', 'history']]],
  ['s6', '시장 골목', '닫히기 전의 풍경', '답사 수첩에 남길 관계를 선택한다', [['water', '흘러가는 것', '물류의 흐름을 다음 지역으로 보냈다', 'water'], ['people', '머무는 사람', '다시 만날 약속을 다음 지역으로 보냈다', 'people'], ['history', '남은 흔적', '기억할 표식을 다음 지역으로 보냈다', 'history']]],
  ['s7', '산자락 생활길', '오르막의 속도', '세 번째 지역에서 앞선 기록을 검증한다', [['water', '안개와 습도', '산의 습기가 시야를 바꾸는 것을 확인했다', 'water'], ['people', '등산객의 호흡', '서로의 속도를 맞추는 장면을 확인했다', 'people'], ['history', '돌계단의 홈', '발자국이 남긴 시간이 보였다', 'history']]],
  ['s8', '산자락 생활길', '마을을 내려다보기', '가장 선명한 증거를 하나 선택한다', [['water', '빗물의 길', '빗물이 마을을 지나는 길을 그렸다', 'water'], ['people', '인사의 길', '마을과 방문객의 인사 순서를 그렸다', 'people'], ['history', '기억의 길', '새 건물 옆에 남은 옛 길을 그렸다', 'history']]],
  ['s9', '산자락 생활길', '세 길의 결말', '마지막 관찰로 이번 답사의 결말을 결정한다', [['water', '물의 결말', '세 지역의 물길을 하나의 지도에 묶었다', 'water'], ['people', '사람의 결말', '세 지역의 만남을 하나의 약속에 묶었다', 'people'], ['history', '시간의 결말', '세 지역의 흔적을 하나의 연대기에 묶었다', 'history']]],
].map(([id, region, title, prompt, options]) => ({ id, region, title, prompt, options: options.map(([key, label, observation, flag]) => ({ key, label, observation, flag })) }));

const endings = {
  water: { id: 'water', title: '흐르는 지도', text: '물의 흔적을 따라 세 지역이 하나의 흐름으로 이어졌다.', reward: 30 },
  people: { id: 'people', title: '서로의 속도', text: '사람의 관찰을 따라 세 지역의 약속이 이어졌다.', reward: 30 },
  history: { id: 'history', title: '겹쳐진 시간', text: '오래된 흔적을 따라 세 지역의 시간이 이어졌다.', reward: 30 },
  mixed: { id: 'mixed', title: '세 길의 합류', text: '서로 다른 관찰이 한 수첩 안에서 합류했다.', reward: 45 },
};

const clone = value => JSON.parse(JSON.stringify(value));
const empty = () => ({ version: 1, current: 0, sequence: [], choices: [], runs: [], endings: [], rewards: [], started: false, run: 0 });
const validChoice = (n, value) => Number.isInteger(n) && n >= 0 && n < sections.length && sections[n].options.some(o => o.key === value);
const choiceIndex = key => ({ water: 0, people: 1, history: 2 })[key] ?? 0;

function normalize(raw) {
  const base = empty();
  if (!raw || raw.version !== 1) return base;
  const out = { ...base, ...raw };
  out.sequence = Array.isArray(raw.sequence) ? raw.sequence.filter(i => Number.isInteger(i) && i >= 0 && i < sections.length).slice(0, 3) : [];
  out.choices = Array.isArray(raw.choices) ? raw.choices.filter(x => x && validChoice(x.index, x.key)) : [];
  out.current = Math.max(0, Math.min(sections.length, Number.isInteger(raw.current) ? raw.current : (out.sequence.at(-1) ?? 0)));
  out.runs = Array.isArray(raw.runs) ? raw.runs.slice(-20) : [];
  out.endings = Array.isArray(raw.endings) ? [...new Set(raw.endings.filter(id => endings[id]))] : [];
  out.rewards = Array.isArray(raw.rewards) ? [...new Set(raw.rewards.filter(id => endings[id]))] : [];
  out.started = !!raw.started;
  out.run = Number.isInteger(raw.run) && raw.run >= 0 ? raw.run : 0;
  return out;
}

function outcome(state) {
  const counts = { water: 0, people: 0, history: 0 };
  state.choices.forEach(({ index, key }) => { const option = sections[index]?.options.find(o => o.key === key); if (option) counts[option.flag]++; });
  const values = Object.values(counts).sort((a, b) => b - a);
  const id = values[0] === values[1] ? 'mixed' : Object.keys(counts).find(key => counts[key] === values[0]);
  return { ...endings[id], counts };
}

export function createJournalState(storage = globalThis.localStorage) {
  let state;
  try { state = normalize(JSON.parse(storage?.getItem(JOURNAL_KEY) || 'null')); } catch { state = empty(); }
  const save = () => { try { storage?.setItem(JOURNAL_KEY, JSON.stringify(state)); } catch {} };
  const snapshot = () => clone(state);
  const current = () => sections[state.current] || null;
  function start() {
    state.started = true;
    if (!state.sequence.length || state.current >= sections.length) {
      state.current = 0; state.sequence = [0]; state.choices = [];
    }
    save(); return snapshot();
  }
  function choose(key) {
    if (!state.started) start();
    if (!validChoice(state.current, key)) return { ok: false, state: snapshot() };
    const option = sections[state.current].options.find(o => o.key === key);
    state.choices.push({ index: state.current, key });
    if (state.sequence.length < 3) {
      const next = state.sequence.length === 1 ? 3 + choiceIndex(key) : 6 + choiceIndex(key);
      state.sequence.push(next); state.current = next;
    }
    if (state.sequence.length === 3 && state.choices.length === 3) {
      state.current = sections.length;
      const end = outcome(state);
      state.runs.push({ run: ++state.run, ending: end.id, choices: [...state.choices], at: Date.now() });
      if (!state.endings.includes(end.id)) state.endings.push(end.id);
      const rewarded = !state.rewards.includes(end.id);
      if (rewarded) state.rewards.push(end.id);
      save();
      return { ok: true, complete: true, ending: end, rewarded, state: snapshot() };
    }
    save();
    return { ok: true, complete: false, next: sections[state.current], branch: option.flag, state: snapshot() };
  }
  function revisit(index) {
    const position = state.sequence.indexOf(index);
    if (!state.runs.length || position < 0) return { ok: false, state: snapshot() };
    state.current = index; state.sequence = state.sequence.slice(0, position + 1);
    state.choices = state.choices.slice(0, position); state.started = true; save();
    return { ok: true, section: sections[index], state: snapshot() };
  }
  function resetRun() { state.current = 0; state.sequence = [0]; state.choices = []; state.started = true; save(); return snapshot(); }
  return { sections, endings, snapshot, current, start, choose, revisit, resetRun, outcome: () => outcome(state) };
}

function safeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

export function createFieldJournalApp({ storage = globalThis.localStorage } = {}) {
  const journal = createJournalState(storage);
  let page = 'home';
  const title = () => window.__i18n?.on ? 'Three Paths Field Journal' : '세 길 답사기';
  const t = (ko, en) => window.__i18n?.on ? en : ko;
  function render(ui) {
    const s = journal.snapshot();
    if (page === 'choice' && journal.current()) {
      const section = journal.current();
      return ui.card(`${section.region} · ${section.title}`, ui.m(`${section.prompt} / ${t('현장에서 하나만 기록할 수 있습니다.', 'Choose one field note.')}`)) +
        section.options.map(option => ui.btn(`${option.label} — ${option.observation}`, () => { const result = journal.choose(option.key); if (result.complete) { page = 'ending'; ui.toast(result.rewarded ? t('새 결말 보상을 기록했습니다.', 'New ending reward recorded.') : t('이미 받은 결말 보상입니다.', 'Ending reward already collected.')); } ui.refresh(true); }, 'k')).join('') +
        ui.btn(t('답사 중단', 'Pause field trip'), () => { page = 'home'; ui.refresh(true); }, 'b');
    }
    if (page === 'ending' && s.runs.length) {
      const end = journal.endings.map(id => endings[id]).at(-1) || journal.outcome();
      return ui.card(t('답사 결말', 'Field trip ending'), `<strong>${safeHtml(end.title)}</strong><p>${safeHtml(end.text)}</p><small>${t('이번 결말 보상', 'Reward this run')}: ${end.reward} XP</small>`) +
        ui.btn(t('다른 선택으로 재답사', 'Revisit with another choice'), () => { journal.resetRun(); page = 'choice'; ui.refresh(true); }, 'g') +
        ui.btn(t('답사 수첩으로', 'Back to journal'), () => { page = 'home'; ui.refresh(true); }, 'b');
    }
    const progress = `${s.sequence.length}/3 · ${t('사용 가능한 현장 9곳', '9 available field sections')}`;
    const collected = s.endings.map(id => endings[id].title).join(' · ') || t('아직 없음', 'None yet');
    const controls = s.current < journal.sections.length && s.started
      ? ui.btn(t(`다음 현장 기록 (${progress})`, `Next field note (${progress})`), () => { page = 'choice'; ui.refresh(true); }, 'g')
      : ui.btn(t('첫 구간부터 시작', 'Start from section 1'), () => { journal.start(); page = 'choice'; ui.refresh(true); }, 'g');
    return ui.card(title(), ui.m(t('지역별 현장 선택이 다음 구간과 결말을 바꾸는 9구간 답사입니다.', 'Nine field sections where local observations change the next section and ending.'))) +
      ui.card(t('진행', 'Progress'), `<strong>${progress}</strong><p>${t('수집한 결말', 'Collected endings')}: ${safeHtml(collected)}</p><p>${t('완주 기록', 'Completed trips')}: ${s.runs.length}</p>`) + controls +
      (s.runs.length ? ui.btn(t('돌아보기 / 다른 선택', 'Review / alternate choice'), () => { page = 'review'; ui.refresh(true); }, 'k') : '') +
      ui.btn(t('결말 도감', 'Ending collection'), () => { page = 'collection'; ui.refresh(true); }, 'k') +
      ui.note(t('보상은 결말 종류별로 한 번만 지급되며, 재답사는 기록만 추가합니다.', 'Rewards are granted once per ending; revisits add records without duplicating rewards.'));
  }
  const review = ui => {
    const s = journal.snapshot();
    if (page === 'review') return ui.card(t('답사 수첩 돌아보기', 'Review the field journal'), journal.sections.map((section, i) => {
      const record = s.choices.find(x => x.index === i); const option = section.options.find(o => o.key === record?.key);
      const visited = s.sequence.includes(i);
      return ui.btn(`${i + 1}. ${section.region} / ${option?.label || t('미실행', 'Not visited')}${visited ? '' : ' · ' + t('다음 분기', 'branch')}`, () => { const result = journal.revisit(i); if (result.ok) { page = 'choice'; ui.refresh(true); } }, 'k');
    }).join('') + ui.btn(t('돌아가기', 'Back'), () => { page = 'home'; ui.refresh(true); }, 'b'));
    if (page === 'collection') return ui.card(t('결말 도감', 'Ending collection'), Object.values(endings).map(end => {
      const found = s.endings.includes(end.id);
      return ui.m(`${found ? '◆' : '◇'} ${found ? safeHtml(end.title) : t('미발견 결말', 'Undiscovered ending')} — ${found ? safeHtml(end.text) : '???'}`);
    }).join('')) + ui.btn(t('답사 수첩으로', 'Back to journal'), () => { page = 'home'; ui.refresh(true); }, 'b');
    return null;
  }
  return { id: 'field-journal', e: '🧭', l: title(), c: '#0f766e', render(ui) { return review(ui) || render(ui); } };
}

