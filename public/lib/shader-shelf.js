// Shaders of the last visit, built while the player still looks at the start screen.
// About 110 of the 150 shaders of a start are asked for only after the press of Start, and Safari builds them one after another: on an
// iPhone 15 Pro Max the page stood still for 9.7 s there. Their texts are the same from visit to visit (112 of 112 in the cloud), so a visit
// writes down which ones it needed, and the next one has them built before they are asked for. What is asked for is compared in full
// (by hash), so a text that changed with a new version is simply built as always.
// scripts/vite-three-lean.mjs lets three.js ask here first: take(gl, vertex, fragment, first) gives { program, vs, fs } or nothing.
const NAME = 'seoulworld-rpg-shaders', FORM = 1, MOST = 220;
const wait = ms => new Promise(ok => setTimeout(ok, ms));

// 53 bits of a text (cyrb53).
export function hash(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
  b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0);
}
const keyOf = (vertex, fragment, first) => `${first}|${vertex.length}|${fragment.length}|${hash(vertex)}|${hash(fragment)}`;

// 12 MB of texts share almost all their lines: kept as one list of lines and, per shader, their numbers.
export function createNotes() {
  const lines = [], index = new Map(), rows = [];
  const pack = text => text.split('\n').map(line => {
    let i = index.get(line);
    if (i === undefined) { line = JSON.parse(JSON.stringify(line)); index.set(line, i = lines.push(line) - 1); } // a copy: a piece of a text keeps the whole text in memory
    return i;
  });
  return { add(vertex, fragment, first) { if (rows.length < MOST) rows.push([first, pack(vertex), pack(fragment)]); }, get size() { return rows.length; }, data: () => ({ form: FORM, lines, rows }) };
}
export const unpack = (data, [first, v, f]) => [v.map(i => data.lines[i]).join('\n'), f.map(i => data.lines[i]).join('\n'), first];

// The text of JSON.stringify(data) in pieces of about 60,000 letters: the whole of it, 2 MB, took 22 to 31 ms at once, in play.
export function* textOf(data, most = 6e4) {
  let text = '{', first = true;
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    text += (first ? '' : ',') + JSON.stringify(k) + ':'; first = false;
    if (!Array.isArray(v)) { text += JSON.stringify(v); continue; }
    text += '[';
    for (let i = 0; i < v.length; i++) { text += (i ? ',' : '') + (JSON.stringify(v[i]) ?? 'null'); if (text.length > most) { yield text; text = ''; } }
    text += ']';
  }
  yield text + '}';
}
const turn = () => globalThis.__koopWork?.turn() ?? wait(0);

// One list per renderer: 'last' is WebGL's.
export const storeFor = (key, asked = 0) => ({
  async read() { const r = await (await caches.open(NAME)).match(key); return r ? r.json() : null; },
  async write(data) {
    const parts = [], mine = ++asked;
    for (const text of textOf(data)) { parts.push(new Blob([text])); await turn(); if (mine !== asked) return; } // written again or forgotten meanwhile
    await (await caches.open(NAME)).put(key, new Response(new Blob(parts)));
  },
  async forget() { asked++; return (await caches.open(NAME)).delete(key); },
});

// hurry: resolves at the press of Start, from then on nothing is spread out. done: resolves when play has begun.
export async function openShelf({ gl, hurry, done, keep = storeFor('last'), pause = wait, rest = 20000 }) {
  const ready = new Map(), asked = new Set(), notes = createNotes(), stats = { known: 0, built: 0, taken: 0, late: 0, thrown: 0 };
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let open = true, pressed = false;
  void hurry.then(() => { pressed = true; });
  const lost = () => { ready.clear(); open = false; };
  gl.canvas?.addEventListener?.('webglcontextlost', lost);
  const toss = x => { gl.deleteShader(x.vs); gl.deleteShader(x.fs); gl.deleteProgram(x.program); stats.thrown++; };
  const shelf = {
    stats,
    take(from, vertex, fragment, first) {
      if (!open || from !== gl) return;
      const key = keyOf(vertex, fragment, first), x = ready.get(key);
      if (!asked.has(key)) { asked.add(key); notes.add(vertex, fragment, first); }
      if (x) { ready.delete(key); stats.taken++; } else stats.late++;
      return x;
    },
    // A shader that does not link must not come back at the next visit.
    forget() { lost(); return Promise.resolve(keep.forget()).catch(() => {}); },
  };
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const build = (vertex, fragment, first) => {
    const program = gl.createProgram(), vs = shader(gl.VERTEX_SHADER, vertex), fs = shader(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(program, vs); gl.attachShader(program, fs);
    if (first) gl.bindAttribLocation(program, 0, first);
    gl.linkProgram(program);
    return { program, vs, fs };
  };
  const all = (async () => {
    const data = await Promise.resolve().then(() => keep.read()).catch(() => null);
    if (data?.form !== FORM) return;
    stats.known = data.rows.length;
    // Texts that switch an extension on need it to be on.
    for (const name of ['WEBGL_multi_draw', 'WEBGL_clip_cull_distance']) gl.getExtension(name);
    for (const row of data.rows) {
      if (!open) return;
      const texts = unpack(data, row), key = keyOf(...texts);
      if (asked.has(key) || ready.has(key)) continue;
      const x = build(...texts);
      ready.set(key, x); stats.built++;
      if (pressed) continue;
      // One at a time, so that a question to the graphics card never waits for more than one of them and the start screen answers a touch.
      gl.flush();
      await pause(8);
      for (let i = 0; i < 60 && open && !pressed && parallel && ready.has(key) && !gl.getProgramParameter(x.program, parallel.COMPLETION_STATUS_KHR); i++) await pause(16);
    }
  })().catch(e => console.warn('[shader shelf]', e));
  void Promise.all([all, done]).then(() => pause(rest)).then(async () => {
    if (!open) return;
    gl.canvas?.removeEventListener?.('webglcontextlost', lost);
    open = false;
    for (const x of ready.values()) toss(x);
    ready.clear();
    if (notes.size) await keep.write(notes.data());
  }).catch(e => console.warn('[shader shelf]', e));
  return shelf;
}
