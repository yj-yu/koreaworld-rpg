// Nine-section fieldwork: choices change the next section, observations and ending.
// The active run is deliberately small JSON so it survives a reload on a phone.
import {sequence} from './itinerary.js';
import {trailAccess, trailFor, trailNext, trailTitle} from './three-trails.js';

export const THREE_PATH_STORAGE_KEY = 'seoulworld.journey.three-path.v1';
export const THREE_PATH_VERSION = 1;
export const SECTION_COUNT = 9;
export const MAX_COMPLETED_ROUTES = 81;

const SECTION_NAMES = [
  ['출발점 고르기', 'Choose a starting point'],
  ['첫 관찰', 'First observation'],
  ['사람의 흔적', 'Signs of people'],
  ['물길의 단서', 'Water clue'],
  ['높이의 변화', 'Change in height'],
  ['머무는 자리', 'A place to stay'],
  ['다음 사람에게', 'For the next visitor'],
  ['돌아볼 표식', 'A marker to revisit'],
  ['마지막 기록', 'Final record'],
];

const CHOICES = [
  [
    ['stream', '물가부터 살핀다', 'Start by reading the water', ['water', 'care']],
    ['market', '사람이 모이는 길을 따른다', 'Follow the street where people gather', ['people', 'life']],
    ['ridge', '높은 곳에서 방향을 잡는다', 'Take a bearing from higher ground', ['height', 'view']],
  ],
  [
    ['close', '작은 변화를 가까이 기록한다', 'Record a small change up close', ['detail', 'care']],
    ['wide', '주변의 흐름을 넓게 본다', 'Read the wider flow around it', ['view', 'route']],
    ['ask', '현장에 남은 목소리를 듣는다', 'Listen for a voice left at the site', ['people', 'memory']],
  ],
  [
    ['stall', '생활의 흔적을 따라간다', 'Follow signs of daily life', ['people', 'life']],
    ['quiet', '조용한 우회로를 택한다', 'Take the quiet detour', ['care', 'detail']],
    ['sign', '표지와 방향을 대조한다', 'Cross-check signs and directions', ['route', 'memory']],
  ],
  [
    ['bank', '물가의 높이와 경계를 잰다', 'Measure the water edge and level', ['water', 'detail']],
    ['bridge', '건너는 지점의 안전을 살핀다', 'Check the crossing point for safety', ['care', 'route']],
    ['dry', '마른 길의 흔적을 비교한다', 'Compare traces on the dry path', ['height', 'memory']],
  ],
  [
    ['slope', '오르막에서 시야가 바뀌는 곳을 찾는다', 'Find where the view changes uphill', ['height', 'view']],
    ['shade', '그늘에서 오래 남는 표식을 찾는다', 'Find a marker that lasts in shade', ['memory', 'care']],
    ['step', '사람이 실제로 밟는 높이를 기록한다', 'Record the height people really walk', ['people', 'detail']],
  ],
  [
    ['bench', '잠시 머물 수 있는 자리를 고른다', 'Choose a place where someone can pause', ['care', 'people']],
    ['gate', '다음 구간으로 열리는 문턱을 찾는다', 'Find the threshold into the next section', ['route', 'height']],
    ['window', '멀리서도 보이는 표식을 고른다', 'Choose a marker visible from afar', ['view', 'memory']],
  ],
  [
    ['guide', '다음 답사자에게 길을 설명한다', 'Explain the route to the next visitor', ['people', 'route']],
    ['repair', '불편한 지점을 먼저 알린다', 'Report the point that needs care', ['care', 'detail']],
    ['story', '오늘의 발견을 이야기로 남긴다', 'Leave today’s discovery as a story', ['memory', 'life']],
  ],
  [
    ['stone', '돌아볼 표식을 남긴다', 'Leave a marker for a return visit', ['memory', 'route']],
    ['sound', '소리로 다시 찾을 단서를 남긴다', 'Leave a sound clue for the return', ['people', 'water']],
    ['shadow', '빛과 그림자의 위치를 기록한다', 'Record where light and shadow fall', ['view', 'height']],
  ],
  [
    ['weave', '세 길의 공통점을 엮는다', 'Weave the three paths together', ['route', 'memory', 'care']],
    ['witness', '사람과 장소의 변화를 증언한다', 'Witness the change in people and place', ['people', 'life', 'memory']],
    ['protect', '다음 계절에도 남을 방법을 고른다', 'Choose what should remain next season', ['water', 'care', 'detail']],
  ],
];

const safeText = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n &&
  !/[\u0000-\u001f<>]/.test(v);
const validKey = v => safeText(v, 600);
const validSite = row => row && validKey(row.key) &&
  safeText(row.ko ?? row.key, 120) && safeText(row.en ?? row.key, 120);
const clone = value => JSON.parse(JSON.stringify(value));

