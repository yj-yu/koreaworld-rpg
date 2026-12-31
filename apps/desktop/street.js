// Only the installed game assembles this code. The page and its dedicated
// worker run without Node, IPC, credentials, disk access or a model server.
const { existsSync } = require('node:fs');
const path = require('node:path');
const root = existsSync(path.join(__dirname, 'world', 'detail.mjs')) ?
  path.join(__dirname, 'world') : path.resolve(__dirname, '../../tools/pc/world');
const { profile, installDetail, residentReply } = require(path.join(root, 'detail.mjs'));
const { installConversations } = require(path.join(root, 'conversations.mjs'));
const { sense, showMinds } = require(path.join(root, 'mind-scene.mjs'));
const { streetMemory, mindBudget, residentVoice } = require(path.join(root, 'street-memory.mjs'));
const patrolPath = path.join(__dirname, 'world', 'road-patrol.js');
const { createRoadPatrol } = require(existsSync(patrolPath) ? patrolPath : '../../public/traffic-ext/road-patrol.js');
const { sceneLights } = require('./scene-lights.js');
const { residentDetail } = require('./residents.js');
const { footMarks } = require('./footsteps.js');
const { captureLoad } = require('./capture.js');

function workerMain(memory, limits, voice) {
  const city = memory(limits, undefined, undefined, voice());
  self.onmessage = async ({ data }) => {
    try {
      const rows = await city.sample(data);
      self.postMessage({ rows, stats:city.stats() });
    } catch { self.postMessage(null); }
  };
}

// Installed copies may open an earlier web pack. Join its dispatcher once,
// only at a collision and only while the same incidents service still owns
// the crew. When the web pack supplies this rule there are no extra imports.
function roadBridge(page, make, read = href => import(href)) {
  let owner, added, remove, pending, retry = 0, closed = false;
  function reset() {
    pending = null; remove?.(); added?.dispose();
    owner = added = remove = null; retry = 0;
  }
  page.addEventListener('pagehide', () => { closed = true; reset(); }, { once:true });
  return async function update(g) {
    const d = g.traffic?.dispatch, incidents = page.__koopIncidents, events = page.__koopStreetEvents;
    if (owner && owner !== d) reset();
    if (closed || page.__koopApp !== 'desktop' || page.__game !== g || !d?.open || !d.add ||
        !incidents?.crew || !incidents.jobs || !incidents.stats || !d.services?.includes(incidents) ||
        d.roadside || incidents.roadside || pending || !events?.any || page.performance.now() < retry) return;
    const relevant = () => events.live().some(e => (e.kind === 'crash' || e.kind === 'hit') &&
      Math.hypot(e.x - g.st.pos.x, e.z - g.st.pos.z) < 150);
    if (!g.st?.pos || !relevant()) return;
    owner = d;
    const load = pending = {};
    try {
      const [people, kit] = await Promise.all(['npc/citizen-double.js','traffic-ext/tow-kit.js']
        .map(file => read(new URL(file, page.location.href).href)));
      if (closed || pending !== load || page.__game !== g || page.__koopIncidents !== incidents ||
          d !== g.traffic?.dispatch || !d.services.includes(incidents) || d.roadside || incidents.roadside ||
          !relevant() || typeof people.officerWear !== 'function' || typeof kit.createProps !== 'function') return;
      added = d.open(c => make(c, incidents, { officerWear:people.officerWear, createProps:kit.createProps }));
      remove = d.add(added);
    } catch {
      if (pending === load) { reset(); retry = page.performance.now() + 5000; }
    } finally { if (pending === load) pending = null; }
  };
}

// Keep the public game's population, fleet, services and navigation slice.
// A fixed prediction horizon must not fluctuate with rendering or recording.
function streetScript(enough, hardware = profile()) {
  const tier = enough ? hardware : profile('mini');
  const limits = mindBudget(tier);
  const counts = [4, ...['mini','full','ultra'].map(name => mindBudget(profile(name)).count)];
  const budget = { ...profile('shared'), level:tier.level, name:tier.name, horizon:enough ? tier.horizon : 0 };
  const worker = '(' + workerMain + ')(' + streetMemory + ',' + JSON.stringify(limits) + ',' + residentVoice + ')';
  return '(' + desktopStreet + ')(window,' + [installDetail, sense, showMinds, captureLoad,
    JSON.stringify(budget), JSON.stringify(worker), JSON.stringify(counts), roadBridge, createRoadPatrol,
    sceneLights, residentReply, residentDetail, footMarks, tier.level>=2 ? installConversations : 'null'].join(',') + ')';
}

