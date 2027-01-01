// The shaders of the last visit are built while the player still looks at the start screen.
// Most of the 220 pipelines of a start are asked for only after the press of Start, and Safari builds them one after the other. Their
// texts are the same from visit to visit, so a visit writes down what it asked the graphics card for, and the next one has it built
// before the game asks. A pipeline is only handed out when its texts and all its settings are the same as asked for, so what a new
// version changed is simply built as always. The current renderer does the same with its programs (public/lib/shader-shelf.js).
import { hash, storeFor } from '../../public/lib/shader-shelf.js';

const FORM = 1, MOST = 320;
const wait = ms => new Promise(ok => setTimeout(ok, ms));

// 7 MB of texts share most of their lines: one list of lines, and for each text their numbers.
export function createNotes() {
  const lines = [], index = new Map(), texts = [], known = new Map(), rows = [];
  const pack = (text, name) => {
    let at = known.get(name);
    if (at === undefined) known.set(name, at = texts.push(text.split('\n').map(line => {
      let i = index.get(line);
      if (i === undefined) { line = JSON.parse(JSON.stringify(line)); index.set(line, i = lines.push(line) - 1); } // a copy: a piece of a text keeps all of it in memory
      return i;
    })) - 1);
    return at;
  };
  return {
    add(key, vertex, fragment, state) { if (rows.length < MOST) rows.push([key, pack(vertex.code, vertex.name), fragment ? pack(fragment.code, fragment.name) : -1, state]); },
    data: () => ({ form: FORM, lines, texts, rows }),
  };
}

const playing = () => globalThis.document?.getElementById('loading')?.style.display === 'none';

// over: true once play has begun. rest: how long after that new shaders are still written down, ms.
export function openShelf(device, { keep = storeFor('webgpu'), over = playing, rest = 20000, step = 2000, pause = wait } = {}) {
  const ready = new Map(), notes = createNotes(), asked = new Set(), stats = { known: 0, built: 0, taken: 0, late: 0 };
  const make = {}, modules = new Map(), groups = new Map(), about = new WeakMap();
  let open = true;
  for (const name of ['createShaderModule', 'createBindGroupLayout', 'createPipelineLayout', 'createRenderPipeline', 'createRenderPipelineAsync']) make[name] = device[name].bind(device);
  // The same text gives the same module, and the same entries the same layout. A pipeline then fits the groups the game makes.
  device.createShaderModule = d => {
    if (!open) return make.createShaderModule(d);
    const name = `${hash(d.code)}.${d.code.length}`;
    let m = modules.get(name);
    if (!m) { modules.set(name, m = make.createShaderModule(d)); about.set(m, { name, code: d.code }); }
    return m;
  };
  device.createBindGroupLayout = d => {
    const name = JSON.stringify([...d.entries]);
    let g = groups.get(name);
    if (!g) { groups.set(name, g = make.createBindGroupLayout(d)); about.set(g, name); }
    return g;
  };
  device.createPipelineLayout = d => {
    const l = make.createPipelineLayout(d), names = [...d.bindGroupLayouts].map(g => about.get(g));
    if (open && names.every(Boolean)) about.set(l, names);
    return l;
  };
  // What a pipeline is made of, without its label, or null for one that is not ours to keep.
  const read = d => {
    const vertex = about.get(d.vertex.module), fragment = d.fragment && about.get(d.fragment.module), layouts = d.layout !== 'auto' && about.get(d.layout);
    if (!vertex || d.fragment && !fragment || !layouts || d.vertex.constants || d.fragment?.constants) return null;
    const state = JSON.stringify({ layouts, entry: [d.vertex.entryPoint, d.fragment?.entryPoint], buffers: d.vertex.buffers, targets: d.fragment?.targets, primitive: d.primitive, depthStencil: d.depthStencil, multisample: d.multisample });
    return { vertex, fragment, state, key: `${vertex.name}|${fragment?.name}|${hash(state)}` };
  };
  const take = d => {
    const p = open && read(d);
    if (!p) return null;
    if (!asked.has(p.key)) { asked.add(p.key); notes.add(p.key, p.vertex, p.fragment, p.state); if (ready.has(p.key)) stats.taken++; else stats.late++; }
    return ready.get(p.key);
  };
  device.createRenderPipeline = d => take(d)?.pipeline || make.createRenderPipeline(d);
  device.createRenderPipelineAsync = d => {
    const x = take(d);
    return x ? x.promise.then(pipeline => pipeline || make.createRenderPipelineAsync(x.d)) : make.createRenderPipelineAsync(d);
  };
  const build = (key, vertex, fragment, text) => {
    const s = JSON.parse(text), { depthStencil, primitive, multisample } = s;
    const layout = device.createPipelineLayout({ bindGroupLayouts: s.layouts.map(entries => device.createBindGroupLayout({ entries: JSON.parse(entries) })) });
    const d = { label: 'shelf', layout, primitive, multisample, vertex: { module: device.createShaderModule({ label: 'shelf', code: vertex }), entryPoint: s.entry[0], buffers: s.buffers } };
    if (depthStencil) d.depthStencil = depthStencil;
    if (fragment !== null) d.fragment = { module: device.createShaderModule({ label: 'shelf', code: fragment }), entryPoint: s.entry[1], targets: s.targets };
    const x = { d, pipeline: null };
    // One that fails is forgotten. The game then builds its own and hears about it.
    x.promise = make.createRenderPipelineAsync(d).then(p => x.pipeline = p, () => { ready.delete(key); return null; });
    ready.set(key, x); stats.built++;
    return x.promise;
  };
  const all = (async () => {
    const data = await Promise.resolve().then(() => keep.read()).catch(() => null);
    if (data?.form !== FORM) return null;
    stats.known = data.rows.length;
    const text = i => i < 0 ? null : data.texts[i].map(n => data.lines[n]).join('\n');
    for (const [key, v, f, state] of data.rows) {
      if (!open) break;
      if (asked.has(key) || ready.has(key)) continue;
      // One at a time: what the game asks for in the meantime then waits for one of them at most.
      await build(key, text(v), text(f), state);
      await pause(0);
    }
    return new Set(data.rows.map(r => r[0]));
  })().catch(e => { console.warn('[webgpu shelf]', e); return null; });
  const done = (async () => {
    while (!over()) await pause(step);
    await pause(rest);
    open = false;
    const before = await all;
    ready.clear(); modules.clear();
    // Something new was needed, or much of the list was not.
    if ([...asked].some(k => !before?.has(k)) || before && before.size > asked.size * 1.3) await keep.write(notes.data());
  })().catch(e => console.warn('[webgpu shelf]', e));
  return { stats, all, done };
}
