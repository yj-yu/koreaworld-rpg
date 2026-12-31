// Whether the game draws people (public/people). This line is the whole switch: with false nobody is drawn, while the citizens'
// lives go on. ?people=1 and ?people=0 in the address choose for one visit.
export const ON = true;
// Whether ON counts on phones and tablets too. false draws nobody there.
export const PHONES = true;

// When a pack that everybody needs cannot be loaded or an error comes up for the third time, all of them are put away at once and
// loaded again after a rest, which grows longer each time. From the second time on they come in their light setting. Only a
// browser that lacks what they need draws nobody for the whole visit.
const KEY = 'seoulworld-rpg:people-start', DAY = 864e5, SETTLED = 9e4, STRIKES = 3, RESTS = [8e3, 3e4, 12e4, 3e5], CALM = 6e5; // ms
const asked = /[?&]people=([01])\b/.exec(globalThis.location?.search || '')?.[1], after = new Set(), again = new Set();
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const read = () => { try { const o = JSON.parse(store()?.getItem(KEY)); return o && Date.now() - o.at < DAY ? o : { n: 0 }; } catch { return { n: 0 }; } };
const write = o => { try { if (o) store()?.setItem(KEY, JSON.stringify(o)); else store()?.removeItem(KEY); } catch { /* storage is off */ } };

let why = '', strikes = 0, started = false, lost = false, falls = 0, fell = 0;
// Two starts in a row that ended without a word mean the page ran out of memory: for a day the same people in their light setting
// (levels.js, QUALITY.lite), which holds about 20 MB less. ?people=lite shows it for one visit.
const past = asked ? { n: 0 } : read(), slim = /[?&]people=lite\b/.test(globalThis.location?.search || '') || past.n >= 2;
export const lite = () => slim || falls > 1;

// the same question src/main.js asks before it chooses the touch controls
const phone = () => { const q = new URLSearchParams(globalThis.location?.search || ''), touch = q.get('touch'); return touch === '1' || touch !== '0' && (q.get('lowspec') === '1' || !!globalThis.matchMedia?.('(pointer: coarse)').matches); };
export const wanted = () => !lost && (asked ? asked === '1' : ON && (PHONES || !phone()));
/** Why the people are away at this moment, or ''. */
export const reason = () => why;
/** Optional street jobs must not start a stage while drawing is off or waiting for a retry. */
export const canDraw = () => !why && wanted();
/** Calls f every time the people are put away (at once too, if they are away now). Returns a function that takes it back. */
export function onGiveUp(f) { if (why) f(why); after.add(f); return () => after.delete(f); }
/** Calls f every time they may be loaded again. Returns a function that takes it back. */
export function onAgain(f) { again.add(f); return () => again.delete(f); }
/** Resolves as soon as they may be loaded: at once in ordinary play. */
export const calm = () => (why && !lost ? new Promise(ok => { const off = onAgain(() => { off(); ok(); }); }) : Promise.resolve());
const tell = (set, x) => { for (const f of [...set]) try { f(x); } catch (e) { console.warn('[people]', e); } };

export function giveUp(what, error, forGood = false) {
  if (why) return; const now = Date.now(); if (now - fell > CALM) falls = 0; fell = now;
  const rest = RESTS[Math.min(falls++, RESTS.length - 1)]; why = `${what}: ${error?.message || error || ''}`.slice(0, 300); lost = forGood; write(null);
  console.warn(forGood ? '[people] nobody for this visit,' : `[people] put away, again in ${rest / 1e3} s,`, why); tell(after, why);
  if (!forGood) setTimeout(() => { why = ''; strikes = 0; tell(again); }, rest);
}
/** Something went wrong for one person. Whoever asked for a file that is missing asks again later and nobody else is touched; any
 * other error puts everybody away the third time, an end of the worker at once. */
export function trouble(what, error) {
  if (why) return;
  console.warn('[people]', what, error);
  if (what === 'worker' || !/PackError/.test(`${error?.name} ${error?.message}`) && ++strikes >= STRIKES) giveUp(what, error);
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
 * smaller circle (index.html, koop.lean), after a second one in a row people come in their light setting for a day. */
export function starting() {
  if (started || asked) return; started = true;
  const n = read().n + 1, mark = () => write({ n, at: Date.now() }), watch = phone(), keep = past.n >= 2 ? { n: 2, at: past.at } : null; mark();
  const fine = () => { write(keep); if (watch) return; clearTimeout(timer); removeEventListener('pagehide', fine); document.removeEventListener('visibilitychange', seen); }, seen = () => { if (document.hidden) fine(); else if (watch && !why) mark(); };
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
