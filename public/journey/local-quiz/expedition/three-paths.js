import {provinces} from '../load.js';

export const THREE_PATHS_KEY = 'seoulworld.journey.threePaths.v1';
export const STAGE_COUNT = 9;
export const regionStorageKey = region => THREE_PATHS_KEY + '.' + region;

const PATHS = {
  water: ['물길', 'Waterway'],
  ridge: ['산길', 'Ridgeline'],
  market: ['장터길', 'Market road'],
};

const STAGES = [
  ['출발 표식', 'Starting marker'],
  ['첫 관찰', 'First observation'],
  ['지역의 물', 'Local water'],
  ['경사와 그늘', 'Slope and shade'],
  ['사람의 흐름', 'People flow'],
  ['기록의 빈칸', 'Missing record'],
  ['다음 구간의 단서', 'Clue for the next leg'],
  ['돌아갈 이유', 'Reason to return'],
  ['마지막 현장', 'Final field site'],
];

const CHOICES = {
  water: [
    [['물길을 따라 걷는다', 'Follow the water'], ['수위를 기록한다', 'Record the water level'], ['다리 아래를 살핀다', 'Inspect under the bridge']],
    [['흐름의 속도를 잰다', 'Measure the current'], ['젖은 돌을 관찰한다', 'Observe wet stones'], ['둑의 흔적을 찾는다', 'Look for embankment traces']],
    [['샘의 냄새를 적는다', 'Note the spring smell'], ['빗물받이를 확인한다', 'Check the rain catch'], ['논으로 난 물길을 찾는다', 'Trace the field channel']],
    [['그늘진 둑을 고른다', 'Choose the shaded bank'], ['낮은 돌계단을 고른다', 'Choose the low steps'], ['능선을 돌아간다', 'Go around the ridge']],
    [['어부에게 묻는다', 'Ask a fisher'], ['시장 상인에게 묻는다', 'Ask a market seller'], ['아이들의 놀이를 기록한다', 'Record children playing']],
    [['끊긴 물길을 표시한다', 'Mark a broken channel'], ['빈 수문을 그린다', 'Sketch the empty sluice'], ['소리를 글로 옮긴다', 'Transcribe the sound']],
    [['상류로 되돌아간다', 'Return upstream'], ['마을 쪽으로 건넌다', 'Cross toward the village'], ['해질녘 물빛을 기다린다', 'Wait for evening light']],
    [['다음 비 뒤에 온다', 'Return after the next rain'], ['장날에 다시 온다', 'Return on market day'], ['새벽에 다시 온다', 'Return at dawn']],
    [['물의 이름을 남긴다', 'Name the water'], ['사람의 이야기를 남긴다', 'Keep the people’s story'], ['빈칸을 남긴다', 'Leave a blank']],
  ],
  ridge: [
    [['능선 표식을 따라간다', 'Follow the ridge marker'], ['고도 차를 기록한다', 'Record the elevation change'], ['바람 부는 곳을 찾는다', 'Find the windy place']],
    [['나무 그늘을 살핀다', 'Inspect the tree shade'], ['돌의 방향을 맞춘다', 'Align the stones'], ['마을이 보이는 곳을 찾는다', 'Find a view of the village']],
    [['빗물이 모이는 홈을 찾는다', 'Find a rain groove'], ['마른 샘을 기록한다', 'Record the dry spring'], ['바위 틈의 이끼를 본다', 'Observe moss in the rock']],
    [['짧은 오르막을 택한다', 'Take the short climb'], ['우회하는 숲길을 택한다', 'Take the forest detour'], ['바람길을 택한다', 'Take the wind path']],
    [['농부에게 묻는다', 'Ask a farmer'], ['등산객에게 묻는다', 'Ask a hiker'], ['돌담을 세어 본다', 'Count the stone walls']],
    [['사라진 표식을 그린다', 'Sketch the missing marker'], ['발자국의 방향을 적는다', 'Note the footprints’ direction'], ['침묵의 구간을 표시한다', 'Mark the quiet stretch']],
    [['봉우리 쪽으로 간다', 'Head for the peak'], ['골짜기로 내려간다', 'Descend into the valley'], ['전망을 기다린다', 'Wait for the view']],
    [['안개 걷힌 날에 온다', 'Return after the fog clears'], ['숲이 젖은 날에 온다', 'Return when the forest is wet'], ['새가 많은 날에 온다', 'Return on a bird-filled day']],
    [['높이를 남긴다', 'Leave the elevation'], ['사람의 이야기를 남긴다', 'Keep the people’s story'], ['빈칸을 남긴다', 'Leave a blank']],
  ],
  market: [
    [['장터 입구를 기록한다', 'Record the market entrance'], ['골목의 냄새를 적는다', 'Note the alley smells'], ['버스 도착을 기다린다', 'Wait for the bus']],
    [['가격표를 비교한다', 'Compare price signs'], ['천막의 방향을 본다', 'Observe tent directions'], ['빈 가판을 살핀다', 'Inspect an empty stall']],
    [['우물의 위치를 찾는다', 'Find the well'], ['빗물통을 확인한다', 'Check the rain barrel'], ['배수로를 따라간다', 'Follow the drain']],
    [['그늘진 골목을 고른다', 'Choose the shaded alley'], ['사람 많은 길을 고른다', 'Choose the busy lane'], ['뒷길을 고른다', 'Choose the back lane']],
    [['상인에게 묻는다', 'Ask a seller'], ['승객에게 묻는다', 'Ask a passenger'], ['가게 문패를 기록한다', 'Record shop signs']],
    [['닫힌 가게를 표시한다', 'Mark a closed shop'], ['사라진 노점을 그린다', 'Sketch a missing stall'], ['들리는 말을 적는다', 'Note the overheard words']],
    [['역 쪽으로 간다', 'Head toward the station'], ['강 쪽으로 간다', 'Head toward the river'], ['마을회관 쪽으로 간다', 'Head toward the hall']],
    [['다음 장날에 온다', 'Return on the next market day'], ['첫차 시간에 온다', 'Return for the first bus'], ['비 오는 날에 온다', 'Return on a rainy day']],
    [['장터의 이름을 남긴다', 'Name the market'], ['사람의 이야기를 남긴다', 'Keep the people’s story'], ['빈칸을 남긴다', 'Leave a blank']],
  ],
};