// The route records the section graph explicitly so a reload follows the same branch.
// Older snapshots may omit it; the straight nine-section path is the safe fallback.
const defaultPath = length => Array.from({length}, (_, index) => index);
const currentSection = state => state.path[state.section] ?? state.section;

// Resolve the next visible section from the selected observation. The final
// section's value is never consumed, but keeping it in range makes snapshots
// and legacy recovery deterministic.
function nextSection(section, choice) {
  const order = CHOICES[section]?.findIndex(item => item[0] === choice) ?? 0;
  return (section + 1 + Math.max(0, order)) % SECTION_COUNT;
}

export function sectionTitle(index, en = false) {
  return SECTION_NAMES[index]?.[en ? 1 : 0] ?? '';
}

export function choiceTitle(section, id, en = false) {
  const row = CHOICES[section]?.find(item => item[0] === id);
  return row?.[en ? 2 : 1] ?? id;
}

export function choicesFor(state, en = false) {
  if (!state || !Number.isInteger(state.section) || state.section < 0 || state.section >= SECTION_COUNT) return [];
  const sourceIndex = currentSection(state);
  const trail = trailFor(state.trailId);
  const source = CHOICES[sourceIndex];
  const seen = new Set(state.observations.flatMap(row => row.tags));
  const random = sequence(state.seed + '/section/' + state.section + '/' + sourceIndex);
  const sites = state.siteKeys.length ? state.siteKeys : [null];
  const usedSites = new Set(state.observations.map(row => row.siteKey).filter(Boolean));
  const siteRecord = key => state.sites?.find(row => row.key === key) ?? null;
  const unusedSites = sites.filter(site => site && !usedSites.has(site));
  const sitePool = unusedSites.length ? unusedSites : sites;
  const options = source.map(([id, ko, english, tags], order) => {
    const access = trailAccess(state.trailId, state, id);
    return {id, label: en ? english : ko, detail: en ? english : ko,
      tags: tags.filter(tag => tag !== 'life' || sourceIndex === 2 || seen.has('life')),
      order, next: trail.id === 'generic' ? nextSection(sourceIndex, id) : trailNext(state.trailId, sourceIndex, id),
      section: sourceIndex, available: access.ok, blockedReason: access.reason};
  });
  // A prior observation changes ordering and therefore the next field decision.
  options.sort((a, b) => (Number(seen.has(b.tags[0])) - Number(seen.has(a.tags[0])) ||
    random() - .5 || a.order - b.order));
  return options.map((option, order) => ({...option,
    // Each visible choice points at a different local record when the
    // region has enough records; a one-record region remains valid.
    siteKey: sitePool[(state.section * 3 + order) % sitePool.length],
    siteName: siteRecord(sitePool[(state.section * 3 + order) % sitePool.length])?.[en ? 'en' : 'ko'] ?? '',
  }));
}

