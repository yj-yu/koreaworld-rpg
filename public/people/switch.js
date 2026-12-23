// Which people the game draws. This line is the whole switch: true draws the realistic people (public/people), false the earlier
// ones (public/avatar, public/npc). ?people=1 and ?people=0 in the address choose for one visit.
export const ON = true;
// Whether ON counts on phones and tablets too. false gives them the earlier people, which need about 30 MB less graphics memory.
export const PHONES = true;

// The new people are drawn as long as nothing about them fails. When a pack cannot be loaded, the device cannot draw them or an
// error comes up, everybody goes back to the earlier people at once, for the rest of the visit: never a street with half of both.
const KEY = 'seoulworld-rpg:people-start', DAY = 864e5, SETTLED = 9e4, STRIKES = 3;
const asked = /[?&]people=([01])\b/.exec(globalThis.location?.search || '')?.[1], after = new Set();
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const read = () => { try { const o = JSON.parse(store()?.getItem(KEY)); return o && Date.now() - o.at < DAY ? o : { n: 0 }; } catch { return { n: 0 }; } };
const write = o => { try { if (o) store()?.setItem(KEY, JSON.stringify(o)); else store()?.removeItem(KEY); } catch { /* storage is off */ } };

let why = '', strikes = 0, started = false;
// Two starts in a row that ended without a word mean the page ran out of memory: the earlier people for a day.
if (!asked && read().n >= 2) why = 'the last two starts were cut off';

// the same question src/main.js asks before it chooses the touch controls
const phone = () => { const q = new URLSearchParams(globalThis.location?.search || ''), touch = q.get('touch'); return touch === '1' || touch !== '0' && (q.get('lowspec') === '1' || !!globalThis.matchMedia?.('(pointer: coarse)').matches); };
export const wanted = () => !why && (asked ? asked === '1' : ON && (PHONES || !phone()));
export const reason = () => why;
/** Calls f once, when the new people are given up (at once if they already are). Returns a function that takes it back. */
export function onGiveUp(f) { if (why) f(why); else after.add(f); return () => after.delete(f); }
/** Resolves when the new people are given up. */
export const givenUp = new Promise(ok => after.add(ok));

export function giveUp(what, error) {
  if (why) return;
  why = `${what}: ${error?.message || error || ''}`.slice(0, 300); write(null);
  console.warn('[people] back to the earlier people,', why);
  for (const f of [...after]) try { f(why); } catch (e) { console.warn('[people]', e); }
  after.clear();
}
/** Something went wrong for one person. A file that is missing after every retry ends it at once, anything else the third time. */
export function trouble(what, error) {
  if (why) return;
  console.warn('[people]', what, error);
  if (/PackError/.test(`${error?.name} ${error?.message}`) || ++strikes >= STRIKES) giveUp(what, error);
}

/** What the crowd needs from the browser and the graphics chip. Returns the missing thing, or ''. */
export function lacking(renderer) {
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || typeof createImageBitmap !== 'function') return 'workers that draw';
  try { new DecompressionStream('deflate-raw'); } catch { return 'deflate-raw'; }
  if (renderer?.lacking) return renderer.lacking(); // the WebGPU renderer
  const gl = renderer?.getContext?.(); if (!gl?.getParameter) return '';
  for (const [name, least] of [['MAX_TEXTURE_SIZE', 4096], ['MAX_ARRAY_TEXTURE_LAYERS', 256], ['MAX_VERTEX_TEXTURE_IMAGE_UNITS', 8], ['MAX_TEXTURE_IMAGE_UNITS', 16]]) if (gl.getParameter(gl[name]) < least) return `${name} ${gl.getParameter(gl[name])}`;
  return '';
}

/** Remembers that a start is under way, until it has gone well or the page is left in the ordinary way. A phone's browser may close the
 * page for its memory at any time, so there the watch lasts as long as the page is looked at. After the first time the city is held in a
 * smaller circle (index.html, koop.lean), after a second one in a row the earlier people come back for a day. */
export function starting() {
  if (started || asked) return; started = true;
  const n = read().n + 1, mark = () => write({ n, at: Date.now() }), watch = phone(); mark();
  const fine = () => { write(null); if (watch) return; clearTimeout(timer); removeEventListener('pagehide', fine); document.removeEventListener('visibilitychange', seen); }, seen = () => { if (document.hidden) fine(); else if (watch && !why) mark(); };
  const timer = watch ? 0 : setTimeout(fine, SETTLED); addEventListener('pagehide', fine); document.addEventListener('visibilitychange', seen);
}

/** A shader that does not link draws nobody and says nothing. Looks at each finished program of the people once. */
export function createShaderCheck(renderer) {
  const gl = renderer?.getContext?.(), seen = new WeakSet(); if (!gl?.getProgramParameter) return () => {};
  const parallel = gl.getExtension('KHR_parallel_shader_compile'); let turn = 0;
  return () => {
    if (turn++ % 60 || gl.isContextLost()) return;
    for (const p of renderer.info.programs || []) {
      if (seen.has(p) || !/people-/.test(p.cacheKey) || (parallel && !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))) continue;
      seen.add(p); if (!gl.getProgramParameter(p.program, gl.LINK_STATUS) && !gl.isContextLost()) return giveUp('shader ' + p.name, gl.getProgramInfoLog(p.program));
    }
  };
}