const OBS = [
  ['water', '물의 단서', 'water clue'],
  ['ridge', '높이의 단서', 'elevation clue'],
  ['people', '사람의 단서', 'people clue'],
  ['gap', '빈칸의 단서', 'missing clue'],
];

const clean = value => typeof value === 'string' && value.length > 0 && value.length < 100;
const empty = region => ({version: 1, region, path: null, stage: 0, observations: [], history: [], endings: [], rewards: [], runs: 0});

export function decodeThreePaths(raw, region) {
  if (!raw) return empty(region);
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (value?.version !== 1 || value.region !== region || !Number.isInteger(value.stage)
      || value.stage < 0 || value.stage > STAGE_COUNT || !Array.isArray(value.observations)
      || !Array.isArray(value.history) || !Array.isArray(value.endings) || !Array.isArray(value.rewards)
      || !Number.isInteger(value.runs) || value.runs < 0) return empty(region);
    if (value.path !== null && !Object.hasOwn(PATHS, value.path)) return empty(region);
    if (value.history.length !== value.stage || value.history.some(item =>
      !Number.isInteger(item.stage) || item.stage < 0 || item.stage >= STAGE_COUNT || !clean(item.choice)
      || !clean(item.observation))) return empty(region);
    return {
      version: 1, region, path: value.path, stage: value.stage,
      observations: [...new Set(value.observations.filter(v => OBS.some(([id]) => id === v)))],
      history: value.history.slice(), endings: [...new Set(value.endings.filter(clean))],
      rewards: [...new Set(value.rewards.filter(clean))], runs: value.runs,
    };
  } catch { return empty(region); }
}

function persist(storage, state) {
  try { storage?.setItem(regionStorageKey(state.region), JSON.stringify(state)); } catch { /* play remains in memory */ }
}

export function choiceSet(path, stage, observations = []) {
  const options = CHOICES[path]?.[stage];
  if (!options) return [];
  const tags = new Set(observations);
  return options.map(([ko, en], index) => {
    const context = stage >= 3 && (tags.has('people') || tags.has('water') || tags.has('ridge'));
    const suffix = context && index === 0 && tags.has('water') ? [' · 물길 단서 따라', ' · follow the water clue']
      : context && index === 1 && tags.has('ridge') ? [' · 높은 곳에서 다시 본다', ' · revisit from higher ground']
      : context && index === 2 && tags.has('people') ? [' · 사람에게 확인한다', ' · confirm with people'] : ['', ''];
    return {
      id: path + '-' + stage + '-' + index,
      ko: ko + suffix[0], en: en + suffix[1],
      observation: index === 0 ? path : index === 1 ? (stage % 2 ? 'people' : 'gap') : (tags.has('water') ? 'water' : 'ridge'),
    };
  });
}

export function endingFor(path, observations) {
  const tags = new Set(observations);
  const suffix = tags.has('people') ? 'people' : tags.has(path) ? path : 'blank';
  return path + '-' + suffix;
}

export function advanceThreePaths(state, path, stage, choice) {
  if (!state || state.stage !== stage || stage >= STAGE_COUNT || !Object.hasOwn(PATHS, path)
      || !choice?.observation) return null;
  const next = {...state, path, stage: stage + 1,
    observations: [...new Set([...state.observations, choice.observation])],
    history: [...state.history, {stage, choice: choice.ko, observation: choice.observation}]};
  if (next.stage === STAGE_COUNT) {
    const ending = endingFor(path, next.observations);
    const reward = 'three-paths/' + ending;
    next.endings = [...new Set([...next.endings, ending])];
    next.rewards = [...new Set([...next.rewards, reward])];
  }
  return next;
}

function label(pair, en) { return pair[en ? 1 : 0]; }

