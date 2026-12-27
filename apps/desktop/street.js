// Only the installed game assembles this code. The page and its dedicated
// worker run without Node, IPC, credentials, disk access or a model server.
const { existsSync } = require('node:fs');
const path = require('node:path');
const root = existsSync(path.join(__dirname, 'world', 'detail.mjs')) ?
  path.join(__dirname, 'world') : path.resolve(__dirname, '../../tools/pc/world');
const { profile, installDetail } = require(path.join(root, 'detail.mjs'));
const { sense, showMinds } = require(path.join(root, 'mind-scene.mjs'));
const { streetMemory, mindBudget } = require(path.join(root, 'street-memory.mjs'));
const { captureLoad } = require('./capture.js');

function workerMain(memory, limits) {
  const city = memory(limits);
  self.onmessage = async ({ data }) => {
    try {
      const rows = await city.sample(data);
      self.postMessage({ rows, stats:city.stats() });
    } catch { self.postMessage(null); }
  };
}

// Keep the public game's population, fleet, services and navigation slice.
// A fixed prediction horizon must not fluctuate with rendering or recording.
function streetScript(enough, hardware = profile()) {
  const tier = enough ? hardware : profile('mini');
  const limits = mindBudget(tier);
  const counts = [4, ...['mini','full','ultra'].map(name => mindBudget(profile(name)).count)];
  const budget = { ...profile('shared'), level:tier.level, name:tier.name, horizon:enough ? tier.horizon : 0 };
  const worker = '(' + workerMain + ')(' + streetMemory + ',' + JSON.stringify(limits) + ')';
  return '(' + desktopStreet + ')(window,' + [installDetail, sense, showMinds, captureLoad,
    JSON.stringify(budget), JSON.stringify(worker), JSON.stringify(counts)].join(',') + ')';
}

function desktopStreet(page, install, observe, present, load, budget, source, counts) {
  const early = page.__koopDetail;
  if (page !== page.top || early && !early.desktopPending) return;
  install({ budget:Object.freeze(budget), early });
  const layer = page.__koopDetail;
  if (!layer) return;
  const view = { horizon:budget.horizon, limit:0, samples:0, people:0, status:'idle' };
  let worker, pending, generation = 0, failed = false, calendar = false, recording = false;
  let next = 0, stable = 0, previous, partner, owner;
  function pause() {
    if (view.people) present([]);
    view.people = view.limit = stable = next = 0;
    view.status = failed ? 'offline' : 'idle';
    generation++;
  }
  function close() {
    pause();
    worker?.terminate();
    worker = pending = undefined;
  }
  function stop() { failed = true; close(); }
  const body = g => g.residentBody?.person?.uuid ?? g.npc?.life?.n?.uuid;
  function receive({ data }) {
    const sent = pending, g = page.__game;
    pending = null;
    if (!sent || !data) return stop();
    if (sent.generation !== generation || !g || g.npc !== sent.npc || body(g) !== sent.owner ||
        page.document.hidden || page.performance.now() - sent.at > 4500) return pause();
    view.people = present(data.rows);
    view.samples++;
    view.memory = data.stats;
  }
  function start() {
    const url = page.URL.createObjectURL(new page.Blob([source], { type:'text/javascript' }));
    try {
      worker = new page.Worker(url, { name:'KO-OP residents' });
      worker.onmessage = receive;
      worker.onerror = worker.onmessageerror = stop;
    } finally { page.URL.revokeObjectURL(url); }
  }
  async function readCalendar() {
    // Use the live game's own selectors. Old packs can still report visible
    // actions and street events even when they lack the schedule helpers.
    try {
      const [daily, core, story, day] = await Promise.all(['daily-life','core','npc-story','work-day']
        .map(name => import(new URL('npc/' + name + '.js', page.location.href).href)));
      Object.assign(layer.calendar, { dailyNeeds:daily.dailyNeeds, sleepPeriod:daily.sleepPeriod,
        planAt:core.planAt, storyRole:story.storyRole, isMealActivity:day.isMealActivity });
    } catch {}
  }
  function sample(g) {
    if (g.desktopView) g.desktopView.street = view;
    if (failed) return;
    const npc = g.npc, now = page.performance.now(), who = body(g);
    if (npc !== previous || owner !== who) {
      pause();
      previous = npc; owner = who;
    }
    if (!npc?.active || !g.st?.pos || g.st.mode === 'fly' || g.st.metro || page.document.hidden) return pause();
    if (pending) {
      // At most one sample in transit. A wedged worker never blocks play.
      if (now - pending.at > 10000) stop();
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
      if (view.people) present([]);
      view.people = 0;
      return;
    }
    if (!worker) start();
    if (!calendar) { calendar = true; void readCalendar(); }
    pending = { at:now, generation, npc, owner:who };
    worker.postMessage(scene);
  }
  page.addEventListener('koop:recording-on', () => { recording = true; stable = 0; });
  page.addEventListener('koop:recording-off', () => { recording = false; });
  page.addEventListener('pagehide', close, { once:true });
  return { pause, update(g) { try { sample(g); } catch { stop(); } } };
}

module.exports = { streetScript, desktopStreet, sense };
