// What a visitor can do at the sights outside Seoul. city-discovery.js loads this near one of SITES and calls step() twice a second.
// One word on arrival, then the F prompt opens the list; the stands stand in the world. Nothing stays on the screen.
import { createKit, byHand, L } from './kit.js';
import { HANBOK } from './core.js';
import { visitLookup } from './nearby.js';
import { walkAt } from './heritage-walks.js';
import { createSurf } from './surf.js';
import { createSunrise } from './sunrise.js';
import { createHanbok, localHanbok } from './hanbok.js';
import { createArchery } from './archery.js';
import { visitor } from '../../lib/visitor.js';
import { createPhoto } from './photo.js';
import { createTour } from './tour.js';
import { createClimb } from './climb.js';
import { createPig, createRound } from './temple.js';
import { createStones } from './stones.js';

const MAKE = { surf: createSurf, archery: createArchery, hanbok: createHanbok, sunrise: createSunrise, tour: createTour, climb: createClimb, pig: createPig, stones: createStones, round: createRound, photo: createPhoto };
const CSS = `#visit-bow{position:fixed;inset:0;pointer-events:none;z-index:5}#visit-bow i{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;border:2px solid #fffc;border-radius:50%;box-shadow:0 0 3px #000a,inset 0 0 3px #000a}#visit-bow p{position:absolute;left:50%;top:calc(50% + 17vh);transform:translateX(-50%);margin:0;display:flex;gap:10px;white-space:nowrap;font:600 14px/1.3 system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000}#visit-count{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:6;font:800 64px/1 system-ui,sans-serif;color:#fff;text-shadow:0 2px 12px #000a;pointer-events:none;opacity:0}
.visit-print{position:fixed;right:18px;top:88px;z-index:7;margin:0;padding:9px 9px 6px;background:#fbfaf6;border-radius:3px;box-shadow:0 8px 28px #0007;transform:rotate(2.2deg);animation:visit-in .5s cubic-bezier(.2,.9,.3,1.2);cursor:pointer}.visit-print canvas{display:block;width:min(330px,44vw);height:auto}.visit-print figcaption{font:600 14px/1.5 system-ui,sans-serif;color:#28303a;text-align:center;padding-top:4px}@keyframes visit-in{from{opacity:0;transform:translateY(-26px) rotate(-3deg)}}
.visit-card{position:fixed;left:50%;box-sizing:border-box;width:max-content;top:108px;transform:translateX(-50%);z-index:7;padding:10px 14px 12px;background:#f7efdc;border:1px solid #b99b69;border-radius:6px;color:#4a3120;font:600 13px/1.3 system-ui,sans-serif;text-align:center;box-shadow:0 6px 22px #0006;max-width:min(560px,94vw);cursor:pointer}.visit-card b{display:block;margin-bottom:8px;font-size:15px}.visit-card div{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.visit-card i{font-style:normal;box-sizing:border-box;width:79px;height:46px;padding:0;overflow-wrap:anywhere;display:grid;place-items:center;border:1.5px dashed #b99b69;border-radius:8px;font-size:9.2px;letter-spacing:-.05em;line-height:1.2;opacity:.65;overflow:hidden}.visit-card i.on{border:2.5px solid #b23327;color:#b23327;opacity:1;transform:rotate(-8deg)}.visit-card i.new{animation:visit-hit .45s ease-out}@keyframes visit-hit{0%{transform:scale(2.2) rotate(-14deg);opacity:0}60%{transform:scale(.92) rotate(-8deg);opacity:1}}`;