function makeEnding(observations) {
  const counts = new Map();
  for (const row of observations) for (const tag of row.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const score = tag => counts.get(tag) ?? 0;
  if (score('care') >= 5 && score('memory') >= 4) return 'keeper';
  if (score('people') >= 5 && score('life') >= 2) return 'neighbour';
  if (score('water') >= 4 && score('height') >= 3) return 'watershed';
  return 'weaver';
}

export const endings = {
  keeper: ['지키는 사람의 결말', 'The keeper ending', '현장의 작은 변화를 다음 계절까지 지키는 기록'],
  neighbour: ['이웃에게 건네는 결말', 'The neighbour ending', '사람의 생활과 장소의 기억을 다음 답사자에게 건네는 기록'],
  watershed: ['물길을 잇는 결말', 'The watershed ending', '높이와 물의 경계를 이어 다시 찾을 수 있는 기록'],
  weaver: ['세 길을 잇는 결말', 'The weaver ending', '서로 다른 관찰을 하나의 답사 지도로 엮은 기록'],
};

function normalize(value) {
  if (!value || value.version !== THREE_PATH_VERSION || !safeText(value.region, 40) ||
      !safeText(value.seed, 120) || typeof value.en !== 'boolean' ||
      (value.trailId !== undefined && (!safeText(value.trailId, 40) || !trailFor(value.trailId))) ||
      !Number.isInteger(value.section) || value.section < 0 || value.section > SECTION_COUNT ||
      !Array.isArray(value.siteKeys) || value.siteKeys.length > 9 ||
      !value.siteKeys.every(validKey) || !Array.isArray(value.observations) ||
      value.observations.length !== value.section) return null;
  const path = Array.isArray(value.path) ? value.path : defaultPath(value.section + 1);
  const sites = Array.isArray(value.sites) ? value.sites.filter(validSite).slice(0, 9) : [];
  if (path.length !== value.section + 1 || !path.every(i => Number.isInteger(i) && i >= 0 && i < SECTION_COUNT)) return null;
  const observations = [];
  for (const row of value.observations) {
    if (!Number.isInteger(row.section) || row.section !== observations.length ||
        (row.sectionId !== undefined && (!Number.isInteger(row.sectionId) || row.sectionId < 0 || row.sectionId >= SECTION_COUNT)) ||
        !safeText(row.choice, 30) || (row.siteKey !== '' && !validKey(row.siteKey)) ||
        (row.siteName !== undefined && row.siteName !== '' && !safeText(row.siteName, 120)) || !Array.isArray(row.tags) || row.tags.length < 1 || row.tags.length > 3 ||
        !row.tags.every(tag => safeText(tag, 20))) return null;
    observations.push({section: row.section, sectionId: row.sectionId ?? path[row.section], choice: row.choice,
      siteKey: row.siteKey, ...(row.siteName !== undefined ? {siteName: row.siteName} : {}), tags: row.tags.slice()});
  }
  const result = {version: THREE_PATH_VERSION, region: value.region, seed: value.seed, en: value.en,
    trailId: value.trailId ?? 'generic',
    section: value.section, path: path.slice(), siteKeys: value.siteKeys.slice(), sites, observations};
  if (value.ending !== undefined && (value.section !== SECTION_COUNT || !Object.hasOwn(endings, value.ending))) return null;
  if (value.ending) result.ending = value.ending;
  return result;
}

export function createThreePath(meta, saved = null) {
  const {region, seed, en = false, trailId = 'generic', siteKeys = [], sites = []} = meta;
  const initial = saved ? normalize(saved) : normalize({
    version: THREE_PATH_VERSION, region, seed, en, trailId, section: 0,
    path: [0], siteKeys: siteKeys.filter(validKey).slice(0, 9),
    sites: sites.filter(validSite).slice(0, 9), observations: [],
  });
  if (!initial || initial.region !== region || initial.en !== en || initial.trailId !== trailId) throw Error('Invalid three-path state');
  const state = clone(initial);
  const api = {
    get state() { return clone(state); },
    get complete() { return state.section === SECTION_COUNT; },
    get ending() { return state.ending ?? null; },
    choices() { return choicesFor(state, en); },
    observe(id, siteKey = null) {
      if (state.section >= SECTION_COUNT) return false;
      const option = api.choices().find(item => item.id === id);
      if (!option || !option.available || (siteKey !== null && siteKey !== option.siteKey)) return false;
      state.observations.push({section: state.section, sectionId: currentSection(state), choice: option.id,
        siteKey: option.siteKey ?? '', siteName: option.siteName ?? '', tags: option.tags.slice()});
      state.path.push(option.next);
      state.section++;
      if (state.section === SECTION_COUNT) state.ending = makeEnding(state.observations);
      return clone(state.observations.at(-1));
    },
  };
  return api;
}

function blank() { return {version: THREE_PATH_VERSION, active: null, completed: [], rewards: []}; }

function validCompleted(row) {
  return row && safeText(row.region, 40) && safeText(row.trailId ?? 'generic', 40) && Object.hasOwn(endings, row.ending) &&
    Number.isInteger(row.sections) && row.sections === SECTION_COUNT && safeText(row.signature, 2048) &&
    (!row.siteKeys || (Array.isArray(row.siteKeys) && row.siteKeys.length <= SECTION_COUNT && row.siteKeys.every(validKey))) &&
    (!row.sites || (Array.isArray(row.sites) && row.sites.length <= SECTION_COUNT && row.sites.every(validSite))) &&
    (!row.observations || (Array.isArray(row.observations) && row.observations.length === SECTION_COUNT &&
      row.observations.every((item, i) => item && item.section === i &&
        (item.sectionId === undefined || (Number.isInteger(item.sectionId) && item.sectionId >= 0 && item.sectionId < SECTION_COUNT)) &&
        safeText(item.choice, 30) &&
        (item.siteKey === '' || validKey(item.siteKey)) &&
         (item.siteName === undefined || item.siteName === '' || safeText(item.siteName, 120)) && Array.isArray(item.tags) && item.tags.length >= 1 &&
        item.tags.length <= 3 && item.tags.every(tag => safeText(tag, 20)))));
}

export function reviewEntry(entry, en = false) {
  if (!validCompleted(entry)) return null;
  const observations = entry.observations ?? [];
  return {
    region: entry.region, trailId: entry.trailId ?? 'generic', trail: trailTitle(entry.trailId ?? 'generic', en), ending: entry.ending, title: endings[entry.ending][en ? 1 : 0],
    description: endings[entry.ending][2], signature: entry.signature,
    rows: observations.map(row => ({section: row.section, sectionId: row.sectionId ?? row.section,
      title: sectionTitle(row.sectionId ?? row.section, en),
      choiceId: row.choice, choice: choiceTitle(row.sectionId ?? row.section, row.choice, en),
       siteKey: row.siteKey, siteName: row.siteName ?? row.siteKey, tags: row.tags.slice()})),
  };
}

export function endingStats(log) {
  const counts = Object.fromEntries(Object.keys(endings).map(id => [id, 0]));
  for (const row of log?.completed ?? []) if (Object.hasOwn(counts, row.ending)) counts[row.ending]++;
  return counts;
}

// A route is the observations at their chosen local records, not only the
// visible labels. Two visits with the same decisions at different sites are
// separate field notes and must remain replayable in the collection.
export function routeSignature(observations) {
  if (!Array.isArray(observations)) return '';
  return observations.map(row => [row.section, row.sectionId ?? row.section, row.choice,
    row.siteKey ?? '', (row.tags ?? []).join(',')].join('@')).join('.');
}

export function readThreePath(storage) {
  if (!storage) return blank();
  try {
    const raw = storage.getItem(THREE_PATH_STORAGE_KEY);
    if (!raw || raw.length > 1024 * 1024) return blank();
    const value = JSON.parse(raw);
    if (value?.version !== THREE_PATH_VERSION || !Array.isArray(value.completed) ||
        !Array.isArray(value.rewards)) return blank();
    const active = value.active ? normalize(value.active) : null;
    const completed = value.completed.filter(validCompleted).map(row => ({
      region: row.region, trailId: row.trailId ?? 'generic', ending: row.ending, sections: SECTION_COUNT, signature: row.signature,
      ...(row.siteKeys ? {siteKeys: row.siteKeys.slice()} : {}),
      ...(row.sites ? {sites: row.sites.map(item => ({...item}))} : {}),
      ...(row.observations ? {observations: row.observations.map(item => ({...item, tags:item.tags.slice()}))} : {}),
    })).slice(-MAX_COMPLETED_ROUTES);
    return {version: THREE_PATH_VERSION, active, completed, rewards: [...new Set(value.rewards.filter(v => safeText(v, 120)))].slice(0, Object.keys(endings).length)};
  } catch { return blank(); }
}

function write(storage, value) {
  if (!storage) return false;
  try { storage.setItem(THREE_PATH_STORAGE_KEY, JSON.stringify(value)); return true; } catch { return false; }
}

export function threePathJournal(storage) {
  let data = readThreePath(storage);
  let savePending = false;
  const persist = () => {
    const ok = write(storage, data);
    savePending = !ok;
    return ok;
  };
  return {
    get active() { return clone(data.active); },
    get savePending() { return savePending; },
    retrySave() { return persist(); },
    get completed() { return clone(data.completed); },
    get rewards() { return data.rewards.slice(); },
    begin(meta) {
      const state = createThreePath(meta).state;
      data.active = state;
      persist();
      return clone(state);
    },
    save(state) {
      const checked = normalize(state);
      if (!checked || checked.section === SECTION_COUNT) return false;
      data.active = checked;
      return persist();
    },
    finish(state) {
      const checked = normalize(state);
      if (!checked || checked.section !== SECTION_COUNT) return {ok: false, rewards: []};
      const entry = {region: checked.region, trailId: checked.trailId, ending: checked.ending, sections: SECTION_COUNT,
        signature: routeSignature(checked.observations), siteKeys: checked.siteKeys.slice(),
        ...(checked.sites?.length ? {sites: checked.sites.map(item => ({...item}))} : {}),
        observations: checked.observations.map(row => ({...row, tags: row.tags.slice()}))};
      const identity = entry.region + '/' + entry.trailId + '/' + entry.signature;
      const duplicate = data.completed.some(row => (row.region ?? '') === entry.region &&
        (row.trailId ?? 'generic') === entry.trailId && row.signature === entry.signature);
      if (!duplicate) {
        data.completed.push(entry);
        if (data.completed.length > MAX_COMPLETED_ROUTES) data.completed.splice(0, data.completed.length - MAX_COMPLETED_ROUTES);
      }
      const reward = 'three-path/ending/' + checked.ending;
      const rewards = data.rewards.includes(reward) ? [] : (data.rewards.push(reward), [reward]);
      data.active = null;
      const persisted = persist();
      return {ok: true, rewards, duplicate, entry: clone(entry), saveFailed: !persisted};
    },
    discard() { data.active = null; persist(); },
    discardUnsaved() { data = readThreePath(storage); savePending = false; },
  };
}

export function rewardSummary(log, en = false) {
  const endingsSeen = new Set(log.completed.map(row => row.ending));
  return Object.keys(endings).map(id => ({
    id, label: endings[id][en ? 1 : 0], unlocked: endingsSeen.has(id),
    rewardClaimed: log.rewards.includes('three-path/ending/' + id),
  }));
}