export function openThreePaths({ui, region, regionTitle, back, storage = null}) {
  const store = storage ?? (() => { try { return globalThis.localStorage; } catch { return null; } })();
  const {button, note, body, el, en, reset, valid, signal} = ui;
  let state = decodeThreePaths(store?.getItem(regionStorageKey(region)), region);
  let token = 0;
  const t = (ko, english) => en ? english : ko;
  const title = t('세 길 답사기', 'Three-path field route');
  const name = regionTitle || provinces.find(p => p.id === region)?.[en ? 'en' : 'ko'] || region;
  const draw = (heading, render) => {
    const current = ++token;
    reset();
    const h = el('h2', heading, 'margin:12px 0;font-size:20px;line-height:1.4');
    h.tabIndex = -1; h.focus({preventScroll:true});
    const active = () => valid(current) && !signal?.aborted;
    const act = (text, fn, primary = false, parent = body) => button(text, () => { if (active()) fn(); }, parent, primary);
    render({act, active});
  };
  const save = () => persist(store, state);
  const home = () => back();

  function collection({act}) {
    note(t('수집한 결말은 이 기기에 저장되며, 같은 결말의 보상은 한 번만 기록돼요.',
      'Endings are stored on this device; each ending reward is recorded once.'));
    if (!state.endings.length) note(t('아직 결말이 없습니다. 세 길 중 하나를 끝까지 답사하세요.',
      'No ending yet. Complete one of the three paths.'));
    for (const ending of state.endings) {
      note('✓ ' + ending + ' / ' + t('보상 1회', 'reward once'));
    }
    act(t('‹ 세 길 답사기', '‹ Three-path route'), start);
  }

  function review({act}) {
    note(t('지난 답사의 관찰 기록', 'Observation log from the last route'));
    if (!state.history.length) note(t('아직 기록이 없습니다.', 'No observations yet.'));
    for (const item of state.history) {
      note((item.stage + 1) + '. ' + item.choice + ' / ' + item.observation);
    }
    act(t('‹ 세 길 답사기', '‹ Three-path route'), start);
  }

  function finish({act}) {
    const ending = endingFor(state.path, state.observations);
    note(t('결말', 'Ending') + ': ' + ending);
    note(t('이 답사의 관찰이 결말을 결정했습니다.', 'Your observations determined the ending.'));
    note(t('경로', 'Path') + ': ' + label(PATHS[state.path], en));
    act(t('돌아보기', 'Review notes'), () => draw(t('돌아보기', 'Review'), review));
    act(t('다른 선택으로 재답사', 'Replay with different choices'), () => {
      state = {...empty(region), endings: state.endings, rewards: state.rewards, runs: state.runs + 1};
      save(); draw(title, start);
    }, true);
    act(t('결말 수집', 'Ending collection'), () => draw(t('결말 수집', 'Ending collection'), collection));
    act(t('‹ 지역 수첩', '‹ Regional notebook'), home);
  }

  function stage({act}) {
    const stage = state.stage;
    const pathName = label(PATHS[state.path], en);
    note((stage + 1) + ' / ' + STAGE_COUNT + ' · ' + pathName);
    note(t('현장에서 하나를 고르면 관찰 기록이 다음 구간과 결말에 반영됩니다.',
      'Choose one field action; its observation changes later legs and the ending.'));
    for (const choice of choiceSet(state.path, stage, state.observations)) {
      act(label([choice.ko, choice.en], en), () => {
        const next = advanceThreePaths(state, state.path, stage, choice);
        if (!next) return;
        state = next; save();
        draw(state.stage === STAGE_COUNT ? t('답사 결말', 'Route ending') : label(STAGES[state.stage], en),
          state.stage === STAGE_COUNT ? finish : stage);
      });
    }
    act(t('돌아보기', 'Review notes'), () => draw(t('돌아보기', 'Review'), review));
  }

  function start({act}) {
    note(t(name + '에서 세 길 중 하나를 골라 9구간을 답사하세요.',
      'Choose one of three paths in ' + name + ' and complete nine field legs.'));
    note(t('지역별 선택, 관찰 기록, 재답사, 결말 수집이 이 지역 기록으로 이어집니다.',
      'Regional choices, observation notes, replay and ending collection are kept for this region.'));
    if (state.path && state.stage < STAGE_COUNT) {
      act(t('이어서 답사', 'Resume route'), () => draw(label(STAGES[state.stage], en), stage), true);
    } else {
      for (const [id, pair] of Object.entries(PATHS)) {
        act(label(pair, en), () => {
          state = {...empty(region), path: id, endings: state.endings, rewards: state.rewards, runs: state.runs};
          save(); draw(label(STAGES[0], en), stage);
        }, !state.endings.length && id === 'water');
      }
    }
    if (state.history.length) act(t('돌아보기', 'Review notes'), () => draw(t('돌아보기', 'Review'), review));
    act(t('결말 수집', 'Ending collection'), () => draw(t('결말 수집', 'Ending collection'), collection));
    act(t('‹ 지역 수첩', '‹ Regional notebook'), home);
  }

  signal?.addEventListener('abort', () => { token++; }, {once:true});
  draw(title, start);
}
