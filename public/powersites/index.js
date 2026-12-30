// Power stations outside Seoul for the drawing of public/industry, which fetches this file when a player comes near the first one.
//   attach() reads what a station is from its data file, step() says how its units run now: load, pace of the coal machines, plume, tide.
//   Where they stand: places.js. What runs: units.js. How they look: kinds.js and the files it reads.
import { loadPlants } from '../energy/plants.js';
import { between, level, tidePorts } from '../nature/tides.js';
import { ebbOf } from '../waterworks/tide.js';
import { windMs } from '../nature/wind-farms.js';
import { hash } from '../nature/kit.js';
import { install } from './kinds.js';
import { shares, loads } from './units.js';
const { max, min, round } = Math;
const SIHWA = [37.3125, 126.614],
  HEAD = 5.82; // m, rated head of the turbines (kwater.or.kr sihwanet)
/** Work of the turbines, 0 to 1: they run on the rising tide only, once the sea stands a metre over the lake (ESTIMATED: the lake half a metre under mean sea level) */
export const floodOf = sea => max(0, min(1, (sea + 0.5 - 1) / (HEAD - 1)));
/** Everything the load of the grid hangs on, from the clock and the weather of the game */
export function moment(g, ms, off, { rise, set }) {
  const d = new Date(ms + 324e5),
    W = g?.weather;
  return { h: g?.clockH?.() ?? d.getUTCHours(), dow: d.getUTCDay(), day: Math.floor((ms + 324e5) / 864e5), month: d.getUTCMonth() + 1, tempC: W?.liveData?.tempC ?? 12, off, rise, set, mode: W?.mode, wind: windMs(W), ms };
}
export async function open(env) {
  install();
  const [doc, ports] = await Promise.all([loadPlants(), tidePorts(env.json)]),
    tide = ports && between(ports, ...SIHWA);
  let minute = -1,
    now = null;
  /** What the grid asks for, worked out once a minute of the game */
  function grid(q) {
    const key = round(q.h * 60) * 1e4 + round(q.tempC * 10) + q.mode + round(q.wind);
    if (key !== minute) {
      minute = key;
      now = shares(doc, q);
    }
    return now;
  }
  return {
    shift: shiftAccess(doc),
    attach(site, data) {
      site.name = data.name;
      site.station = data.station;
      site.seed = Math.floor(hash(data.station.units, [...site.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7)) * 1e6);
      return site;
    },
    /** state: stateOf() of public/industry/rules.js, g the game, off a public holiday, sun { rise, set } */
    step(site, state, g, ms, off, sun) {
      const s = site.station,
        q = moment(g, ms, off, sun),
        run = { ...state, tempC: q.tempC, load: [], pace: 0 };
      if (s.fuel === 'Tide') {
        const sea = tide ? level(tide, q.ms) : 0;
        run.flood = floodOf(sea);
        run.ebb = ebbOf(sea);
      } else if (s.fuel !== 'Nuclear') {
        site.shiftMoment = q;
        run.load = loads(s, site.seed, grid(q), q);
        run.pace = run.load.reduce((a, b) => a + b, 0) / s.units;
      }
      run.key = [round(run.plume * 10), round((run.flood || 0) * 10), round((run.ebb || 0) * 10), ...run.load.map(v => round(v * 10))].join();
      return run;
    },
  };
}

// Called by the existing industry location update. No independent timer.
function shiftAccess(doc) {
  const book = new Map();
  let current, trigger, close, day;
  function leave() {
    current = null;
    day = undefined;
    trigger?.remove();
    trigger = null;
    close?.();
    close = null;
  }
  function visit(site) {
    if ((current === site && day === site?.shiftMoment?.day) || !globalThis.document?.body) return;
    leave();
    if (!site) return;
    current = site;
    day = site.shiftMoment.day;
    const b = document.createElement('button');
    trigger = b;
    b.type = 'button';
    b.textContent = '발전소 모의 교대';
    b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 84px);transform:translateX(-50%);z-index:35;min-height:44px;border:1px solid #82cfbd;background:#123c48;color:white;padding:8px 14px;border-radius:12px';
    document.body.appendChild(b);
    b.onclick = async () => {
      if (b.disabled || trigger !== b) return;
      b.disabled = true;
      b.textContent = '교대 준비 중';
      try {
        const { showShift } = await import('./shift/panel.js');
        if (trigger !== b || !b.isConnected) return;
        close?.();
        const panel = showShift(site, doc, site.shiftMoment, book, b, () => { close = null; });
        close = panel;
        b.textContent = '발전소 모의 교대';
      } catch {
        b.textContent = '교대 다시 열기';
      } finally {
        b.disabled = false;
      }
    };
  }
  return { visit, leave };
}
