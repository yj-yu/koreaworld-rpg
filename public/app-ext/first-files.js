// The files of the first minute, asked for in the order the player notices them: the own body and the people, then
// the cars. It begins on the start screen, where the line is free. The modules ask for the same addresses later and
// find them in the browser's cache, so nothing here is ever needed for the game to work.
// when(step, max) lets something else wait for its turn: 'body' and 'cars' mean those files are in, 'calm' that all of them and the
// city around the player are. max is the longest wait in ms, counted from the call: on a line that never gets quiet everything still comes.
const B = document.baseURI, at = f => new URL(f, B).href, low = { priority: 'low' };
const wait = ms => new Promise(ok => setTimeout(ok, ms));

const read = async (f, as) => {
  const r = await fetch(at(f), low);
  if (!r.ok) throw Error(f + ' ' + r.status);
  return as === 'json' ? r.json() : void await r.arrayBuffer(); // read to the end, or the cache keeps nothing
};
// A module with everything it imports, as files only. Running it here could be too early: many need what the bundle hands over first.
const seen = new Set();
async function code(url) {
  if (seen.has(url)) return;
  seen.add(url);
  const text = await (await fetch(import.meta.resolve(url), low)).text();
  await Promise.allSettled([...text.matchAll(/(?:from|import)\s*["'`](\.[^"'`]+)["'`]/g)].map(m => code(new URL(m[1], url).href)));
}
const all = list => Promise.allSettled(list.map(f => /\.js$/.test(f) ? code(at(f)) : read(f)));

async function people() {
  const [{ wanted }, { createShelf }] = await Promise.all([import(at('people/switch.js')), import(at('people/pack.js'))]);
  if (!wanted()) return;
  const drawing = all(['people/player.js', 'people/stage.js']);
  const shelf = await createShelf('people-packs/').ready, f = (n, type, small) => 'people-packs/' + shelf.path(n, type, small);
  await all([...['hairline', 'marks', 'strand', 'close', 'eye', 'weave-pores'].map(n => f(n, 'webp', true)), f('faces', 'kpl')]);
  await Promise.all([drawing, all([f('body-f', 'kpl'), f('body-m', 'kpl')])]);
}

const busy = () => { const s = globalThis.__game?.streamer?.stats?.(); return !s || s.inFlight || s.queued; };
const done = {}, step = {};
let quiet;
for (const k of ['body', 'cars']) step[k] = new Promise(ok => { done[k] = ok; });
async function calm() {
  await step.cars;
  for (let i = 0; i < 150 && busy(); i++) await wait(400); // one look at the city for all who wait, for a minute at most
}
export const when = (k, max) => Promise.race([k === 'calm' ? quiet ||= calm() : step[k], wait(max)]);

const built = !!document.querySelector('script[type=importmap]'); // the start pack of the cars is made by the build
let begun;
export const start = () => begun ||= (async () => {
  globalThis.__koopWhen = when;
  // Someone who saves data may never press start.
  if (navigator.connection?.saveData) await new Promise(ok => document.getElementById('start')?.addEventListener('click', ok, { once: true }));
  const jobs = {
    // The own body and the citizens wear the same packs.
    body: () => Promise.allSettled([all(['avatar/avatar.js', 'avatar/avatar-style.css', 'avatar-assets/manifest.json', 'npc/npc.js',
      'data/npc/seoul-citizens.json', 'data/npc/templates.json', 'data/npc/routines.json', 'avatar-assets/motion.bin']), people()]),
    cars: () => all([built ? 'models/traffic-core.fmb' : 'models/traffic-pack.fmb', 'data/traffic-meta.json', 'data/road-links.json', 'data/side-roads.json']),
  };
  for (const k in jobs) { try { await jobs[k](); } catch (e) { console.warn('[first files]', e); } done[k](); }
})();
