// Which materials shade pixels that end up covered. The page parts run inside a disposable Chrome tab, the rest in
// Node; nothing here is imported by the client.
//
// A fragment that passes the depth test when it is drawn is shaded, also when a later draw covers it. Here every draw
// raises the stencil value of such a fragment by one, in the game's own draw order, so the sum over the picture is the
// number of fragments shaded. It is the same on every GPU, a software one included.
// What the count leaves out: the cost of one fragment differs from material to material, so fewer fragments is not
// always less time (a cheap wall drawn first can spare a costly one behind it). Fragments an alpha test throws away
// ran their shader and are not counted. Time a new order on a real GPU before keeping it.

/** "gangnam-blocks-glass=-3,facade-relief=1" becomes [['gangnam-blocks-glass', -3], ['facade-relief', 1]]. */
export function parseOrder(text = '') {
  return text.split(',').map(s => s.trim()).filter(Boolean).map(item => {
    const at = item.lastIndexOf('='), order = Number(item.slice(at + 1));
    if (at < 1 || !Number.isFinite(order) || item.slice(at + 1).trim() === '') throw Error('Expected name=order, got ' + item);
    return [item.slice(0, at).trim(), order];
  });
}

/**
 * Gives every mesh whose name starts with one of the names that draw order, the first match winning. Returns a
 * function that puts the old orders back. Stands alone: it is also sent to the page as text.
 */
export function applyOrder(scene, orders) {
  const before = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.name) return;
    const hit = orders.find(([name]) => o.name.startsWith(name));
    if (!hit || o.renderOrder === hit[1]) return;
    before.push([o, o.renderOrder]);
    o.renderOrder = hit[1];
  });
  return () => { for (const [o, order] of before) o.renderOrder = order; };
}

/** Shares of the picture from the counts of one run. Hidden is what was shaded and covered afterwards. */
export function summarize({ pixels, opaque, clear, materials }) {
  const share = n => n / pixels;
  const rows = materials.map(m => ({ ...m, shaded: share(m.shaded), visible: m.clear ? null : share(m.visible), hidden: m.clear ? null : share(m.shaded - m.visible) }))
    .sort((a, b) => b.shaded - a.shaded || a.name.localeCompare(b.name));
  const visible = rows.reduce((sum, r) => sum + (r.visible || 0), 0);
  return { opaque: share(opaque), clear: share(clear), visible, hidden: share(opaque) - visible, rows };
}

/** The summary as lines of text, the materials that shade most first. */
export function report(summary, rows = 20) {
  const pct = v => v == null ? '      -' : (100 * v).toFixed(1).padStart(6) + '%';
  const lines = [
    `opaque fragments shaded ${pct(summary.opaque).trim()} of the picture, visible ${pct(summary.visible).trim()}, covered afterwards ${pct(summary.hidden).trim()}; see-through ${pct(summary.clear).trim()}`,
    ' shaded visible  hidden draws  order  material [objects]',
  ];
  for (const r of summary.rows.slice(0, rows))
    lines.push(`${pct(r.shaded)} ${pct(r.visible)} ${pct(r.hidden)} ${String(r.draws).padStart(5)} ${String(r.order).padStart(6)}  ${r.name}${r.clear ? ' (see-through)' : ''} [${r.objects}]`);
  return lines;
}

// Runs inside the tab, after openScene (scripts/lib/render-probe.mjs). Draws the main picture again into a target of
// its own, once for the totals and twice for each material, and leaves the game's own targets alone.
export function shadeCount() {
  const g = window.__game, T = g.THREE, renderer = g.renderer, gl = renderer.getContext(), scene = g.scene, camera = g.camera;
  const w = renderer.domElement.width, h = renderer.domElement.height, MOST = 40;
  const target = new T.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: true, samples: 0 });
  // A triangle over the whole picture that writes n where the stencil holds n.
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform float n; out vec4 o; void main(){ o = vec4(n, 0.0, 0.0, 1.0); }'));
  gl.linkProgram(program);
  const value = gl.getUniformLocation(program, 'n'), corners = gl.createVertexArray(), pixels = new Uint8Array(w * h * 4);
  // three leaves the stencil test alone for materials that do not use it, so what is set before a draw stays for it.
  let rule = null;
  const seen = new Map(), direct = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, sc, geometry, material, object, group) {
    if (rule) {
      const [op, ref] = rule(material);
      gl.enable(gl.STENCIL_TEST); gl.stencilMask(255); gl.stencilFunc(gl.ALWAYS, ref, 255); gl.stencilOp(gl.KEEP, gl.KEEP, op);
      if (rule.list) {
        const e = seen.get(material) || { draws: 0, objects: new Set(), orders: new Set() };
        e.draws++; e.objects.add(object.name || object.type); e.orders.add(object.renderOrder);
        seen.set(material, e);
      }
    }
    return direct.call(this, cam, sc, geometry, material, object, group);
  };
  // [sum of the stencil values, pixels with a value]
  const run = r => {
    rule = r;
    renderer.setRenderTarget(target); renderer.clear(true, true, true); renderer.render(scene, camera);
    rule = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, renderer.properties.get(target).__webglFramebuffer);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);
    gl.depthMask(false); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.STENCIL_TEST); gl.stencilMask(0); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.useProgram(program); gl.bindVertexArray(corners);
    for (let n = 1; n <= MOST; n++) { gl.stencilFunc(n < MOST ? gl.EQUAL : gl.LEQUAL, n, 255); gl.uniform1f(value, n / 255); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.disable(gl.STENCIL_TEST); gl.stencilMask(255); gl.bindVertexArray(null);
    renderer.resetState();
    let sum = 0, any = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i]) { sum += pixels[i]; any++; }
    return [sum, any];
  };
  const KEEP = gl.KEEP, COUNT = gl.INCR, MARK = gl.REPLACE;
  try {
    const opaque = m => [m.transparent ? KEEP : COUNT, 0];
    opaque.list = true;
    const out = { size: [w, h], pixels: w * h, opaque: run(opaque)[0], clear: run(m => [m.transparent ? COUNT : KEEP, 0])[0], materials: [] };
    const pool = new Map();
    for (const k in g.streamer?.mats || {}) if (g.streamer.mats[k]?.isMaterial) pool.set(g.streamer.mats[k], 'streamer.' + k);
    for (const [M, e] of seen) {
      const clear = !!M.transparent;
      out.materials.push({
        name: pool.get(M) || M.name || M.type, clear, draws: e.draws, order: [...e.orders].join('/'), objects: [...e.objects].slice(0, 3).join(', '),
        shaded: run(m => [m === M ? COUNT : KEEP, 0])[0],
        // The last opaque draw to pass at a pixel is the one seen there.
        visible: clear ? 0 : run(m => m.transparent ? [KEEP, 0] : [MARK, m === M ? 1 : 0])[1],
      });
    }
    return out;
  } finally {
    renderer.renderBufferDirect = direct;
    renderer.setRenderTarget(null);
    target.dispose(); gl.deleteProgram(program); gl.deleteVertexArray(corners);
  }
}
