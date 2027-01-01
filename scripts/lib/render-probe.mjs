export const locations = {
  gangnam: [37.4985, 127.0274, 0, 1.7, 0, 60, 0],
  myeongdong: [37.5635, 126.985, 350, 1.8, 0, 65, 20],
  station: [37.55476, 126.97225, 270, 5, 6, 65, 0],
  yeouido: [37.5259, 126.9252, 50, 4, 8, 65, 15],
  hangang: [37.5286, 126.9342, 24, 10, -9, 68, 0],
  gwanak: [37.449, 126.964, 330, 18, -12, 68, 0],
  highway: [36.795912, 127.167827, 157, 40, -18, 65, 0]
};

// Runs inside a disposable Chrome tab, never imported by the client.
export async function openScene({ location, quality, size, cap = 0, emulator = false }) {
  if (window.__loopHook && window.__loopHook !== window.benchPause) throw Error('Another scene owns the frame loop');
  delete window.__loopHook;
  const g = window.__game, r = g.renderer;
  await g.ensureAll();
  if (g.frameGuard) g.frameGuard.sample = () => null;
  g.ui.settings.q = quality;
  // Lite is selected before WebGL starts and uses Low's environment throughout the run.
  g.env.setQuality(quality === 'lite' ? 'low' : quality, false, true);
  g.env.pinTod('noon');
  g.weather.setWeather('clear', true, true);
  g.clockH = () => 12;
  g.st.fpsCap = cap;
  if (size) {
    r.setPixelRatio(1);
    r.setSize(...size, false);
  }
  const shot = await g.shot(...location);
  g.env.syncTime('noon');
  if (!shot || shot.insideBuilding) throw Error('Camera blocked: ' + JSON.stringify(shot));
  if (!shot.settled) await g.settleScene();
  await new Promise(resolve => setTimeout(resolve, 2000));
  const gl = r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
  if (!emulator && (!gpu || /swiftshader|llvmpipe|software rasterizer/i.test(gpu))) throw Error('Hardware GPU required: ' + gpu);
  return { shot, gpu, size: [r.domElement.width, r.domElement.height], quality: g.env.quality, timer: !!gl.getExtension('EXT_disjoint_timer_query_webgl2') };
}

// One indexed draw, 100 adjacent tiles. Increasing subdivisions changes vertex work,
// keeping total coverage, texture, instance count, material and camera unchanged.
export function makePanel(T, segments, material) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  camera.position.z = 2;
  const light = new T.DirectionalLight(0xffffff, 2);
  light.position.set(2, 3, 5);
  scene.add(light, new T.HemisphereLight(0xffffff, 0x545454, .8));
  const geo = new T.PlaneGeometry(.16, .16, ...segments);
  // Keep 32-bit indices even below the 65,536-vertex boundary.
  geo.setIndex(new T.BufferAttribute(new Uint32Array(geo.index.array), 1));
  const texture = new T.DataTexture(new Uint8Array([170, 173, 178, 255, 115, 125, 130, 255, 132, 145, 163, 255, 156, 162, 178, 255]), 2, 2);
  texture.needsUpdate = true;
  const mat = new T[material]({ map: texture });
  const mesh = new T.InstancedMesh(geo, mat, 100);
  for (let i = 0; i < 100; i++)
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation((i % 10 - 4.5) * .16, (Math.floor(i / 10) - 4.5) * .16, 0));
  scene.add(mesh);
  return { scene, camera, dispose() { mesh.dispose(); mat.dispose(); geo.dispose(); texture.dispose(); } };
}