export function createVisit(o) {
  const { G, toXZ } = o, lookup = o.visitSites || visitLookup(toXZ); let site = null, kit = null, acts = [], since = 0, seen = false, quiet = false, lx = 0, lz = 0, still = 0;
  if (!document.getElementById('visit-css')) { const c = document.createElement('style'); c.id = 'visit-css'; c.textContent = CSS; document.head.append(c); }
  // One listener for the visit module. The rental can outlive the rack, but cannot pass to another body.
  globalThis.addEventListener?.('koop:body', () => {
    if (localHanbok(G.st.costume)) G.st.costume = null;
  });
  const offered = () => acts.filter(a => a.available !== false);
  const names = () => offered().map(a => L(a.name));
  // Keep translated labels and stops on this visit only. The lookup owns
  // the same circle for the whole session, including after a language change.
  let circle = null;
  function enter(s) {
    circle = s;
    if (s.walk != null) {
      const [area, ...stops] = walkAt(s.walk);
      s = { ...s };
      s.id = 'khs-' + stops[0][0];
      s.name = area;
      s.do = { tour: s.id };
      s.route = {
        name: L('도장 찍기') + ' / ' + L(area),
        stops: stops.map(([id, name, lat, lon]) => [id, L(name), lat, lon]),
      };
    }
    site = s; kit = createKit(o); acts = Object.keys(MAKE).filter(k => s.do[k]).map(k => { try { return MAKE[k](kit, s, s.do[k]); } catch (e) { console.warn('[visit]', k, e); return null; } }).filter(Boolean); since = 0; seen = false; quiet = false; still = 0;
  }
  function leave() { for (const a of acts) try { a.dispose?.(); } catch (e) { console.warn('[visit]', e); } kit.dispose(); circle = site = kit = null; acts = []; }
  function open() {
    const here = visitor({ G: () => G });
    seen = true; const P = G.st.pos; G.interact.show(`${site.name}에서 할 일`, byHand('고르면 지도에 표시해요. 표지판 앞에서 F를 눌러 시작해요', '고르면 지도에 표시해요. 표지판 앞에서 단추를 눌러 시작해요'), offered().map(a => { const d = Math.hypot(a.at.x - P.x, a.at.z - P.z); return [`${a.icon} ${a.name}`, a.id === 'surf' ? a.hint : [L(a.hint), d > 30 && a.id !== 'tour' ? `${Math.round(d / 10) * 10} m` : ''].filter(Boolean).join(', '), () => go(a, here)]; }));
  }
  function go(a, here) {
    const current = () => here() && acts.includes(a) && a.available !== false;
    if (!current()) return;
    const P = G.st.pos; if (a.id === 'tour') return void a.start(); if (a.id === 'surf') return void kit.say('🌊 바다 쪽으로 걸어가면 돼요'); const d = Math.hypot(a.at.x - P.x, a.at.z - P.z);
    if (d < 9 && a.start) {
      setTimeout(() => { if (current() && kit.afoot() && !G.st.seat && kit.away(a.at) < 9) a.start(); }, 60);
      return;
    }
    if (G.map) G.map.dest = { x: a.at.x, z: a.at.z, label: a.name }; kit.say(`🧭 ${a.name}: 지도에 표시했어요`);
  }
  function near(x, z, out) {
    if (!site || !kit.afoot()) return;
    const start = out.length;
    let n = 0;
    for (const a of acts) if (a.available !== false) { ++n; a.near?.(out); }
    if (n && !G.st.seat && !(G.st.sink > .02) && (!seen && since > 3 && since < 60 || still > 6))
      out.push({ kind: 'visit-list', x, z, d: 4, r: 9, low: 1.5, icon: '🧭', label: `여기서 할 일 ${n}가지`, run: open });
    // A prompt can survive a body switch, a new seat or a trip out of town.
    if (out.length === start) return;
    const here = kit.here(), seat = G.st.seat ?? null;
    for (let i = start; i < out.length; i++) {
      const q = out[i], run = q.run;
      q.run = candidate => {
        if (!here() || !kit.afoot() || (G.st.seat ?? null) !== seat || kit.away(q) > q.r) return false;
        return run(candidate);
      };
    }
  }
  let asked = false;
  return {
    step(x, z) {
      if (!asked && G.interact?.register) { asked = true; G.interact.register({ near }); }
      const s = lookup(x, z, site ? 120 : 0); if (site && s !== circle && (!s || Math.hypot(site.x - x, site.z - z) > site.r + 60)) leave(); if (!site && s) enter(s);
      // A direct arrival can skip all ground between sights. A site with a rack checks the distance itself.
      if (!site?.do.hanbok) {
        const c = G.st.costume;
        if (localHanbok(c) && Math.hypot(x - c.from.x, z - c.from.z) > HANBOK.away) {
          G.st.costume = null;
          o.toast?.('👘 멀리 나와서 한복을 반납했어요');
        }
      }
      if (!site) return;
      since += .5; still = Math.hypot(x - lx, z - lz) < .4 ? still + .5 : 0; lx = x; lz = z; for (const a of acts) try { a.step?.(); } catch (e) { console.warn('[visit]', a.id, e); } kit.props.step(x, z);
      if (!quiet && since > 5 && kit.afoot()) { quiet = true; o.toast?.(`📍 ${site.name}에서 할 수 있어요: ${names().join(', ')}`); }
    },
    get site() { return site; }, get acts() { return acts; }, act: id => acts.find(a => a.id === id), open, info: () => Object.fromEntries(acts.map(a => [a.id, a.info?.()])), get kit() { return kit; },
  };
}
