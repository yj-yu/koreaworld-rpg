import {
  SECTION_COUNT, choicesFor, createThreePath, endings, readThreePath,
  reviewEntry, rewardSummary, threePathJournal, THREE_PATH_STORAGE_KEY,
} from '../journey/local-quiz/expedition/three-path.js';
import {trailAccessNotes, trailTitle, trailsForRegion} from '../journey/local-quiz/expedition/three-trails.js';

const REGIONS = [
  ['gw', '강원 영월군', 'Yeongwol, Gangwon'],
  ['jn', '전남 완도군', 'Wando, South Jeolla'],
  ['jj', '제주 제주시', 'Jeju City, Jeju'],
];
const REGION_SITES = {
  gw: [
    {key: 'gw/water', ko: '청령포 물길', en: 'Cheongnyeongpo waterway'},
    {key: 'gw/market', ko: '서부시장 골목', en: 'Seobu Market lane'},
    {key: 'gw/ridge', ko: '봉래산 전망대', en: 'Bongnaesan lookout'},
  ],
  jn: [
    {key: 'jn/water', ko: '완도항 방파제', en: 'Wando Port breakwater'},
    {key: 'jn/market', ko: '청산도 장터길', en: 'Cheongsando market road'},
    {key: 'jn/ridge', ko: '상왕산 능선', en: 'Sangwangsan ridge'},
  ],
  jj: [
    {key: 'jj/water', ko: '용두암 해안', en: 'Yongduam coast'},
    {key: 'jj/market', ko: '동문시장 골목', en: 'Dongmun Market lane'},
    {key: 'jj/ridge', ko: '사라봉 오름길', en: 'Sarabong ascent'},
  ],
};
const regionSites = region => REGION_SITES[region].map(site => ({...site}));
const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const label = (ko, en, english) => english ? en : ko;
const siteKeys = region => [region + '/water', region + '/market', region + '/ridge'];

export function fieldworkSnapshot(storage) {
  const log = readThreePath(storage);
  return {
    active: log.active ? {
      region: log.active.region, section: log.active.section,
      path: log.active.path.slice(), observations: log.active.observations.length,
    } : null,
    completed: log.completed.length,
    endings: rewardSummary(log, false).filter(row => row.unlocked).map(row => row.id),
    rewards: log.rewards.slice(),
  };
}

export function createFieldworkController(storage, {english = false} = {}) {
  const journal = threePathJournal(storage);
  let state = journal.active;
  let region = state?.region || REGIONS[0][0];
  let trail = state?.trailId || 'generic';
  const currentMeta = () => {
    const row = REGIONS.find(item => item[0] === region) || REGIONS[0];
    return {
        region: row[0],
        seed: row[0] + '/three-path/fieldwork',
        en: english,
        trailId: trail,
        siteKeys: siteKeys(row[0]),
        sites: regionSites(row[0]),
      };
  };
  const ensure = () => {
    if (!state || state.section >= SECTION_COUNT || state.region !== region) {
      state = journal.begin(currentMeta());
    }
    return createThreePath(currentMeta(), state);
  };
  return {
    get state() { return state ? {...state, path: state.path.slice(), observations: state.observations.map(row => ({...row, tags: row.tags.slice()}))} : null; },
    get region() { return region; },
    setRegion(value) {
      if (!REGIONS.some(row => row[0] === value)) return region;
      // Never silently move an unfinished notebook to another region. The UI
      // must explicitly discard it before changing the active field site.
      if (state && state.section < SECTION_COUNT && state.region !== value) return region;
      region = value;
      if (!trailsForRegion(region).some(row => row.id === trail)) trail = trailsForRegion(region)[0]?.id || 'generic';
      return region;
    },
    setTrail(value) {
      if (value !== 'generic' && !trailsForRegion(region).some(row => row.id === value)) return trail;
      if (state && state.section < SECTION_COUNT && state.trailId !== value) return trail;
      trail = value;
      return trail;
    },
    begin({restart = false} = {}) {
      if (state && state.section < SECTION_COUNT && !restart) return this.state;
      state = journal.begin(currentMeta());
      return this.state;
    },
    restart() {
      journal.discard();
      state = null;
      return this.begin({restart: true});
    },
    choices() { return choicesFor(this.state, english); },
    observe(id, siteKey = null) {
      const route = ensure();
      const result = route.observe(id, siteKey);
      if (!result) return {ok: false, state: this.state};
      state = route.state;
      if (state.section === SECTION_COUNT) {
        const finished = journal.finish(state);
        state = null;
        return {ok: true, finished, state: null};
      }
      journal.save(state);
      return {ok: true, observation: result, state: this.state};
    },
    cancel() { state = journal.active; return this.state; },
    discard() { journal.discard(); state = null; },
    collection() {
      const log = readThreePath(storage);
      return {
        summary: rewardSummary(log, english),
        entries: log.completed.map(entry => reviewEntry(entry, english)).filter(Boolean),
      };
    },
  };
}