function desktopStreet(page, install, observe, present, load, budget, source, counts, bridge, patrol, lighting, reply, faces, steps, turns) {
  const early = page.__koopDetail;
  if (page !== page.top || early && !early.desktopPending) return;
  install({ budget:Object.freeze(budget), early, session:sessionFor }, reply);
  const layer = page.__koopDetail;
  if (!layer) return;
  const roads = bridge?.(page, patrol);
  const view = { horizon:budget.horizon, session:0, limit:0, samples:0, people:0, status:'idle' };
  let worker, pending, generation = 0, failed = false, calendar = false, recording = false;
  let next = 0, stable = 0, previous, partner, owner, journal;
  // The scene owns the GPU buffers. No independent animation loop and no
  // effect on call eligibility or driving at any graphics setting.
  const reduced = page.matchMedia?.('(prefers-reduced-motion: reduce)');
  const actors = new Map(), residents = faces?.(layer,allow,budget.level,steps,turns);
  let ownerDispatch, lights, removeLights, headroom = false;
  function allow(g) {
    return headroom && !closed && page.__game === g && page.__koopApp === 'desktop' &&
      g.desktopView?.active && !g.st.metro && g.st.mode !== 'fly' && !g.interact?.inside &&
      !g.st.home?.active && !page.__loopHook && !page.document.hidden && !recording && !reduced?.matches;
  }
  function detach() {
    residents?.release();
    removeLights?.(); lights?.dispose();
    ownerDispatch = lights = removeLights = null;
  }
  function shine(g) {
    const d = g.traffic?.dispatch;
    if (ownerDispatch && ownerDispatch !== d) detach();
    const pressure = g.desktopView?.active && load(page);
    headroom = pressure === 'fast' || pressure === 'normal';
    residents?.update(g,actors);
    if (!lighting || !allow(g)) { lights?.release(); return; }
    if (lights || !d?.add || !d.open) return;
    const layer = d.open(c => c.THREE?.InstancedBufferAttribute && c.scene && c.agents &&
      lighting(c,allow,Math.min(4,budget.level+1)));
    if (layer) {
      ownerDispatch = d; lights = layer; removeLights = d.add(layer);
      g.desktopView.emergency = layer.info;
    }
  }
  // The game has already fetched the character and car packs at the
  // title. On PCs with memory to spare, use its own memoized traffic
  // task while the player chooses a start. Never wait for it on input,
  // build another graph, start a simulation clock or run a second loop.
  let first, preparing = false, requested = !budget.horizon, closed = false;
  function canPrepare(g) {
    return page.__koopApp === 'desktop' && page.__game === g && !g.worldFrames &&
      !page.document.hidden && !page.__loopHook && !page.navigator?.connection?.saveData &&
      !page.__koopWork?.pending && page.document.getElementById('loading')?.classList.contains('ld-ready') &&
      g.renderer?.isWebGLRenderer && !g.renderer.ownsPace && !g.made('traffic');
  }
  async function prepare(g, read = href => import(href)) {
    if (requested || preparing || !page.__koopWhen || !page.requestIdleCallback ||
        typeof g.made !== 'function' || typeof g.ensureTraffic !== 'function') return;
    preparing = true;
    try {
      if (!canPrepare(g)) return;
      first ??= await read(new URL('app-ext/first-files.js', page.location.href).href);
      // Use the exact module already running in this pack. An older
      // copy or a new release in flight keeps the original startup.
      if (first.when !== page.__koopWhen || !first.arrived('cars')) return;
      const idle = await new Promise(done => page.requestIdleCallback(done));
      if (requested || idle.timeRemaining() < 6 || !canPrepare(g)) return;
      requested = true;
      await g.ensureTraffic();
      // Initialize the empty worker before a long first draw, if still
      // on the title screen. No observation is made before entry.
      if (!closed && !worker && !failed && !g.worldFrames && page.__game === g &&
          page.document.getElementById('loading')?.classList.contains('ld-ready') && !page.document.hidden) start();
    } catch { requested = true; } // shared modelTask retries on normal entry
    finally { preparing = false; }
  }
  function pause() {
    headroom = false; lights?.release(); residents?.release();
    if (view.people) present([],actors);
    view.people = view.limit = stable = next = 0;
    view.status = failed ? 'offline' : 'idle';
    generation++;
  }
  function close() {
    pause();
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
    }
    worker = pending = undefined;
  }
  function stop(reason) { view.error = reason; failed = true; close(); }
  const body = g => g.residentBody?.person?.uuid ?? g.npc?.life?.n?.uuid;
  // F8 can be opened between street samples or while the worker is off.
  // Invalidate both kinds of memory together, even on a journal reload or
  // a quick switch to a different body talking to the same person.
  function sessionFor(g) {
    const npc = g.npc, who = body(g), book = npc?.social?.journal;
    if (npc !== previous || owner !== who || book !== journal) {
      if (previous) close();
      else pause(); // Keep the empty worker prepared during loading.
      view.session++;
      previous = npc; owner = who; journal = book;
      view.memory = partner = undefined;
    }
    return view.session;
  }
  // A single shader upload can hold the renderer after a worker has
  // already answered. Accept that reply only in the same, nearly still
  // scene. The position stays on this side of the worker boundary.
  function unchanged(g, sent, age) {
    const p = g.st?.pos, frames = g.worldFrames - sent.frame;
    return age < 60000 && frames >= 0 && frames < 8 && p &&
      (p.x - sent.x) ** 2 + (p.y - sent.y) ** 2 + (p.z - sent.z) ** 2 < 16;
  }
  function receive({ data }) {
    const sent = pending, g = page.__game;
    pending = null;
    if (!sent || !data) return stop('reply');
    const age = page.performance.now() - sent.at;
    if (sent.generation !== generation || !g || sessionFor(g) !== sent.session ||
        page.document.hidden || g.st?.mode !== sent.mode || g.st?.metro ||
        age > 4500 && !unchanged(g, sent, age)) return pause();
    view.people = present(data.rows,actors);
    view.samples++;
    view.memory = data.stats;
  }
  function start() {
    const url = page.URL.createObjectURL(new page.Blob([source], { type:'text/javascript' }));
    try {
      worker = new page.Worker(url, { name:'KO-OP residents' });
      worker.onmessage = receive;
      worker.onerror = worker.onmessageerror = () => stop('worker');
    } finally { page.URL.revokeObjectURL(url); }
  }
  async function readCalendar() {
    // Use the live game's own selectors. Old packs can still report visible
    // actions and street events even when they lack the schedule helpers.
    try {
      import(new URL('npc/citizen-ties.js',page.location.href).href).then(ties=>{
        Object.assign(layer.calendar,{sameLevel:ties.sameLevel,censusTie:ties.censusTie,introductionTie:ties.introductionTie});
      }).catch(()=>{});
      const [daily, core, story, day] = await Promise.all(['daily-life','core','npc-story','work-day']
        .map(name => import(new URL('npc/' + name + '.js', page.location.href).href)));
      const read = daily.createNeedsReader?.();
      Object.assign(layer.calendar, { cache:read ? undefined : new WeakMap(),
        dailyNeeds:read || daily.dailyNeeds, sleepPeriod:daily.sleepPeriod,
        planAt:core.planAt, storyRole:story.storyRole, isMealActivity:day.isMealActivity,
        npkTrait:core.npkTrait, getNpcTemplates:core.getNpcTemplates });
    } catch {}
  }
  function sample(g) {
    if (g.desktopView) g.desktopView.street = view;
    const session = sessionFor(g);
    if (failed) return;
    const npc = g.npc, now = page.performance.now();
    if (!npc?.active || !g.st?.pos || g.st.mode === 'fly' || g.st.metro || page.document.hidden) return pause();
    if (pending) {
      // A stalled compositor can take seconds to deliver even the first
      // message. Discard stale observations in receive, independently of
      // the longer watchdog for a worker that never answers.
      const age = now - pending.at;
      if (age >= 60000 || age > 10000 && g.worldFrames - pending.frame >= 120) {
        if (view.restarts) stop('timeout');
        else { view.restarts = 1; close(); }
      }
      return;
    }
    const pressure = load(page);
    const constrained = recording || pressure !== 'fast' && pressure !== 'normal';
    stable = constrained ? 0 : Math.min(8, stable + 1);
    const level = stable >= 8 ? budget.level : stable >= 4 ? Math.min(2, budget.level) : 1;
    const slow = pressure === 'slow' || pressure === 'low' || !budget.horizon;
    view.limit = counts[slow ? 0 : level];
    view.status = recording ? 'recording' : constrained ? 'light' : 'active';
    // Don't make a newly selected partner wait for an ambient sample.
    if (now < next && partner === npc.talkingTo) return;
    partner = npc.talkingTo;
    next = now + (slow ? 4000 : constrained ? 3000 : 1500);
    const scene = observe(view.limit);
    if (!scene?.people.length) {
      if (view.people) present([],actors);
      view.people = 0;
      return;
    }
    if (!worker) start();
    if (!calendar) { calendar = true; void readCalendar(); }
    const { x, y, z } = g.st.pos;
    pending = { at:now, generation, session, mode:g.st.mode, frame:g.worldFrames, x, y, z };
    worker.postMessage(scene);
  }
  page.addEventListener('koop:recording-on', () => { recording = true; stable = 0; lights?.release(); residents?.release(); });
  page.addEventListener('koop:recording-off', () => { recording = false; });
  page.addEventListener('pagehide', () => { closed = requested = true; detach(); close(); }, { once:true });
  return { prepare, pause, update(g) {
    roads?.(g).catch(() => {});
    try { sample(g); } catch { stop('sample'); }
    try { shine(g); } catch { detach(); }
  } };
}

module.exports = { streetScript, desktopStreet, sense, roadBridge, residentReply, residentVoice };
