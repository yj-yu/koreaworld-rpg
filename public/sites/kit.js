// Shared tools of the tourist sites (public/sites/index.js).
import { Shape } from './shape.js';
import { sayAt, facing } from '../npc/speech-bubble.js';
const { hypot, atan2, min, max, PI } = Math;
const KEY = 'koop.sites'; // what the player has done at the sites, one record per site

export function createKit(g, api) {
  const { THREE, st, scene, coll } = g, G = () => globalThis.__game;
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  const fill = (s, o = {}) => tr(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  let book = {}; try { book = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch {} };
  const nights = new Set(); let night = -1, ride = null;
  const nightNow = () => { const g2 = G(), h = api.hour(); return max(g2?.env?.dark || 0, g2?.streetlights?.glow || 0, h >= 19 || h < 6 ? 1 : 0); };

  const kit = {
    THREE, scene, st, g, coll, tr, fill, Shape,
    /** world metres of a place: x east, z south */
    xz: (lat, lon) => g.toXZ(lat, lon),
    ground: (x, z) => g.heightAt(x, z),
    hour: () => api.hour(), night: () => nightNow(),
    toast: (s, o) => g.toast(fill(s, o)),
    /** the person across the counter says it: a small bubble in front of the player */
    says: (s, o) => sayAt(fill(s, o), facing, g.toast, 'info', 'shop'),
    /** charge the wallet: resolves true when paid. Nothing is charged for 0. */
    pay: (won, say) => won > 0 ? api.pay(won, say && tr(say)) : (say && g.toast(tr(say)), Promise.resolve(true)),
    /** the panel of the E key: rows are [label, won or text or null, run]. run returning false keeps it open. */
    menu: (title, sub, rows) => api.show(title, sub, rows),
    sfx: n => api.sfx(n),
    /** tell life and wishes what was done (fx: eat, read, gift, flash, song, heal, ...) */
    act: (fx, icon = '') => dispatchEvent(new CustomEvent('koop:act', { detail: { fx, icon } })),
    /** XP and won once per key and site ever; answers true the first time */
    async once(site, key, xp = 0, won = 0) {
      const b = book[site] ||= {}; if (b[key]) return false; b[key] = Date.now(); save();
      if (xp || won) try { (await g.quests())?.addXp?.(xp, won); } catch {}
      return true;
    },
    done: (site, key) => !!book[site]?.[key],
    /** small things carried from one site to another, such as an invitation */
    carry: (key, value) => kit.note('all', key, value),
    /** free record of a site (kept in localStorage): kit.note('namsan', 'locks', value) or read without a value */
    note(site, key, value) { const b = book[site] ||= {}; if (value !== undefined) { b[key] = value; save(); } return b[key]; },
    /** solids for walking and cars. boxes: { x, z, w, d, yaw, y0, y1, roof } metres; roof: one can stand on it. Returns a remove function. */
    solid(boxes) {
      const list = boxes.map(b => {
        const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), pts = [];
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = i * b.w / 2, d = j * b.d / 2; pts.push(b.x + a * c + d * s, b.z - a * s + d * c); }
        const xs = pts.filter((_, i) => !(i & 1)), zs = pts.filter((_, i) => i & 1);
        return { pts, x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: b.y1, low: b.y0, ...(b.roof ? { walkableRoof: true } : {}) };
      });
      coll.addExtra(list); return () => coll.removeExtra(list);
    },
    /** keep a material's emissive light in step with the evening: full = emissiveIntensity at night */
    glow(material, full = 1, day = 0) { const o = { material, full, day }; nights.add(o); night = -1; return () => nights.delete(o); },
    /** light of lamps on the ground, people and walls: rows of { x, y, z, k: strength, r: reach in metres }. Answers light(on, other rows) */
    spill(id, rows) {
      const put = list => list.map(q => [q.x, q.z, q.y, '', 0, 0, 1, 1, q.k ?? 1, (q.r ?? 5) / 8, 1, 1]); let list = put(rows), on = null;
      return (want, next) => { const l = G()?.streetlights; if (next) { list = put(next); on = null; } if (!l || want === on) return; on = want; if (want) (l.areaFronts ||= new Map()).set(id, list); else l.areaFronts?.delete(id); };
    },
    /** put the player on something that moves. at(t, dt) gives { x, y, z, yaw } or null to get off; the camera stays free to look around.
     *  sit: seat height in metres, or 0 to stand. Moving keys end it only with leave: true. Returns { stop() }. */
    ride({ at, sit = 0, leave = false, eye = 1.6, done }) {
      ride?.stop(); let t = 0;
      const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      const ctl = dt => {
        if (st.seat !== ctl || st.mode !== 'walk') { end(); return false; }
        const p = leave && t > .5 && MOVE.some(k => g.keys?.has(k)) ? null : at(t += dt, dt);
        if (!p) { end(true); return false; }
        g.velVec?.set(0, 0, 0); st.pos.set(p.x, p.y, p.z); st.yaw = p.yaw ?? st.yaw; st.vy = 0; st.onGround = true;
        const who = g.getPerson?.(), av = g.avatar?.(); if (who) { who.position.copy(st.pos); who.rotation.set(0, st.yaw, 0); }
        if (sit) av?.sit?.(sit); return true;
      };
      ctl.focusY = sit ? 1.15 : eye; if (sit) ctl.doing = { sit };
      let over = false; const end = ok => { if (over) return; over = true; if (st.seat === ctl) st.seat = null; ride = null; done?.(!!ok); };
      st.seat = ctl; return ride = { stop: () => end(false) };
    },
    /** a point to press E at. low: -1 comes first, 1 or more gives way to people. Put it in out from near(). */
    point(out, x, z, p) { const d = hypot(p.x - x, p.z - z), r = p.r ?? 2.2; if (d < r * 1.3 && Math.abs((p.y ?? st.pos.y) - st.pos.y) < 2.6) { p.r = r; p.d = d; p.kind ||= 'site'; out.push(p); } },
    /** yaw that faces from a to b, in the convention of st.yaw */
    face: (ax, az, bx, bz) => atan2(bx - ax, bz - az),
    step() { const n = nightNow(); if (Math.abs(n - night) < .01) return; night = n; for (const o of nights) o.material.emissiveIntensity = o.day + (o.full - o.day) * n; },
    /** the same kit with this site's id filled in for once, done and note */
    scope(id) { return { ...kit, id, once: (k, xp, won) => kit.once(id, k, xp, won), done: k => kit.done(id, k), note: (k, v) => kit.note(id, k, v), spill: rows => kit.spill(id, rows) }; },
  };
  return kit;
}
export const HALF_TURN = PI;
