// A checklist is advisory. Its saved labels never supply world positions,
// authorize an action, or grant points. Only the respective game acts advance it.
import { planStore, destination, maxStops } from './plan.js';

function matches(stops, ids) {
  return Array.isArray(stops) && Array.isArray(ids) && stops.length === ids.length &&
    stops.every((stop, i) => stop?.id === ids[i] &&
      typeof stop.name === 'string' && stop.name.length > 0 && stop.name.length <= 100 &&
      typeof stop.suffix === 'string' && /^(?: \d+-\d+)?$/.test(stop.suffix));
}

export function taskFor(run) {
  if (!run || run.index >= run.stops.length) return null;
  const stop = run.stops[run.index];
  const [kind, key] = stop.id.split(':');
  const intent = destination(kind, key);
  if (!intent) return null;
  const following = run.stops[run.index + 1]?.id;
  const arrival = run.stops[run.index + 2]?.id;
  // The trade screen checks both IDs against its own current route before
  // selecting a channel. No price, quantity or stock is taken from the plan.
  if (kind === 'rural' && following?.startsWith('islands:') && arrival?.startsWith('islands:')) {
    intent.channel = 'island';
    intent.ports = [following.slice(8), arrival.slice(8)];
  }
  const previous = run.stops[run.index - 1]?.id;
  if (kind === 'islands' && previous?.startsWith('islands:')) intent.via = previous.slice(8);
  if (kind === 'islands' && following?.startsWith('islands:')) intent.to = following.slice(8);
  return { ...stop, kind, key, intent };
}

export function progressFor(actor, storage) {
  const key = 'seoulworld-rpg.journey.active.v1.' + encodeURIComponent(actor);
  const get = () => storage ?? globalThis.localStorage;
  const plan = planStore(actor, storage);
  const listeners = new Set();
  let value = null, raw;
  function read() {
    try {
      const saved = get().getItem(key);
      if (saved === null) return { raw:saved, value:null };
      if (saved.length > 5000) return null;
      const data = JSON.parse(saved);
      if (data?.version !== 1 || !Array.isArray(data.stops) || !data.stops.length ||
          data.stops.length > maxStops || !Number.isSafeInteger(data.index) ||
          data.index < 0 || data.index > data.stops.length) return null;
      const ids = plan.read();
      if (!ids) return null;
      return { raw:saved, value:matches(data.stops, ids) ? data : null };
    } catch { return null; }
  }
  function notify() {
    for (const listener of listeners) listener(value);
  }
  function reload() {
    const result = read();
    value = result?.value ?? null;
    raw = result?.raw;
    notify();
    return value;
  }
  function write(next) {
    try {
      const db = get();
      if (raw === undefined || db.getItem(key) !== raw ||
          (next && !matches(next.stops, plan.read()))) {
        reload();
        return false;
      }
      const encoded = next ? JSON.stringify(next) : null;
      if (encoded === null) db.removeItem(key);
      else db.setItem(key, encoded);
      raw = encoded;
      value = next;
    } catch { return false; }
    notify();
    return true;
  }
  reload();
  return {
    get current() { return value; },
    // Another tab can start the same itinerary without changing its IDs.
    // Refresh the checklist before permitting any change to those IDs.
    canEdit() {
      if (value) return false;
      try {
        if (raw !== undefined && get().getItem(key) === raw) return true;
      } catch { return false; }
      reload();
      return false;
    },
    reload,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    start(places) {
      if (!Array.isArray(places) || !places.length || places.some(p => !p)) return false;
      const stops = places.map(({ id, name, suffix = '' }) => ({ id, name, suffix }));
      return write({ version:1, index:0, stops });
    },
    stop: () => write(null),
    next(kind, id) {
      return !!value && value.stops[value.index]?.id === kind + ':' + id;
    },
    arrive(kind, id) {
      if (!this.next(kind, id)) return 'ignored';
      if (!write({ ...value, index:value.index + 1 })) return 'failed';
      return value.index === value.stops.length ? 'complete' : 'advanced';
    },
  };
}

const actions = { rural:'화물 접수', islands:'선착장 방문', trails:'구간 완주' };
export function nextBanner(progress, t, open) {
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;align-items:stretch;gap:6px;margin-bottom:8px';
  function control(text, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'min-height:44px;border:0;border-radius:12px;background:var(--field);color:var(--ink);padding:8px 10px;font:inherit;font-size:12px;cursor:pointer;line-height:1.4';
    b.textContent = text;
    b.onclick = onClick;
    bar.append(b);
    return b;
  }
  function draw(run) {
    bar.replaceChildren();
    bar.hidden = !run;
    if (!run) return;
    const task = taskFor(run);
    const plan = () => open('journal', { plan:true });
    const count = run.index + '/' + run.stops.length;
    if (!task) {
      control('✓ ' + t('일정 완료') + '   ' + count + '  ›', plan).style.width = '100%';
      return;
    }
    const button = control(t(actions[task.kind]) + '  ›', () => open(task.kind, task.intent));
    button.style.cssText += ';flex:1;text-align:left;min-width:0';
    const title = document.createElement('strong');
    title.style.cssText = 'display:block;color:#99ecd2;font-size:14px';
    title.textContent = t(task.name) + task.suffix;
    button.append(title);
    control(t('내 일정') + ' ' + count, plan);
  }
  draw(progress.current);
  return { bar, detach:progress.subscribe(draw) };
}
