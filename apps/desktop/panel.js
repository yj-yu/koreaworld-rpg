// This window and its bridge are installed files. A page served by the
// game can supply scene descriptions, never install or start a model.
const { app, BrowserWindow, ipcMain } = require('electron');
const { readFileSync } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { localAi } = require('./local-ai.js');
const file = path.join(__dirname, 'pc.html');
const url = pathToFileURL(file).href;
const { sense } = require('./street.js');

// Runs in the unprivileged game page. Do not read player identity, chat
// logs, coordinates or saves. NPC text is additional, with no game effects.
async function scene(observe) {
  const g = window.__game, r = g?.renderer, pos = g?.st?.pos;
  if (!g || !r) return {};
  const area = pos && g.areaAt?.(pos.x, pos.z);
  const region = [area?.sido, area?.gu, area?.dong].filter(Boolean).join(' ').slice(0, 68);
  const npc = typeof g.npc === 'function' ? g.npc() : g.npc;
  const id = npc?.talkingTo, person = id && npc.who?.(id);
  const name = String(person?.displayName || '').slice(0, 40);
  const h = g.clockH?.() ?? npc?.simH ?? g.hour;
  const hour = Number.isFinite(h) ? Math.floor(h % 24) : { dawn:6, morning:9, dusk:18, night:22 }[g.env?.tod] ?? 12;
  const weather = String(g.weather?.mode || 'clear').slice(0, 20);
  const result = { gpu:String(r.gpuName || '').slice(0, 128), quality:String(g.env?.quality || '').slice(0, 24),
    scale:Math.round((r.viewScale || 1) * 100), fps:g.desktopView?.fps, reason:g.desktopView?.reason,
    work:Math.round((g.workMs || 0) * 10) / 10, samples:g.desktopView?.samples?.slice(-30),
    actor:person ? String(id).slice(0, 64) : '', name, region, hour, weather };
  if (observe && person) {
    const load = name => import(new URL(name, location.href).href);
    const { buildCitizenPrompt } = await load('llm/npc-llm.js');
    const occupation = npc.occ?.(person) || person.occupation;
    result.prompt = buildCitizenPrompt({ name, region, hour, weather, age:person.age, occupation,
      register:npc.aff?.(id) >= .6 && person.age >= 19 ? 'banmal' : 'haeyo' }).slice(0, 512);
    const nearby = npc.active?.find(a => a.npc?.uuid === id) || npc.crowd?.find(a => a.npc?.uuid === id);
    if (nearby && pos) try {
      // Ask the existing PC observer for a single cue, never the resident's
      // itinerary, address or contacts. A missing calendar on an old game
      // build still leaves the original dialogue available.
      const calendar = window.__koopDetail?.calendar || {};
      if (person.plan?.length && !calendar.planAt) {
        const parts = await Promise.all(['daily-life','core','npc-story','work-day'].map(n => load('npc/' + n + '.js')));
        Object.assign(calendar, ...parts);
      }
      const row = observe(1, calendar, { npc:{ active:[nearby] }, st:{pos}, hour:h ?? hour }, null)?.people[0];
      if (row) {
        const memory = window.__koopDetail?.minds?.get(id);
        result.cue = memory?.cue || (row.waiting ? 'wait' : row.cue || row.activity);
      }
    } catch {}
  }
  return result;
}

