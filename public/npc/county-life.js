// Shared local-world journal, not the possessed citizen's wallet or needs.
// The rural-life button arms observation; only confirmed street events
// can advance it. Legacy v1 tallies are retained but never turn into stamps.
import { listenCountyLife } from './county-life-events.js';
import { createCountyLog, VERSION, MAX_SAVE_BYTES } from './county-life-log.js';

const KEY = 'koreaworld.county-life.v1';
const idleLabel = '시군 생활 시작';
const activeLabel = '시군 생활 기록 중지';
const tr = text => globalThis.__i18n?.tr?.(text) ?? text;
const place = text => globalThis.__i18n?.place?.(text) ?? text;

function read(storage) {
  const raw = storage.getItem(KEY);
  if (raw == null) return {raw, log: createCountyLog()};
  if (typeof raw !== 'string' || raw.length > MAX_SAVE_BYTES) throw new Error('county-life size');
  const saved = JSON.parse(raw);
  if (saved?.version === 1) {
    // The old in-game button could advance without an NPC. Keep its whole
    // receipt for compatibility but do not manufacture observed days.
    return {raw, log: createCountyLog({version: VERSION, legacy: saved, districts: []})};
  }
  if (saved?.version !== VERSION) throw new Error('county-life version');
  return {raw, log: createCountyLog(saved)};
}

function nextLine(stage) {
  switch (stage) {
    case 1: return '다른 날 다른 두 이웃의 대화를 들어 보세요.';
    case 2: return '다른 날 두 이웃이 함께 먹는 모습을 끝까지 지켜보세요.';
    case 3: return '다른 날 다른 두 이웃이 함께 먹는 모습을 지켜보세요.';
    case 4: return '다른 날 두 이웃이 함께 걷는 모습을 지켜보세요.';
    case 5: return '다른 날 다른 두 이웃이 함께 걷는 모습을 지켜보세요.';
    case 6: return '다른 날 이곳에 돌아와 이웃의 대화를 들어 보세요.';
    default: return '';
  }
}

export function createCountyLife({ toast, onLabel, storage } = {}) {
  const store = () => storage ?? globalThis.localStorage;
  let log = createCountyLog(), raw, detach = null, shown, ended = false;
  const title = () => detach ? activeLabel : idleLabel;
  const refresh = () => {
    const text = title();
    if (text !== shown) { shown = text; onLabel?.(text); }
  };
  const say = text => toast?.(tr(text));
  const pause = () => {
    detach?.();
    detach = null;
    refresh();
  };

  function restore() {
    pause();
    try {
      ({raw, log} = read(store()));
      return raw != null;
    } catch {
      // A corrupted or future record is not overwritten by a new session.
      raw = undefined;
      return false;
    }
  }

  function fail() {
    pause();
    say('시군 생활 기록을 저장할 수 없어요. 다른 창을 닫고 다시 시작해 주세요.');
  }

  function record(region, day, a, b, event) {
    if (!detach || ended) return;
    const change = log.plan(region, day, a, b, event);
    if (!change) return;
    try {
      if (raw === undefined || store().getItem(KEY) !== raw) return fail();
      const next = JSON.stringify(log.snapshot(change));
      if (next.length > MAX_SAVE_BYTES) return fail();
      store().setItem(KEY, next);
      raw = next;
      log.apply(change);
    } catch { return fail(); }
    const stage = change.next.stage;
    const progress = tr('시군 생활 기록 {0}/7').replace('{0}', String(stage));
    const message = stage === 7
      ? tr('재방문 생활 도장을 받았어요. 완성한 시군: {0}곳').replace('{0}', String(log.completed()))
      : tr(nextLine(stage));
    // Region names are translated separately from the template, using the
    // same place translator as the rest of NPC life.
    toast?.(place(change.name) + ': ' + progress + '. ' + message);
  }

  function start() {
    if (ended) return false;
    if (detach) return true;
    restore();
    if (raw === undefined) { fail(); return false; }
    detach = listenCountyLife(record, pause);
    refresh();
    say('동네 생활 도장을 받은 시군에서 이웃의 실제 대화, 식사와 산책을 여러 날 기록해 보세요.');
    return true;
  }

  refresh();
  return {
    start, restore, stop: pause, label: title,
    current: () => detach ? {completed: log.completed()} : null,
    stage: id => log.stage(id),
    // No pending writes, timers, NPC references or navigation survive exit.
    end() { ended = true; pause(); }
  };
}