export function installThreePathFieldwork(W = window) {
  if (!W || W.__threePathFieldwork) return W?.__threePathFieldwork;
  const storage = W.localStorage;
  const css = W.document.createElement('style');
  css.textContent = `
#three-path-fieldwork{position:fixed;inset:0;z-index:90;background:rgba(2,6,23,.78);display:grid;place-items:center;padding:env(safe-area-inset-top) 12px env(safe-area-inset-bottom);font:500 14px/1.45 system-ui,sans-serif;color:#f8fafc}
#three-path-fieldwork[hidden]{display:none}#three-path-fieldwork .tp-card{width:min(560px,96vw);max-height:92vh;overflow:auto;background:#0f172a;border:1px solid #334155;border-radius:18px;box-shadow:0 16px 60px #0008;padding:16px}
#three-path-fieldwork h2{margin:0 0 4px;font-size:20px}#three-path-fieldwork h3{margin:14px 0 4px;font-size:16px}
#three-path-fieldwork p{margin:5px 0;color:#cbd5e1}#three-path-fieldwork .tp-meta{display:flex;justify-content:space-between;gap:8px;color:#93c5fd;font-size:12px}
#three-path-fieldwork button{width:100%;min-height:42px;margin-top:8px;padding:9px 12px;border:1px solid #475569;border-radius:11px;background:#1e293b;color:#f8fafc;text-align:left;touch-action:manipulation}
#three-path-fieldwork button:active{background:#334155}#three-path-fieldwork .tp-close{width:auto;float:right;margin:0;background:#334155;text-align:center}
#three-path-fieldwork .tp-choice{border-color:#2563eb;background:#172554}#three-path-fieldwork .tp-muted{color:#94a3b8;font-size:12px}
#three-path-fieldwork .tp-error{margin-top:12px;padding:10px;border:1px solid #f59e0b;border-radius:10px;background:#451a03;color:#fde68a}
#three-path-fieldwork .tp-danger{border-color:#b91c1c;background:#450a0a}
#three-path-fieldwork .tp-good{border-color:#16a34a;background:#14532d}#three-path-fieldwork .tp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
#three-path-fieldwork .tp-grid button{font-size:12px;text-align:center;margin:0}#three-path-fieldwork .tp-row{display:flex;gap:8px;align-items:center}
@media(max-width:480px){#three-path-fieldwork .tp-grid{grid-template-columns:1fr}}
`;
  W.document.head.append(css);
  const root = W.document.createElement('div');
  root.id = 'three-path-fieldwork'; root.hidden = true;
  root.innerHTML = '<div class="tp-card" role="dialog" aria-modal="true"><button class="tp-close" type="button">닫기</button><div class="tp-body"></div></div>';
  W.document.body.append(root);
  const body = root.querySelector('.tp-body');
  let controller = null, english = Boolean(W.__i18n?.english || W.__i18n?.en);
  const t = (ko, en) => label(ko, en, english);
  const close = () => {
    if (controller?.savePending) {
      if (controller.state) renderPlay();
      return;
    }
    root.hidden = true; controller?.cancel();
  };
  root.querySelector('.tp-close').onclick = close;

  function button(text, fn, className = '') {
    const b = W.document.createElement('button'); b.type = 'button'; b.textContent = text; if (className) b.className = className; b.onclick = fn; return b;
  }
  function saveFailure(onRecovered) {
    const box = W.document.createElement('div'); box.className = 'tp-error';
    box.textContent = t('저장에 실패했습니다. 현재 답사 기록은 화면에 보존되어 있습니다. 저장을 다시 시도하세요.', 'The save failed. Your field notes are still held on this screen. Retry before closing.');
    body.append(box);
    body.append(button(t('저장 재시도', 'Retry save'), () => {
      const result = controller.retrySave();
      if (result.ok) onRecovered();
      else saveFailure(onRecovered);
    }, 'tp-good'));
    body.append(button(t('저장하지 않고 진행 폐기', 'Discard unsaved progress'), () => {
      controller.discardUnsaved();
      renderHome();
    }, 'tp-danger'));
  }
  function renderHome() {
    controller ||= createFieldworkController(storage, {english});
    if (controller.savePending) {
      body.replaceChildren();
      const h = W.document.createElement('h2'); h.textContent = t('답사 저장 복구', 'Fieldwork save recovery'); body.append(h);
      saveFailure(() => controller.state ? renderPlay() : renderHome());
      return;
    }
    const snap = fieldworkSnapshot(storage);
    body.replaceChildren();
    const title = W.document.createElement('h2'); title.textContent = t('세 길 답사기', 'Three-path fieldwork'); body.append(title);
    const intro = W.document.createElement('p'); intro.textContent = t('현장 선택과 관찰 기록이 다음 구간과 결말을 바꿉니다. 닫아도 진행은 저장됩니다.', 'Your site choices and observations change the next section and ending. Progress is saved when you close.'); body.append(intro);
    const meta = W.document.createElement('div'); meta.className = 'tp-meta'; meta.textContent = t('답사 수첩', 'Field notebook') + ' · ' + snap.completed + t('개 기록', ' completed entries'); body.append(meta);
    const regions = W.document.createElement('div'); regions.className = 'tp-grid';
    for (const row of REGIONS) regions.append(button(english ? row[2] : row[1], () => { controller.setRegion(row[0]); renderHome(); }, controller.region === row[0] ? 'tp-good' : ''));
    body.append(regions);
    const trailGrid = W.document.createElement('div'); trailGrid.className = 'tp-grid';
    const availableTrails = trailsForRegion(controller.region);
    for (const row of availableTrails) trailGrid.append(button(english ? row.en : row.ko, () => { controller.setTrail(row.id); controller.begin(); renderPlay(); }, controller.state?.trailId === row.id ? 'tp-good' : ''));
    trailGrid.append(button(t('세 길 공통 답사', 'Shared fieldwork'), () => { controller.setTrail('generic'); controller.begin(); renderPlay(); }, controller.state?.trailId === 'generic' ? 'tp-good' : ''));
    body.append(trailGrid);
    if (controller.state) body.append(button(t('이어서 답사', 'Resume fieldwork'), () => { renderPlay(); }, 'tp-choice'));
    body.append(button(t('결말 도감과 답사 기록', 'Ending collection and field notes'), renderCollection));
  }
  function renderPlay() {
    controller ||= createFieldworkController(storage, {english});
    if (!controller.state) controller.begin();
    const route = createThreePath({region: controller.state.region, seed: controller.state.seed, en: english, trailId: controller.state.trailId || 'generic', siteKeys: controller.state.siteKeys}, controller.state);
    const choices = route.choices();
    body.replaceChildren();
    const h = W.document.createElement('h2'); h.textContent = t('세 길 답사기', 'Three-path fieldwork'); body.append(h);
    const meta = W.document.createElement('div'); meta.className = 'tp-meta'; meta.textContent = t('제', 'Section ') + (route.state.section + 1) + '/' + SECTION_COUNT + ' · ' + trailTitle(route.state.trailId, english) + ' · ' + (english ? REGIONS.find(r => r[0] === route.state.region)[2] : REGIONS.find(r => r[0] === route.state.region)[1]); body.append(meta);
    const prompt = W.document.createElement('p'); prompt.textContent = trailAccessNotes(route.state.trailId, english) + ' ' + t('현장에서 무엇을 먼저 관찰할까요?', 'What will you observe first on site?'); body.append(prompt);
    if (controller.savePending) saveFailure(() => renderPlay());
    for (const option of choices.filter(row => row.available)) {
      const b = button(option.label, () => { const result = controller.observe(option.id, option.siteKey); if (result.ok && result.state) renderPlay(); else if (result.finished) renderResult(result.finished); }, 'tp-choice');
      const d = W.document.createElement('div'); d.className = 'tp-muted'; d.textContent = (option.siteName ? option.siteName + ' · ' : '') +
        option.tags.join(' · ') + ' → ' + t('다음 구간', 'next section') + ' ' + (option.next + 1); b.append(d); body.append(b);
    }
    const blocked = choices.filter(row => !row.available);
    for (const option of blocked) { const p = W.document.createElement('p'); p.className = 'tp-muted'; p.textContent = '🔒 ' + option.label + ' · ' + option.blockedReason; body.append(p); }
    body.append(button(t('답사 메뉴로 돌아가기', 'Back to fieldwork menu'), renderHome));
  }
  function renderResult(finished) {
    body.replaceChildren();
    const h = W.document.createElement('h2'); h.textContent = trailTitle(finished.entry.trailId, english) + ' · ' + t(endings[finished.entry.ending][0], endings[finished.entry.ending][1]); body.append(h);
    const p = W.document.createElement('p'); p.textContent = t(endings[finished.entry.ending][2], endings[finished.entry.ending][2]); body.append(p);
    if (finished.saveFailed || controller.savePending) saveFailure(() => renderResult({...finished, saveFailed: false}));
    body.append(button(t('결말 도감 보기', 'View ending collection'), renderCollection));
    body.append(button(t('다른 선택으로 재답사', 'Replay with different choices'), () => { controller.restart(); renderPlay(); }, 'tp-choice'));
    body.append(button(t('답사 메뉴로 돌아가기', 'Back to fieldwork menu'), renderHome));
  }
  function renderCollection() {
    const collection = controller.collection();
    body.replaceChildren();
    const h = W.document.createElement('h2'); h.textContent = t('결말 도감', 'Ending collection'); body.append(h);
    for (const row of collection.summary) {
      const p = W.document.createElement('p'); p.textContent = (row.unlocked ? '✓ ' : '○ ') + row.label + (row.rewardClaimed ? ' · ★' : ''); body.append(p);
    }
    for (const entry of collection.entries.slice(-9).reverse()) {
      const details = W.document.createElement('details'); const summary = W.document.createElement('summary'); summary.textContent = trailTitle(entry.trailId, english) + ' · ' + entry.region + ' · ' + entry.title; details.append(summary);
      for (const row of entry.rows) { const p = W.document.createElement('p'); p.className = 'tp-muted'; p.textContent = (row.section + 1) + '. ' + row.choice +
          (row.siteName ? ' · ' + row.siteName : (row.siteKey ? ' · ' + row.siteKey : '')); details.append(p); }
      body.append(details);
    }
    body.append(button(t('답사 메뉴로 돌아가기', 'Back to fieldwork menu'), renderHome));
  }
  const app = {id:'three-path', e:'🧭', l:t('세 길 답사기','Three paths'), c:'#2563eb',
    render: ui => ui.card(t('세 길 답사기','Three-path fieldwork'), ui.m(t('9구간 현장 선택과 관찰 기록으로 결말을 수집합니다.','Collect endings through nine sections of field choices and observations.'))) +
      ui.btn(t('답사기 열기','Open fieldwork'), () => { ui.close?.(); root.hidden = false; renderHome(); }, 'g') +
      ui.note(t('진행은 휴대폰에 저장되고 닫은 뒤 다시 이어집니다.','Progress is saved on this phone and resumes after closing.'))};
  (W.__game ||= {}).phoneApps ||= [];
  if (!W.__game.phoneApps.some(item => item.id === app.id)) W.__game.phoneApps.push(app);
  W.__threePathFieldwork = {open() { root.hidden = false; renderHome(); }, close, snapshot: () => fieldworkSnapshot(storage)};
  return W.__threePathFieldwork;
}

export function bootThreePathFieldwork(W = window) {
  if (W?.__game?.phoneApps) return installThreePathFieldwork(W);
  return null;
}
