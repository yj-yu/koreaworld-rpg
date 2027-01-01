// The shaders of the last visit are built ahead and handed out only for exactly the same request (src/webgpu/shelf.js). No browser.
import assert from 'node:assert/strict';
import { createNotes, openShelf } from '../src/webgpu/shelf.js';

let saved = null, writes = 0;
const keep = { read: async () => saved && JSON.parse(saved), write: async d => { saved = JSON.stringify(d); writes++; } };
const pause = () => new Promise(r => setTimeout(r));
const card = refuse => {
  const log = [], thing = kind => d => { log.push(kind + (d.label ? ' ' + d.label : '')); return { kind, d }; };
  return { log, createShaderModule: thing('module'), createBindGroupLayout: thing('group'), createPipelineLayout: thing('layout'), createRenderPipeline: thing('now'),
    createRenderPipelineAsync(d) { log.push('later ' + d.label); return new Promise((ok, no) => setTimeout(() => refuse?.(d) ? no(Error('refused')) : ok({ d }), 2)); } };
};
// What the game asks for. Three gives the same descriptor with new objects at each visit.
const ask = (device, name, { blend, label = 'game ' + name, code = `line one\nfn ${name}`, size = 64, layout } = {}) => ({ label,
  layout: layout || device.createPipelineLayout({ bindGroupLayouts: [device.createBindGroupLayout({ entries: [{ binding: 0, visibility: 2, buffer: { minBindingSize: size } }] })] }),
  vertex: { module: device.createShaderModule({ code: 'line one\nvertex' }), entryPoint: 'main', buffers: [{ arrayStride: 12, attributes: [{ shaderLocation: 0 }] }] },
  fragment: { module: device.createShaderModule({ code }), entryPoint: 'main', targets: [{ format: 'rgba16float', blend }] },
  primitive: { topology: 'triangle-list' }, multisample: { count: 1 }, depthStencil: { format: 'depth24plus', depthCompare: 'less' } });
const visit = async (use, refuse) => {
  const device = card(refuse); let over = false;
  const shelf = openShelf(device, { keep, over: () => over, rest: 0, step: 1, pause });
  await shelf.all; device.log.length = 0;
  await use(device, shelf);
  over = true; await shelf.done;
  return { ...shelf.stats, log: device.log };
};

const both = async d => { await d.createRenderPipelineAsync(ask(d, 'wall')); d.createRenderPipeline(ask(d, 'road')); };
let v = await visit(both);
assert.deepEqual([v.known, v.taken, v.late, writes], [0, 0, 2, 1]);
assert.equal(JSON.parse(saved).lines.filter(l => l === 'line one').length, 1, 'a line was kept twice');
// The second visit builds nothing, not even a module or a layout of groups.
v = await visit(both);
assert.deepEqual([v.known, v.built, v.taken, v.late, writes], [2, 2, 2, 0, 1]);
assert.ok(!v.log.some(l => /^(?:later|now|module|group)/.test(l)), v.log.join());
// Another text, another setting or other groups are another pipeline.
v = await visit(async d => { for (const o of [{ code: 'line one\nnew' }, { blend: { color: {} } }, { size: 128 }]) { const own = ask(d, 'wall', o); assert.equal((await d.createRenderPipelineAsync(own)).d, own); } });
assert.deepEqual([v.taken, v.late, writes], [0, 3, 2]);
// One that the card refuses is asked for again under the name the game gave it.
saved = null; await visit(both);
await assert.doesNotReject(visit(async d => { const own = ask(d, 'wall'); assert.equal((await d.createRenderPipelineAsync(own)).d, own); }, d => d.label === 'shelf'));
// A layout made by the card itself passes through and is not written down.
v = await visit(async d => { d.createRenderPipeline(ask(d, 'pack', { layout: 'auto' })); });
assert.equal(v.late + v.taken, 0);
// An unreadable or older list is no list.
for (const bad of ['{"form":0,"rows":[]}', '{']) { saved = bad; v = await visit(both); assert.equal(v.known, 0); assert.equal(JSON.parse(saved).rows.length, 2); }
assert.equal(createNotes().data().rows.length, 0);
console.log('webgpu shelf: ok');