function desktopPanel(game, isGame, ko) {
  const settings = path.join(app.getPath('userData'), 'pc-options.json');
  const ai = localAi(path.join(app.getPath('userData'), 'ai'));
  let enabled = true, panel, history = [], actor, typing = false, serial = 0;
  try { enabled = JSON.parse(readFileSync(settings, 'utf8')).detail !== false; } catch {}
  const enough = () => os.totalmem() >= 7.5 * 1024 ** 3 && os.availableParallelism() >= 4 && os.freemem() > 1024 ** 3;
  function page() {
    const w = game();
    if (w && !w.isDestroyed() && isGame(w.webContents.getURL())) return w.webContents;
  }
  async function readScene(prompt = false) {
    const wc = page();
    if (!wc) return {};
    return wc.executeJavaScript('(' + scene + ')(' + (prompt ? sense : 'null') + ')').catch(() => ({}));
  }
  function clear() {
    actor = undefined;
    history = [];
    serial++;
    if (typing) ai.close();
  }
  async function ask(sender, id, input) {
    if (typing || typeof input !== 'string' || !input.trim() || input.length > 240) return;
    typing = true;
    const ticket = ++serial;
    try {
      const s = await readScene(true);
      if (ticket !== serial || sender.isDestroyed()) return;
      const key = s.actor || '';
      if (actor !== key) { history = []; actor = key; }
      const system = s.prompt || (ko ? '한국을 여행하는 KO-OP 게임의 안내자입니다. 모르는 장소나 게임 규칙은 추측하지 마세요.' :
        'You are the in-game travel guide for KO-OP in Korea. Do not invent places or game rules.') +
        (s.region ? ' ' + s.region + ', ' + s.hour + 'h, ' + s.weather : '');
      const thoughts = {
        meal:'곧 식사할 시간입니다.', shift:'곧 일을 시작합니다.', class:'곧 수업이 있습니다.', leave:'곧 이동할 예정입니다.',
        rest:'곧 집에서 쉴 예정입니다.', hungry:'조금 배가 고픕니다.', tired:'지금 피곤합니다.', talk:'누군가와 이야기하고 싶습니다.',
        break:'잠깐 쉬고 싶습니다.', wait:'길을 건너려고 기다립니다.', home:'집에서 쉽니다.', transit:'지금 이동 중입니다.',
        work:'지금 근무 중입니다.', school:'공부 중입니다.',
        nb:'조금 전에 이웃을 만났습니다.', fam:'조금 전에 가족을 만났습니다.',
        cow:'조금 전에 직장 동료를 만났습니다.', sch:'조금 전에 학교 친구를 만났습니다.',
        rain:'비가 오니 미끄러운 길을 조심하고 있습니다.', snow:'눈길을 조심하고 있습니다.',
        fog:'안개 때문에 앞이 잘 보이지 않습니다.', witness:'거리에서 겪은 일로 아직 놀란 상태입니다. 세부 내용은 추측하지 마세요.',
      };
      const cues = ko ? thoughts : {
        meal:'A meal is coming up.', shift:'Your shift is about to start.', class:'Class starts soon.', leave:'You need to leave soon.',
        rest:'You will rest at home soon.', hungry:'You feel hungry.', tired:'You feel tired.', talk:'You want company.',
        break:'You could use a break.', wait:'You are waiting to cross.', home:'You are resting at home.', transit:'You are in transit.',
        work:'You are at work.', school:'You are studying.',
        nb:'You just saw a neighbour.', fam:'You just saw family.',
        cow:'You just met a coworker.', sch:'You just met a schoolmate.',
        rain:'You are watching your step in the rain.', snow:'You are watching your step in the snow.',
        fog:'Visibility is poor in the fog.', witness:'A recent street incident startled you. Do not invent details.',
      };
      const cue = Object.hasOwn(cues, s.cue) ? ' ' + cues[s.cue] : '';
      const user = { role:'user', content:input.trim() };
      const messages = [{ role:'system', content:system + cue + (ko ? ' 한국어 한두 문장으로 짧게 대답하세요.' : ' Answer only in English in one or two short sentences.') },
        ...history, user];
      const text = await ai.run('chat', id, messages, line => {
        if (serial === ticket && !sender.isDestroyed()) sender.send('koop:words', line);
      });
      if (!text || ticket !== serial) return;
      history = [...history, user, { role:'assistant', content:text.slice(0, 320) }].slice(-4);
      return { text, actor:key, name:s.name };
    } finally { typing = false; }
  }
  ipcMain.handle('koop:pc', async (e, action, id, value) => {
    if (e.sender !== panel?.webContents || e.senderFrame !== e.sender.mainFrame || e.senderFrame?.url !== url) return;
    if (action === 'state') {
      const [s, a] = await Promise.all([readScene(), ai.state()]);
      return { ko, enabled, scene:s, ai:a };
    }
    if (action === 'detail' && typeof id === 'boolean') {
      await fs.writeFile(settings, JSON.stringify({detail:id}), {mode:0o600});
      enabled = id;
      await page()?.executeJavaScript("window.dispatchEvent(new Event('koop:detail-" + (id ? 'on' : 'off') + "'))").catch(() => {});
      return;
    }
    if (action === 'cancel') { serial++; ai.close(); return; }
    if (action === 'reset') { clear(); return; }
    if (id !== 'small' && id !== 'large') return;
    if (action === 'chat') return ask(e.sender, id, value);
    if (action === 'install' || action === 'remove') { clear(); await ai.run(action, id); }
  });
  function show() {
    const parent = game();
    if (!parent || parent.isDestroyed()) return;
    if (panel) { panel.show(); panel.focus(); return; }
    panel = new BrowserWindow({
      parent, width:870, height:630, minWidth:740, minHeight:540, show:false,
      backgroundColor:'#0b1019', title:ko ? 'KO-OP PC 설정' : 'KO-OP PC settings',
      webPreferences:{ preload:path.join(__dirname, 'panel-preload.js'), sandbox:true, contextIsolation:true, nodeIntegration:false },
    });
    panel.setMenu(null);
    panel.webContents.setWindowOpenHandler(() => ({action:'deny'}));
    panel.webContents.on('will-navigate', e => e.preventDefault());
    panel.once('ready-to-show', () => panel?.show());
    panel.once('closed', () => { clear(); ai.unload(); panel = null; });
    panel.loadFile(file);
  }
  app.on('before-quit', () => ai.close());
  return {
    menu:{ label:ko ? 'PC 설정 및 로컬 AI...' : 'PC settings and local AI...', accelerator:'F8', click:show },
    get detail() { return enabled; }, get enough() { return enough(); },
  };
}
module.exports = { desktopPanel };