export async function measure({ spec, seconds, warm, size, quality, picture }) {
  const g = window.__game, { renderer: r, THREE: T, zeroHitch: z, env, camera, scene } = g;
  const gl = r.getContext(), timer = window.createTimer(gl), frames = [];
  const { live, city, segments, material, shadow, height } = spec;
  const panel = segments && window.makePanel(T, segments, material);
  const [w, h] = height ? [Math.round(height * size[0] / size[1]), height] : size;
  const still = window.__koopStill, far = scene.getObjectByName('far-shadow')?.shadow;
  const restore = [], used = new Set();
  const saved = { begin: z.beginFrame, draw: z.renderFrame, record: env.recordFrame, auto: r.info.autoReset,
    clear: r.autoClear, shadows: r.shadowMap.enabled, still: still?.enabled };
  const up = new T.Vector3(0, 1, 0), origin = g.st.pos.clone();
  window.benchPause ||= () => {};
  if (live === 'highway') {
    g.endShot();
    g.setMode('fly');
  }
  if (!live) {
    r.setSize(w, h, false);
    r.info.autoReset = false;
    r.shadowMap.enabled = shadow !== 'off' && saved.shadows;
    if (still && shadow === 'redraw') still.enabled = false;
  }

  let start, previous, current, stop, fail, preview, progress = 0, seen = 0;
  const done = new Promise((resolve, reject) => { stop = resolve; fail = reject; });
  const timeout = setTimeout(() => fail(Error('Frame loop stalled')), (seconds + warm + 120) * 1000);
  function begin() {
    const beforePoll = performance.now();
    timer.poll();
    const now = performance.now();
    // Shader compilation on the first submission can take longer than a whole trial.
    if (!live) r.info.reset();
    if (++seen < 6) return;
    start ??= now + 1000 * warm;
    progress = Math.min(1, Math.max(0, (now - start) / (seconds * 1000)));
    if (now >= start) {
      current = { start: now, pollMs: now - beforePoll };
      if (!live) timer.begin(current);
    }
    if (live === 'highway') {
      const x = origin.x + 258 * progress, z = origin.z + 604 * progress;
      g.st.pos.set(x, g.heightAt(x, z) + 40, z);
      g.st.flyVel.set(0, 0, 0);
      g.st.camYaw = -157 * Math.PI / 180;
      g.st.camPitch = .3;
    }
  }
  function end() {
    if (!current) return;
    timer.end();
    const now = performance.now(), { triangles, calls } = r.info.render;
    if (previous != null) {
      Object.assign(current, { ms: now - previous, cpu: now - current.start, tris: triangles, calls });
      frames.push(current);
    }
    current = null;
    previous = now;
    if (progress >= 1 && frames.length) {
      // Optional evidence after the last submission, outside all frame timings.
      if (picture) {
        const small = document.createElement('canvas');
        small.width = 640; small.height = 360;
        small.getContext('2d').drawImage(r.domElement, 0, 0, 640, 360);
        preview = small.toDataURL('image/jpeg', .9).split(',')[1];
      }
      stop();
    }
  }
  function draw() {
    begin();
    try {
      if (city) {
        if (shadow === 'redraw' && far) far.needsUpdate = true;
        r.render(scene, camera);
      }
      if (panel) {
        if (city) { r.autoClear = false; r.clearDepth(); }
        r.render(panel.scene, panel.camera);
      }
    } finally { r.autoClear = saved.clear; end(); }
  }
  try {
    // Diagnostic lower bound: keep the city's vertex transforms and replace only
    // the named material's fragment shader. Never write back to the client.
    for (const key of spec.flat || []) {
      const m = g.streamer.mats[key];
      const { onBeforeCompile, customProgramCacheKey, onBeforeRender } = m;
      const cacheKey = customProgramCacheKey.call(m);
      restore.push(() => Object.assign(m, { onBeforeCompile, customProgramCacheKey, onBeforeRender, needsUpdate: true }));
      m.customProgramCacheKey = () => cacheKey + '-benchmark-flat';
      m.onBeforeCompile = function (shader, renderer) {
        onBeforeCompile.call(this, shader, renderer);
        shader.fragmentShader = 'void main(){gl_FragColor=vec4(0.5,0.5,0.5,1.0);}';
      };
      m.onBeforeRender = function (...args) {
        used.add(key);
        onBeforeRender.apply(this, args);
      };
      m.needsUpdate = true;
    }
    if (!live) window.__loopHook = () => { try { draw(); } catch (e) { fail(e); } };
    else {
      z.beginFrame = function (...args) { begin(); return saved.begin.apply(this, args); };
      z.renderFrame = function (...args) {
        if (live !== 'highway') camera.rotateOnWorldAxis(up, .5 * Math.sin(progress * Math.PI * 2));
        if (current) timer.begin(current);
        return saved.draw.apply(this, args);
      };
      env.recordFrame = function (...args) { end(); return saved.record.apply(this, args); };
    }
    await done;
    // Stop submitting work before draining the asynchronous queries.
    window.__loopHook = () => {};
    await timer.drain();
    if (gl.isContextLost() || g.env.quality !== (quality === 'lite' ? 'low' : quality) || r.domElement.width !== w || r.domElement.height !== h)
      throw Error('Graphics context, quality or resolution changed during the sample');
    if (g.faults.length) throw Error('Game error during benchmark: ' + JSON.stringify(g.faults));
    if (segments && !city && frames.some(f => f.tris !== segments[0] * segments[1] * 200 || f.calls !== 1))
      throw Error('Unexpected grid geometry or draw count');
    if (spec.flat?.some(key => !used.has(key))) throw Error('Material not in view: ' + spec.name);
    if (frames.length < 10 || (!spec.mobile && timer.supported && !frames.some(f => f.gpu > 0)))
      throw Error('Insufficient frames or no valid timer samples: ' + spec.name);
    const [buffers, textures] = window.__glBytes();
    return { preview, frames, width: w, height: h, buffers, textures, timer: timer.supported };
  } finally {
    clearTimeout(timeout);
    timer.end();
    z.beginFrame = saved.begin; z.renderFrame = saved.draw; env.recordFrame = saved.record;
    r.info.autoReset = saved.auto;
    r.shadowMap.enabled = saved.shadows;
    if (still && shadow === 'redraw') still.enabled = saved.still;
    for (const undo of restore) undo();
    panel?.dispose();
    if (live === 'highway') g.setMode('walk');
    // Freeze the exact same world between static trials, including while the host writes results.
    if (live) delete window.__loopHook;
    else window.__loopHook = window.benchPause;
  }
}
