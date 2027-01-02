import { ageMix } from './region-ages.js';
import { acknowledgeHello, bondGreeting, needsSpace, finishFriendWalk, friendIds, inviteOnFoot, reunionWalk, tableCompanion, mealRoute, orderStop, atMealDoor, stepMealWait } from './bond-greeting.js';
import { footShade } from './foot-shade.js';
import { streamArea, streamWalks, walkwayY } from './stream-walks.js';
import { gate, parkArtist, songOffer, stepSong } from './step-song.js';
import { createAudienceWave } from './audience-wave.js';
import { destinations, walkingPoint, selectedStop, outingWelcome, placeStationGuide, nextCorner, atCorner, entryCorner, waterHint } from './outing.js';
import { outingGuide } from './outing-path.js';
import { clearForChat, canStop, sameLevel, canPauseForChat, inConversation, canApologize, settleBump, streetDeeds, seeGuest, faceGuest } from './citizen-ties.js';
import { homeWords, apologyGreetings, apologyLine, streetIntroduction, promiseWelcome, witnessLine } from './memory-lines.js';
import { memoryStorage } from './memory-storage.js';
import { bodyWriter } from '../god/body-selection.js';
import { exchangeNews, confideOnce, introduceNeighbour, localPair, canWaveBack, canWelcome, canThankForSeat, playerMeeting, leaveMeeting, endMeetings, greetingGain } from './citizen-memory.js';
import { onlineHour, advanceLife } from './daily-life.js';
import { companionTurn, pavementOffset, schedulePace, streetPace, tempWalk, wxWalk, SNOW_UMB } from './pace.js';
import { idleCue, meetStride, stepGait, stepPosture, turnStride } from './gait.js';
import { laugh, LAUGH_R } from './laugh-sound.js';
import { pickStyle, styPose, switchOk, STY, strideOf, paceOf, pushesStroller, seatPhoneOn, pullsTrolley, seatCross, shopBag, smokes, smokeBeat, SLEEVE, sleeveShare, longSleeve, PUFF, puffOf, BEANIE, beanieShare, SCARF, scarfShare, coupleHold, PAD, padOf, MASK, maskShare, masked, grpPace, takeoutCup, crossLook } from './walk-style.js';
import { hypot as hy } from '../lib/hyp.js';
import { sunPhase } from '../lib/sun-times.js';
import { street } from './street-events.js';
import { witness } from '../life/witness.js';
import { createCallers } from '../life/callers.js';
import { createWalkerCallers } from './ambient-callers.js';
import { createReacts } from './street-reacts.js';
import { createSirens } from './sirens.js';
import { memorialMinute } from './memorial-minute.js';
import { createWalkerFights } from './ambient-fight.js';
import { reachable, noWall } from '../life/blow.js';
import { createDread } from './dread.js';
import { createGreetBack, MOST } from './greet-back.js';
import { createRoomHost } from './room-reacts.js';
import { createBubble, sayAt, aboard } from './speech-bubble.js';
import { createStreetScenes } from './street-scenes.js';
import { createShopDoor } from '../interact/shop-door.js';
import { openings } from '../interact/bins.js';
// 시민(NPC) 관리자. Vite 번들 밖 모듈(lazy-entry의 extMod('npc')로 처음 쓸 때 받는다). 번들 함수와 three.js는 globalThis.__koopLib로 받고, CSS는 번들에 남는다.
import { drivingBody, touch, strikePerson, stepFall } from '../traffic-ext/street-contact.js';
import { casualties as CA, harmOf, STREET } from '../life/casualties.js';
const { THREE, SEOUL_DONGS, assetUrl, segProj, mkEl, ldJ, svJ: persist, n3, getSh, wanted, lifeText, FleetSpecs } = globalThis.__koopLib;
import {
  MemoryStream, NemotronBridge, selectHonorificRegister, hashString, HONORIFIC_REGISTERS,
  setNpcTemplates, fmtTpl, socSay, fmtClk, fmtA, computeSpawnWeight, evalHab, sidewalkFlowMultiplier,
  expandMultiGenRoster, SocialEngine, applyWorldEvents, cl, rd, isKid, addMem, npkTrait, mkO, pickCitizenArchetype, fitLook, freeProfile, spkTp,
  getArchetypeCadence, realHs, realSpd, stepWalkPhase, pickCrowdArchetype, stepNeighborGreeting, planAt, getDistrictCrowdWeights, stepTrack,
  setSchoolDay, setRestDay, setKidsDay, kidsDay, inClass,
} from './core.js';
import { createCitizenDensity, crowdMix, isWeekend, tempCrowd } from './citizen-density.js';
import { weekday } from '../traffic-ext/nightlife.js';
import { breakNow, lunarPhase, suneungNow } from '../lib/kr-holidays.js';
import { paintedCrossings, crossingIndex, zebraLinks, crossingClear, onCrossing, fitsKerb, cutAtZebras } from './crosswalk.js';
import { sidewalkQueue } from './sidewalk-queue.js';
import { createNotice, showOf } from './notice-player.js';
import { faceCommute, commuteTurn, createHomeProbes, passed, trimAlleys, retracePark, pedestrianFlow, pedestrianLink, pedestrianRoute, sidewalkCourtesy, rainWalk, recentRain, walkGreeting, canJoinWalk, canPauseAlone, pauseAtWaypoint, offerRoom, MEET_STREET, FRIEND_STREET, OTHER_STREET, SHARED_STREET, isWalkOffer } from './walking.js';
import { dialectFor } from './dialect.js';
import { createRegionalCitizens } from './regional-citizen.js';
import { NOBODY, lookFor, stepGuest } from './citizen-avatar.js';
import { loadNamed, makeNamed, saveNamedLook } from './named-citizen.js';
import { attachRoutine, dayKey, planForDay, startDay } from './work-day.js';
import { gameNow } from '../lib/game-day.js';
import { cityRules, cityRulesPath } from '../lib/city-rules.js';
import { holidays, strongest, students } from '../people/campus.js';
import { wanted as peopleOn, onGiveUp, giveUp, trouble, reason as peopleAway } from '../people/switch.js';
export { lookFor };

const { min, max, sin, cos, atan2, abs, round, floor, sqrt } = Math;
const CS = 500, D = document;
const LAUGH = ['하하', '아하하', '후후']; // 듣다가 웃는 사람의 짧은 말풍선
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const show = (e, v) => { e.style.display = v ? 'block' : 'none'; }, cls = (e, c, v) => e?.classList.toggle(c, !!v);
const d2 = (ax, az, bx, bz) => hy(ax - bx, az - bz);
const turn = (a, dx, dz, k) => {
  const delta = atan2(dx, dz) - a.yaw;
  a.yaw += (abs(delta) <= Math.PI ? delta : atan2(sin(delta), cos(delta))) * k;
};

// Every street citizen gets all its fields at once, in one order, so all of them share one object layout. Fields added one by one
// over the walk (a few hundred names across behaviours) pushed each object into the engine's slow dictionary mode, where every read
// is a hash lookup. Undefined reads as before; a field not listed here still works, it is only stored the slower way.
// _held: nobody is drawn yet, so nothing they carry is drawn either (citizen-avatar.js).
function Citizen() {
  this.arch = undefined; this.hs0 = undefined; this.gu = undefined; this.spd = undefined; this.hM = undefined; this.p = undefined;
  this.hs = undefined; this.avatar = undefined; this.look = undefined; this.carry = undefined; this.bagHand = undefined; this.wf = undefined;
  this.c = undefined; this.lk = undefined; this.lat = undefined; this.lon = undefined; this.ch = undefined; this.pts = undefined;
  this.vi = undefined; this.d = undefined; this.ln = undefined; this.x = undefined; this.z = undefined; this.sw = undefined; this.yaw = undefined;
  this.zone = undefined; this._tv = undefined; this.activity = undefined; this.npc = undefined; this.spawnTag = undefined; this._walk = undefined;
  this._gy = undefined; this.hih = undefined; this._tx = undefined; this._tz = undefined; this._red = undefined; this._lrOn = undefined;
  this.psT = undefined; this._clear = undefined; this._pace = undefined; this.restIn = undefined; this.gesture = undefined;
  this.gaitMode = undefined; this.gaitSpeed = undefined; this._syT = undefined; this._syX = undefined; this._syZ = undefined; this.y = undefined;
  this.circle = undefined; this.murmur = undefined;
  this._idx = undefined; this.chat = undefined; this.gzT = undefined; this.hdY = undefined; this.sq = undefined; this.up = undefined;
  this.spd0 = undefined; this.pq = undefined; this.nodWeight = undefined; this.lauW = undefined; this.lauT = undefined; this.wsT = undefined;
  this.xl = undefined; this.sph = undefined; this.strl = undefined; this.wet = undefined; this.vis = undefined; this.trl = undefined;
  this.sbg = undefined; this.buy = undefined; this.nocup = undefined; this.tps = undefined; this.wsN = undefined; this.ws = undefined; this.wsPh = undefined; this.wsK = undefined;
  this.wsV = undefined; this.sbH = undefined; this.smH = undefined; this.smP = undefined; this.hH = undefined;
  this._cx = undefined; this._cz = undefined; this._sx = undefined; this._sz = undefined;
  this._pairNow = undefined; this.restYaw = undefined; this.ph = undefined; this.smk = undefined; this._sk = undefined; this._crossWalk = undefined;
  this._mm = undefined; this._mw = undefined; this._ms = undefined; this._avT = undefined; this._avX = undefined; this._avZ = undefined; this._slw = undefined; this._tbT = undefined; this._wkT = undefined; this._nv = undefined; this._np0 = undefined; this._nr = undefined; this._nt = undefined; this._su = undefined; this._cid = undefined; this.isCrowd = undefined; this.wt = undefined; this.st = undefined; this._st = undefined;
  this.fadeTime = undefined; this.fadeMode = undefined; this.fadePhase = undefined; this.idlePhase = undefined; this.fadeWeight = undefined;
  this._sj = undefined; this._rb = undefined; this.ab = undefined; this._rd = undefined; this._own = undefined; this._pk = undefined; this._sdT = undefined;
  this._paceX = undefined; this._paceZ = undefined; this.restSeed = undefined; this.lastCue = undefined; this.cueEnd = undefined;
  this._g = undefined; this.weight = undefined; this.target = undefined; this.regime = undefined; this.clusterId = undefined;
  this.placeLabel = undefined; this._escort = undefined; this.hl = undefined; this._gk = undefined; this._at = undefined; this._nk = undefined;
  this._jog = undefined; this._rush = undefined; this._brisk = undefined; this.pCh = undefined; this.sit = undefined; this.job = undefined;
  this._sd = undefined; this._wt0 = undefined; this._wh = undefined; this._esc = undefined; this._ed = undefined; this._ex = undefined;
  this._ez = undefined; this.grT = undefined; this.grW = undefined; this.grCd = undefined; this._gr = undefined; this.grBow = undefined; this._np = undefined; this._led = undefined; this.rl = undefined;
  this.xg = undefined; this.lrT = undefined; this.hurN = undefined; this.hur = undefined; this.wsP = undefined; this.wsB = undefined;
  this._bus = undefined; this.buskLift = undefined; this.sbS = undefined; this._arc = undefined; this.wv = undefined; this.waveAge = undefined; this._lodT = undefined;
  this.mo = undefined; this.soloCanopy = undefined; this.coverAt = undefined; this.coverOwner = undefined; this.coverPhase = undefined;
  this.shade = undefined; this._umb = undefined; this.b5 = undefined; this.sr = undefined; this.md = undefined; this.pqP = undefined;
  // notice-player.js: head until, body until, gesture and its end, pace and its end, not again before, run past, spectacle seen,
  // sidestep velocity, its side, turned shoulder until, on the way to help, hop
  this.ntL = undefined; this.ntF = undefined; this.ntG = undefined; this.ntT = undefined; this.ntV = undefined; this.ntVt = undefined;
  this.ntC = undefined; this.ntP = undefined; this.ntI = undefined; this.ntX = undefined; this.ntZ = undefined; this.ntU = undefined;
  this.ntD = undefined; this.ntB = undefined; this.ntH = undefined; this.ntJ = undefined;
  // sirens.js, dread.js, greet-back.js
  this.snR = undefined; this.snT = undefined; this.snN = undefined; this.frN = undefined; this.gbN = undefined; this.gbC = undefined;
  this.gP = undefined; this._cp = undefined; this.gm = undefined; this.gl = undefined; this._wt = undefined; this.rd = undefined;
  this.hs2 = undefined; this._hurryLeft = undefined; this._kidLag = undefined; this._kidSpd = undefined; this._kidT = undefined;
  this._bd = undefined; this._bdT = undefined; this._bank = undefined; this.talkT = undefined; this.w = undefined; this.say = undefined; this.ks = undefined;
  this.kdN = undefined; this.kdX = undefined; this.kdZ = undefined; this.kdash = undefined; this.hihK = undefined; this.hihT = undefined;
  this.bcN = undefined; this.nodAt = undefined; this._pgh = undefined; this.lauAt = undefined; this._bt = undefined; this._dw = undefined;
  this._nq = undefined; this._sbs = undefined; this._wyL = undefined; this.afterMeet = undefined; this.ang = undefined; this.bkT = undefined;
  this.playerMeeting = null;
  this.bondLeave = undefined; this.bondRead = undefined; this.chatGap = undefined; this.chatNod = undefined; this.courtesyUntil = undefined;
  this.dgL = undefined; this.dgN = undefined; this.dgT = undefined; this.dgX = undefined; this.dgZ = undefined; this.eyeYaw = undefined;
  this.fr = undefined; this.gw = undefined; this.kdA = undefined; this.kdR = undefined; this.kdS = undefined; this.kdT = undefined; this.fell = undefined;
  this.kdVx = undefined; this.kdVy = undefined; this.kdVz = undefined; this.marketWalk = undefined; this.meetUntil = undefined;
  this.outingRoute = undefined; this.plazaLook = undefined; this.rainBit = undefined; this.rainGreeting = undefined; this.rainHeard = undefined;
  this.rainUntil = undefined; this.restCue = undefined; this.rsS = undefined; this.snack = undefined; this.snackAt = undefined; this.spT = undefined;
  this.spX = undefined; this.spZ = undefined; this.stall = undefined; this.stallDone = undefined; this.strollUntil = undefined; this.txS = undefined;
  this.meetTurn = undefined; this.walkBack = undefined; this.sight = undefined; this.act = undefined; this.drunk = undefined;
  this.re = undefined; this.reN = undefined; this.reM = undefined; this.reU = undefined; this.reT = undefined; this.rushT = undefined;
  this.shv = undefined;
  this.stance = undefined; this.mien = undefined; this._av = 0; this._held = NOBODY;
}
export function createNpcManager(
  scene, camera, detectDistrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLowSpec, onToast,
  walkers = null, // a loader in place of people/walkers.js for a run without a screen: the far crowd walks, nobody is drawn
  banks = null,
) {
  // The PC host can service more real schedules. The browser loads no PC code.
  const budget = globalThis.__koopDetail?.budget, density = budget?.people ?? 1;
  const MAX_VIS = 64*density, CORE_VIS = Math.round(14*density), CROWD_MAX = 40*density;
  const svJ = bodyWriter(persist);
  const NC = getSh().ui.npc, NID = NC.id, NCOL = NC.c, NK = NC.k, NT = NC.t, KEY = NID[0];
  const getKey = () => { try { return sessionStorage[KEY] || ''; } catch { return ''; } };
  const { lat: oLat, lon: oLon, kx, kz } = manifest.origin, uT = { value: 0 }; let slvT = -1e9, coldS = 0, sunLow = null, skyU = null;
  // 마음 모형(psyche.js): 자세와 걸음 빠르기에 쓴다. 못 받으면 나이로만 정한다
  let PY = null;
  const toX = lo => (lo - oLon) * kx, toZ = la => -(la - oLat) * kz, toLL = (x, z, n = 4) => [rd(oLat - z / kz, n), rd(oLon + x / kx, n)];
  const ringGeo = new THREE.TorusGeometry(.11, .014, 6, 20).rotateX(1.85), ringMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false });
  const ringMesh = Object.assign(new THREE.Mesh(ringGeo, ringMat), { visible: false });

  let ambArs = null, amb = null, ambP = null, ambKey = '', ambPkM = 0, ambLen = new Map(), ambRho = new Map(), ambNets = null;
  // travellers walking to and from transit (subway exits, rail terminals) as point sources spread over the chains near them
  let ambRefresh = 0, ambMx = null, ambHubMx = false; const ambHub = new Map();
  let citizens = [], active = [], crowd = [], nearest = null, sel = null, open = false, ready = false, disposed = false, curGu = '';
  let rosterHour = -1;
  let lastBody, lastStalls, lastPX = 1e9, lastPZ = 1e9, lastKey = '', warmed = false, simT = 0, unread = 0, ride = null, trk = null, trkT = 0, hmT = 0;
  const homeIn = new Map();
  const atHome = (n, h) => {
    const start = homeIn.get(n.uuid);
    return start != null && start === planAt(n, h)?.[0];
  };
  // 지방 도시 시민(npc/regional-citizen.js): 서울 시민 묶음을 그 지역 이름,동네,장소로 바꾼 묶음. refreshActive 가 지역마다 정함
  let regCur = null, inNorth = false, northClothes = null, streetLook = null, hanokOn = false, ambHanok = {};
  let tradMk = []; // 전통시장 가운데 (data/seoul-markets.json): 장 본 봉지, 끌개 몫에 쓴다
  const northAt = (x, z) => !!streamer.korea?.north?.has(x, z);
  // The KP layer has only anonymous pavement walkers. Keep the KR residents, their
  // social data, names, density and regional schedules out of the northern scene.
  function setNorth(value) {
    if (inNorth === value) return;
    inNorth = value;
    lastKey = ambKey = ''; warmed = false;
    streamPaths.leave();
    ambNets = null; ambGh.length = 0; ambE.arrival = null;
    // The country-specific meshes are private to the ambient tier. Release
    // them even if the next scene has the crowd disabled (e.g. on a phone).
    amb?.dispose(); amb = ambP = northClothes = streetLook = null;
    ambHub.clear(); ambPkM = 0; slvT = -1e9;
    ambLen.clear(); ambRho.clear(); ambFlow.clear(); ambCapF.clear();
    active = []; crowd = []; liveAct.clear(); liveCr.clear();
    regCur = nearest = sel = curDia = null; curGu = '';
    if (ride) setNav(0);
    if (open) closeDrawer();
  }
  // World updates pause during travel. Invalidate contacts at the committed
  // position, even if the citizen models have not finished loading yet.
  function onTeleport(pos) {
    if (disposed) return;
    const wasNorth = inNorth;
    setNorth(northAt(pos.x, pos.z));
    if (!wasNorth && inNorth && ready) {
      hideStreet(0, pos);
      cls(tickerEl, 'show', 0);
    }
  }
  // Outside Seoul public workers get a real public building as their workplace (npc/civic-work.js, fetched with the first provincial pool)
  const civicWork = pool => { import('./civic-work.js').then(m => m.upgrade(pool, manifest.origin)).catch(() => {}); };
  const regCit = createRegionalCitizens({ hash: hashString, trait: npkTrait, T: () => T });
  regCit.onPool = civicWork;
  let dens = null, sim = null, T, ui, rainShock = false, speedMult = 1, simClockH = null, socClk = 0, socAcc = 0, evAcc = 0, modeLbl = '', bubCd = 0, bubU = '', quietMode = true;

  let lastLow = false;
  // kinds: every body type, its height and how many of it have been moved in this frame. steps counts the frames, stepped everybody moved in this one.
  const kinds = new Map(), guMap = new Map(), guC = [], subPts = [], hubPts = [], chunkNets = new Map(), liveAct = new Map(), liveCr = new Map();
  const historyStore = memoryStorage(KEY + '.citizen-memory',ldJ,svJ);
  const social = new SocialEngine({journal:historyStore.reload()}), memMap = new Map(), chatMap = new Map(), pAff = new Map(), hvr = [0, 0];
  const audience = createAudienceWave(() => social.journal);
  const gateX = toX(gate.lon), gateZ = toZ(gate.lat) - 3.8;
  let song = null, shade, stepped = 0, steps = 0;
  function endSong() { song?.cancel(); song = null; }
  let guests = [], guestOnly = false; const hide = new Set(); let nearAv = null, nearP = null;
  const tmpV = new THREE.Vector3();

  const [promptEl, tickerEl, drawerEl, bub, pillEl] = NC.p.map((s, i) => mkEl(i && i < 3 ? 'div' : 'button', s ? { id: 'npc-' + s } : { className: 'npc-bub' }, D.body));
  let drawerOpener;
  const setOpen = v => {
    if (v && !open) drawerOpener = D.activeElement;
    const changed = v !== open;
    open = v; cls(drawerEl, 'open', v); cls(pillEl, 'on', v);
    if (changed) (v ? drawerEl.querySelector?.('#ni-close') : drawerOpener)?.focus?.({ preventScroll: true });
  };
  const syncPill = v => {
    if (!cls(pillEl, 'show', v)) return;
    const count = active.length + crowd.length;
    const t = fmtTpl(NT[0], [esc(curGu || T.pr.d.dist), count]) + (isLowSpec?.() ? ` <small>${esc(globalThis.__i18n?.on ? globalThis.__i18n.tr('(저사양: 사람 줄임)') : '(저사양: 사람 줄임)')}</small>` : '');
    if (t === pillEl._t) return;
    pillEl.innerHTML = pillEl._t = t;
    if (pillEl.dataset) pillEl.dataset.count = count;
  };
  const closeDrawer = () => setOpen(false);
  const toggleOpen = () => (open ? closeDrawer() : openDrawer());
  bub.onclick = () => bub._u && openDrawer(bub._u); promptEl.onclick = () => interactNearest(); pillEl.onclick = () => (toggleOpen(), pillEl.blur());
  // 시민 창은 Shift+N: N 은 날씨 바꾸기(도움말, 메뉴 타일). 예전엔 이 처리기가 N 을 먼저 가로채 날씨 대신 시민 창이 떴다
  const onKey = e => ready && !e.repeat && !(e.ctrlKey || e.metaKey || e.altKey) && !/INPUT|TEXTAREA|SELECT/.test(D.activeElement?.tagName) && e.shiftKey && e.code === 'KeyN' && (e.preventDefault(), e.stopImmediatePropagation(), toggleOpen());
  addEventListener('keydown', onKey, true);

  const el = id => drawerEl.querySelector('#ni-' + id), H = (id, s) => { const x = el(id); if (x) x.innerHTML = s; }, f = (i, v) => fmtTpl(ui.f[i], v);
  const todOf = () => env?.tod || NK[24], effW = w => (rainShock || (w ?? weather?.mode) === NK[26] ? NK[26] : NK[25]), effH = () => { const h = globalThis.__game?.hour; if (h != null && +h >= 0) return +h % 24; if (simClockH != null) return simClockH; const c = globalThis.__game?.clockH?.(); return c >= 0 ? +c % 24 : ui?.th[todOf()] ?? 12.5; }; // 19차 비평: 깃들지 않았을 때 시간대 대표 시각(12.5)으로 되감겼다. 미니맵 시계(clockH)를 먼저 본다
  const actIds = () => active.concat(crowd.filter(a => a.npc?.npc_id)).map(a => a.npc.uuid), noOcc = n => n.occupation === NID[12], occOf = n => (noOcc(n) ? ui.rd.res : n.occupation);
  // Only the active roster owns tracking and its arrivals. Conversation,
  // however, must use the actual person under the prompt, including walkers
  // generated from a population tile who have no permanent roster entry.
  const activeActor = u => active.find(a => a.npc.uuid === u);
  const findAg = u => activeActor(u) || (u && crowd.find(a => a.npc?.uuid === u));
  const findNpc = u => findAg(u)?.npc || citizens.find(c => c.uuid === u) || regCit.find(u) || (u && ux?.life?.n?.uuid === u ? ux.life.n : null);
  // at: 시작 화면에서 고른 사람의 { u, cell, h }. 없으면 이어하기 칸에서 찾는다
  async function resolveCitizen(u, at) {
    if (u?.startsWith('nsim:')) {
      await simReady;
      if (disposed || !sim) return null;
      const last = ldJ('seoulworld-rpg.cont.v1');
      const slot = at?.u === u ? at : last?.u === u ? last : null;
      // The start button forwards just the name and location of its save.
      const card = slot?.nsCard ?? (last?.u === u && last.nm === slot?.nm ? last.nsCard : undefined);
      return sim.resumeVisitor(u,citizens,slot?.nm,card);
    }
    const existing = findNpc(u);
    if (!existing && u?.startsWith('census:')) {
      const { restoreCensus } = await import('./census-return.js');
      const fix = at?.cell ? at : ldJ('seoulworld-rpg.cont.v1');
      return restoreCensus(u,fix,gameNow(),restOn).catch(() => null); // 31차: 게임 날짜
    }
    if (!existing && u?.startsWith('kr:')) {
      const k = streamer.korea || await streamer.enableKorea?.();
      if (!disposed) return regCit.restore(u, citizens, k?.regions, k?.places);
    }
    if (existing || !u?.startsWith('national:')) return existing;
    const { directory } = await import('./national-citizens.js');
    const n = (await directory()).resolve(u, restOn);
    applyDay(n);
    if (n) civicWork([n]);
    return n;
  }
  const bump = n => { unread = open ? 0 : min(99, unread + n); const b = D.getElementById(NID[1]); if (b && ui) b.textContent = fmtTpl(ui.rd.hud[+!!unread], [unread]); };

  const getMem = n => memMap.get(n.uuid) || (() => {
    const ms = new MemoryStream({ maxMemories: 48 }), now = Date.now(), an = n.anchors, h = npkTrait(n)[0], home = homeWords(n);
    for (const [tpl, dt, imp, k] of ui.mi) if (an[k]) addMem(ms, fmtTpl(tpl, [k === 'home' ? home.hl : an[k].label, home.housing_type, n.family_type, n.occupation, h]), now - dt, imp, an[k].lat, an[k].lon, [an[k].label]);
    for (const [u, k] of (n.rel || []).slice(0, 2)) { const o = findNpc(u); o && addMem(ms, fmtTpl(ui.rl[k], [o.displayName, (k === 'c' ? an.work : k === 'n' ? an.home : an.leisure)?.label || an.home.label]), now - 9e5, .7, null, null, ['rel']); }
    if (!n.sim?.nsim) for (const e of saved[n.uuid]?.m || []) addMem(ms, ...e);
    if (memMap.size >= 512) memMap.delete(memMap.keys().next().value);
    return memMap.set(n.uuid, ms), ms;
  })();

  // 태우기 목적지: 계획 현재 행의 앵커(비 오면 shelter, 650m까지). 60m 안이면 예전처럼 직장/여가 쪽
  const destFor = (n, x = st?.pos.x || 0, z = st?.pos.z || 0) => {
    const an = n.anchors, p = an[effW() === NK[26] ? 'shelter' : planAt(n, effH())?.[3]], g = c => [toX(c.lon) - x, toZ(c.lat) - z];
    let c = p, [dx, dz] = p ? g(p) : [0, 0], d = hy(dx, dz);
    if (!p || d < 60) { c = an.work || an.shelter; [dx, dz] = g(c); d = hy(dx, dz) || 1; }
    const r = (c === p ? min(d, 650) : cl(d, 320, 650)) / d;
    return { x: x + dx * r, z: z + dz * r, l: c.label };
  };
  // 추적 NPC 1명(마지막으로 말 건, 태운 지명 페르소나). 익명 군중은 해당 없음
  const paved = (x,z) => coll.kindAt?.(x,z) === 2;
  // Only probed when a nearby seat is selected. A park trail need not
  // have a pavement tag, but a detour across traffic or water is unsafe.
  const seatClear = (x,z,y) => coverAt(x,z) !== 3 && !coll.inTrafficLane?.(x,z,y)
    && !coll.hits?.({x,z},.29) && Math.abs(heightAt(x,z)-y)<1.15;
  const talkingHere = a => inConversation(a, st?.pos, open && sel, paved) &&
    st.mode === 'walk' && !ride && !st.inCar && !st.bike && st.onGround !== false &&
    !globalThis.__game?.traffic?.riding && clearForChat(a,st.pos,coll) &&
    !hide.has(a.npc.uuid) && a.npc.uuid !== ux?.life?.n?.uuid && a.npc.uuid !== ux?.life?.n?.streetId;
  const courtesy = sidewalkCourtesy(paved), umbrella = rainWalk(paved, id => sharedRain(id, Date.now()));
  const flow = pedestrianFlow((x, z, a) => {
    if (a.ch?.sky) return pl.skyStep(a,x,z,segProj);
    if (a.ch?.bridge) return bridgeM.onBridge(a.ch, x, z);
    // A sidestep to pass an oncoming walker must also stay off the stop bar.
    const pad = a._np?.via?.[6], sy = swA(x, z, pad && !onCrossing(pad,x,z) ? 1 : 2);
    if (!fitsKerb(pad,x,z)) return false;
    if (a.marketWalk && a.ch?.c === 6 && !a._np && canStop(a) && coll.hits?.({x,z},.36)) return false;
    if (a.afterMeet?.room && (!paved(x,z) || coll.hits?.({x,z},.4) || coll.inTrafficLane?.(x,z,sy))) return false;
    return sy > -1e8 && (a.y == null || abs(sy - a.y) < .7) && rfA(x, z) <= -1e8 &&
      (a.xg !== 1 || walkSignal((x+a._tx)*.5,(z+a._tz)*.5,a._tx-x,a._tz-z));
  });
  // how citizens take what the player on foot does (notice-player.js)
  const NP = {}, notice = createNotice({
    floor: (x, z, a) => { const y = swA(x, z, 2); return y > -1e8 && (a.y == null || abs(y - a.y) < .7) && rfA(x, z) <= -1e8 && !coll.hits?.({x,z}, .3) ? y : null; },
    known: a => (pAff.get(a.npc.uuid) || 0) > .1 || !!saved[a.npc.uuid]?.bond || ride?.ag === a || a.bondUntil > simT,
  });
  function noticeFrame(dt, p, vx, vz, still, rain) {
    const seat = st?.seat, doing = seat?.doing?.do, car = st?.mode === 'drive' && st.car, y = still && st?.onGround && !seat ? swA(p.x, p.z, 2) : -1e9;
    NP.x = p.x; NP.y = p.y; NP.z = p.z; NP.vx = vx; NP.vz = vz; NP.vy = st?.vy || 0; NP.ground = st?.onGround !== false;
    NP.walk = (!st || st.mode === 'walk') && !st?.bike && !st?.inCar && !globalThis.__game?.traffic?.riding;
    NP.swim = !!st?.swimP; NP.fly = st?.mode === 'fly'; NP.down = doing === 'thrown' || doing === 'sprawl'; NP.cam = (st?.camYaw || 0) + Math.PI;
    const top = globalThis.__game?.cj?.onCar?.who; NP.up = top?.flat && still ? top.h : y > -1e8 ? p.y - y : 0; NP.rideId = car ? car.id : ''; NP.ride = car && !(car.agl > 3) ? showOf(car.id, FleetSpecs[car.id]?.kind) : 0;
    NP.clatter = globalThis.__game?.knock?.noise < .3; NP.rain = rain; NP.covered = !!st?.rainHands || umbrella.covers(p); NP.night = todOf() === 'night' || sunPhase(effH(), oLat - p.z / kz, oLon + p.x / kx) === 'night'; NP.open = open; NP.busy = open || bub.style.display === 'block';
    notice.frame(simT, dt, NP);
  }
  const track = n => { if (!n?.plan || n.npc_id || isKid(n) || trk?.n === n || crowd.some(a => a.npc?.uuid === n.uuid)) return; const o = trk && activeActor(trk.n.uuid); if (o) o._g = 0; trk = { n }; trkT = 9; };
  const aim = (a, g = trk?.a && [toX(trk.a.lon), toZ(trk.a.lat)]) => {
    if (!a?.pts || !g) return;
    const P = a.pts, k = P.length - 2; a._g = g;
    if (k > 0 && !a._np?.via) { a.d = d2(P[k], P[k + 1], ...g) < d2(P[0], P[1], ...g) ? 1 : -1; a._tv = -1; }
  };

  const roadDriver = () => st?.mode === 'drive' && st.car?.pos && !st.car.wrecked &&
    !globalThis.__game?.fleet?.isAircraft && !globalThis.__game?.traffic?.riding;
  const parked = () => abs(st.car.speed) < .3;
  const canBoard = a => !!a && !guestOnly && !st?.seat && !st?.bike && !st?.home?.active &&
    (roadDriver() && parked() || st?.mode === 'walk' && st.onGround !== false && !globalThis.__game?.traffic?.riding) &&
    canStop(a) && sameLevel(a,st.pos) && d2(a.x,a.z,st.pos.x,st.pos.z) <= 10 &&
    !needsSpace(a.npc?.sim?.nsim ? ux?.visitBond(a.npc.uuid) : saved[a.npc?.uuid]?.bond, Date.now());
  // Disembark on the last pavement even when the player cancels, changes body or warps.
  const releaseSeat = () => {
    if (!ride?.boarded) return;
    const a = ride.ag, { x,z } = a;
    a.ab = 0;
    const hit = nearestChainAt(sidewalks.active(floor(x / CS), floor(z / CS)).flatMap(nt => nt.chs), x, z, 48);
    const sp = hit && sampleChain(hit[0], hit[1], a.hs0, [], 0);
    if (sp) Object.assign(a, sp, { y: null });
    else { a.x += 2.4; a.y = null; a.z += 1.8; a.pts = [a.x,a.z]; a.vi = 0; a._tv = -1; }
  };
  const setNav = (x, m = 0) => {
    if (guestOnly && x && !m) return null;
    const n = x?.npc || x, ag = x?.npc ? x : n && findAg(n.uuid);
    if (n?.sim?.nsim && !sim?.visitingId(n)) return null;
    const route = m && n && destinations(n);
    const stop = route && selectedStop(route,social.journal.forCitizen(n).recall(n.uuid)?.outing);
    if (m && n && !stop) return null;
    if (!n || (!m && isKid(n)) || (ride?.n.uuid === n.uuid && ride.m === m)) { releaseSeat(); ride = null; cls(tickerEl, 'show', 0); render(); return null; }
    if (!m && !canBoard(ag)) return null;
    // A walk ends at the advertised pin, even if we are within 160 m or beyond 540 m.
    const point = walkingPoint(stop);
    const d = m ? {x:toX(point.lon), z:toZ(point.lat), l:stop.label, origin:route.first.key, kind:stop.kind,pin:stop.key}
      : ag?.rd || destFor(n,ag?.x,ag?.z);
    if (!m && d2(d.x,d.z,st.pos.x,st.pos.z) <= 32) {
      onToast?.('바로 앞이라 걸어서 갈게요.');
      return null;
    }
    releaseSeat();
    if (!m) ag.hl = 0;
    ride = { m, ag, n, ...d, cd: 0 }; closeDrawer(); m || track(n);
    if (stop?.via) {
      ride.via = stop.via;
      ride.tp = st?.tpFrom;
      nextCorner(ride,entryCorner(ride.via,st?.pos));
    }
    if (!m) {
      ride.tp = st.tpFrom;
      if (!roadDriver()) { onToast?.('같이 차를 타고 출발해요.'); return ride; }
      ride.boarded = ag.ab = true;
    }
    if (m) onToast?.(fmtTpl(ui.rd.sGo, [n.displayName, d.l]));
    else sayAt(fmtTpl(ui.rd.board[n.age >= 65 ? 2 : hashString(n.uuid) & 1], [d.l]), aboard, onToast, 'info', n);
    return ride;
  };

  const swAsk = (h, w, z = 0, g = 0) => mkO(27, [h, w, z, g, social.activeTopic]);
  const swFor = (n, h, w, z = 0, g = 0) => computeSpawnWeight(n, swAsk(h, w, z, g));
  // The order of the citizens within a net never changes, so its hash is kept with the net.
  const netOrder = new WeakMap();
  const orderIn = (net, n) => {
    let m = netOrder.get(net);
    if (!m) netOrder.set(net, m = new Map());
    let v = m.get(n.uuid);
    if (v === undefined) m.set(n.uuid, v = (hashString(`cn:${net.tx},${net.tz}:${n.uuid}`) % 1e3) * .0016);
    return v;
  };
  function stepSocialNow(maxDistM = 4.6, cooldownSec = 26) {
    if (!ready) return [];
    // Existing encounter pass, with at most four extra pedestrians. Prioritize
    // a carrier so a shared story can cross between census and named actors.
    const topic = social.activeTopic, at = Date.now(), journal = social.journal;
    const local = journal.hasLocal(curGu,at);
    const pair = local && localPair(journal,active.concat(crowd.filter(a => a.npc?.npc_id)),curGu,at,maxDistM);
    const nearby = pair || [];
    if (topic && !pair) for (const a of crowd) {
      if (a.npc?.npc_id && !a.ab && social.hasTopic(a.npc.uuid,topic,at)) {
        nearby.push(a);
        if (nearby.length === 2) break;
      }
    }
    if (topic) for (const a of crowd) {
      if (a.npc?.npc_id && !a.ab && !nearby.includes(a)) nearby.push(a);
      if (nearby.length === 4) break;
    }
    const actors = scenes.forChat(nearby.length ? nearby.concat(pair ? active.filter(a => !nearby.includes(a)) : active) : active);
    if (actors.length < 2) return [];
    const { encounters } = social.stepSocialTick({ ...mkO(28, [actors, socClk, effH(), effW(), maxDistM, cooldownSec, getMem, 1, 1]), wallNow: at });
    for (const e of encounters) {
      if (topic && !e.diffused) confideOnce(journal,e.sp,e.li,curGu,at);
      if (local) introduceNeighbour(journal,e.sp.npc,e.li.npc,curGu,at);
      e.sp.talkT = e.li.talkT = 5.4; e.sp.w = e.li; e.li.w = e.sp;
      const r = socSay(e, globalThis.__i18n), n = globalThis.__i18n?.on ? 60 : 36; e.sp.say = r.length > n ? r.slice(0, n - 1) + '…' : r; e.li.say = '';
    }
    if (encounters.length) { if (!quietMode) bump(encounters.length); render(); }
    return encounters;
  }

  // 플레이어와의 기억 저장 (localStorage): 시민별 최근 기억 10개, 호감도, 대화 8줄. 최근 40명까지.
  const memKey = KEY + '.mem', saved = ldJ(memKey, {});
  const saveMem = n => {
    if (n.sim?.nsim) return;
    const ms = memMap.get(n.uuid); if (!ms) return;
    saved[n.uuid] = { bond: saved[n.uuid]?.bond, walkOffer: saved[n.uuid]?.walkOffer, walkHello: saved[n.uuid]?.walkHello, strollSeen: saved[n.uuid]?.strollSeen, sharedSeen: saved[n.uuid]?.sharedSeen, m: ms.entries.filter(e => e.tags.includes('p')).slice(-10).map(e => [e.text, e.timestamp, e.importance, e.lat, e.lon, e.tags]), a: pAff.get(n.uuid) || 0, c: (chatMap.get(n.uuid) || []).slice(-8).map(({ r, t, g }) => ({ r, t, g })), t: Date.now() };
    for (const u of Object.keys(saved).sort((a, b) => saved[b].t - saved[a].t).slice(40)) delete saved[u];
    svJ(memKey, saved);
  };
  for (const [u, v] of Object.entries(saved)) if (!u.startsWith('nsim:')) { pAff.set(u, v.a || 0); chatMap.set(u, (v.c || []).map(m => ({ ...m, o: 1 }))); }

  // 서랍 UI와 시민으로 살아보기는 public/npc/npc-ui.js (번들 밖). 불러오기 전에는 그리지 않고, 여는 요청은 불러온 뒤 처리한다.
  let ux = null, uxP = null, cancelUI;
  function ensureUI() {
    if (disposed) return;
    if (!ui) return readyPromise.then(() => ui && ensureUI());
    return uxP ??= import(/* @vite-ignore */ new URL('npc/npc-ui.js', D.baseURI).href).then(m => {
      if (disposed) return;
      return ux = m.create({
        neighborFacts: (n,subject) => sim?.neighborFacts(n,subject),
        visitingId: n => sim?.visitingId(n),
        S, T, coll, ui, social, resolveCitizen, hvr, esc, cls, d2, f, H, el, fmtTpl, fmtClk, fmtA, HONORIFIC_REGISTERS, NemotronBridge, selectHonorificRegister,
        hashString, addMem, mkO, isKid, npkTrait, spkTp, planAt, cl, rd, ldJ, svJ, mkEl, NID, NK, NT, KEY, getKey, getMem, saveMem, chatMap, bondBook:saved,
        pAff, actIds, findAg, findNpc, noOcc, occOf, todOf, effW, effH, destFor, swFor, setNav, track, closeDrawer, setOpen, bump,
        stepSocialNow, refreshActive, poolFor, detectDistrict, toLL, toX, toZ, atWalkingStop, drawerEl, tickerEl, promptEl, bub, st, env, onToast, show, dia: () => curDia,
      });
    }).catch(e => {
      uxP = null;
      console.warn('[npc-ui] off', e.message);
    });
  }
  const S = {
    get sel() { return sel; }, set sel(v) { sel = v; },
    get ride() { return ride; },
    get room() { return guestOnly ? guests : null; }, canBoard,
    get simClockH() { return simClockH; }, set simClockH(v) { simClockH = v; },
    get rainShock() { return rainShock; }, set rainShock(v) { rainShock = v; },
    get speedMult() { return onlineHour() == null ? speedMult : 1; }, set speedMult(v) { speedMult = v; },
    get open() { return open; }, get active() { return active; }, get crowd() { return crowd; }, get citizens() { return citizens; }, get nearest() { return nearest; }, get curGu() { return curGu; }, get modeLbl() { return modeLbl; }, get lastPX() { return lastPX; }, get lastPZ() { return lastPZ; }, get disposed() { return disposed; },
  };
  const render = (...a) => ux?.render(...a), injectTopic = (...a) => ux?.injectTopic(...a);
  const openDrawer = id => inNorth ? false : ux ? ux.openDrawer(id) : (ensureUI()?.then(u => !disposed && !inNorth && u?.openDrawer(id)), false), sendUtterance = async (...a) => (await ensureUI(), ux?.sendUtterance(...a));
  const interactNearest = () => {
    if (offering) return apologize();
    // A key press between frames must not fall through to the first
    // contact in the city list or start a chat on another storey.
    const a = nearest, p = st?.pos;
    if (!a || a.ab || disposed) return false;
    if (p && st.mode === 'walk' &&
        (!sameLevel(a,p) || d2(a.x,a.z,p.x,p.z) > (a.hl && !ride ? 10 : 4.5) ||
        !a.hl && !seeGuest(a,p,coll))) return false;
    return !ride && a.hl && roadDriver() ? !!setNav(a) : openDrawer(a.npc.uuid);
  };

  function poolFor(wx, wz, gu, n = 3) {
    if (northAt(wx, wz)) return ['', []];
    if (regCur) return [regCur.gu, regCur.pool];
    if (!guC.length) return [gu || NID[11], citizens];
    const near = guC.map(g => [g[0], d2(g[1], g[2], wx, wz)]).sort((a, b) => a[1] - b[1]);
    const g0 = gu || near[0][0], names = new Set([g0]);
    for (let i = 0; i < n && i < near.length; i++) names.add(near[i][0]);
    // Each citizen is in one district list, so districts without repeats give people without repeats.
    const pool = [];
    for (const g of names) for (const c of guMap.get(g) || []) pool.push(c);
    return [g0, pool.length >= 8 ? pool : citizens];
  }

  const minDist = (pts, x, z) => { let b = 1e9; for (const p of pts) b = min(b, d2(p[0], p[1], x, z)); return b; };
  const swA = (x, z, d = 1) => coll.sidewalkAt?.(x, z, d) ?? -1e9, rfA = (x, z) => { const r = coll.roofAt(x, z, 1 / 0); return r > -1e8 ? coll.roofAt(x, z, 1 / 0, .6, heightAt(x, z) + 3) : r; }, /* people walk below a building over a street */ hRd = (x, z) => coll.hasRoad?.(x, z) || beachTile(x, z);
  // A seafront tile can have a mapped walk and buildings but no road
  // triangles. Use its live collider list as the tile identity in that
  // case, so the sidewalk queue still invalidates on stream-out.
  let beachKeys;
  function beachTile(x, z) {
    const key = beachKeys?.get(x * 65536 + z);
    return key ? coll.byChunk?.get(key) : null;
  }
  // Only tagged streets, during graph assembly. Allow the ordinary curb,
  // or a clear underpass (0.23 m curb + 2.09 m headroom + 1.38 m deck).
  // Check low stairs on chains and joins even before the park loads.
  const lowHeadroom = (x, z) => {
    const y = heightAt(x, z);
    return coll.roadAt?.(x, z, y + 3.7) > y + .48 ||
      T.sp.lowStairs?.some(([u,v,r])=>d2(x,z,u,v)<r);
  };
  const deckRoof = (x, z) => lowHeadroom(x, z) ? 0 : rfA(x, z);
  const swOk = (x, z, d = 1) => swA(x, z, d) > -1e8 && rfA(x, z) <= -1e8, mid = t => t * CS + 250;
  const okW = (x, z) => rfA(x, z) <= -1e8 && coverAt(x, z) !== 3 && coll.kindAt?.(x, z) !== 1;
  const pickW = (chs, ws, r) => { for (let i = 0; i < chs.length; i++) if ((r -= ws[i]) <= 0) return chs[i]; return chs[0]; };
  const netFlow = (chs, h, wKey) => {
    // Route the existing street demand through nearby squares as well.
    // A second way across a tile does not increase its population.
    let total = 0, demand = 0;
    const zones = new Map(); // a few zone kinds for hundreds of pavement pieces
    const ws = chs.map(c => {
      let zf = zones.get(c.zn);
      if (!zf) zones.set(c.zn, zf = [sidewalkFlowMultiplier(c.zn, h, wKey), /sub|com/.test(c.zn) ? 1.7 : 1, c.zn === NT[4] ? .45 : 1]);
      const w = c.v * zf[0] * min(2.4, c.l / 40) * (c.c <= 2 && zf[1] > 1 ? zf[1] : c.c >= 4 ? zf[2] : 1);
      if (!c.trail?.plaza) demand += w;
      total += w;
      return w;
    });
    if (total > demand) for (let i = 0; i < ws.length; i++) ws[i] *= demand / total;
    return [ws, demand];
  };
  // 일행 자리: 앞 왼쪽, 앞 오른쪽, 옆 뒤 왼쪽, 옆 뒤 오른쪽 순서로 한 사람씩 맡는다(셋 이상이 한 자리에 겹치지 않게)
  const chatXY = (g, a) => {
    const sl = g._sl ||= {}, k0 = a.ks < 0 ? -1 : 1;
    let k = k0;
    for (const c of [k0, -k0, 2 * k0, -2 * k0]) { const o = sl[c]; if (!o || o === a || o.cmp !== g.npc?.uuid || liveAct.get(o.npc?.uuid) !== o) { sl[c] = a; k = c; break; } }
    for (const c in sl) if (sl[c] === a && +c !== k) delete sl[c];
    const an = g.yaw + k * 1.05, x = g.x + sin(an) * 1.05, z = g.z + cos(an) * 1.05;
    return swOk(x, z, 2) ? [x, z] : kidXY(g, a.ks);
  };
  // 전통시장 160 m 안에서 출퇴근, 일이 아닌 사람 (시장 보러 온 사람으로 본다, 추정)
  const inTradMk = a => !/commute|work/.test(a.activity || '') && tradMk.some(([x, z]) => (x - a.x) ** 2 + (z - a.z) ** 2 < 160 * 160);
  const kidXY = (g, ks = 1) => {
    const x = g.x - sin(g.yaw) * .8 + cos(g.yaw) * .52 * ks, z = g.z - cos(g.yaw) * .8 - sin(g.yaw) * .52 * ks;
    return swOk(x, z, 2) ? [x, z] : [g.x - sin(g.yaw) * .95, g.z - cos(g.yaw) * .95];
  };

  let bridgeM = null, overBridges = null;
  const dry = (x, z, y) => rfA(x, z) < -1e8 && coverAt?.(x, z) !== 3 && !coll.inTrafficLane?.(x, z, y);
  const overGround = (x, z, y) => { const p = { x, z }; return dry(x, z, y) && (!coll.push?.(p, .25, y + .5) || dry(p.x, p.z, y) && !coll.push({ x: p.x, z: p.z }, .2, y + .5) && [p.x, p.z]); }; // open ground between a stair and the pavement
  const sidewalks = sidewalkQueue(chunkNets, hRd, netSteps, connectNets);
  function* netSteps(tx, tz, k, pk) {
    // A border sample may touch the adjoining road grid. Avoid building it
    // synchronously in the first sidewalk query.
    if (coll.warmAt) for (let z = tz - 1; z <= tz + 1; z++) for (let x = tx - 1; x <= tx + 1; x++) {
      while (coll.warmAt(mid(x), mid(z), .4) === false) yield;
      yield;
    }
    const bldgs = [], xLo = tx * CS - 80, xHi = (tx + 1) * CS + 80, zLo = tz * CS - 80, zHi = (tz + 1) * CS + 80;
    for (let z = tz - 1; z <= tz + 1; z++) for (let x = tx - 1; x <= tx + 1; x++) {
      for (const b of coll.byChunk?.get(`${x},${z}`) || []) if (b.bx === undefined) bldgs.push(b);
      yield;
    }
    for (const b of coll.extra || []) if (b.low == null && b.x1 >= xLo && b.x0 <= xHi && b.z1 >= zLo && b.z0 <= zHi) bldgs.push(b);
    // 75 m 격자: 구간마다 수천 동을 다 훑지 않고 주변 칸만 본다(원래 순서로 정렬해 결과는 같다)
    const BG = new Map(), bS = new Int32Array(bldgs.length), bc = v => floor(v / 75); let bSt = 0;
    for (let i = 0; i < bldgs.length; i++) {
      if (!(i & 127)) yield;
      const b = bldgs[i];
      for (let gx = bc(b.x0); gx <= bc(b.x1); gx++) for (let gz = bc(b.z0); gz <= bc(b.z1); gz++) {
        const q = gx * 65536 + gz, a = BG.get(q); a ? a.push(i) : BG.set(q, [i]);
      }
    }
    const near = [];
    const chs = [], fw = [];
    // [BLDG-B] regional pavement has gaps at every lane mouth and driveway (no pavement or carriageway there: kind 0), and a chain was
    // cut at the first point without pavement, so the regional streets broke into short pieces (pieces under 11 m dropped) that
    // citizens paced without reaching a junction (Seomyeon, gpu-a 1213-o). Outside the Seoul manifest a chain goes on over a gap of up
    // to GAP_MAX m when the pavement comes back and the line over the gap has no roof or water (sideOk any)
    const reg = !manifest.chunks?.[k], GAP_MAX = 12;
    // c7 includes steps, tracks and mountain paths. Only admit screened
    // park walks. A changed centreline no longer matches the table.
    const paths = !reg && T.sp.parkPaths?.[k], low = !reg && T.sp.lowDeck?.[k];
    // Park walks not in the screened table: a class 7 way at least 2.5 m wide whose middle and both ends lie in park green (grass
    // cover, or tree and grass all round at 40 m) below 55 m (no hill or mountain trails), on dry land. Steps and steep pieces
    // are still cut by the grade check below. Lets the citizens you can talk to walk Han river and city park paths
    const green = (x, z) => { const v = coverAt(x, z); return v === 1 || v === 2; };
    const inPark = (x, z) => coverAt(x, z) === 2 || green(x, z) && green(x + 40, z) + green(x - 40, z) + green(x, z + 40) + green(x, z - 40) >= 3;
    const parkWalk = w => { if (w.c !== 7 || !(w.w >= 2.5) || w.bridge || !(w.pts?.length > 1)) return null; const P = w.pts, m = P[P.length >> 1];
      for (const [x, z] of [P[0], m, P.at(-1)]) if (!inPark(x, z) || heightAt(x, z) >= 55 || rfA(x, z) > -1e9) return null;
      return { auto: 1 }; };
    let gap = 0;
    yield;
    let nW = 0;
    const ways = Array.from(streamer.roadWaysAround?.(mid(tx), mid(tz), 10) || []);
    // Open pedestrian squares lack street centrelines. Screened walks
    // use the existing trail checks, passing room and resident pool.
    const squares = !reg && T.sp.plazas?.[k], entrances = squares && [];
    if (squares) for (const pts of squares) {
      ways.push({ c:7, w:2.6, pts, plaza:pts[0] });
      // A new kerb can shift the usual 125 m cuts, leaving an entire
      // street without an endpoint at the square. Use paved entries only.
      for (const [x,z] of [pts[0],pts.at(-1)])
        if (swA(x,z) > -1e8 && !entrances.some(p=>p[0]===x && p[1]===z)) entrances.push([x,z]);
    }
    // An alley-class (5) piece that runs mostly within 6 m of a class 0 to 2 carriageway edge is a frontage or median service lane of
    // that arterial (Yeouido-daero's one-way side lanes): cars use it and the arterial's own pavement carries the walkers.
    const arts = ways.filter(a => a.c >= 0 && a.c <= 2 && !a.bridge && a.pts?.length > 1);
    const sideLane = w => {
      if (w.c !== 5 || !arts.length || !(w.pts?.length > 1)) return false;
      const P = w.pts; let n = 0, hit = 0;
      for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], k = max(1, Math.ceil(hy(bx - ax, bz - az) / 5));
        for (let j = 0; j < k; j++) {
          const t = (j + .5) / k, x = ax + (bx - ax) * t, z = az + (bz - az) * t; n++;
          hit: for (const a of arts) {
            const Q = a.pts, lim = ((a.w + w.w) * .5 + 6) ** 2;
            for (let q = 0; q + 1 < Q.length; q++) if (segProj(x, z, Q[q][0], Q[q][1], Q[q + 1][0], Q[q + 1][1])[3] < lim) { hit++; break hit; }
          }
        }
      }
      return n > 0 && hit >= n * .6;
    };
    for (const w of ways) {
      yield;
      if (sideLane(w)) continue;
      // 골목(5), 보행로(6): 보도 없이 길 전체가 보행 공간 (명동 같은 보행가). 길 가운데 양쪽 두 줄, 번화가(상업, 역세권)에서만
      if (w.c < 1 || w.bridge || w.ys || !(w.pts?.length > 1)) continue;
      // footways and service lanes the near tier leaves out (parks, apartment yards; OSM footways and paths are class 7 in the chunks):
      // the far crowd walks them (ambient-crowd yardChains screens out steps, woods and lone trails)
      const listed = paths && paths[hashString(w.pts)], auto = !reg && !paths && !w.plaza && parkWalk(w); // chunks with a screened table keep only it
      if (!reg && w.c >= 5 && !w.plaza && !listed && !auto) fw.push(w);
      const path = w.plaza || paths && w.c === 7 && w.w >= 2.5 && listed || auto;
      if (w.c > 6 && !path) continue;
      const pw = w.c > 4, P = w.pts, hw = w.w * .5, cands = pw ? [[hw * .4, .2]] : w.c <= 1 ? [[hw + 1.9, .46], [hw + .9, .18]] : w.c <= 3 ? [[hw + 1.45, .34], [hw + .9, .18]] : [[hw + .9, .18]];
      const deck = !path && low && low.includes(hashString(P));
      for (const s of path ? [1] : [1, -1]) {
        let raw = [], rLen = 0;
        const flush = () => {
          if (raw.length >= 3 && rLen >= 11) {
            const [mx, mz, my] = raw[raw.length >> 1];
            if (floor(mx / CS) === tx && floor(mz / CS) === tz && (!path || path.auto || d2(mx,mz,path[0],path[1]) < 90)) {
              let fb = 0, nb = 0, cv = 0, rc = 0, cc = 0;
              near.length = 0; bSt++;
              for (let gx = bc(mx - 75); gx <= bc(mx + 75); gx++) for (let gz = bc(mz - 75); gz <= bc(mz + 75); gz++) for (const i of BG.get(gx * 65536 + gz) || []) if (bS[i] !== bSt) { bS[i] = bSt; near.push(i); }
              near.sort((p, q) => p - q);
              for (const i of near) {
                const b = bldgs[i], ex = max(0, b.x0 - mx, mx - b.x1), ez = max(0, b.z0 - mz, mz - b.z1), d = sqrt(ex * ex + ez * ez);
                if (d > 75) continue;
                const gY = b.top - my > 16 ? heightAt((b.x0 + b.x1) * .5, (b.z0 + b.z1) * .5) : my;
                if (b.top < my - 5 || gY > my + 12) continue;
                nb++; if (d <= 32) fb++;
                const bh = max(3, b.top - gY), ar = cl((b.x1 - b.x0) * (b.z1 - b.z0), 40, 2200);
                if (b.k === 3 || b.k === 7 || bh >= 20) cv += ar * cl(bh / 3.3, 1, 30); else if (b.k === 4) cc++; else rc++;
              }
              const ds = minDist(subPts, mx, mz), slp = hy(heightAt(mx + 14, mz) - heightAt(mx - 14, mz), heightAt(mx, mz + 14) - heightAt(mx, mz - 14)) / 28;
              const hab = path ? [w.plaza ? 1 : .85,'park'] : evalHab(coverAt(mx, mz), my, slp, min(4, w.c), fb, nb, cv, rc, cc, ds, min(ds, minDist(hubPts, mx, mz)));
              if (hab && (path || !pw || /com|sub/.test(hab[1]))) {
                const p = [raw[0][0], raw[0][1]], u = [0]; let lw = raw[0][3], l = 0;
                for (let i = 1; i < raw.length; i++) {
                  const [cx, cz, , clw] = raw[i], px0 = p.at(-2), pz0 = p.at(-1); lw = min(lw, clw);
                  if (i + 1 < raw.length) {
                    const [nx2, nz2] = raw[i + 1], dx = nx2 - px0, dz = nz2 - pz0, L = hy(dx, dz);
                    if (L > .2 && L < 22 && abs((cx - px0) * dz - (cz - pz0) * dx) / L < .18 && swA((px0 + nx2) * .5, (pz0 + nz2) * .5) > -1e8) continue;
                  }
                  const sl = d2(cx, cz, px0, pz0);
                  if (sl >= .6) { p.push(cx, cz); u.push(l += sl); }
                }
                if (p.length >= 4 && l >= 10) {
                  chs.push({ tx, tz, p, u, l, y0: raw[0][2], y1: raw.at(-1)[2], x: mx, z: mz, c: w.c, w: lw, v: hab[0], zn: hab[1], n0: [], n1: [] });
                  if (deck) chs.at(-1).deck = true;
                  if (path) chs.at(-1).trail = w; else if (w.c === 6) chs.at(-1).ped = w.w;
                }
              }
            }
          }
          raw = []; rLen = 0;
        };
        for (let i = 0; i + 1 < P.length; i++) {
          const [x0, z0] = P[i], [x1, z1] = P[i + 1], segL = d2(x1, z1, x0, z0); if (segL < .4) continue;
          const ux = (x1 - x0) / segL, uz = (z1 - z0) / segL, nx = uz * s, nz = -ux * s, stp = max(1, round(segL / 4.2));
          for (let j = raw.length ? 1 : 0; j <= stp; j++) {
            if (!(++nW & 15)) yield;
            const t = j / stp, bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
            let vx = 0, vz = 0, sy = -1e9, lw = 0;
            // Sparse offsets in metres at the shelter and the path light.
            if (path) cands[0][0] = path[2]?.[i+','+j] || 0;
            let track = null; // the pavement here is a cycle track (surveyed, public/structs/footways): look for a place beside it first
            for (let n = 0; n < cands.length + (track ? 7 : 0); n++) {
              const [off, w2] = cands[n] || [hw + 2.4 + (n - cands.length) * .7, .3];
              const tx2 = bx + nx * off, tz2 = bz + nz * off, y2 = pw ? heightAt(tx2, tz2) : swA(tx2, tz2);
              if (pw ? rfA(tx2, tz2) <= -1e8 && coverAt(tx2, tz2) !== 3 : y2 > -1e8 && swA(tx2 + nx * .22, tz2 + nz * .22) > -1e8 && swA(tx2 - nx * .22, tz2 - nz * .22) > -1e8 && rfA(tx2, tz2) <= -1e8 && coverAt(tx2, tz2) !== 3) {
                if (reg && !pw && coll.onTrack?.(tx2, tz2, .2)) { track ||= [tx2, tz2, y2, w2]; continue; }
                vx = tx2; vz = tz2; sy = y2; lw = w2; break;
              }
            }
            if (sy <= -1e8 && track) [vx, vz, sy, lw] = track; // a path shared with bicycles over its whole width
            if (deck && sy > -1e8 && lowHeadroom(vx, vz)) sy = -1e9;
            if (sy <= -1e8) { if (reg && raw.length) gap = 1; else flush(); continue; }
            const last = raw.at(-1), ds = last ? d2(vx, vz, last[0], last[1]) : 0;
            if (last && (ds > (gap ? GAP_MAX : 9.5) || (ds > .4 && abs(sy - last[2]) / ds > .145) || (gap && !sideOk(last[0], last[1], vx, vz, ds, 1)))) flush();
            gap = 0;
            if (!raw.length || ds >= 1.1) {
              if (raw.length) rLen += d2(vx, vz, raw.at(-1)[0], raw.at(-1)[1]);
              raw.push([vx, vz, sy, lw]);
              // Within about half a sampling step plus room for the kerb.
              const entry = entrances && !pw && rLen >= 11 && entrances.some(([x,z])=>d2(vx,vz,x,z)<3);
              if (entry || rLen >= 125) { const tail = raw.at(-1); flush(); raw.push(tail); }
            }
          }
        }
        flush();
      }
    }
    // [BLDG-B] beach promenade walks (regional-crowd.js promChains): lanes along the promenade lines, park zone, pedestrian way (class 6)
    if (reg && (promL?.length || pedL?.length || wallL?.length)) {
      for (const c of promM.promChains(promL || [], tx, tz, CS, okW, heightAt)) chs.push({ tx, tz, ...c, c: 6, w: 3, v: promM.PROM_V, zn: 'park', pr: c.plain ? 0 : 1, n0: [], n1: [] });
      // [BLDG-B] pedestrian shopping streets (regional-crowd.js PED_WALKS, pedL): down the street itself, carriageway allowed (car-free;
      //   coll.kindAt 1 is the carriageway, so only water is refused: the lines are OSM street centrelines)
      const okP = (x, z) => coverAt(x, z) !== 3;
      if (pedL?.length) for (const c of promM.promChains(pedL, tx, tz, CS, okP, heightAt)) chs.push({ tx, tz, ...c, c: 6, w: 3, v: promM.PROM_V, zn: 'park', pr: 1, n0: [], n1: [] });
      // [BLDG-B] wall tops (wallL): on the wall, so no ground check; the chain's wy holds the walkway height (wallY)
      if (wallL?.length) for (const c of promM.promChains(wallL, tx, tz, CS, () => true, heightAt)) chs.push({ tx, tz, ...c, c: 6, w: 2, v: promM.PROM_V, zn: 'park', pr: 1, n0: [], n1: [] });
    }
    if (reg) return { tx, tz, pk, chs, bars: null };
    const chs2 = yield* trimAlleys(chs,coll,heightAt,coverAt,bldgs,BG), bars = yield* paintedCrossings(pk);
    cutAtZebras(chs2, bars); if (overBridges) { yield; yield* bridgeM.addBridges(chs2, overBridges, tx, tz, CS, swA, heightAt, overGround); } // stairs and decks of footbridges (bridge-walks.js)
    return { tx, tz, pk, chs: chs2, bars, fw };
  }

  const pairC = new WeakMap();
  // [BLDG-B] crosswalks over wide regional roads. Chain ends are linked only within 18.5 m, so citizens never crossed the 18 to 26 m
  // arterials at regional signal junctions (Seomyeon: 2 of 19 signal junctions had a crossing link). Outside Seoul (chunks not in the
  // Seoul manifest), two chain ends by a crosswalk pad (road detail 2, korea-stream joins the junctions so the worker paints them)
  // 18.5 to XL_MAX m apart are linked as a crossing (cr, so the walker waits for the pedestrian light, traffic pedGo) when the line between
  // them runs only over pad and pavement, at least XL_PAD of it pad, with no roof or water on it. Checked once per chain pair (pairX)
  const XL_MAX = 36, XL_PAD = .6, pairX = new WeakMap();
  // [BLDG-B] two chain ends on the same level. Chain ends are linked only when their heights differ by .75 m or less (not a deck over the
  // ground). In the regional cities the chain heights follow the real terrain, which falls 1 to 1.5 m across a 12 m road on a slope
  // (Seomyeon 35.1581,129.0593: 15.42 and 16.93 m), so the browser linked far fewer chains than the tests (heightAt 0 there). Outside
  // the Seoul manifest (reg) the ends compare their height above their own terrain instead
  const lvlOk = (ax, az, ay, bx, bz, by, reg) => abs(reg ? ay - heightAt(ax, az) - by + heightAt(bx, bz) : ay - by) <= .75;
  // Asked for every chain of nine tiles in a row, so the last tile's answer is kept instead of building its name thousands of times.
  let regX, regZ, regM, regV = false;
  const regCh = c => {
    const M = manifest.chunks;
    if (c.tx !== regX || c.tz !== regZ || M !== regM) { regX = c.tx; regZ = c.tz; regM = M; regV = !M?.[`${c.tx},${c.tz}`]; }
    return regV;
  };
  // 도로 등급, 충분한 보행 폭, 주변 상업 건물 규모와 연결로를 함께 본다.
  const commercialSide = c => c && c.c <= 2 && c.w >= .3 && c.zn === 'commercial' && c.v >= .75 &&
    c.l >= 36 && (c.n0?.length || c.n1?.length) && !regCh(c);
  // 교차로의 평면 보도 표시는 차도에 겹칠 수 있다. 새로 출발할 구간은
  // 끝까지 양옆 통행 폭을 한 번 확인한다. 청크가 바뀌면 길도 새 객체다.
  function clearSide(c) {
    const p=c.p;
    for (let i=2;i<p.length;i+=2) {
      const x=p[i-2], z=p[i-1], dx=p[i]-x, dz=p[i+1]-z;
      const L=hy(dx,dz);
      if (!(L>0)) continue;
      const n=Math.ceil(L/2);
      for (const d of [-.34,.34]) for (let j=0;j<=n;j++) {
        const u=x+dx*j/n-dz*d/L, v=z+dz*j/n+dx*d/L, y=swA(u,v);
        if (!(y>-1e8) || coll.inTrafficLane?.(u,v,y)) return false;
      }
    }
    return true;
  }
  // [BLDG-B] a regional chain cut off on all sides (no link, no hop: deadHops below), and the spawn weights with such chains at a tenth
  const isoCh = c => !!c && (c.bridge ? !bridgeM.through(c) : regCh(c) && !c.n0.length && !c.n1.length && !c.hp0 && !c.hp1);
  const isoW = (chs, ws) => { const w = ws.map((v, i) => (isoCh(chs[i]) ? v * .1 : v)); return [w, w.reduce((a, b) => a + b, 0)]; };
  const padA = (x, z) => swA(x, z, 2) > -1e8 && !(swA(x, z) > -1e8);
  // a pad within 5 m of chain end e (8 directions at 2.5 and 5 m), kept on the chain
  const padOffsets = [];
  for (const r of [2.5, 5]) for (let q = 0; q < 8; q++) {
    const a = q * Math.PI / 4;
    padOffsets.push(cos(a) * r, sin(a) * r);
  }
  const padEnd = (c, e) => {
    const k = e ? 'pe1' : 'pe0';
    if (c[k] === undefined) {
      const x = e ? c.p.at(-2) : c.p[0], z = e ? c.p.at(-1) : c.p[1]; let f = 0;
      for (let i = 0; i < padOffsets.length && !f; i += 2) if (padA(x + padOffsets[i], z + padOffsets[i + 1])) f = 1;
      c[k] = f;
    }
    return c[k];
  };
  const xOk = (ax, az, bx, bz, d) => {
    const n = Math.ceil(d / 1.5); let p = 0;
    for (let k = 1; k < n; k++) {
      const qx = ax + (bx - ax) * k / n, qz = az + (bz - az) * k / n;
      if (rfA(qx, qz) > -1e8 || coverAt(qx, qz) === 3) return 0;
      if (padA(qx, qz)) p++; else if (!(swA(qx, qz) > -1e8)) return 0;
    }
    return p >= XL_PAD * (n - 1);
  };
  function* longCross(all, edges) {
    let steps = 0;
    const Q = [], G = new Map(), gk = (x, z) => floor(x / XL_MAX) * 65536 + floor(z / XL_MAX);
    for (const c of all) if (!manifest.chunks?.[`${c.tx},${c.tz}`]) for (const e of [0, 1]) {
      if (!(++steps & 7)) yield;
      if (!padEnd(c, e)) continue;
      const q = [c, e, e ? c.p.at(-2) : c.p[0], e ? c.p.at(-1) : c.p[1], e ? c.y1 : c.y0], k = gk(q[2], q[3]);
      Q.push(q); const a = G.get(k); a ? a.push(Q.length - 1) : G.set(k, [Q.length - 1]);
    }
    for (let i = 0; i < Q.length; i++) {
      if (!(i & 15)) yield;
      const [A, ea, ax, az, ay] = Q[i], cj = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of G.get(gk(ax + a * XL_MAX, az + b * XL_MAX)) || []) if (j > i) cj.push(j);
      for (const j of cj.sort((p, q) => p - q)) {
        const [B, eb, bx, bz, by] = Q[j];
        if (A === B || max(abs(ax - bx), abs(az - bz)) > XL_MAX) continue;
        const d = d2(ax, az, bx, bz);
        if (d <= 18.5 || d > XL_MAX || !lvlOk(ax, az, ay, bx, bz, by, 1)) continue;
        let pm = pairX.get(A), ok = pm?.get(B)?.[ea * 2 + eb];
        if (ok === undefined) { if (!pm) pairX.set(A, pm = new Map()); const r = pm.get(B) || [], v = xOk(ax, az, bx, bz, d); r[ea * 2 + eb] = v; pm.set(B, r); ok = v; }
        if (!ok) continue;
        const la = edges.get(A)[ea ? 'n1' : 'n0'], lb = edges.get(B)[eb ? 'n1' : 'n0'];
        if (la.length < 5) la.push([B, eb, true]);
        if (lb.length < 5) lb.push([A, ea, true]);
      }
    }
  }
  // [BLDG-B] side street mouths. Regional roads carry no crosswalk pads at unsignalled side streets and lane mouths, so the pavement
  // along a street broke into pieces at every side street (Seomyeon: 19 of the 24 citizens' chains had no link at either end, ends 6
  // to 12 m apart across a lane mouth); citizens paced their piece and never reached a junction or its crosswalk (gpu-a 1213-o: 0 of
  // ~20 entered a crosswalk in 7 min). Outside the Seoul manifest, two chain ends 4.8 to SX_MAX m apart at the same height are linked as
  // a crossing (cr: pedGo makes the walker wait where a pedestrian light covers it) when the line between them runs only over pavement,
  // crosswalk pad or carriageway, with some carriageway on it and no roof or water. Checked once per chain pair (pairS)
  const SX_MAX = 14, pairS = new WeakMap();
  // 1 when walkable with some carriageway; with any (dead-end hops) open ground counts too and the result is 1 + the carriageway
  // samples (0: not walkable)
  const sideOk = (ax, az, bx, bz, d, any) => {
    const n = Math.ceil(d / 1.5); let car = 0;
    for (let k = 1; k < n; k++) {
      const qx = ax + (bx - ax) * k / n, qz = az + (bz - az) * k / n;
      if (rfA(qx, qz) > -1e8 || coverAt(qx, qz) === 3) return 0;
      if (swA(qx, qz, 2) > -1e8) continue;
      const kd = coll.kindAt?.(qx, qz);
      if (kd === 1) car++; else if (!(any && kd === 0)) return 0;
    }
    return any ? car + 1 : car > 0 ? 1 : 0;
  };
  // [BLDG-B] dead ends. Many regional pavement pieces end against the side of another piece (a T, a corner), not at its end, so even
  // with the links above an end can have none (Seomyeon: 11 of 24 citizens' chains had no end within 18.5 m of another end). Such a
  // regional end gets a hop (c.hp0, c.hp1): the nearest vertex of another chain within SX_MAX m that a walkable line reaches (pavement,
  // pad, carriageway or open ground such as a corner apron or a junction box the collider leaves as ground; no roof or water),
  // [chain, vertex, crossing: carriageway on the line]. advanceWay takes it instead of turning back
  function* deadHops(all, edges) {
    let steps = 0;
    const V = new Map(), gk = (x, z) => floor(x / SX_MAX) * 65536 + floor(z / SX_MAX);
    for (const c of all) for (let i = 0; i < c.p.length; i += 2) {
      if (!(++steps & 127)) yield;
      const k = gk(c.p[i], c.p[i + 1]), a = V.get(k); a ? a.push(c, i >> 1) : V.set(k, [c, i >> 1]);
    }
    for (const c of all) {
      if (!(++steps & 15)) yield;
      if (manifest.chunks?.[`${c.tx},${c.tz}`]) continue;
      for (const e of [0, 1]) {
        if (edges.get(c)[e ? 'n1' : 'n0'].length) continue;
        const x = e ? c.p.at(-2) : c.p[0], z = e ? c.p.at(-1) : c.p[1], y = e ? c.y1 : c.y0, cand = [];
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const L = V.get(gk(x + a * SX_MAX, z + b * SX_MAX)) || [];
          for (let q = 0; q < L.length; q += 2) {
            const B = L[q], vi = L[q + 1], bx = B.p[vi * 2], bz = B.p[vi * 2 + 1];
            if (B === c || max(abs(x - bx), abs(z - bz)) > SX_MAX) continue;
            const d = d2(x, z, bx, bz);
            if (d <= SX_MAX && lvlOk(x, z, y, B.p[0], B.p[1], B.y0, 1)) cand.push([d, B, vi, bx, bz]);
          }
        }
        cand.sort((p, q) => p[0] - q[0]);
        let hp = null;
        for (const [d, B, vi, bx, bz] of cand.slice(0, 6)) { const v = d < .5 ? 1 : sideOk(x, z, bx, bz, d, 1); if (v) { hp = [B, vi, v > 1]; break; } }
        edges.get(c)[e ? 'hp1' : 'hp0'] = hp;
      }
    }
  }
  function* sideCross(all, edges) {
    let steps = 0;
    const Q = [], G = new Map(), gk = (x, z) => floor(x / SX_MAX) * 65536 + floor(z / SX_MAX);
    for (const c of all) if (!manifest.chunks?.[`${c.tx},${c.tz}`]) for (const e of [0, 1]) {
      if (!(++steps & 127)) yield;
      const q = [c, e, e ? c.p.at(-2) : c.p[0], e ? c.p.at(-1) : c.p[1], e ? c.y1 : c.y0], k = gk(q[2], q[3]);
      Q.push(q); const a = G.get(k); a ? a.push(Q.length - 1) : G.set(k, [Q.length - 1]);
    }
    for (let i = 0; i < Q.length; i++) {
      if (!(i & 15)) yield;
      const [A, ea, ax, az, ay] = Q[i], la = edges.get(A)[ea ? 'n1' : 'n0'];
      if (la.length >= 4) continue;
      const cj = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of G.get(gk(ax + a * SX_MAX, az + b * SX_MAX)) || []) if (j > i) cj.push(j);
      for (const j of cj.sort((p, q) => p - q)) {
        if (la.length >= 4) break;
        const [B, eb, bx, bz, by] = Q[j];
        if (A === B || max(abs(ax - bx), abs(az - bz)) > SX_MAX) continue;
        const d = d2(ax, az, bx, bz), lb = edges.get(B)[eb ? 'n1' : 'n0'];
        if (d <= 4.8 || d > SX_MAX || lb.length >= 4 || la.some(l => l[0] === B && l[1] === eb)) continue;
        let pm = pairS.get(A), ok = pm?.get(B)?.[ea * 2 + eb];
        if (ok === undefined) { if (!pm) pairS.set(A, pm = new Map()); const r = pm.get(B) || [], v = lvlOk(ax, az, ay, bx, bz, by, 1) && sideOk(ax, az, bx, bz, d); r[ea * 2 + eb] = v; pm.set(B, r); ok = v; }
        if (!ok) continue;
        la.push([B, eb, true]); lb.push([A, ea, true]);
      }
    }
  }
  // At a T junction the two parallel paths in an alley often lead only
  // back into that alley. Join an existing vertex on a through pavement
  // when every step to it is already paved and has shoulder clearance.
  function* alleyExits(all, edges, grid) {
    if (!coll.inTrafficLane) return;
    function turnsBack(p,k,r,links) {
      if (!links.length) return true;
      const [b,f,cross]=links[0];
      if (links.length>1 || b.c<=4 || cross) return false;
      const q=b.p,j=f?q.length-2:0,s=f?-2:2;
      const dx=p[k+r]-p[k],dz=p[k+r+1]-p[k+1],ex=q[j+s]-q[j],ez=q[j+s+1]-q[j+1];
      return dx*ex+dz*ez>.8*hy(dx,dz)*hy(ex,ez);
    }
    function clear(x,z,dx,dz,d) {
      const n=Math.ceil(d/.3), ox=dz*.4/d, oz=-dx*.4/d;
      const first=swA(x,z);
      let last=first;
      for (let i=0;i<=n;i++) {
        const u=x+dx*i/n, w=z+dz*i/n, y=i?swA(u,w):first, h=heightAt(u,w);
        if (abs(y-h)>.65 || abs(y-last)>.18 || coverAt(u,w)===3 ||
            rfA(u,w)>-1e8 || coll.push({x:u,z:w},.4,y) ||
            coll.inTrafficLane(u,w,h) || rfA(u+ox,w+oz)>-1e8 || rfA(u-ox,w-oz)>-1e8 ||
            coll.inTrafficLane(u+ox,w+oz,heightAt(u+ox,w+oz)) ||
            coll.inTrafficLane(u-ox,w-oz,heightAt(u-ox,w-oz))) return false;
        last=y;
      }
      // A clipped corner can leave a strip of road between two samples.
      return !coll.crossingPaved || coll.crossingPaved([x,z,first],[x+dx,z+dz,last],true);
    }
    let count=0;
    for (const b of all) {
      if (b.c>4 || regCh(b)) continue;
      const to=edges.get(b);
      if (!to.n0.length && !to.n1.length) continue;
      for (let v=2;v<b.p.length-2;v+=2) {
        if (!(++count & 63)) yield;
        // Reuse the 19 m endpoint grid. Only look within 5 m of the vertex.
        const x=b.p[v], z=b.p[v+1];
        for (let i=floor((x-5)/19);i<=floor((x+5)/19);i++) for (let j=floor((z-5)/19);j<=floor((z+5)/19);j++) {
          const list=grid.get(i*65536+j);
          if (!list) continue;
          for (const id of list) {
            const a=all[id];
            if (a.c<=4 || a.trail?.plaza) continue;
            for (let e=0;e<2;e++) {
              const k=e?a.p.length-2:0, dx=a.p[k]-x,dz=a.p[k+1]-z,d=hy(dx,dz);
              if (d>5 || !d || regCh(a)) continue;
              const row=edges.get(a), field=e?'hp1':'hp0';
              if (row[field]?.[3]<=d || !turnsBack(a.p,k,e?-2:2,e?row.n1:row.n0)) continue;
              yield;
              if (!clear(x,z,dx,dz,d)) continue;
              // At a shallow angle, follow the pavement without doubling
              // back over the steps just taken. At a T either turn works.
              const sx=b.p[v+2]-b.p[v-2], sz=b.p[v+3]-b.p[v-1], dot=dx*sx+dz*sz;
              const dir=abs(dot)>.5*d*hy(sx,sz) ? (dot>0?-1:1) : 0;
              row[field]=[b,v>>1,false,d,dir];
            }
          }
        }
      }
    }
  }
  function* connectNets(nets) {
    const all = nets.flatMap(n => n.chs), edges = new Map();
    // 끝점 19m 칸 격자로 이을 후보만 본다(모든 쌍 비교는 사슬이 수천 개인 번화가에서 끊김). 순서(j 오름차순)는 그대로.
    const EG = new Map(), ek = (x, z) => floor(x / 19) * 65536 + floor(z / 19);
    for (let i = 0; i < all.length; i++) {
      if (!(i & 63)) yield;
      const c = all[i];
      edges.set(c, { n0: [], n1: [], hp0: null, hp1: null });
      for (const e of [0, 1]) {
        const k = ek(e ? c.p.at(-2) : c.p[0], e ? c.p.at(-1) : c.p[1]), a = EG.get(k);
        a ? a.push(i) : EG.set(k, [i]);
      }
    }
    const stripes = nets.some(n => n.bars?.length) && crossingIndex(nets, ek);
    for (let i = 0; i < all.length; i++) {
      if (!(i & 7)) yield;
      const cj = new Set(), pi = all[i].p;
      for (const e of [0, 1]) { const x = e ? pi.at(-2) : pi[0], z = e ? pi.at(-1) : pi[1]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of EG.get(ek(x + a * 19, z + b * 19)) || []) if (j > i) cj.add(j); }
      for (const j of [...cj].sort((p, q) => p - q)) {
        const A = all[i], B = all[j], pa = A.p, pb = B.p;
        // 두 사슬 끝을 이을 수 있는지(지붕,물,보도 표본 검사)는 사슬 짝마다 한 번만 재고 기억한다. 청크를 넘을 때마다 9개 청크 사슬을
        // 모두 다시 이으면서 같은 검사를 되풀이해 한 번에 10 ~ 40 ms 걸렸다. 사슬은 청크 길망을 새로 만들면 새 객체라 기억도 새로 잰다
        let pm = pairC.get(A), lk = pm?.get(B);
        if (!lk) {
          lk = []; const far = [];
          // Marked crossings join pavements. Never use an alley as a shortcut across the carriageway.
          const aReg = regCh(A), bReg = regCh(B);
          const seoul = !aReg && !bReg, checkRoad = seoul && A.c <= 4 && B.c <= 4;
          for (const ea of [0, 1]) for (const eb of [0, 1]) {
            const ax = ea ? pa.at(-2) : pa[0], az = ea ? pa.at(-1) : pa[1], bx = eb ? pb.at(-2) : pb[0], bz = eb ? pb.at(-1) : pb[1];
            if (abs(ax - bx) > 18.5 || abs(az - bz) > 18.5) continue;
            const d = d2(ax, az, bx, bz);
            // Surveyed square paths meet the street at a nearby entrance.
            // A distant pavement is not a new way across the square.
            if (d >= 4.8 && (A.trail?.plaza || B.trail?.plaza)) continue;
            if (d > 18.5 || !lvlOk(ax, az, ea ? A.y1 : A.y0, bx, bz, eb ? B.y1 : B.y0, aReg && bReg)) continue;
            const link = pedestrianLink(coll, A.deck || B.deck ? deckRoof : rfA, coverAt, ax, az, bx, bz, d, checkRoad, stripes?.paint, heightAt, seoul && !checkRoad);
            if ((A.bridge || B.bridge) && (d > 3 || link === 2)) continue; // the foot of a stair joins the pavement beside it, not one over the road
            if (link) { lk.push(ea, eb, link === 2); far.push(d); }
            // Recheck the frame budget between finely sampled links.
            if (checkRoad && d > 5.2 && link) yield;
          }
          // A short piece lies within reach with both its ends. Only the nearer one leads on: from the other, people would walk past
          // the piece and back along it.
          if (far.length > 1) lk = lk.filter((_, i) => { const q = i / 3 | 0; return lk[q * 3 + 2] || far[q] <= 6 || !far.some((d, k) => d < far[q] && !lk[k * 3 + 2] && (lk[k * 3] === lk[q * 3]) !== (lk[k * 3 + 1] === lk[q * 3 + 1])); });
          if (!pm) pairC.set(A, pm = new Map());
          pm.set(B, lk);
          // Each new pair samples roofs, pavements and lanes along the gap: hand the slice back so the queue's 1 to 2 ms budget holds
          // (eight chains of new pairs took up to 8 ms in one step on a fresh street). Same links, finished a frame or two later.
          yield;
        }
        for (let q = 0; q < lk.length; q += 3) {
          const ea = lk[q], eb = lk[q + 1], cr = lk[q + 2], la = edges.get(A)[ea ? 'n1' : 'n0'], lb = edges.get(B)[eb ? 'n1' : 'n0'];
          if (la.length < 4) la.push([B, eb, cr]);
          if (lb.length < 4) lb.push([A, ea, cr]);
        }
      }
    }
    if (stripes) yield* zebraLinks(nets, all, EG, ek, edges, swA, rfA, heightAt, coverAt, stripes, coll);
    yield* alleyExits(all,edges,EG);
    if (all.some(regCh)) {
      yield* longCross(all, edges);
      yield* sideCross(all, edges);
      yield* deadHops(all, edges);
    }
    return edges;
  }

  function nearestChainAt(chains, wx, wz, maxR) {
    let best = null, bs = 0;
    for (const ch of chains) {
      const dx = ch.x - wx, dz = ch.z - wz, r = maxR + ch.l * .6;
      if (max(abs(dx), abs(dz)) > r || hy(dx, dz) > r) continue;
      const P = ch.p; let bd = maxR + 1, bArc = 0;
      for (let i = 0; i + 2 < P.length; i += 2) {
        const [t, , , dSq] = segProj(wx, wz, P[i], P[i + 1], P[i + 2], P[i + 3]), d = sqrt(dSq);
        if (d < bd) { bd = d; bArc = ch.u[i >> 1] + (ch.u[(i >> 1) + 1] - ch.u[i >> 1]) * t; }
      }
      // [BLDG-B] a regional chain cut off on all sides (no link, no hop) counts a tenth, as in the spawn pick (refreshActive)
      const sc = bd <= maxR ? ch.v / (1 + bd / 32) * (isoCh(ch) ? .1 : 1) : 0;
      if (sc > bs) { bs = sc; best = [ch, bArc / (ch.l || 1)]; }
    }
    return best;
  }

  function sampleChain(ch, frac, hs0, placed, gap, fl) {
    const P = ch.p, C = ch.u, targetS = cl(frac, .05, .95) * ch.l;
    let si = 0; while (si + 2 < C.length && C[si + 1] < targetS) si++;
    const t = cl((targetS - C[si]) / max(1e-4, C[si + 1] - C[si]), 0, 1);
    const ax = P[si * 2], az = P[si * 2 + 1], dx = P[si * 2 + 2] - ax, dz = P[si * 2 + 3] - az, L = hy(dx, dz) || 1;
    // fl = [ux, uz, bias]: 통근 시간대 보행 방향 편향(업무지구 쪽 +, 주거지 쪽 -). 없으면 기존 해시 50:50
    const bx = ax + dx * t, bz = az + dz * t, d = fl ? (((hs0 >>> 4) % 1e3) / 1e3 < .5 + .5 * cl(fl[2] * (dx * fl[0] + dz * fl[1]) / L, -.9, .9) ? 1 : -1) : hs0 & 2 ? 1 : -1, ux = dx / L * d, uz = dz / L * d;
    const ln = ((hs0 >>> 7) % 97 + 1) / 98, side = asideOf(ch, bx, bz, ux, uz, ln, 0, 0);
    let x = bx - uz * side, z = bz + ux * side;
    const okP = (x, z) => ch.c > 4 ? rfA(x, z) <= -1e8 : swOk(x, z);
    if (!okP(x, z)) { x = bx; z = bz; if (!okP(x, z)) return null; }
    return placed.every(q => d2(q[0], q[1], x, z) >= gap)
      ? { ch, pts: P, vi: d > 0 ? si + 1 : si, d, ln, x, z, sw: ui.sw[ch.c] || .23, yaw: atan2(ux, uz), zone: ch.zn, _tv: -1 } : null;
  }

  // crowd key: weather, half hour, sim generation and weekday (Friday and Saturday nights lift the regional downtown crowd,
  // traffic-ext/nightlife.js). One function for refreshActive and update: [BLDG-B] update kept the key without the weekday, so the two
  // never matched and the crowd was rebuilt every frame (about half the world step, perf check 1212)
  // 바깥 배율: 기온(tempCrowd)과 눈(눈 오는 날 0.75, 추정: 비처럼 대피하지는 않지만 나들이가 준다). 0.05 단위로 키에 넣어
  // 실황 기온이나 눈이 바뀌면 군중을 다시 짠다
  // 설날, 추석: 고향 가느라 도시 거리가 빈다 (kr-holidays lunarPhase 2 당일, 1 앞뒤 연휴; 추정 서울 0.9, 0.65 / 지방 1, 0.85).
  let lpT = -1e9, lpV = 0;
  const lunarF = kr => { const t = Date.now(); if (t - lpT > 5e3) { lpT = t; lpV = lunarPhase(t); } return (kr ? [1, 1, .85] : [1, .9, .65])[lpV]; };
  // 미세먼지 나쁨 이상(박무, 실황 PM2.5 36 또는 PM10 81 이상)엔 바깥 활동을 줄이라는 권고대로 나들이가 조금 준다 (0.9, 추정)
  const WXF = { snow: .75, haze: .9 };
  const outF = (h, kr) => tempCrowd(weather?.feelsC ?? weather?.liveData?.tempC, h) * (WXF[weather?.mode] ?? 1) * lunarF(kr);
  // 수업 시간에는 아이가 거리에 드묾 (core.js inClass): 학교 가는 날 = 생활 요일 월~금이고 초중고 방학 아님
  setSchoolDay(() => { const w = weekday(); return w >= 1 && w <= 5 && !breakNow(); });
  // 쉬는 날에는 정장 직장인이 드묾 (core.js OFFICE_REST); crowdKey에 weekday()가 있어 날이 바뀌면 다시 고름
  setRestDay(() => { const w = weekday(); return w === 0 || w === 6; });
  setKidsDay(() => !Number.isInteger(globalThis.__game?.weekday) && new Date(Date.now() + 9 * 36e5).toISOString().slice(5, 10) === '05-05'); /* 어린이날(한국 날짜, 요일 고정 점검에선 아님) */
  const crowdKey = (wKey, h) => `${wKey}:${~~(h * (sim?.censusOn ? 4 : 2))}:${sim?.gen | 0}:${weekday()}:${Math.round(outF(h) * 20)}:${inClass(h) ? 1 : 0}${kidsDay() ? ':k' : ''}`;
  // In crowdKey only the weather category and outdoor density can change
  // without replacing a time slot, census generation or school day.
  const weatherOnly = (before, after) => {
    const a = before.split(':'), b = after.split(':');
    return a.length === b.length && a.every((v,i) => i === 0 || i === 4 || v === b[i]);
  };
  // [BLDG-B] crowd rebuild count, read by tests/perf-guard-regional.mjs (an every-frame rebuild shows as one per frame)
  let refreshN = 0;
  // 거리 모델이 보도보다 늦게 도착한 경우에도 다음 55m 이동까지 기다리지 않는다.
  let garden, market, nextMarketCheck = 0, projected = false;
  let nextGardenWalk = Infinity;
  function offerGarden(cr,px,pz,h,low,wKey,entry) {
    const waiting = pl.skyWalk(garden,cr,crowd,px,pz,h,low,wKey===NK[26],entry,ridersUnseen,toLL,simT);
    nextGardenWalk = waiting ? simT + 6 : Infinity;
  }
  function marketChanged(px,pz) {
    if (simT < nextMarketCheck) return false;
    nextMarketCheck = simT + 1;
    if (pl?.skyAt(px,pz)!==garden) return true;
    // 명동8길 영업 중에만 다음 매대를 지날 때까지 배치가 밀리지 않게 한다.
    // 저사양은 근무 중인 매대가 하나다. 33m를 다 걷기 전에 다른 매대
    // 앞에 멈췄다면 이전 상인이 화면 밖으로 나간 뒤 가까운 매대를 맡긴다.
    if (market && lastLow && px===pvX && pz===pvZ && (projected || d2(px,pz,lastPX,lastPZ)>5) &&
        crowd.some(a=>a.stall && !a.stallDone && a.stall===a._cid && d2(px,pz,a.x,a.z)>5 && stallUnseen(a))) {
      const e=market.instanceMatrix.array;
      for (let i=0; i<market.count*16; i+=16) if (d2(px,pz,e[i+12],e[i+14])<3.8) return true;
    }
    const passed = market && d2(px,pz,lastPX,lastPZ) > 33;
    return market !== scene.userData?.myeongdongStalls?.(px,pz) ||
      crowd.some(a => a.stallDone ? stallUnseen(a) : passed && a.stall);
  }
  // 지방 말씨(npc/dialect.js): 경상,전라,충청 도시에서 가까운 어른 시민의 짧은 인사 말풍선과 대화창 인사 한 줄. 군중을 다시 짤 때 지역으로 정함
  let curDia = null, curSido = null, pvX = 0, pvZ = 0;
  // 동네 소문: 플레이어가 한 일(태워다 줌 h, 말벗 j, 사람을 침 x)이 그 동네(구, 지역)에 사흘 동안 소문으로 돈다. 모르는 시민도 가끔 아는 척한다
  const repKey = KEY + '.rep', rep = ldJ(repKey, {});
  const repAdd = k => { if (!curGu) return; rep[curGu] = { k, t: Date.now() }; svJ(repKey, rep); };
  // 시민별로 내가 한 일 하나를 기억한다 (h 태워다 줌, j 말벗, b 부딪힘, x 차로 침, f 주먹으로 때림, w 사고 목격). 큰 일은 7일 동안 작은 일로 덮이지 않는다. 30일 지나면 잊는다
  let contact = null, offering = false, lastPrompt = '';
  const deedKey = KEY + '.deed';
  const deeds = streetDeeds(() => ldJ(deedKey, {}), rows => svJ(deedKey, rows)), deed = deeds.note;
  // Only a completed walk writes to the same body-scoped memory as conversations.
  const sharedRain = (id, now) => recentRain(saved[id]?.m, now);
  const stroll = rainWalk(paved, () => true, true);
  const observeWalk = () => globalThis.__game?.nationsim?.observe?.('walk');
  function rememberWalk(a) {
    const n = a.npc, now = Date.now(), life = ux?.life;
    if (sharedRain(n.uuid,now) || life?.um?.has(n.uuid)) return;
    addMem(getMem(n), ui.lv.umem, now, .85, ...toLL(a.x,a.z), ['p','umbrella']);
    pAff.set(n.uuid, min(1, (pAff.get(n.uuid) || 0) + .15));
    saveMem(n);
    if (life) {
      (life.um ||= new Set()).add(n.uuid);
      globalThis.__game?.ensureQuests?.().then(q => q?.addXp?.(15,0), () => {});
      onToast?.(fmtTpl(ui.lv.um,[n.displayName]));
    }
  }
  const FALLEN = ['아야... 그렇게 뛰어들면 어떡해요.', '으악! 앞 좀 보고 뛰세요.', '아야야, 나 좀 일으켜 줘요.'];
  const isDown = a => !!a?.shv?.fall && a.kdT > 1.5;
  function apologize() {
    const a = nearest, hit = contact;
    contact = null; offering = false;
    show(promptEl, 0);
    if (open || disposed || guestOnly || ride || st?.mode !== 'walk' ||
        !canApologize(hit,a,st.pos,simT)) return false;
    // A hand for somebody who fell, a small bow for everybody else.
    const fell = isDown(a);
    if (fell) void globalThis.__game?.contact?.help?.(a);
    else globalThis.__game?.hands?.react?.('bow', { seconds: 1.9 });
    const id = hit.id, before = pAff.get(id) || 0;
    const result = settleBump(hit,deeds.get(id),before);
    if (result.record) deeds.set(id,result.record);
    if (before !== result.affinity) { pAff.set(id,result.affinity); saveMem(a.npc); }
    a.wv = 1.5; a.gm = simT + 5; a.gw = simT + 90;
    a.gl = fell ? '고마워요. 저는 괜찮아요, 천천히 다니세요.' : apologyLine(a.activity,result.affinity > .3,effW() === NK[26]);
    // The person may be behind the player when they turn to answer.
    if (bub._u === id && bub.style.display === 'block') bub.textContent = bub._line = a.gl;
    else onToast?.(a.gl);
    return true;
  }
  // Receiving comfort still helps the player. It does not make the friend
  // remember the opposite, that the player listened to their troubles.
  function rememberSupport({detail}) {
    if (detail?.fx === 'jeong' && !detail.received) deed(detail.u,'j');
  }
  addEventListener('koop:act',rememberSupport);
  const seenKey = KEY + '.seen', seen = ldJ(seenKey, {});
  let visitSeen;
  // 시민들이 기억하는 '나'는 지금 깃든 몸이다 (public/god/body.js). 몸이 바뀌면 호감, 대화, 함께한 기억, 낯익음을 그 몸의 것으로 다시 읽는다.
  //   새로 깃든 시민 몸이면 그 사람의 친구, 동료, 이웃이 처음부터 알아보고 반긴다 (body.js seedOf)
  function changeBody() {
    endMeetings(guests);
    for (const a of active.concat(crowd)) {
      a.playerMeeting = null;
      if (a.bondLeave || a.bondRead || a.gm === a.bondUntil && a.bondUntil) {
        a.bondRead = false;
        a.gw = a.bondLeave = 0;
        if (a.gm === a.bondUntil) a.gm = a.wv = 0;
      }
    }
    audience.reset();
    endSong();
    busSeats?.reset();
    contact = null; offering = false; courtesy.reset(); stroll.changeBody(active.concat(crowd)); umbrella.changeBody([]);
    show(promptEl,0); show(bub,0); bubU = ''; bubCd = 0;
    if (ride) { releaseSeat(); ride = null; cls(tickerEl,'show',0); }
    closeDrawer();
    sel = null;
    social.journal = historyStore.reload();
    // The guide can stay on the street while the listener changes bodies.
    for (const a of active) {
      if (!a.npc?.uuid) continue;
      const route = social.journal.recall(a.npc.uuid)?.outing?.favorite && destinations(a.npc);
      if (!a.outingRoute?.street?.arrival && !route?.street?.arrival) continue;
      if (a.plazaLook && a.nodAt === a.plazaLook.at) a.nodAt = 0;
      a.plazaLook = null;
      a.gm = a.wv = 0;
      a.gw = simT + 3;
      a.gl = a._bt = '';
      a.outingRoute = route;
    }
    S.outingHost = social.journal.lastGuide(findNpc);
    social.feed.length = 0;
    social.edges.clear();
    social._cd.clear();
    social.topics.clear();
    for (const k of Object.keys(saved)) delete saved[k]; Object.assign(saved, ldJ(memKey, {}));
    for (const k of Object.keys(seen)) delete seen[k]; Object.assign(seen, ldJ(seenKey, {}));
    deeds.reload(); for (const k of Object.keys(rep)) delete rep[k]; Object.assign(rep, ldJ(repKey, {})); /* 내가 한 일과 동네 소문도 몸마다 */
    pAff.clear(); chatMap.clear(); memMap.clear(); visitSeen = null;
    for (const [u, v] of Object.entries(saved)) if (!u.startsWith('nsim:')) { pAff.set(u, v.a || 0); chatMap.set(u, (v.c || []).map(m => ({ ...m, o: 1 }))); }
    restoreFamiliarity();
    wanted.clear(); // 수배는 일을 저지른 몸의 것이다. 다른 몸으로 옮기면 경찰이 쫓을 사람이 아니다 (떠난 몸의 수배 기록은 아직 남기지 않는다)
  }
  addEventListener('koop:body', changeBody);
  const svSeen = entries => {
    const ks = Object.keys(entries);
    if (ks.length > 300) for (const u of ks.sort((a,b) => entries[a][1]-entries[b][1]).slice(0,ks.length-300)) delete entries[u];
    if (entries === seen) svJ(seenKey, seen);
  };
  function restoreFamiliarity() {
    const now = Date.now();
    for (const [u,v] of Object.entries(seen)) if (!u.startsWith('nsim:') && v[0] >= 3 && !(pAff.get(u) > .1) &&
        !bondGreeting(saved[u]?.bond,now)?.quiet) pAff.set(u,.12);
  }
  restoreFamiliarity();
  // 아는 시민의 길 인사: 지난 대화 한 마디를 꺼내거나, 시간대와 날씨 인사, 아니면 호감 단계별 인사 (아이와 어르신은 따로)
  const greetFor = (a, af, cm, h, rain) => {
    const G = ui.rc; if (!G) return '';
    const s = a.hs0 + (simT | 0), pk = L => L[s % L.length];
    if (cm?.length && s % 3 === 0 && G.again) {
      // 이름 소개와 약속은 대화창에 남긴다. 길에서는 짧은 일상 이야기만 그대로 인용한다.
      const last = cm.findLast(m => m.r === 1)?.t, R = G.again;
      const t = typeof last === 'string' && last.trim();
      if (t) {
        if (t === ui.gr) return pk(R.walk);
        if (/^(?:안녕(?:하세요)?|반가워요|고마워요|감사합니다|잘 지내세요|hi|hello|thanks|thank you|how are you)[!.?？ ]*$/i.test(t)) return pk(R.hello);
        if (/^(?:어디 )?(?:아파요|괜찮아요|괜찮으세요|are you (?:ok|okay|all right))[?？]*$/i.test(t)) return pk(R.care);
        if (/(?:식사|밥|점심|저녁|아침)(?:은|는|을)? ?(?:드셨어|먹었|하셨어)|^(?:have|did) you (?:eat|have lunch)/i.test(t)) return pk(R.meal);
        if (/어디(?:예요|인가요|죠|에 있)|어떻게 가|가는 길 (?:좀|알려)|\b(?:directions to|how do I get to|where is the|where's the)\b/i.test(t)) return pk(R.way);
        if (/[?？]$/.test(t)) return pk(R.ask);
        if (t.length <= 8) {
          const smallTalk = /^(?:바람|날씨|햇살|하늘|공원|산책|커피|국밥|밥|여기)[이가은는]? ?(?:좋아요|맛있어요|맑아요|시원해요|예뻐요|(?:좋|맑|맛있|시원하|예쁘)(?:네요|죠))$/;
          if (/^(?:nice day|so sunny|yum|tasty)$/i.test(t) || !globalThis.__i18n?.on && smallTalk.test(t))
            return fmtTpl(pk(G.cb), [t]);
        }
        return pk(R.talk);
      }
    }
    // 저녁 회고 (Generative Agents의 반성 단계를 가볍게): 18~23시에는 아는 시민이 오늘 하루를 돌아보는 한마디를 한다. 기분과 스트레스 원인은 마음 모형(psyche.js)에서
    if (h >= 18 && h < 23 && s % 2 === 0 && a.md != null && G.rf) return pk(a.sr && G.rf[a.sr] || G.rf[a.md >= 2 ? 'g' : 'n']);
    // 지방 도시(경상,전라,충청)의 어른은 두 번에 한 번 그 지방 말씨로 인사 (혼잣말 말풍선과 같은 줄)
    if (curDia && !rain && !isKid(a.npc) && s % 2 === 0) return curDia.lines[(a.hs0 >>> 3) % curDia.lines.length][0];
    const tm = rain ? G.r : h >= 21 || h < 5 ? G.n : h < 10.5 ? G.m : h < 14 ? G.l : h >= 17 ? G.e : null;
    if (tm && s % 2) return pk(tm);
    return pk(isKid(a.npc) ? G.k : +a.npc.age >= 65 ? G.o : G.t[af > .7 ? 2 : af > .4 ? 1 : 0]);
  };
  function refreshActive(px, pz, tod, wMode) {
    if (!ready || disposed) return;
    setNorth(northAt(px, pz));
    nextGardenWalk = Infinity;
    if (inNorth) return;
    refreshN++;
    garden = pl?.skyAt(px,pz);
    const low = lastLow = !!isLowSpec?.(), coreCap = low ? 5 : CORE_VIS;
    const h = effH(), wKey = effW(wMode), key = crowdKey(wKey, h), tx0 = floor(px / CS), tz0 = floor(pz / CS), dpOf = a => d2(a.x, a.z, px, pz);
    const moved = d2(px, pz, lastPX, lastPZ);
    // 시선 회전은 무시하고 걸어온 방향의 다음 매대를 우선한다. 제자리와 순간 이동은 현재 위치 기준.
    const browsing = low && market && px===pvX && pz===pvZ && moved<90 && (projected || moved>5);
    const ahead = market && moved > 4 && moved < 90 ? (low ? 8 : 18) / moved : 0;
    const marketX = px + (px - lastPX) * ahead, marketZ = pz + (pz - lastPZ) * ahead;
    projected = !!(low && ahead && !browsing);
    const keepWalk = key !== lastKey && moved < 55 && weatherOnly(lastKey,key);
    if (moved > 220 || key !== lastKey && !keepWalk) warmed = false;
    const [cLat, cLon] = toLL(px, pz, 6), dGu = detectDistrict?.(cLat, cLon)?.name, krR = !dGu && streamer.korea?.detectRegion?.(cLat, cLon);
    curDia = krR ? dialectFor(krR.sido) : null;
    regCur = krR ? regCit.poolAt(krR, citizens, streamer.korea?.regions, streamer.korea?.places) : null;
    curSido = krR?.sido || null; // 거리 사람 나이 비(region-ages.js)
    // [BLDG-B] regional citizens by hour and five-day market crowds (npc/regional-crowd.js): rc.f scales the walking crowd, rc.cap the
    // people in view; the sidewalk zone weights and the chunk capacity are read at the curve's peak hour (12.5, as Seoul at lunch) and
    // rc.f (<= 1, 1 at the peak) scales them down at other hours, so the hour shape comes from rc alone
    // [BLDG-B] beach promenade chains (c.pr): walkers come from all over the city, so their weight is x PROM_MIX over the outdoor mix of
    // the chunk (its own residents) and x the promenade hour multiplier (regional-crowd.js PROM_WD, PROM_WE) at the real hour
    const promW = (net, ws, tot) => {
      if (!promM || !net.chs.some(c => c.pr)) return [ws, tot];
      // [BLDG-B] x the attraction day curve on sea walks visited all day (regional-crowd.js ATTR_WALKS, promHourW; net.aw once per net)
      if (net.aw === undefined) net.aw = promM.attrW && manifest?.origin ? promM.attrW(mid(net.tx), mid(net.tz), manifest.origin) : 0;
      const cm = dens ? crowdMix(dens.outdoorAt(net.tx, net.tz, 12.5, wkEnd)) : 1, k = (promM.promHourW ? promM.promHourW(h, wkEnd, net.aw) : (wkEnd ? promM.PROM_WE : promM.PROM_WD)[((floor(h) % 24) + 24) % 24]) * max(1, promM.PROM_MIX / max(.05, cm));
      // [BLDG-B] x HILL_K on a hill park trail (regional-crowd.js HILL_WALKS), x WALL_K on a wall top (WALL_WALKS)
      // [BLDG-B] x the beach season on the beach front and sand chains (regional-crowd.js promSeason; hills, walls and sea walks keep 1)
      const sz = promM.promSeason ? [promM.promSeason(false), promM.promSeason(true)] : [1, 1], hz = promM.hillSeason ? promM.hillSeason(cLat, wkEnd, Date.now(), cLon) : 1; // 단풍, 벚꽃철 산길, 성곽길
      const w = ws.map((v, i) => { const c = net.chs[i]; return c.pr ? v * k * (c.hill ? (promM.HILL_K || 1) * hz : c.wall ? (promM.WALL_K || 1) * hz : 1) * (c.hill || c.wall || !(c.beach || c.sand) ? 1 : sz[c.sand ? 1 : 0]) : v; });
      return [w, w.reduce((a, b) => a + b, 0)];
    };
    const rc = krR ? regCrowd()?.at(px, pz, h, new Date(Date.now() + 9 * 36e5).getUTCDate(), weekday(), breakNow(true)) : null, fh = rc ? 12.5 : h;
    // Reserve the original actors before a weather, timetable or tile
    // change replaces their boarding pavement. No additional draw slots.
    const cr = [], keptCr = new Set(), busFlow = rc ? regRide : rideS, wkEnd = isWeekend();
    const crMax0 = CROWD_MAX + (pl?.mul(px, pz, h, wkEnd) > 1.5 ? 18 : 0);
    let crMax = rc ? rc.cap(crMax0) : crMax0;
    if (low) crMax = min(7, crMax);
    // Include a returning player's street ID even if a bus or the previous
    // crowd still holds their slot. The next refresh can reuse it after a switch.
    lastBody = ux?.life?.n;
    let unavailable = lastBody && new Set([lastBody.uuid]);
    if (lastBody?.streetId) unavailable.add(lastBody.streetId);
    if (ride && unavailable?.has(ride.n.uuid)) {
      if (ride.ag) ride.ag.ab = 0;
      ride = null; cls(tickerEl,'show',0);
    }
    if (trk && unavailable?.has(trk.n.uuid)) trk = null;
    // Talking to a cashier also tracks them. Keep tracking the plan, but
    // don't cast them on the street during their shift. A ride takes priority.
    const working = globalThis.__game?.interact?.shopWorkers?.();
    if (working) for (const u of working) {
      if (u !== ride?.n.uuid) (unavailable ||= new Set()).add(u);
    }
    // A census quarter-hour lasts only 22.5 seconds in solo play. Reuse
    // the same actor and slot until the exchange ends, even in a new roster.
    const speaker = active.find(talkingHere) || crowd.find(talkingHere);
    if (speaker?.isCrowd && crMax > 0 && liveCr.get(speaker._cid) === speaker) {
      (unavailable ||= new Set()).add(speaker.npc.uuid);
      cr.push(speaker); keptCr.add(speaker._cid);
    }
    // 쓰러져 구급차를 기다리는 사람과 사건을 겪는 사람(incidents.js)은 보이지 않아도 그 자리에 남는다
    for (const a of [...fallen, ...held.loud()]) if (a.isCrowd && !keptCr.has(a._cid) && liveCr.get(a._cid) === a && dpOf(a) < 260) { (unavailable ||= new Set()).add(a.npc.uuid); cr.push(a); keptCr.add(a._cid); }
    if (busFlow && (busFlow.pool || busFlow.pending || busFlow.walking || busFlow.homing)) {
      busFlow.travelers(px, pz, busFleet(), a => {
        const u = a.npc?.uuid;
        if (cr.length >= crMax || liveCr.get(a._cid) !== a || !u || unavailable?.has(u) || u === ride?.n.uuid) return;
        (unavailable ||= new Set()).add(u);
        cr.push(a); keptCr.add(a._cid);
      });
    }
    // Keep currently visible walkers in their own slots across new sidewalk tiles.
    if (garden && moved<220 && h>=6 && h<23) for (const a of crowd) {
      if (!a.ch?.sky || cr.length>=crMax || keptCr.has(a._cid) || liveCr.get(a._cid)!==a ||
          a.ab || hide.has(a.npc.uuid) || unavailable?.has(a.npc.uuid) ||
          dpOf(a)>130 || dpOf(a)>38 && stallUnseen(a) || a.npc.npc_id && !sim?.retainWalker(a)) continue;
      (unavailable ||= new Set()).add(a.npc.uuid);
      cr.push(a); keptCr.add(a._cid);
    }
    const beforeMarket = market;
    market = scene.userData?.myeongdongStalls?.(px,pz);
    const arrival = market && (market !== beforeMarket || moved > 90);
    let heldStalls = 0;
    // 판매는 제시간에 닫아도 화면 안의 상인과 손님은 시야를 벗어날 때까지 둔다.
    for (const a of crowd) {
      if (!a.stall || keptCr.has(a._cid) || cr.length >= crMax || liveCr.get(a._cid) !== a ||
          unavailable?.has(a.npc.uuid) || hide.has(a.npc.uuid) || a.ab || stallUnseen(a) ||
          moved>90 && dpOf(a)>90) continue;
      (unavailable ||= new Set()).add(a.npc.uuid);
      a.stallDone = true; heldStalls++;
      cr.push(a); keptCr.add(a._cid);
    }
    // 화면에 보이는 행인은 명단이 바뀌어도 시야를 벗어날 때까지 그대로 걷는다. 차로 지나가면 명단이 몇 초마다
    // 새로 짜이므로, 정원은 뒤에 두고 온 사람보다 보이는 사람에게 먼저 준다. 시각을 크게 옮긴 때는 새 수요에 맡긴다.
    const hourGap = abs(h - rosterHour), steady = !!camera && moved < 220 && min(hourGap, 24 - hourGap) <= .5;
    rosterHour = h;
    const inSight = a => !a.ab && !hide.has(a.npc.uuid) && !unavailable?.has(a.npc.uuid) && watched(a, px, pz);
    // Nobody new is set down in view so close that they cannot fade in (people/street.js).
    const popFree = (x, z) => !steady || !active.length && !crowd.length || d2(x, z, px, pz) > 25 || ridersUnseen(x, z, heightAt(x, z));
    if (steady) for (const a of [...crowd].sort((a, b) => dpOf(a) - dpOf(b))) {
      if (cr.length >= crMax) break;
      if (!a._cid?.startsWith('cr:') || a.marketWalk || keptCr.has(a._cid) || liveCr.get(a._cid) !== a || !inSight(a)) continue;
      if (a.npc.npc_id) sim?.retainWalker(a); // 아직 밖에 있을 사람이면 새 일과를 받는다
      (unavailable ||= new Set()).add(a.npc.uuid);
      cr.push(a); keptCr.add(a._cid);
    }
    const retail = !krR && !market && sidewalkFlowMultiplier('commercial',h,NK[25]) >= .75;
    const sameStreet = key !== lastKey && (keepWalk || steady);
    if (key !== lastKey) {
      // Reuse only eligible walkers. The normal roster still decides who
      // is outdoors, their destination and how many slots are available.
      // The next quarter hour is not a new street: a named citizen out of view walks on from where they are. Set down at the
      // start again, they paced the same 22 m every quarter. Only a jump in time or place starts them afresh.
      if (!keepWalk && !steady) liveAct.clear();
      for (const [id,a] of liveCr) if (!keptCr.has(id) && !sim?.retainWalker(a)) {
        if (market && a.marketWalk && !hide.has(a.npc.uuid) && dpOf(a)<70 && !stallUnseen(a)) continue;
        // People at a cafe, a bench or a stall in view keep their place: a new hour must not turn them into somebody else.
        if (steady && !id.startsWith('cr:') && inSight(a)) continue;
        if (!keepWalk || !id.startsWith('cr:') || hide.has(a.npc.uuid)) liveCr.delete(id);
      }
    }
    // regional crowd size from the building capacity of the chunk (public/korea/cp_*.bin), read at the same peak hour
    if (rc) n3((dx, dz) => regCap?.need(tx0 + dx, tz0 + dz));
    curGu = krR ? krR.sigungu : poolFor(px, pz, dGu)[0];
    modeLbl = T.sp.mk[wKey === 'rain' ? 'rain' : T.sp.win.find(([a, b]) => h >= a && h <= b)?.[2]] || T.sp.mk.default;
    const nets = sidewalks.active(tx0, tz0), allChains = nets.flatMap(n => n.chs), cold = !warmed, minD = cold ? 7 : 38;
    // 청크 야외 추정 인원(건물 수용력 × 시간대 곡선) → 군중 배율. 데이터 없으면 1(기존과 동일)
    const tF = outF(h, !!krR), mixOf = net => (dens ? crowdMix(dens.outdoorAt(net.tx, net.tz, rc ? fh : h, wkEnd)) : 1) * (pl?.mul(mid(net.tx), mid(net.tz), h, wkEnd) || 1) * (rc ? rc.f : 1) * tF;
    // The named citizens and the walking crowd ask the same of each net, and every new walker asks the flow of its net. Work these out once per refresh.
    const once = f => { const m = new Map(); return net => { let v = m.get(net); if (v === undefined) m.set(net, v = f(net)); return v; }; };
    const mixAt = once(mixOf), flowNet = once(net => netFlow(net.chs, fh, wKey)), wayOf = once(net => dens ? dens.flowAt(net.tx, net.tz, h, wkEnd) : dens);
    // 군중 아키타입: 기존 구,시각,구역 가중치 × (0.5 + 2.5 × 생활 모형 묶음 비율). 기존 가중 0(예: 밤 아동)은 그대로 0
    const crowdArch = (it, zone) => {
      const m = dens && it.n && ageMix(dens.groupMixAt(it.n.tx, it.n.tz, h, wkEnd), curSido);
      if (!m) return pickCrowdArchetype(it.g, h, wKey, it.i, arKeys, zone);
      const bw = getDistrictCrowdWeights(it.g, h, wKey, zone), ws = arKeys.map(k => (bw[k] || 0) * (.5 + 2.5 * m[+'001123344'[T.ar.indexOf(k)]]));
      let t = 0; for (const w of ws) t += w;
      if (!(t > 0)) return pickCrowdArchetype(it.g, h, wKey, it.i, arKeys, zone);
      let r = (hashString(it.i) % 1e4) / 1e4 * t;
      for (let i = 0; i < ws.length; i++) if ((r -= ws[i]) < 0) return arKeys[i];
      return arKeys[arKeys.length - 1];
    };
    // 첫 길망을 기다리는 동안 최초 배치의 7 m 반경을 소진하지 않는다.
    if (hRd(tx0, tz0) && allChains.length) warmed = true;
    lastPX = px; lastPZ = pz; lastKey = key; lastStalls = scene.userData.streetStalls?.ver; // stalls that open later get their sellers at once

    // Start the worker alongside geometry. Keep the same local request as
    // each path becomes ready, so new tiles do not restart the census.
    if (sim?.censusOn) {
      const tiles = [];
      n3((dx, dz) => tiles.push([tx0 + dx, tz0 + dz]));
      sim.prep(tiles, h, wkEnd);
    }
    if (!allChains.length) {
      audience.cast(null);
      active = ride?.ag?.ab ? [ride.ag] : []; crowd = cr; liveAct.clear();
      for (const id of liveCr.keys()) if (!keptCr.has(id)) liveCr.delete(id);
      if (ride?.ag?.ab) liveAct.set(ride.n.uuid, ride.ag);
      return;
    }

    const next = [], placed = [], byId = new Map(), candMap = new Map(), hasA = a => kinds.has(a);
    for (const a of cr) if (!a.ab) placed.push([a.x, a.z]);
    // 운동은 도로 상태를 보고 가속하므로 다른 활동처럼 보행 배수를 미리 곱하지 않는다.
    // someone whose plan says home but who is out on a shopping or station street is on the way, or out for the evening:
    // shopping, a cafe, a meal, friends, or heading home late (by the hour, estimated), not resting at home
    const outNotHome = (a, c, seed) => a !== 'home_rest' || !/com|sub/.test(c?.zn || '') ? a :
      h >= 11 && h < 14 ? (seed % 3 ? 'lunch_local' : 'errand_shop') : h >= 17 && h < 22 ? ['errand_shop', 'cafe_break', 'lunch_local', 'social_chat'][seed % 4] :
      h >= 22 || h < 5 ? (seed % 3 ? 'commute_transit' : 'social_chat') : (seed % 2 ? 'errand_shop' : 'commute_transit');
    const streetActivity = (sp,c,seed,n,fallback) => wKey !== NK[26] &&
      (n?.walkTo && fallback || outNotHome(pl?.act(sp.x,sp.z,h,seed) ||
        c?.c === 7 && 'park_leisure' || fallback || planAt(n,h)?.[2], c, seed >>> 0));
    const walkFactor = act => act === 'exercise_run' ? 1 : T.ib[act]?.[0] || 1;
    const mkA = (arch, hs0, sp, ex, sm = 1) => {
      const tall = kinds.get(arch)?.h || 1.68, hs = realHs(ex?.npc, ex?.npc?.uuid ? hashString(ex.npc.uuid) : hs0, tall), [lat, lon] = toLL(sp.x, sp.z, 5);
      placed.push([sp.x, sp.z]);
      return Object.assign(new Citizen(), { arch, hs0, gu: ex?.gu || curGu, spd: (realSpd(ex?.npc) || getArchetypeCadence(arch).speed) * sm * (.93 + (hs0 % 15) * .01), hM: tall * hs, p: (hs0 % 1e3) / 1e3, hs, ...lookFor(ex?.npc, arch, hs0, tall * hs), lat, lon }, sp, ex);
    };
    if (ride?.ag) { next.push(ride.ag); byId.set(ride.n.uuid, ride.ag); liveAct.set(ride.n.uuid, ride.ag); placed.push([ride.ag.x, ride.ag.z]); }
    // A new census quarter can replace the person waiting for an accepted
    // call. Keep their current pavement and slot, as for a live conversation.
    const caller = active.find(a => ((a.meetUntil > h && a.wt > 0 && dpOf(a) <= 215 ||
        a.afterMeet && !ux?.hasMeeting && a.afterMeet.start <= h && h < a.afterMeet.end && dpOf(a) < 4.5) && canStop(a) ||
        a._np?.meal && a.shared === ux?.life?.lastWalk && dpOf(a) < 4.5) &&
      !hide.has(a.npc.uuid) && a.npc.uuid !== ux?.life?.n?.uuid && planAt(a.npc,h)?.[3] === 'leisure');
    for (const a of [speaker,caller]) {
      if (!a || a.isCrowd || next.length >= coreCap) continue;
      const u = a.npc.uuid;
      if (byId.has(u) || unavailable?.has(u)) continue;
      next.push(a); byId.set(u,a); liveAct.set(u,a); placed.push([a.x,a.z]);
    }

    // Named citizens too: nobody in view leaves the roster before they are out of sight.
    if (steady) for (const a of active) {
      const u = a.npc.uuid;
      if (next.length >= coreCap || a.isCrowd || a.rehearsal || trk?.n === a.npc || byId.has(u) || !inSight(a) && !a.fell) continue;
      next.push(a); byId.set(u,a); liveAct.set(u,a); placed.push([a.x,a.z]);
    }

    // Neighbouring pools overlap. Keep these weights local to this refresh
    // so a new schedule, weather or event takes effect on the next one.
    const weights = new Map();
    function weightAt(n, district) {
      let pool = weights.get(district);
      if (!pool) weights.set(district, pool = { ask: swAsk(h, wKey, NK[27], district), got: new Map() });
      let sw = pool.got.get(n);
      if (!sw) pool.got.set(n, sw = computeSpawnWeight(n, pool.ask));
      return sw;
    }

    // A weather refresh may rank a crowd walker for a named slot. Keep that
    // identity on the same walk instead of respawning it at a new address.
    const skipCore = keepWalk ? new Set(unavailable || []) : unavailable;
    if (keepWalk) for (const a of crowd) skipCore.add(a.npc.uuid);
    // Only a scheduled, previously met artist can take a named slot here.
    // Reuse the actor across refreshes so a half-played tune is not lost.
    const atGate = d2(px,pz,gateX,gateZ) < 110 && wKey !== NK[26] && weather?.mode !== 'snow';
    for (const npc of regCur ? regCur.pool : citizens) {
      if (skipCore?.has(npc.uuid)) continue;
      const tk = trk?.n === npc; if (tk && trk.in || atHome(npc, h)) continue;
      const sw = weightAt(npc, npc.districtShort), tg = tk && trk.ex || sw.target, ax = toX(tg.lon), az = toZ(tg.lat);
      if (atGate && sw.activity === 'park_leisure' && !tk && !hide.has(npc.uuid) &&
          npc.uuid !== ux?.life?.n?.uuid && !byId.has(npc.uuid) && next.length < coreCap &&
          parkArtist(npc, social.journal.recall(npc.uuid)?.freeze, Date.now()) &&
          rfA(gateX,gateZ) <= -1e8 && coverAt(gateX,gateZ) !== 3) {
        const prev = liveAct.get(npc.uuid);
        const artist = prev?.rehearsal ? prev : mkA(pickCitizenArchetype(npc), hashString(npc.uuid),
          {pts:[gateX,gateZ], vi:0, d:1, x:gateX, z:gateZ, yaw:0, _tv:-1},
          {...sw, npc, rehearsal:true, wt:1e9, placeLabel:sw.target.label});
        if (prev === artist) placed.push([artist.x,artist.z]);
        liveAct.set(npc.uuid,artist); byId.set(npc.uuid,artist); next.push(artist);
        continue;
      }
      if (d2(ax, az, px, pz) > 235) continue;
      const hit = nearestChainAt(allChains, ax, az, 125); if (!hit) continue;
      candMap.set(npc.uuid, { npc, ...sw, zone: hit[0].zn, placeLabel: sw.target.label, _c: hit[0], _f: cl(hit[1] + ((hashString(npc.uuid) % 41) - 20) / max(35, hit[0].l), .06, .94), _p: tk || npc.fam ? 3 : 2 }); /* 깃든 몸의 가족(family.js)은 찾아가면 만날 수 있게 앞에 */
    }
    for (const net of [...nets].sort((a, b) => d2(mid(a.tx), mid(a.tz), px, pz) - d2(mid(b.tx), mid(b.tz), px, pz))) {
      if (!net.chs.length) continue;
      const [ws, uFlow] = flowNet(net), nLoc = min(14, floor(uFlow * .55 * mixAt(net)));
      if (nLoc <= 0) continue;
      // [BLDG-B] in the regional cities a chain with no link and no hop at either end (a pavement piece cut off on all sides) gets a tenth of
      // its weight in the spawn pick, so the citizens start on the connected pavement and reach the junctions (gpu-a 1213-o: at Seomyeon
      // 19 of 24 started on such pieces and paced them). The crowd size (uFlow) is unchanged
      const [wsP, uP] = regCh(net) ? isoW(net.chs, ws) : [ws, uFlow];
      const cx = mid(net.tx), cz = mid(net.tz), [cGu, gPool] = poolFor(cx, cz, detectDistrict?.(...toLL(cx, cz, 4))?.name, 9);
      const ranked = gPool.map(n => { const sw = weightAt(n, cGu); return [n, sw, sw.weight + orderIn(net, n)]; }).sort((a, b) => b[2] - a[2]);
      for (let i = 0; i < ranked.length && i < nLoc; i++) {
        const [npc, sw] = ranked[i]; if (candMap.has(npc.uuid) || (trk?.in && trk.n === npc) || atHome(npc, h)) continue;
        const hs = hashString(`cs:${net.tx},${net.tz}:${npc.uuid}`), pick = pickW(net.chs, wsP, ((hs % 1e3) / 1e3) * uP);
        candMap.set(npc.uuid, { npc, ...sw, zone: pick.zn, placeLabel: sw.target.label, _c: pick, _f: .08 + ((hs >>> 8) % 84) * .01, _p: 1 });
      }
    }

    for (const u of hide) candMap.delete(u); /* 집 안에 있거나 집 앞 길(famout.js)에 그려지는 가족 시민 */
    if (unavailable) for (const u of unavailable) candMap.delete(u);
    let roster = [...candMap.values()].sort((a, b) => b._p - a._p || b.weight - a.weight);
    if (roster.length >= 4) {
      const byU = new Map(roster.map(r => [r.npc.uuid, r]));
      roster = expandMultiGenRoster(roster, { todHour: h, weather: wKey, limit: min(22, roster.length + 3) }).map(r => {
        const g = !r._c && r.npc.guardianUuid && byU.get(r.npc.guardianUuid);
        return g ? { ...r, _c: g._c, _f: g._f, zone: g.zone, _p: g._p } : r;
      }).filter(r => r.npc.uuid !== ux?.life?.n?.uuid && !hide.has(r.npc.uuid));
    }
    if (skipCore) roster = roster.filter(r => !skipCore.has(r.npc.uuid));
    for (const r of roster) {
      if (next.length >= coreCap || byId.has(r.npc.uuid)) continue;
      const prev = liveAct.get(r.npc.uuid);
      if (prev && !prev.rehearsal && dpOf(prev) <= 215) {
        prev.spawnTag = r.spawnTag; prev.weight = r.weight; prev.target = r.target; [prev.lat, prev.lon] = toLL(prev.x, prev.z, 5);
        if (sameStreet) {
          const was = (T.sp.rs[prev.regime] || 1.12) * walkFactor(prev.activity);
          prev.regime = r.regime; prev.placeLabel = r.placeLabel; prev.clusterId = r.clusterId;
          prev.activity = r.activity || T.sp.ra[r.regime] || NID[2];
          const k = (T.sp.rs[prev.regime] || 1.12) * walkFactor(prev.activity) / was; // the pace of the new errand
          prev.spd *= k; if (prev.spd0) prev.spd0 *= k;
        }
        placed.push([prev.x, prev.z]); byId.set(r.npc.uuid, prev); next.push(prev);
      }
    }
    for (const r of roster.filter(x => !byId.has(x.npc.uuid) && x._c).sort((a, b) => (isKid(a.npc) - isKid(b.npc)) || (dpOf(a._c) - dpOf(b._c)))) {
      if (next.length >= coreCap) break;
      const { npc } = r, hs0 = hashString(npc.uuid), g = npc.guardianUuid && byId.get(npc.guardianUuid);
      let sp = null;
      if (isKid(npc) && (g || !npc.fam)) { /* 아이는 보호자 옆에서만. 깃든 몸의 아이(family.js)는 등하교, 학원 길을 혼자 다닌다 */
        if (!g) continue;
        const ks = hs0 & 1 ? 1 : -1, [fx, fz] = kidXY(g, ks); if (!swOk(fx, fz, 2) || !popFree(fx, fz)) continue;
        sp = { ch: g.ch, pts: g.pts, vi: g.vi, d: g.d, ln: g.ln, x: fx, z: fz, sw: g.sw, yaw: g.yaw, zone: g.zone, ks, _tv: -1 };
      } else {
        sp = sampleChain(r._c, r._f, hs0, placed, 1.9);
        // Two station regulars can share a trail endpoint after clamping.
        if (!sp && r.target?.label === '서울역' && r._c.c === 7 && r._c.l > 12)
          sp = sampleChain(r._c, r._f + (r._f < .5 ? 5 : -5) / r._c.l, hs0, placed, 1.9);
        const dp = sp && dpOf(sp); if (!sp || dp < (npc === trk?.n ? 0 : minD) || dp > 195) continue;
      }
      const act = r.activity || T.sp.ra[r.regime] || NID[2], ag = mkA(pickCitizenArchetype(npc), hs0, sp, { gu: npc.districtShort || curGu, activity: act, npc, spawnTag: r.spawnTag, weight: r.weight, target: r.target, regime: r.regime, clusterId: r.clusterId, placeLabel: r.placeLabel }, (T.sp.rs[r.regime] || 1.12) / 1.12 * walkFactor(act));
      // Resolve a returning guide's pins at spawn, outside the pedestrian loop.
      if (social.journal.recall(npc.uuid)?.outing?.favorite) ag.outingRoute = destinations(npc);
      liveAct.set(npc.uuid, ag); byId.set(npc.uuid, ag); next.push(ag); if (npc === trk?.n) { trk.ex = 0; aim(ag); }
    }
    // 관계(routines.json rel): 같은 활동 시간인 친구, 동료, 이웃 한 명이 옆에서 함께 걷는다. 표: templates.json cw
    for (const ld of [...next]) {
      const ok = !ld.rehearsal && !ld.cmp && !isKid(ld.npc) && T.cw[ld.activity], [u] = ok && ld.npc.rel?.find(([u, k]) => ok.includes(k) && !byId.has(u) && planAt(findNpc(u), h)?.[2] === ld.activity) || [];
      if (!u || next.length >= coreCap || skipCore?.has(u)) continue;
      const R = findNpc(u), pv = liveAct.get(u), ks = hashString(u) & 1 ? 1.7 : -1.7, [x, z] = kidXY(ld, ks);
      // Somebody already out near the player is never set down beside new company: within a few steps they join it, else they walk on alone.
      const out = pv && !pv.rehearsal && pv.cmp !== ld.npc.uuid && !pv.ab && dpOf(pv) <= 60;
      if (out) pv.cmp = d2(pv.x, pv.z, x, z) < 6 ? ld.npc.uuid : undefined;
      const ag = out || pv?.cmp === ld.npc.uuid && dpOf(pv) <= 215 ? pv : swOk(x, z, 2) && popFree(x, z) && mkA(pickCitizenArchetype(R), hashString(u), { ch: ld.ch, pts: ld.pts, vi: ld.vi, d: ld.d, ln: ld.ln, x, z, sw: ld.sw, yaw: ld.yaw, zone: ld.zone, ks, _tv: -1 }, { gu: R.districtShort || curGu, activity: ld.activity, npc: R, spawnTag: ld.spawnTag, weight: ld.weight, target: ld.target, regime: ld.regime, placeLabel: ld.placeLabel, cmp: ld.npc.uuid });
      if (ag) { liveAct.set(u, ag); byId.set(u, ag); next.push(ag); }
    }
    // 보호자와 동행의 선두도 같이 걷는다. 명단이 바뀔 때만 짝을 확인한다.
    for (const a of next) a._escort = false;
    for (const a of next) {
      const leader = byId.get(a.cmp || (isKid(a.npc) && a.npc.guardianUuid));
      if (leader) leader._escort = true;
    }
    for (const u of [...liveAct.keys()]) if (!byId.has(u)) liveAct.delete(u);

    // Friends and companions have their own street encounters. Turning the
    // nearest one into a taxi passenger would suppress both the wave and call.
    const freePassenger = a => !(a.npc.fam || saved[a.npc.uuid]?.bond?.friends || a._escort || a.cmp || a.talkT > 0 || a.wt > 0 || open && sel === a.npc);
    if (!ride && !next.some(a => a.hl && freePassenger(a) && dpOf(a) <= 54)) {
      for (const a of next) a.hl = 0;
      const cur = next.find(a => !isKid(a.npc) && freePassenger(a) && a.ch?.c <= 3 && a.ch?.v >= .35 && dpOf(a) >= 10 && dpOf(a) <= 50);
      if (cur) { cur.hl = 1; cur.rd = destFor(cur.npc, cur.x, cur.z); cur.hs2 = fmtTpl(ui.rd.ask[cur.hs0 & 1], [cur.rd.l]); }
    }

    const arKeys = [...kinds.keys()], cands = [];
    const streets = retail && wKey !== NK[26] ? [] : null;
    // 군중은 생활 시뮬레이션 속 사람(public/npc/npc-sim.js): 집, 직장, 하루 일과를 가진 시민이 지금 밖에 나와 있는 만큼 선다
    if (sim && !sim.censusOn) sim.prep(nets.map(n => [n.tx, n.tz]), h, wkEnd);
    lastDem = []; lastRej = [0, 0, 0];
    for (const net of nets) {
      if (!net.chs.length || !arKeys.length) continue;
      // regional: twice the per-chunk ceiling, standing in for the Seoul-only place extras (stalls, bench groups, station crowds from
      // npc-places data) that fill Seoul streets; the people-in-view cap rc.cap still bounds the total. [BLDG-B] x the crowd scale above 1
      // (up to 2): at 64 every busy hour hit the ceiling (Seomyeon wanted 551 at Wednesday 08, 576 = 9 x 64 at Saturday 14), so the
      // busiest hours and places (downtown weekend afternoons, markets, terminals) came out no busier than a weekday morning
      // [BLDG-B] x (1 + the night weight) in a nightlife district during its night or evening lift (traffic-ext/nightlife.js, rc.nightW):
      // the candidates spread evenly over the 500 m chunk, so a 64 ceiling put about 5 within 80 m of the player whatever the level
      // (gpu-a shots-1214-c: 0 to 3 citizens within 80 m at 21:00); with more candidates the nearest-first fill below (still bounded by
      // the people-in-view cap rc.cap) takes them closer in
      // [BLDG-B] let: nCr is raised to the visit site floor below
      let [ws, tot] = promW(net, ...flowNet(net)), nCr = min((rc ? 64 : 32) * min(2, pl?.mul(mid(net.tx), mid(net.tz), h, wkEnd) || 1) * (rc ? min(2, max(1, rc.f)) * (1 + (rc.nightW || 0)) : 1), floor(tot * .72 * mixAt(net)));
      // [BLDG-B] the least walkers a net inside a visitor site gets (regional-crowd.js VISIT_SITES dayN, nightN; floorAt at each
      // chain's middle): the largest floor x the share of the net's chains inside a site
      let vf = 0;
      if (rc && regC?.floorAt) { let k = 0; for (const c of net.chs) { const f = regC.floorAt(c.x, c.z, h, wkEnd); if (f) { k++; vf = max(vf, f); } } vf = Math.round(vf * k / net.chs.length); }
      nCr = max(nCr, vf);
      lastDem.push(nCr);
      if (nCr <= 0) continue;
      // Split carriageways spread walkers over more sidewalks. Only try a second route
      // in chunks touching the nearby 80 m area, within the same candidate and crowd caps.
      const nearNight = rc?.nightW && abs(mid(net.tx) - px) <= CS / 2 + 80 && abs(mid(net.tz) - pz) <= CS / 2 + 80;
      if (streets && nCr >= 24) for (const c of net.chs) {
        if (c.l >= 56 && commercialSide(c) && dpOf(c) < 65+c.l*.5) streets.push(c);
      }
      const [cGu, gPool] = poolFor(mid(net.tx), mid(net.tz), curGu), [wsP, totP] = regCh(net) ? isoW(net.chs, ws) : [ws, tot];
      for (let s = 0; s < nCr; s++) {
        const id = `cr:${net.tx},${net.tz}:${s}`, prev = liveCr.get(id);
        if (prev && (keptCr.has(id) || unavailable?.has(prev.npc?.uuid) || byId.has(prev.npc?.uuid))) continue;
        // [BLDG-B] a regional crowd citizen kept on a chain cut off on all sides (placed while the chunks around were still loading) is
        // placed again once out of view (o: kept as it was when the new place is refused; no camera: never)
        let o = null;
        if (prev) { const dP = dpOf(prev); if (dP > 210) { liveCr.delete(id); continue; } if (!(isoCh(prev.ch) && camera && ridersUnseen(prev.x, prev.z))) { cands.push({ l: prev, d: dP }); continue; } o = prev; }
        // the pick as before; one on a chain cut off on all sides is moved by the weights above (c0: the old pick, used when the new
        // place is refused, so the crowd size stays)
        const hs0 = hashString(id), r0 = (hs0 % 1e3) / 1e3, p0 = pickW(net.chs, ws, r0 * tot);
        let pick = p0;
        // up to 6 weighted picks (golden ratio steps): the first connected chain within 185 m
        if (isoCh(p0)) for (let k = 0; k < 6; k++) { const q = pickW(net.chs, wsP, ((r0 + k * .618) % 1) * totP); if (!isoCh(q) && dpOf(q) <= 185) { pick = q; break; } }
        if (nearNight && !o && dpOf(pick) > 80) {
          const alt = pickW(net.chs, wsP, ((r0 + .618) % 1) * totP);
          if (!isoCh(alt) && dpOf(alt) <= 80) pick = alt;
        }
        const dM = dpOf(pick);
        if (dM <= 245 || o) cands.push({ i: id, h: hs0, c: pick, c0: pick !== p0 && !o ? p0 : null, f: .06 + ((hs0 >>> 8) % 88) * .01, r: gPool[(hs0 + s) % gPool.length], g: cGu, d: o ? dpOf(o) : dM, n: net, s, p: gPool, o });
      }
    }
    // 서울 도심 상업 보도에 남는 간격을 채운다. 다른 구역, 동행인, 승객과
    // 이미 걷고 있는 시민은 건드리지 않고, 같은 구역의 새 출발만 나눈다.
    if (streets?.length && cands.some(it=>!it.l) && nearestChainAt(streets,px,pz,22)) {
      const taken = placed.slice(), fresh = [];
      for (const it of cands) {
        if (it.l) taken.push([it.l.x,it.l.z]);
        else if (it.d < 155) {
          const p = sampleChain(it.c,it.f,it.h,[],0,wayOf(it.n));
          if (!p) continue;
          const d = dpOf(p);
          if (d < 80) taken.push([p.x,p.z]);
          else if (it.d >= 80 && d < 180 && it.c.zn === 'commercial') fresh.push(it);
        }
      }
      // 보행로 길이에 맞춰 고정 간격을 둔다. 시선을 돌려도 자리가 바뀌지 않는다.
      let left = low ? 2 : 3;
      for (const c of streets.sort((a,b)=>dpOf(a)-dpOf(b))) {
        if (!(c.clearSide ??= clearSide(c))) continue;
        const count = floor(c.l / 36);
        for (let j=0;j<count && left;j++) {
          const it = fresh.find(a=>a.d>=80 && a.n.tx===c.tx && a.n.tz===c.tz);
          if (!it) break;
          const f = (j+.5)/count, sp = sampleChain(c,f,it.h,taken,14,dens?.flowAt(c.tx,c.tz,h,wkEnd));
          if (!sp) continue;
          const d = dpOf(sp), y = swA(sp.x,sp.z);
          if (d<max(10,minD) || d>62 || coll.hits?.(sp,.55) || coll.inTrafficLane?.(sp.x,sp.z,y)) continue;
          if (crowd.length && moved<220 && !ridersUnseen(sp.x,sp.z,y)) continue;
          it.c=c; it.f=f; it.d=d;
          taken.push([sp.x,sp.z]); left--;
        }
        if (!left) break;
      }
    }
    const extras = pl?.ex(px, pz, h, wKey === NK[26], wkEnd, low, browsing ? px : marketX, browsing ? pz : marketZ) || [];
    // 영업 중인 명동8길 근처에서만 배치 후보를 앞당긴다. 현재 시야에 있는
    // 행인과 이동 일정은 유지하고, 새로 시작할 행인만 같은 청크 보행로를 쓴다.
    if (market && extras.some(e=>e.stall && dpOf(e)<36)) {
      const paths = allChains.filter(c=>c.c===6 && abs(c.x-px)<150 && abs(c.z-pz)<150);
      const starts = pl.marketWalks(market,px,pz,marketX+(marketX-px)*(low?2:1),marketZ+(marketZ-pz)*(low?2:1));
      const taken = placed.slice();
      const entry = arrival || cold && !crowd.some(a=>a.marketWalk);
      let left = low ? 5 : 16;
      for (const e of extras) if (e.stall) taken.push([e.x,e.z]);
      for (const it of cands) if (it.l) {
        const a=it.l;
        if (it.d > (low && a.marketWalk ? 10 : 18) && pl.freeWalker(a) && !a._g && !(a.gm>simT) && stallUnseen(a)) it.wait = true;
        else {
          taken.push([a.x,a.z]);
          if (a.ch?.c===6 && !a._rd && it.d<60) left--;
        }
      }
      for (const start of starts) {
        if (left<=0) break;
        const hit = nearestChainAt(paths,start.x,start.z,1.2);
        if (!hit) continue;
        const [c,f] = hit;
        const it = cands.find(a=>!a.l && !a.shop && a.n.tx===c.tx && a.n.tz===c.tz);
        if (!it) continue;
        const sp = sampleChain(c,f,it.h,taken,2.2,dens?.flowAt(c.tx,c.tz,h,wkEnd));
        if (!sp || !swOk(sp.x,sp.z) || coll.push({x:sp.x,z:sp.z},.45)) continue;
        const r = dpOf(sp);
        if (r<8 || r<38 && !entry && !ridersUnseen(sp.x,sp.z,swA(sp.x,sp.z))) continue;
        it.shop=sp; it.c=c; it.d=start.d;
        taken.push([sp.x,sp.z]); left--;
      }
      const rank = a=>a.l ? a.wait ? 1 : 3 : a.shop ? 2 : 0;
      cands.sort((a,b)=>rank(b)-rank(a) || a.d-b.d);
    } else {
      // 운전 중에는 뒤에 남은 사람보다 앞길의 새 행인이 먼저다. 보이는 사람은 위에서 이미 이어 두었다.
      const passing = steady && driving(), rank = a => a.l && !(passing && a.d > 60 && stallUnseen(a.l)) ? 1 : 0;
      cands.sort((a,b)=>rank(b)-rank(a) || a.d-b.d);
    }
    lastCands = cands.length;
    // The distance and sidewalk filters leave holes in the original slot numbers.
    // Keep returning residents, then fill accepted slots from unused local IDs.
    const reserved = new Set(), used = new Set(byId.keys());
    if (keepWalk) for (const a of [...active,...crowd]) used.add(a.npc.uuid);
    if (unavailable) for (const u of unavailable) used.add(u);
    for (const a of liveCr.values()) if (a.npc?.uuid) used.add(a.npc.uuid);
    if (sim?.censusOn) {
      for (const a of [...next, ...liveCr.values()]) if (a.npc?.npc_id) reserved.add(a.npc.npc_id);
    }
    const nearStage = extras[0]?.stage;
    if (market) extras.sort((a,b) => !!b.stall - !!a.stall);
    // Leave room for the show within the existing cap on the last
    // approach (walkers refresh every 55 m). No extra people or meshes.
    if (nearStage && dpOf(extras[0]) < 75) crMax = min(crMax, (low ? 7 : CROWD_MAX + 12) - 1 - nearStage.count);
    lastRc = rc && { h, f: rc.f, cap: crMax, market: rc.market, night: rc.night, nightW: rc.nightW, down: rc.down, uni: rc.uni, terminal: rc.terminal, mul: rc.mul, we: rc.we };
    for (let i = 0; i < cands.length && cr.length < crMax; i++) {
      const it = cands[i];
      if (it.l) {
        const a = it.l;
        if (keepWalk && !a.npc.npc_id) a.activity = streetActivity(a,a.ch,a.hs0,a.npc);
        placed.push([a.x, a.z]); cr.push(a); keptCr.add(a._cid); continue;
      }
      let sp = it.shop || sampleChain(it.c, it.f, it.h, placed, 2.2, it.n && wayOf(it.n)), dp = sp && dpOf(sp);
      if (it.c0 && (!sp || dp < minD || dp > 185)) { it.c = it.c0; sp = sampleChain(it.c, it.f, it.h, placed, 2.2, it.n && wayOf(it.n)); dp = sp && dpOf(sp); }
      if (!sp || !it.shop && dp < minD || dp > 185 || (it.o && isoCh(it.c))) { if (it.o) { placed.push([it.o.x, it.o.z]); cr.push(it.o); keptCr.add(it.i); } else lastRej[!sp ? 0 : dp < minD ? 1 : 2]++; continue; }
      const Q = sim?.who(it.n.tx, it.n.tz, it.s, h, wkEnd, it.p, reserved);
      // 외형과 프로필을 맞춘다: 장소 규칙(학교 앞 아이, 공원 어르신)이 외형을 정하면 그에 맞는 시민을, 아니면 시민 프로필대로 외형을
      const [fa, profile] = Q?.npc?.npc_id && kinds.has(Q.ar) ? [Q.ar, Q.npc] : fitLook(pl?.ar(sp.x, sp.z, h, wkEnd, it.h, sp.zone) || (kinds.has(Q?.ar) ? Q.ar : crowdArch(it, sp.zone)), Q?.npc || it.r, it.p, it.h, hasA);
      const fn = freeProfile(fa, profile, it.p, it.h, used) ||
        (!regCur && it.p !== citizens && freeProfile(fa, profile, citizens, it.h, used));
      if (!fn) continue;
      used.add(fn.uuid);
      const act = streetActivity(sp,it.c,it.h,fn,Q?.act), ag = mkA(fa, it.h, sp, { _cid: it.i, gu: it.g, npc: fn, spawnTag: Q ? ui.ak[act] || it.g : it.g, isCrowd: true, activity: act }, walkFactor(act));
      if (it.shop) ag.marketWalk = true;
      else if (fn.walkTo) faceCommute(ag);
      liveCr.set(it.i, ag); keptCr.add(it.i); cr.push(ag);
    }
    // 장소별 서 있는 사람 (public/npc/npc-places.js): 노점 상인, 벤치 앞 어르신 모임
    const stallSlot = () => pl.stallSlot(cr, a => a !== speaker && !(a.gm > simT) &&
      !unavailable?.has(a.npc.uuid) && stallUnseen(a));
    // 한산한 시각에도 유지한 노점 자리가 보행자 수에 덧붙지 않게 한다.
    // 이미 정원이 찼으면 앞에서 그만큼 덜 뽑았으므로 그대로 둔다.
    if (cr.length < crMax) for (let i=0; i<heldStalls; i++) {
      const j = stallSlot();
      if (j < 0) break;
      keptCr.delete(cr[j]._cid);
      cr.splice(j,1);
    }
    for (const e of extras) {
      // 도시 뉴스 사건(nw:) 사람은 자리를 더 준다: 축제 관객, 마라톤 주자, 사고 구경꾼
      let slot = -1;
      if (e.stall) {
        if (keptCr.has(e.i)) { liveCr.get(e.i).stallDone = false; continue; }
        if (e.stall !== e.i) {
          if (!keptCr.has(e.stall)) continue;
          // 시야 안에 있던 손님은 위에서 그대로 쓴다. 이동 중 눈앞 빈자리에 새 손님을 갑자기 세우지 않는다.
          if ((ahead || browsing) && !liveCr.has(e.i) && dpOf(e) < 8 && !ridersUnseen(e.x,e.z,swA(e.x,e.z))) continue;
        }
        if (cr.filter(a => a.stall).length >= (low ? 2 : 5)) continue;
        slot = stallSlot();
        if (slot < 0) continue;
      } else {
        if (low && cr.length >= 7) break;
        // a stall never stands without its seller, also where a regional market street is over the usual number
        if (cr.length >= (e.i.startsWith('vd:street') ? max(crMax, CROWD_MAX) : CROWD_MAX) + (e.i[0] === 'n' && e.i[1] === 'w' ? 44 : 12)) break;
        // One id is one person. A second entry with the same id found the first one's citizen below and listed it again
        if (keptCr.has(e.i)) continue;
      }
      if (!kinds.has(e.a)) continue;
      const old = liveCr.get(e.i); if (!old && !e.stall && !popFree(e.x, e.z)) continue; // a stall has its own rule above
      const eh = e.guestSeed ?? hashString(e.i), [ea, profile] = old ? [] : fitLook(e.a, (regCur?.pool || citizens)[eh % (regCur?.pool || citizens).length], regCur?.pool || citizens, eh >>> 3, hasA);
      const en = old ? old.npc : freeProfile(ea, profile, regCur?.pool || citizens, eh >>> 3, used);
      if (!en || unavailable?.has(en.uuid) || byId.has(en.uuid)) continue;
      used.add(en.uuid);
      const ag = old || mkA(ea, eh, { pts: e.pts || [e.x, e.z], vi: 0, d: 1, x: e.x, z: e.z, yaw: e.y, _tv: -1 }, { _cid: e.i, npc: en, isCrowd: true, activity: e.ac, wt: e.pts ? 0 : 1e9, ph: e.ph, wv: e.wv });
      if (e.circle && !ag.circle) {
        ag.circle = e.circle; ag.restYaw = e.y;
        if (e.circle.kind === 'guardian') ag.ph = 0; // finish the current idle cue, then look up
      } else if (!e.circle && ag.circle) {
        // The adult can be left waiting again when the exit is obstructed.
        ag.circle = undefined; ag.murmur = ''; ag.restYaw = e.y; ag.ph = e.ph;
      }
      if (e.stage) {
        if (e.i === e.stage.id) e.stage.host = ag;
        else e.stage.fans.push(ag);
      }
      if (e.stall) {
        ag.stall = e.stall; ag.stallDone = false; ag.restYaw = e.y;
        if (e.stall !== e.i) {
          if (ag.snackAt == null || simT > ag.snackAt + 20) {
            const wait = e.snackDelay ?? 2 + eh % 4;
            ag.snackAt = simT + wait;
            // Leave time to order and serve before a new idle gesture.
            // Never extend one already playing, or delay the player's turn.
            for (const person of [ag,liveCr.get(e.stall)]) {
              if (person && (!person.gesture || person.gesture === 'none'))
                person.restIn = max(person.restIn || 0, wait + .8);
            }
          }
        } else if (ag.arch !== 'kr-senior-m') {
          // 근무하는 상인의 가방만 원경과 근경에서 함께 내린다. 지팡이와 손님 짐은 그대로 둔다.
          ag.lk[0] = -Math.abs(ag.lk[0]);
          ag.carry = undefined; ag.bagHand = true;
        }
        keptCr.delete(cr[slot]._cid);
        cr[slot] = ag;
      } else cr.push(ag);
      liveCr.set(e.i, ag); keptCr.add(e.i);
    }
    // 정류장 줄이나 벤치 모임처럼 장소에 선 사람도, 차가 멀어져 자리가 후보에서 빠졌다고 보는 앞에서 지우지 않는다.
    if (steady) for (const a of crowd) {
      if (cr.length >= (low ? 7 : CROWD_MAX + 12)) break;
      if (a.stall || a.marketWalk || a.ch?.sky || keptCr.has(a._cid) || liveCr.get(a._cid) !== a || cr.some(b => b.npc.uuid === a.npc.uuid) || byId.has(a.npc.uuid) || !inSight(a)) continue;
      cr.push(a); keptCr.add(a._cid);
    }
    for (const id of [...liveCr.keys()]) if (!keptCr.has(id)) liveCr.delete(id);
    if (garden) offerGarden(cr,px,pz,h,low,wKey,!crowd.length||moved>220);
    audience.cast(nearStage);
    active = next; crowd = cr;
  }

  // Pick a passing point only when the next trail leg is assigned.
  // The player may be standing right on the seam between two chunks.
  function parkPass(a,p,i) {
    const {x,z,pts:P,_tx:tx,_tz:tz} = a, road=a.ch.trail;
    if (!sameLevel(a,p) || segProj(p.x,p.z,x,z,tx,tz)[3] >= .7**2) return;
    const j = i && (a.d>0 || i+2>=P.length) ? i-2 : i+2;
    const dx=tx-P[j], dz=tz-P[j+1], L=hy(dx,dz);
    // For a person at the waypoint, pass beside it. Otherwise bend the
    // path around them, checking both legs before taking the first step.
    const stop = d2(tx,tz,p.x,p.z)<1.15;
    const d = (dx*(p.z-tz)>dz*(p.x-tx) ? -.92 : .92) / L;
    // One body radius of travel can clear a short approach to a bend.
    for (const off of [d,-d]) for (const t of [0,.29,-.29]) {
      const bx=p.x-dz*off+dx*t/L, bz=p.z+dx*off+dz*t/L;
      let ok=false;
      for(let k=1;k<road.pts.length;k++)
        if(segProj(bx,bz,...road.pts[k-1],...road.pts[k])[3] < (road.w*.5-.32)**2) {ok=true;break;}
      if (!ok) continue;
      const clear=(u,v)=>{
        const n=Math.ceil(d2(u,v,bx,bz)/.4);
        if(n>24 || segProj(p.x,p.z,u,v,bx,bz)[3]<.66**2) return false;
        let h=heightAt(u,v);
        for(let k=1;k<=n;k++) {
          const x=u+(bx-u)*k/n, z=v+(bz-v)*k/n, y=heightAt(x,z);
          if(abs(y-h)>.08 || !seatClear(x,z,h)) return false;
          h=y;
        }
        return true;
      };
      if (clear(x,z) && (stop || clear(tx,tz))) {
        a._tx=bx; a._tz=bz; a._arc=!stop;
        return;
      }
    }
    // No shoulder wide enough. Keep the original trail behind us.
    const prev = a.vi-a.d;
    if (prev>=0 && prev*2<P.length && !a.st && d2(x,z,p.x,p.z)>.7) {
      a.vi=prev;
      a.d=-a.d;
      a._tv=-1;
      a.wt=max(a.wt || 0,1.4);
    }
  }
  // 보도 한 구간의 목표점을 정할 때만 앞의 가로 시설물을 살핀다.
  // 옆걸음과 그 다음 한 걸음도 기존 보도 위에서 가능한 쪽으로 돌아간다.
  function passFixture(a) {
    const {x,z,_tx:tx,_tz:tz}=a, L=hy(tx-x,tz-z);
    if (!(L>.95 && L<24)) return;
    const ux=(tx-x)/L, uz=(tz-z)/L, x0=min(x,tx)-.36, x1=max(x,tx)+.36,
      z0=min(z,tz)-.36, z1=max(z,tz)+.36;
    // 구간을 반씩 덮는 두 칸. 한쪽 끝까지 6m 이하라 옆의 2m까지
    // 같은 검사 목록에 들어간다. 소품이 적으면 원래 목록을 그대로 쓴다.
    const near = t => coll.nearbyProps?.({x:x+(tx-x)*t,z:z+(tz-z)*t}) || coll.propObstacles;
    const start=near(.25), finish=near(.75), boxes=start===finish ? start : start.concat(finish);
    let at=Infinity,side;
    for (const b of boxes) {
      if (b.x0>x1 || b.x1<x0 || b.z0>z1 || b.z1<z0) continue;
      const dx=(b.x0+b.x1)*.5-x,dz=(b.z0+b.z1)*.5-z,s=cl(dx*ux+dz*uz,0,L);
      if (s>=at || !coll.hits({x:x+ux*s,z:z+uz*s},.36,boxes)) continue;
      at=s; side=dz*ux>dx*uz?-1:1;
    }
    if (at===Infinity) return;
    const end=L-at<1.8;
    at=end ? L : max(1,at+.4);
    const p={};
    const clear=(ax,az,bx,bz)=>{
      const n=Math.ceil(hy(bx-ax,bz-az)/.42);
      for(let j=1;j<=n;j++){
        p.x=ax+(bx-ax)*j/n;p.z=az+(bz-az)*j/n;
        const y=swA(p.x,p.z);
        if(!(y>-1e8) || !(swA(p.x-uz*.28,p.z+ux*.28)>-1e8) || !(swA(p.x+uz*.28,p.z-ux*.28)>-1e8) ||
           coll.hits(p,.38,boxes) || coll.inTrafficLane?.(p.x,p.z,y)) return false;
      }
      return true;
    };
    for(const d of [side*.45,side*.85,-side*.85,side*1.1,-side*1.1]){
      const bx=x+at*ux-d*uz,bz=z+at*uz+d*ux;
      if(clear(x,z,bx,bz) && (end || clear(bx,bz,bx+ux*.75,bz+uz*.75))){
        a._tx=bx;a._tz=bz;a._arc=end && a._arc !== 3 ? false : 2;return;
      }
    }
  }

  // Out of the kerb strip: after stepping round someone or a fixture, a walker on a street pavement drifts back off the metre
  // beside the carriageway (trees, poles, tactile paving; estimated) at up to .5 m/s, except on the last stretch to a crossing.
  // The road side of a chain is probed once (c._ks: +1 on the left of the chain direction, -1 right, 0 none).
  function kerbSide(c) {
    const P = c.p;
    if (c._ks === undefined) {
      if (!coll.kindAt || c.c > 4 || P.length < 4) return c._ks = 0;
      const m = (P.length >> 2) << 1, dx = P[m + 2] - P[m], dz = P[m + 3] - P[m + 1], L = hy(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      c._ks = 0; for (let r = 1.5; r <= 9 && !c._ks; r += 1.5) c._ks = coll.kindAt(P[m] + nx * r, P[m + 1] + nz * r) === 1 ? 1 : coll.kindAt(P[m] - nx * r, P[m + 1] - nz * r) === 1 ? -1 : 0;
    }
    return c._ks;
  }
  function kerbStrip(a, nV, dt) {
    const c = a.ch, P = a.pts; if (!c || P !== c.p || c.c > 4 || !coll.kindAt || a.vi <= 0 || a.vi >= nV - 1) return;
    if (!kerbSide(c)) return;
    const i = a.vi * 2, dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], L = hy(dx, dz); if (L < .3) return;
    const nx = -dz / L * c._ks, nz = dx / L * c._ks, m = c.c <= 3 ? 1.1 : .7;
    if (coll.kindAt(a.x + nx * m, a.z + nz * m) === 2) return;
    const st = .5 * dt; if (swOk(a.x - nx * st, a.z - nz * st, 1)) { a.x -= nx * st; a.z -= nz * st; }
  }

  // How far beside the line of a pavement (metres to the right of the way they walk) somebody keeps. share: their own place between the
  // right edge (0) and the left (1), pressed a little to the right. The line follows the kerb, so the room is measured on both sides where they are
  // heading and at x2, z2 on the way there: .5 m off walls, 1.1 m off the carriageway (trees, poles, tactile paving; estimated).
  function asideOf(c, x, z, ux, uz, share, x2, z2, a) {
    if (!c || !coll.kindAt || !(c.c <= 4) || c.trail || c.deck || c.bridge || c.sky || c.wy || coll.kindAt(x, z) !== 2)
      return c?.w >= .3 ? min(c.w, .38) * (.9 - .4 * share) : 0;
    const room = (x, z, q) => { let r = 0; const nx = -uz * q, nz = ux * q, ok = u => swOk(x + nx * u, z + nz * u, 1) && coll.kindAt(x + nx * u, z + nz * u) === 2;
      while (r < 6 && ok(r + .5)) r += .5; if (r < 6 && ok(r + .25)) r += .25;
      return r - (r < 6 && coll.kindAt(x + nx * (r + .6), z + nz * (r + .6)) === 1 ? 1.1 : .5); };
    let R = room(x, z, 1), l = room(x, z, -1);
    if ((x2 || z2) && coll.kindAt(x2, z2) === 2) { R = min(R, room(x2, z2, 1)); l = min(l, room(x2, z2, -1)); }
    return pavementOffset(R, l, share, a, ux, uz);
  }
  // nothing but pavement on the straight way there
  function openWay(x0, z0, x1, z1) {
    const n = Math.ceil(hy(x1 - x0, z1 - z0) / 1.5);
    for (let j = 1; j <= n; j++) { const x = x0 + (x1 - x0) * j / n, z = z0 + (z1 - z0) * j / n; if (!swOk(x, z, 2) || coll.kindAt?.(x, z) === 1) return false; }
    return true;
  }

  function cacheWayTarget(a,visitor) {
    const P = a.pts, nV = P.length >> 1, vi = cl(a.vi, 0, nV - 1);
    if (a._tv === vi && (a._arc !== 3 || (a._tx - a.x) ** 2 + (a._tz - a.z) ** 2 > 1)) return;
    const i = vi * 2, vx = P[i], vz = P[i + 1]; let tx = vx, tz = vz;
    const exits = P === a.ch?.p && (vi === 0 && a.d < 0 ? a.ch.n0 : vi === nV - 1 && a.d > 0 ? a.ch.n1 : null);
    if (exits?.length === 1 && exits[0][4]) {
      tx = exits[0][3][0]; tz = exits[0][3][1];
    } else if (a.ln && nV > 1) {
      let j = cl(vi - (a.d || 1), 0, nV - 1) * 2; if (j === i) j = cl(vi + (a.d || 1), 0, nV - 1) * 2;
      const dx = (j < i ? vx - P[j] : P[j] - vx) * (a.d || 1), dz = (j < i ? vz - P[j + 1] : P[j + 1] - vz) * (a.d || 1), L = hy(dx, dz);
      if (L > .1 && a.ch?.bridge && P === a.ch.p) {
        // Over a footbridge on the right side, in a few steps, then along the rail. Recheck within 1 m of the interim point (arc 3).
        const ux = dx / L, uz = dz / L, o = bridgeM.keepRight(a, a.ln, simT - a._led < 2), was = (vz - a.z) * -ux + (vx - a.x) * uz, along = ux * (vx - a.x) + uz * (vz - a.z), drift = abs(o - was) * 2;
        const before = along <= L && drift > .3 && along > drift + 2 ? along - drift : 0; tx = vx - ux * before - uz * o; tz = vz - uz * before + ux * o;
        a._tx = tx; a._tz = tz; a._tv = vi; a._arc = before ? 3 : false; return;
      }
      if (L > .1) {
        const ux = dx / L, uz = dz / L, far = hy(vx - a.x, vz - a.z), was = (vz - a.z) * -ux + (vx - a.x) * uz;
        let o = asideOf(a.ch, vx, vz, ux, uz, a.ln, vx - ux * min(L, far) * .5, vz - uz * min(L, far) * .5, a);
        // On a long straight pavement, drift into place in a few steps.
        // Recheck within 1 m of this interim point (arc 3), without a stop.
        const along = ux * (vx - a.x) + uz * (vz - a.z), drift = abs(o - was);
        if (drift > .45 && along > 8 && along <= L && drift * 4 < along - 2 &&
            P === a.ch?.p && a.ch.c <= 4 && !a.ch.trail && !a.ch.sky && !a.ch.wy && !a.ch.bridge && !a.ch.deck &&
            !a.xg && !a._np && !a._rd && !a._crossWalk && !a.st && !exits?.length) {
          const before = along - max(6, drift * 4), x = vx - ux * before - uz * o, z = vz - uz * before + ux * o;
          if (coll.kindAt?.(x, z) === 2 && openWay(a.x, a.z, x, z) && openWay(x, z, vx - uz * o, vz + ux * o)) {
            a._tx = x; a._tz = z; a._tv = vi; a._arc = 3;
            if (!a._cp && coll.propObstacles?.length && coll.hits) passFixture(a);
            return;
          }
        }
        // Nobody cuts across the pavement for it: at most a third of a metre sideways for each metre ahead.
        o = cl(o, was - far * .33, was + far * .33);
        for (; ; o = abs(o) > .5 ? o * .5 : 0) { const sx = vx - uz * o, sz = vz + ux * o; if (!o || openWay(a.x, a.z, sx, sz)) { tx = sx; tz = sz; break; } }
      }
    }
    a._tv = vi; a._tx = tx; a._tz = tz;
    if (a._arc) a._arc=false;
    if (coll.propObstacles?.length && coll.hits && P===a.ch?.p && !a.xg && !a._np && !a._rd && !a.st && !a._cp &&
        !exits?.some(q=>q[2] || q[4]) && (a.ch.c<=4 && !a.ch.trail && (tx!==vx || tz!==vz) || commercialSide(a.ch))) passFixture(a);
    if (visitor && a.ch?.trail && P===a.ch.p && tx===vx && tz===vz && !a.xg && !a._np) parkPass(a,visitor,i);
  }

  // 이름 있는 시민의 길찾기 (public/nav/nav.js, 플레이어 자동 걷기와 같은 1m 칸 지도와 A*): 일과 목적지가 60~700m면
  //   갈림길마다 가까워지는 쪽을 고르는 대신(막다른 길, 큰길 건너편에서 맴돌았다) 실제로 걸을 길을 찾아 그 길을 따라 걷는다.
  //   한 번에 한 명씩, 프레임당 1.5ms. 같은 일과 동안 한 번만. 찻길을 건너는 구간 앞에서는 보도 길망 사람들처럼 보행 신호를 기다린다(a.xg).
  //   길 끝(목적지)에 닿으면 가장 가까운 보도 길망 사슬로 돌아간다.
  const NAVCH = { n0: [], n1: [], c: 9, v: 0, p: null }, navQ = []; let NAVM = null, navBusy = false;
  const navAim = (a, x, z, visit, out) => { if (a._np || a._nq || navQ.length > 6) return false; a._nq = [x, z, a._g, visit, out]; navQ.push(a); void pumpNav(); return true; };
  const onFoot = (a,x,z,zebra) => coverAt(x,z) !== 3 && abs(heightAt(x,z)-a.y)<1.1 &&
    !coll.hits?.({x,z},.34) && (zebra || coll.kindAt(x,z,true) !== 1 && !coll.inTrafficLane?.(x,z,a.y));
  const isShopOpen = shop => globalThis.__game?.interact?.isShopOpen?.(shop);
  function stopAhead(a,walk) {
    if (!walk.body || a._np || !a.ch?.p || a._arc || !canPauseForChat(a)) return;
    const nearby = globalThis.__game?.interact?.mealStops?.(a.x,a.z);
    const chosen = walk.request && orderStop(walk.request,nearby);
    for (const shop of nearby || []) {
      if (walk.request && chosen!==shop) continue;
      if ((shop.x-a.x)*(a._tx-a.x)+(shop.z-a.z)*(a._tz-a.z)<=0) continue;
      // Leave shoulder room at the front or one side of the entrance.
      for (const side of [0,2.25,-2.25]) {
        const x=shop.x+1.1*shop.nx+side*shop.nz,z=shop.z+1.1*shop.nz-side*shop.nx;
        if (Number.isFinite(x+z) && [[0,0],[.55,0],[-.55,0],[0,.55],[0,-.55]].every(([i,j]) => onFoot(a,x+i,z+j,false)))
          return navAim(a,x,z,{walk,shop});
      }
    }
  }
  async function pumpNav() {
    if (navBusy) return; navBusy = true;
    try {
      while (navQ.length) {
        const a = navQ.shift(), q = a._nq; a._nq = null;
        const here = () => active.includes(a) || q?.[4] && crowd.includes(a);
        if (!q || q[2] !== a._g || !here() || a.ab || a.kdT > 0) continue;
        NAVM ||= import(new URL('../nav/nav.js', import.meta.url).href);
        const m = await NAVM, G = globalThis.__game; if (!G) break;
        const r = await m.plan(G, a.x, a.z, q[0], q[1], { budget: budget?.navMs ?? 1.5, goalR: q[3] ? 2 : 25 }).catch(() => null);
        if (q[4] && !(r?.ok)) { if (!a.xg && !a._np) a.wt = max(a.wt || 0, 14 + (a.hs0 >>> 4) % 22); continue; } // 나갈 길이 없다: 되돌아 걷지 말고 한동안 서 있는다
        if (!r || r.pts.length < 2 || a._np?.via || !here() || a.ab || a.kdT > 0 || a.re || q[2] !== a._g) continue;
        const meal = q[3];
        let points = r.pts;
        if (meal) {
          const {walk, shop} = meal, life = ux?.life;
          if (a._np || a._arc || life?.lastWalk !== walk || ux.hasMeeting || open || !atWalkingStop(0) || isShopOpen(shop) === false ||
              !tableCompanion(life,a,saved[walk.id]?.bond,Date.now(),effH(),st,coll)) continue;
          points = mealRoute(a,r,m.cellOf,(x,z,zebra) => onFoot(a,x,z,zebra));
          if (!points || hy(r.end[0]-shop.x,r.end[1]-shop.z)>3.5) continue;
        }
        const { path, gates } = pedestrianRoute(points, r.grid, m.cellOf);
        if (path.length < 4) continue;
        if (meal) {
          const {walk,shop} = meal;
          meal.returnTo = {ch:a.ch,pts:a.pts,pCh:a.pCh,vi:a.vi,d:a.d,ln:a.ln};
          meal.turn = path.findIndex((x,i) => !(i%2) && x===r.end[0] && path[i+1]===r.end[1])/2;
          if (!(meal.turn>0)) continue;
          walk.shop = shop;
          a.gl = globalThis.__i18n?.on ? `Stop by ${shop.name} for a moment?` : shop.name+' 앞에서 잠깐 쉴까요?';
          a.gm = simT+4;
        }
        a._np = { gates, ch: a.ch, meal }; a.pCh = a.ch; a.ch = NAVCH; a.pts = path; a.vi = 1; a.d = 1; a._tv = -1; a.ln = 0; a.xg = gates[1] || 0;
      }
    } finally { navBusy = false; }
  }
  // 찾은 길 끝: 가장 가까운 보도 길망 사슬 꼭짓점으로 (없으면 왔던 사슬로)
  function navDone(a, reached) {
    const np = a._np; a.xg = 0;
    if (np?.meal && reached) {
      Object.assign(a,np.meal.returnTo,{_np:null,_tv:-1});
      return;
    }
    let best = null, bd = 30, bi = 0;
    const net = sidewalks.at(floor(a.x / CS), floor(a.z / CS));
    for (const ch of net?.chs || []) { const P = ch.p; for (let i = 0; i < P.length; i += 2) { const d = d2(P[i], P[i + 1], a.x, a.z); if (d < bd) { bd = d; best = ch; bi = i >> 1; } } }
    // An isolated park visit can end tens of metres away from the
    // original path. Never cut through furniture to reach vertex zero.
    if (!best && reached && retracePark(a)) {
      a.wt = 1.4 + (a.hs0 % 12) * .12;
      return;
    }
    a._np = null;
    const ch = best || np?.ch; if (!ch?.p) return;
    a.ch = ch; a.pts = ch.p; a.zone = ch.zn ?? a.zone; a.vi = best ? bi : 0; a.d = a.vi > 0 && (a.hs0 & 1) ? -1 : 1; a._tv = -1;
  }

  // 어디에도 이어지지 않은 보도 조각의 끝. 되돌아 걷기만 되풀이하면 같은 몇십 m를 맴도는 사람으로 보인다.
  //   이어진 보도가 220 m 안에 있으면 그 끝까지 실제 길을 찾아 나간다. 없으면 한동안 서 있는다.
  function leaveDeadEnd(a) {
    if (!a.ch || a.cmp || a.marketWalk || a._np || a.ch?.trail || a.ch?.sky || a.ch?.n0?.length || a.ch?.n1?.length || a.ch?.hp0 || a.ch?.hp1) return;
    let best = null, bs = Infinity;
    for (const net of sidewalks.active(floor(a.x / CS), floor(a.z / CS))) for (const c of net.chs) {
      if (c === a.ch || c.sky || c.trail || !(c.n0?.length && c.n1?.length)) continue;
      for (const k of [0, c.p.length - 2]) {
        const x = c.p[k], z = c.p[k + 1], d = d2(x, z, a.x, a.z); if (d < 12 || d > 220) continue;
        // 목적지가 있으면 그쪽, 없으면 지금 향한 쪽을 먼저
        const s = a._g ? d + d2(x, z, ...a._g) : d * (1.4 - .4 * ((x - a.x) * sin(a.yaw) + (z - a.z) * cos(a.yaw)) / d);
        if (s < bs) { bs = s; best = [x, z]; }
      }
    }
    if (!best || !navAim(a, best[0], best[1], null, true)) a.wt = max(a.wt || 0, 14 + (a.hs0 >>> 4) % 22);
  }
  // 두 점 사이를 오가는 사람이 끝에서 머무는 시간 (초, 추정). 배달 기사는 문 앞에서 건네주고 오토바이 옆에서 다음 주문을 본다.
  //   쉬지 않고 5초마다 되돌아 뛰면 같은 자리를 맴도는 것으로 보인다. 공을 차는 아이들은 멈추지 않는다
  function endWait(a, atStart) {
    const id = a._cid || '', r = (a.hs0 >>> 3) % 20;
    if (id.startsWith('fb:')) return 0;
    if (id.startsWith('dl:')) { a.ph = atStart ? 1 : 0; a.restYaw = a.yaw; return atStart ? 30 + r : 18 + r; }
    if (id.startsWith('ra:')) return atStart ? 12 + r : 25 + r;
    return 1.4 + (a.hs0 % 12) * .12;
  }
  const availableWays = [], preferredWays = [];
  let pedGo = null;
  function walkSignal(mx, mz, dx, dz) {
    return !pedGo || pedGo(mx, mz, dx, dz, 0, 1) && pedGo(mx, mz, dx, dz, .5, 1);
  }
  function finishCrossing(a, blocked) {
    const {via, ln, from} = a._np, side = blocked ? from : via[1];
    a._np = null; a.ln = ln; a.xg = 0; a._crossWalk = false;
    if (!blocked) a.ch = via[0];
    a.pts = a.ch.p; a.zone = a.ch.zn; a._tv = -1;
    a.d = side ? -1 : 1; a.vi = side ? (a.pts.length >> 1) - 1 : 0;
    if (!via[3] || via[blocked ? 4 : 5]) a.vi += a.d;
  }
  // Is the next point of their way behind them (more than 120 degrees off)? At walking pace that looks like a change of mind.
  function pointsBack(a, x, z) { const dx = x - a.x, dz = z - a.z, L = hy(dx, dz); return L > .6 && (dx * sin(a.yaw) + dz * cos(a.yaw)) / L < -.5; }
  function leadsBack(a, l) {
    const p = l[0].p, n = p.length >> 1; let i = l[1] ? n - 1 : 0; const d = l[1] ? -1 : 1;
    if (!l[2]) i = passed(p, i, d, a.x, a.z); if (hy(p[2 * i] - a.x, p[2 * i + 1] - a.z) < 1.5 && i + d >= 0 && i + d < n) i += d;
    return pointsBack(a, p[2 * i], p[2 * i + 1]);
  }
  function advanceWay(a, cr) {
    // A single marked crossing may contain several path corners. Keep
    // the actor unavailable for conversation until the far kerb.
    if (a.ch?.sky) return pl.skyTurn(a);
    if (!a._np?.meal || coll.kindAt(a.x,a.z,true) !== 1) a._crossWalk = false;
    const nV = a.pts.length >> 1, ni = a.vi + a.d;
    if (a._np?.via) {
      // Enter the zebra only after reaching its actual waiting point.
      if (ni === 1) { a.vi = 1; a._tv = -1; a.xg = 1; a._np.since = simT; return; }
      return finishCrossing(a, false);
    }
    const meal = a._np?.meal;
    if (meal && a.vi === meal.turn) stepMealWait(a, meal, isShopOpen, true);
    if (a._np) { if (ni >= 0 && ni < nV) { a.vi = ni; a._tv = -1; a.xg = a._np.gates[ni] || 0; return; } return navDone(a, true); }
    if (ni >= 0 && ni < nV) { a.vi = ni; a._tv = -1; return; }
    availableWays.length = preferredWays.length = 0;
    for (const l of (ni >= nV ? a.ch?.n1 : a.ch?.n0) || []) if (hRd(l[0].tx, l[0].tz) && (!l[0].bridge || a._g || bridgeM.goesUp(a, l[0]))) {
      availableWays.push(l);
      if (l[0] !== a.pCh) preferredWays.push(l);
    }
    // On, not back, as long as there is a way on.
    if (!a._g && preferredWays.some(l => !leadsBack(a, l))) for (let i = preferredWays.length; i--;) if (leadsBack(a, preferredWays[i])) preferredWays.splice(i, 1);
    const use = preferredWays.length ? preferredWays : availableWays, hop = ni >= nV ? a.ch?.hp1 : a.ch?.hp0;
    let pick = use.length ? use[(a.hs0 + (a._st = (a._st || 0) + 1)) % use.length] : null, b = 1e18;
    // 시장 구경 중에는 같은 방향의 다음 보행로를 자주 잇는다(추정).
    // 정해진 목적지나 횡단 대기는 건드리지 않는다.
    if (a.marketWalk && market && !a._g && a.ch?.c===6 && use.length>1 && (a.hs0+a._st)%4) {
      const i=2*a.vi, j=i-2*a.d, dx=a.pts[i]-a.pts[j], dz=a.pts[i+1]-a.pts[j+1];
      let score=.8*hy(dx,dz);
      for (const link of use) {
        const [c,e,cross]=link;
        if (cross || c.c!==6) continue;
        const k=e?c.p.length-4:2, u=c.p[k]-a.x, v=c.p[k+1]-a.z;
        const forward=(dx*u+dz*v)/(hy(u,v)||1);
        if (forward>score) { score=forward; pick=link; }
      }
    }
    if (!a._g && a.npc?.walkTo) pick = commuteTurn(a, use, pick);
    // 추적 NPC만 갈림길에서 목적지 앵커에 가장 가까워지는 길을 고른다
    if (a._g) for (const l of use) { const p = l[0].p, j = l[1] ? 0 : p.length - 2, q = d2(p[j], p[j + 1], ...a._g); if (q < b) { b = q; pick = l; } }
    if (a._cp && use.length > 1) pick = companionTurn(a, use) ?? pick;
    availableWays.length = preferredWays.length = 0;
    // A usable pavement exit takes priority over a forced U-turn.
    if (pick && hop && !a._g && hRd(hop[0].tx,hop[0].tz)) pick=null;
    if (pick?.[2] && (pick[3] || a.ch.c <= 4 && pick[0].c <= 4 && !regCh(a.ch) && !regCh(pick[0]))) {
      a.pCh = a.ch; a._np = {via:pick, ln:a.ln, from:a.d > 0};
      a.d = 1; a._tv = -1; a.ln = 0;
      if (pick[3]) { a.pts = pick[3]; a.vi = 0; }
      else {
        // A direct link already starts at the kerb. A steady walk signal
        // alone cannot clear a taxi stopped across the first lane.
        const p = pick[0].p, i = pick[1] ? p.length-2 : 0;
        a.pts = [a.x,a.z,p[i],p[i+1]]; a.vi = 1; a.xg = 1; a._np.since = simT;
      }
    } else if (pick) {
      a.pCh = a.ch; a.ch = pick[0]; a.pts = pick[0].p; a.zone = pick[0].zn;
      a.d = pick[1] ? -1 : 1; a.vi = pick[1] ? (a.pts.length >> 1) - 1 : 0; a._tv = -1;
      if (!pick[2]) a.vi = passed(a.pts, a.vi, a.d, a.x, a.z);
      if (pick[2]) { if (!cr) a.wt = .55 + (a.hs0 % 6) * .12; a.xg = 1; }
    } else if (hop && hRd(hop[0].tx, hop[0].tz)) {
      // [BLDG-B] a dead end with a hop (deadHops): on to the vertex of the other chain, then either way along it
      const [B, vi, x] = hop, nB = B.p.length >> 1;
      a.pCh = a.ch; a.ch = B; a.pts = B.p; a.zone = B.zn; a.vi = vi; a._tv = -1;
      a.d = hop[4] || (vi <= 0 ? 1 : vi >= nB - 1 ? -1 : (a.hs0 + (a._st = (a._st || 0) + 1)) & 1 ? 1 : -1);
      if (x) { if (!cr) a.wt = .55 + (a.hs0 % 6) * .12; a.xg = 1; }
    } else { a.d = -a.d; a.vi = cl(a.vi + a.d, 0, nV - 1); a._tv = -1; a.wt = endWait(a, a.vi === 0); leaveDeadEnd(a); }
  }

  // 일상 동작 (Utility AI): 꼭짓점마다 활동별 확률로 멈춰 가게를 들여다보거나 폰을 보고, 고개를 돌린다. 표: templates.json ib
  const idle = (a, partner) => {
    if (a.ch?.bridge || a._wt?.focus) return; // no sightseeing on stairs or mid-conversation
    const b = !a.xg && !a.wt && !a._np?.via && !a._np?.back && !a._np?.meal && T.ib[a.activity];
    const r = pauseAtWaypoint(a, partner, simT, b, a.zone === NT[4] ? .36 : .6);
    if (r !== undefined) {
      a.restYaw = a.yaw + (a.hs0 & 1 ? 1 : -1) * (.65 + r * 2);
      // 가게 구경: 장보기, 놀러 나온 길, 쉬는 길에 길가 보도에서 서면 차도 쪽이 아니라 건물(가게 유리창) 쪽을 본다 (그동안은 좌우 아무 쪽)
      // 보행자 거리(명동처럼 차도가 없는 길)는 양옆 7 m 안에서 먼저 닿는 건물 지붕 쪽을 본다
      const br = /errand|social|leisure|cafe|lunch|park/.test(a.activity || '') && a.ch && a.pts === a.ch.p && a.vi > 0;
      let ks = br && kerbSide(a.ch);
      if (br && !ks) { const P = a.pts, i = min(a.vi, (P.length >> 1) - 1) * 2, dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], L = hy(dx, dz) || 1, nx = -dz / L, nz = dx / L;
        for (let q = 1.5; q <= 7 && !ks; q += 1.4) ks = rfA(a.x + nx * q, a.z + nz * q) > -1e8 ? -1 : rfA(a.x - nx * q, a.z - nz * q) > -1e8 ? 1 : 0; }
      if (ks) { const P = a.pts, i = min(a.vi, (P.length >> 1) - 1) * 2, dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], L = hy(dx, dz); if (L > .3) a.restYaw = atan2(dz / L * ks, -dx / L * ks) + (((a.hs0 >>> 3) + (simT | 0)) % 7 - 3) * .12; }
      // 벤치에 앉기 (public/npc/npc-places.js seat): 쉬는 활동이면 근처 빈 벤치로 걸어가 앉는다
      if (a.st = pl?.seat(a, seatClear) || pl?.door?.(a, effH())) { a.wt += 6 + r * 30; a.ph = 0; }
      // 담배 한 대 (추정): 흡연자가 일하다, 쉬다, 먹고 나서 멈추면 반쯤은 그 자리에서 40~70초 피운다. 공원, 아이 곁, 비 오는 날은 안 피운다
      else if (a.npc && !isKid(a.npc) && a.zone !== 'park' && !a.cmp && !a.strl && !a.trl && /work|cafe|lunch|social|dinner|errand|night|bar/.test(a.activity || '') && weather?.mode !== 'rain' && smokes(a.hs0, a.npc.age ?? 30, a.npc.sex === T.ch.sx[0], curSido) && Math.random() < .45) {
        a.smk = simT - (a.hs0 & 7); a.wt = max(a.wt, 40 + (a.hs0 % 31)); a.ph = 0; }
      else if (a.marketWalk && a.ch?.c === 6 && !a._rd && !a._np && canStop(a) && pl.marketAisle(market,a.x,a.z)) {
        // 구경하려 서는 곳만 통행로에서 양옆으로 한정한다.
        a.wt = a.ph = 0; a.restYaw = null;
      }
    }
  };
  // 플레이어 차와 보행자 (2026-12-10): 다가오는 차를 보면 옆으로 피하고, 피하지 못하면 치여 넘어졌다가 일어나 달아난다.
  const PC = { on: false, x: 0, y: 0, z: 0, fx: 0, fz: 0, hl: 2.3, hw: .95, v: 0, yaw: 0, bend: 0, aim: 0 };
  let hitCd = 0;
  // What people do about a blast, a crash, somebody hurt or a car on the pavement (street-reacts.js)
  const byPath = (a, x, z) => { const P = a.pts, n = P ? P.length >> 1 : 0; for (let i = max(1, a.vi - 2); i < min(n, a.vi + 4); i++) { const u = P[i * 2 - 2], w = P[i * 2 - 1], dx = P[i * 2] - u, dz = P[i * 2 + 1] - w, t = cl(((x - u) * dx + (z - w) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (hy(u + dx * t - x, w + dz * t - z) < 4) return true; } return false; };
  const reP = { x: 0, z: 0 }, reacts = createReacts(street, {
    // the pavement, and open ground beside it; streets for walkers and paths keep their own surface
    ok(x, z, a) {
      if (rfA(x, z) > -1e8) return false; const k = coll.kindAt?.(x, z, true) ?? 2; if (k === 2) return true;
      // asphalt only for somebody whose own way runs along it (a back street without a kerb), and close to that way
      if (k === 1) return a.ch?.c >= 4 && (a.re ? a.re.k0 ??= coll.kindAt(a.re.x0, a.re.z0, true) : coll.kindAt(a.x, a.z, true)) !== 2 && byPath(a, x, z) && !coll.inTrafficLane?.(x, z, a.y ?? heightAt(x, z));
      return swA(x, z, 1) > -1e8 || coverAt(x, z) !== 3 && abs(heightAt(x, z) - (a.y ?? heightAt(x, z))) < 1.1;
    },
    solid(x, z) { reP.x = x; reP.z = z; return !!coll.hits?.(reP, .26); },
    turn: turnStride, steer: (a, x, z, v, dt) => a._walk ? flow.steer(a, x, z, v, dt) : null,
    free(a) { pl?.free(a.st?.k); }, join: a => { if (a.pts === a.ch?.p) navDone(a); }, witness(a) { deed(a.npc?.uuid, 'w'); },
    rival: () => amb?.sim.fights?.fighter() || null,
  });
  const callers = createCallers({ witness, reacts, open: (x, z) => rfA(x, z) <= -1e8, player: () => st?.pos, walkers: () => (guestOnly || room?.kind ? null : amb?.sim.callers) }); // 119, 112에 신고하는 시민
  const room = st?.pos && createRoomHost({ st, CA, witness, find: callers.find, bubble: createBubble(), deed }), pairs = []; // 버스, 지하철, 가게, 홀 안 사람들이 플레이어에게 하는 일
  function pedestrianHit(p, dt) {
    const hit = touch(PC,p,.32,dt);
    if (!hit || hit.speed <= 2.2) return;
    const kick = strikePerson(st.car,PC,hit);
    if (hitCd <= 0) { hitCd = 1.5; wanted.add(hit.speed > 9 ? 2 : 1, lifeText('rPed')); }
    repAdd('x'); kick.harm = hit.speed;
    return kick;
  }
  function carFrame(dt) {
    const c = st?.car, sp = st?.mode === 'drive' && c?.pos ? FleetSpecs[c.id] : null;
    PC.on = !!sp && !(c.agl > 3) && /* 하늘 기체는 땅에 있을 때만 */ Math.hypot(c.speed,c.kickX||0,c.kickZ||0) > 1.2;
    if (!PC.on) return;
    Object.assign(PC, drivingBody(c,sp));
    PC.v = c.speed;
    // A car on the pavement, or one that will be where somebody stands within a second or so, frightens everybody around it.
    const yaw = atan2(PC.fx, PC.fz), turned = atan2(sin(yaw - PC.yaw), cos(yaw - PC.yaw)); PC.yaw = yaw; PC.bend = dt > 0 && PC.v > 1 ? cl(turned / (dt * PC.v), -.2, .2) : 0; // 1 / radius
    if (simT - PC.aim < .3 || abs(PC.v) > 4 && swA(PC.x, PC.z, 1) > -1e8 && coll.kindAt?.(PC.x, PC.z, true) === 2)
      street.post('danger', PC.x, PC.z, { y: PC.y, vx: PC.vx, vz: PC.vz, who: PC });
  }
  // [BLDG-B] on a wall top chain (c.wy, regional-crowd.js wallLines): the walkway height at the walker's place on its chain; walking
  //   on from a chain end over the gap to the next piece of wall (a tower, a join) it keeps the last height (a._wyL); null off the walls
  const wallY = a => {
    const c = a.ch, w = c?.wy; if (!w || a.pts !== c.p) return null;
    const p = c.p, n = w.length, v = min(max(a.vi | 0, 0), n - 1); let best = 1 / 0, y = w[v];
    for (let i = max(1, v - 1); i <= min(n - 1, v + 1); i++) {
      const ax = p[i * 2 - 2], az = p[i * 2 - 1], dx = p[i * 2] - ax, dz = p[i * 2 + 1] - az, L2 = dx * dx + dz * dz, t = L2 > 1e-9 ? cl(((a.x - ax) * dx + (a.z - az) * dz) / L2, 0, 1) : 0;
      const ex = ax + dx * t - a.x, ez = az + dz * t - a.z, d = ex * ex + ez * ez; if (d < best) { best = d; y = w[i - 1] + (w[i] - w[i - 1]) * t; }
    }
    return best < 9 ? (a._wyL = y) : a._wyL ?? null;
  };
  // steps built on a square (coll.steps, red-road.js): few of them, so asking is cheap
  const onSteps = (x, z, y) => { const L = coll.steps; if (L) for (const s of L) if (abs(x - s.x) < s.r && abs(z - s.z) < s.r) y = max(y, s.top(x, z, y + .9)); return y; };
  // where there is no kerbed pavement: an alley, a street for walkers, a crossing. Their paving lies .07 to .25 m over the terrain.
  const laid = (x, z) => { const h = heightAt(x, z), r = coll.roadAt?.(x, z, h + .6, h + .6); return r > h ? r : h; };
  const soleHit = { bankY: -Infinity };
  const groundAt = (a, gy) => {
    const wy = wallY(a); if (wy != null) return wy;
    const { x, z } = a, sy = swA(x, z, 2);
    const y = onSteps(x, z, sy > -1e8 ? sy : (coll.surfaceAt?.(x, z, gy ?? 1e9, .9) ?? (heightAt(x, z) + (a.sw || .23))));
    // Ground-level paving and explicitly walkable stairs only. Keep bridges
    // and below-grade paths on their own level, including at a crossing.
    const floor = globalThis.__game?.landmarks?.platformAt?.(x, z, y, 2.55, true, soleHit);
    if (!(floor > y)) return y;
    const d = y - heightAt(x, z);
    return d >= -.05 && d <= .55 && (floor === soleHit.bankY || gy == null || abs(gy-y) <= .9 || abs(gy-floor) <= .9) ? floor : y;
  };
  // A foot takes about .3 s to climb a kerb (estimated), so the body rises over it instead of jumping its height in one frame.
  // The rate grows with the gap, which keeps up with stairs. Another level (1.8 m) is not a step: take it at once.
  const easeY = (y, ty, dt, speed = .5) => {
    const gap = y == null ? Infinity : abs(ty - y), step = dt * min(4.5, max(speed, gap * 6));
    return gap > 1.8 || gap <= step ? ty : ty > y ? y + step : y - step;
  };
  // The same ground at another place near citizen a (people/feet.js): the levels a walks on, never another deck.
  const groundNear = (a, x, z, y) => { const X = a.x, Z = a.z, l = a._wyL; a.x = x; a.z = z; const g = groundAt(a, y); a.x = X; a.z = Z; a._wyL = l; return g; };
  // 다치고(life/casualties.js), 체력이 바닥나면 구급대원이 올 때까지 누워 있는다. a.fell: 목록에 올라 있는 동안
  const fallen = new Set(); let blastN = CA.blasts.at(-1)?.n || 0;
  const held = { scenes: null, loud() { return this.scenes ? this.scenes.live.flatMap(s => s.loud ? s.cast : []) : []; } };
  function injure(a, amount, why = '') {
    const key = a.npc?.uuid; if (!key || CA.hurt(key, amount) > 0) return;
    a.kdT = 9; a.shv = undefined; fallen.add(a);          // 부딪혀 넘어진 몸짓(interact/contact.js)이 아니라 쓰러진 자세다: 손을 내밀어 일으킬 수 없다
    a.fell = CA.collapse({ who: 'citizen', key, why, name: a.npc.name || '', pos: a, onUp: () => { a.fell = null; a.kdT = 1.4; fallen.delete(a); }, onAway: () => { a.fell = null; a.kdT = 0; a.ab = 1; fallen.delete(a); } });
  }
  // The player's fists (life/fight.js): only grown people, seated ones too. 'hit', 'down' or false
  const strikable = a => !!a.npc && !a.ab && !(a.kdT > 0) && a.y != null && ageOf(a) >= 19 && !a.ch?.sky && !a.rehearsal;
  const FOE = { get x() { return st.pos.x; }, get z() { return st.pos.z; }, on: () => st.mode === 'walk' && !st.stay && !CA.of('player'), hp: a => CA.hp(a.npc?.uuid), quiet: () => globalThis.__koopFight?.since ?? 99, hit: (harm, nx, nz, from) => (!from || noWall(from, st.pos, st.pos.y, 1.25, coll)) && globalThis.__koopFight?.hurt(harm, nx, nz) };
  function strike(a, harm, nx, nz) {
    if (!strikable(a)) return false; const s = sin(a.yaw || 0), c = Math.cos(a.yaw || 0), x = nx * c - nz * s, z = nx * s + nz * c;
    injure(a, harm * (ageOf(a) >= 65 ? 1.3 : 1)); deed(a.npc.uuid, 'f'); a.talkT = 0;
    if (a.fell) { if (a.act?.fight || a.act?.cover) a.act = undefined; if (a.st) { pl?.free(a.st.k); a.st = 0; } a.sit = 0; throwDown(a, nx * 1.3, nz * 1.3, .3, .5); a.kdT = 9; return 'down'; }
    a.shv = { t: 0, x, z, hard: min(1, .3 + harm / 36), fall: false, front: z > .35, k: 0, rise: false, fresh: false };
    if (!a.sit) { a.x += nx * .12; a.z += nz * .12; coll.push?.(a, .3, a.y + .5); } if (a.st?.loud) scenes.leave(a); reacts.struck(a, FOE); return 'hit';
  }
  reacts.foe = FOE;
  // Citizens who hit each other, and people who collapse by themselves (incident-scenes.js). The player has nothing to do with it: no deed, nobody hits back at them
  function blow(a, harm, nx, nz) {
    if (!strikable(a)) return false; const s = sin(a.yaw || 0), c = Math.cos(a.yaw || 0), x = nx * c - nz * s, z = nx * s + nz * c;
    injure(a, harm, 'blow'); if (a.fell) { throwDown(a, nx * 1.3, nz * 1.3, .3, .5); a.kdT = 9; return 'down'; }
    a.shv = { t: 0, x, z, hard: min(1, .3 + harm / 36), fall: false, front: z > .35, k: 0, rise: false, fresh: false }; return 'hit';
  }
  function faint(a, why = 'ill') { if (!a.npc?.uuid || a.kdT > 0) return false; injure(a, 100, why); if (!a.fell) return false; throwDown(a, sin(a.yaw) * .35, Math.cos(a.yaw) * .35, 0, .3); a.kdT = 9; return true; }
  // Sirens (sirens.js), people who are afraid of the player (dread.js), and the answer to a greeting of the player (greet-back.js)
  const sirenCar = { x: 0, z: 0, fx: 0, fz: 1, v: 0 };
  const sirens = createSirens({ agents: () => globalThis.__game?.traffic?.agents, own() {
    const c = st?.mode === 'drive' && st.car, s = sirenCar; if (!c?.pos || !globalThis.__game?.fleet?.sirenOn) return null;
    s.x = c.pos.x; s.z = c.pos.z; s.fx = -sin(c.yaw); s.fz = -Math.cos(c.yaw); s.v = c.speed; return s;
  }, crowd: s => amb?.sim.react.siren(s) });
  const known = a => (pAff.get(a.npc.uuid) || 0) > .1 || !!saved[a.npc.uuid]?.bond, loose = a => canStop(a) && !a.re && !a.hl && !(a.talkT > 0 || a.dgT > 0) && !a.bondUntil && !a.afterMeet && !(open && sel?.uuid === a.npc?.uuid);
  const dread = createDread({ deed: deeds.get, avoid: reacts.avoid, foe: FOE, free: a => loose(a) && !(a.wt > 99) });
  const greetBack = createGreetBack({ known, free: loose, frighten: (a, d) => dread.step(a, d, simT, true),
    stop(a, s) { if (a.sit || a.st || a.wt > 99 || a.cmp) return; a.wt = max(a.wt || 0, s); a.ntF = simT + s; },
    liked(a) {
      if (!known(a) || a.gbC > 0) return;
      const u = a.npc.uuid, gain = greetingGain(playerMeeting(a, Date.now()), .01);
      if (gain) pAff.set(u, min(1, (pAff.get(u) || 0) + gain));
    } });
  const waved = w => { if (w.what === 'antic') notice.antic(); else if (!guestOnly && !room?.kind) { const n = greetBack.waved(active.concat(crowd), w, simT); amb?.sim.react.greet(w, MOST - n); } };
  (globalThis.__koopGreet ||= new Set()).add(waved);
  function throwDown(a, vx, vz, vy, spin) {
    a.shv = undefined; a.kdT = 4.5 + min(3, vy * .4); a.kdA = true; a.kdR = 0; a.kdS = -spin; a.kdVx = vx; a.kdVz = vz; a.kdVy = vy; a.y = (a.y ?? PC.y) + .2; a.wt = 0;
  }
  // The same for somebody of the far crowd (ambient-crowd.js), who has no name: the seed is the person, i their place in the crowd now
  function injureWalker(i, fall, S) {
    const id = ambArs?.[S.arch[i]]?.id || '';
    if (CA.hurt('walker-' + (S.seed[i] >>> 0), harmOf(fall.harm, AMB_KID.test(id) ? 10 : AMB_OLD.test(id) ? 70 : 40, STREET)) <= 0) layWalker(i, fall, S); S.fights?.dread.mark(i, 'x');
  }
  function layWalker(i, fall, S) {
    const key = 'walker-' + (S.seed[i] >>> 0);
    fall.down = CA.collapse({ who: 'walker', key, pos: () => ({ x: S.x[i], y: S.y[i], z: S.z[i], yaw: S.yaw[i] }),
      onUp: () => { fall.down = fall.lost = null; }, onAway: () => { fall.down = fall.lost = null; S.board(i); } });
    fall.lost = () => { fall.down = null; CA.drop(key); };
  }
  const ageOf = a => +a.npc?.age || 40;
  // The player's fists on somebody of the far crowd (ambient-fight.js). They stay off the carriageway, except where the street is all there is
  const spotP = { x: 0, z: 0 }, fightsOf = S => createWalkerFights(S, { foe: FOE, hp: CA.hp, hurt: CA.hurt, fell: (i, f) => layWalker(i, f, S), bubble: createBubble(),
    rival: () => reacts.fighter(), police: () => street.live().some(e => e.kind === 'chase'),
    taken(x, z) { for (const list of [active, crowd]) for (const a of list) if (!a.ab && abs(a.x - x) < .45 && abs(a.z - z) < .45) return true; return false; },
    scare: (x, z, y) => street.post('shock', x, z, { y, who: 'fist-fight' }),
    ok(x, z, y) { spotP.x = x; spotP.z = z; return !coll.inTrafficLane?.(x, z, y) && !coll.hits?.(spotP, .26); },
    solid(i) { spotP.x = S.x[i]; spotP.z = S.z[i]; if (coll.push?.(spotP, .3, S.y[i] + .5)) { S.x[i] = spotP.x; S.z[i] = spotP.z; } } });
  const unlist = reachable((add, P) => { if (guestOnly || room?.kind || st?.metro) return; amb?.sim.fights?.offer(add, P); room?.yard.offer(add); });
  // 터진 차 곁에 있던 사람들. 몸이 목록에서 빠진(순간이동, 멀어짐) 사람은 구급차에게도 알린다
  function casualtyFrame() {
    const top = CA.blasts.at(-1)?.n || 0;
    if (top > blastN) {
      for (const b of CA.blasts) if (b.n > blastN) for (const list of [active, crowd]) for (const a of list) {
        const h = a.y == null || a.ab || a.kdT > 0 ? 0 : CA.blastHarm(b, a); if (!h) continue;
        const d = hy(a.x - b.x, a.z - b.z) || 1; throwDown(a, (a.x - b.x) / d * h / 20, (a.z - b.z) / d * h / 20, h / 30, 2); injure(a, h);
      }
      blastN = top;
    }
    for (const a of fallen) if (!active.includes(a) && !crowd.includes(a)) { fallen.delete(a); CA.drop(a.npc.uuid); }
  }
  // 0: 평소, 1: 쓰러짐/날아감(이동 생략), 2: 피하는 중
  function carReact(a, dt) {
    if (a.kdT > 0) {
      const bed = a.fell?.bed;
      if (bed) { a.x = bed.x; a.y = bed.y; a.z = bed.z; a.yaw = bed.yaw; a.kdA = false; a.kdR = -1.5; a.kdVx = a.kdVz = 0; return 1; }
      if (!a.fell || a.kdA) a.kdT -= dt;
      stepFall(a, dt, coll, groundAt);
      if (!a.kdA) {
        a.y = easeY(a.y, groundAt(a, a.y), dt);
        if (a.kdT < 1) a.kdR *= (14 / 15) ** (dt * 60);
      }
      if (a.kdT <= 0) a.kdT = a.kdR = 0;
      return 1;
    }
    // 차를 피한 사람은 보도 위라면 잠깐 서서 지나가는 차를 눈으로 좇는다 (1.4~2.9초, 추정)
    if (a.dgT > 0) { if ((a.dgT -= dt) <= 0 && !a.xg && !a._crossWalk && coll.kindAt(a.x, a.z, true) !== 1) { a.wt = 1.4 + (a.hs0 % 6) * .3; a.restYaw = atan2(PC.x - a.x, PC.z - a.z); a.dgL = simT + a.wt; } a.x += a.dgX * dt; a.z += a.dgZ * dt; a.y = easeY(a.y, groundAt(a, a.y), dt); return 2; }
    if (!PC.on) return 0;
    const dx = a.x - PC.x, dz = a.z - PC.z;
    if (abs(dx) > 30 || abs(dz) > 30 || abs((a.y ?? PC.y) - PC.y) > 2.4) return 0;
    const sg = PC.v >= 0 ? 1 : -1, al = (dx * PC.fx + dz * PC.fz) * sg, sd = dx * PC.fz - dz * PC.fx, v = abs(PC.v);
    const kick = pedestrianHit(a,dt);
    if (kick) {
      throwDown(a, kick.vx, kick.vz, kick.vy, kick.spin); injure(a, harmOf(kick.harm, ageOf(a), STREET));
      const e = street.post('hit', PC.x, PC.z, { y: PC.y }); if (e) { e.who = a; e.player = true; e.x = a.x; e.z = a.z; } deed(a.npc?.uuid, 'x');
      // 걷지 못할 만큼 다친 사람은 구급차가 맡는다. 제 발로 일어나는 사람만 나중에 찾아와 따진다 (street/encounters.js)
      if (a.npc && !a.isCrowd && !a.fell) dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'hit', u: a.npc.uuid } }));
      return 1;
    }
    if (v > 5 && sg > 0 && al > PC.hl && al < PC.hl + v * 1.3 && abs(sd - .5 * PC.bend * al * al) < PC.hw + .8 && !a.ch?.sky) PC.aim = simT;
    // 피하기: 앞 3~(3+0.9v)m 안, 차 폭 안쪽이면 한 번만 판정한다. 빠를수록 피하기 어렵다.
    if (al > PC.hl && al < PC.hl + 3 + v * .9 && abs(sd) < PC.hw + 1.4 && v > 3.5 && !(a.dgN > simT)) {
      a.dgN = simT + 2.5;
      if (Math.random() < cl(1.2 - v / 20, .2, .95)) {
        let side = sd >= 0 ? 1 : -1; const ds = 6.5, off = q => coll.kindAt(a.x + PC.fz * q * 3, a.z - PC.fx * q * 3, true) === 1;
        if (abs(sd) < .6 && off(side) && !off(-side)) side = -side;          // straight ahead of it: the shop side, not the traffic
        a.dgT = (PC.hw + 1.6 - abs(sd)) / ds + .2; a.dgX = PC.fz * side * ds; a.dgZ = -PC.fx * side * ds; a.wt = 0;
        turn(a, a.dgX, a.dgZ, 1);
        return 2;
      }
    }
    return 0;
  }

  // Far street crowd (ambient-crowd.js): many walkers on the same pavement graph, density from the living population fit.
  // People per chunk = outdoor people x pavement share by zone; split over the chunk's chains by l x v x road class; all estimated.
  const HANOK_AT = [[35.8146, 127.1526], [35.8365, 129.2105]]; // the middle of PLACES in hanok-wardrobe.js
  // How many of the grown up walkers near a university are its students (people/campus.js), looked up again every few metres and minutes.
  const campusK = { key: '', at: {} }, studentShare = (x, z) => {
    const h = effH(), key = floor(h * 6) + '/' + isWeekend(); if (campusK.key !== key) { const d = new Date(gameNow() + 324e5); campusK.key = key; campusK.at = { hour: h, weekend: isWeekend(), off: holidays(d.getUTCMonth() + 1, d.getUTCDate()) }; }
    const k = strongest(x, z); return k ? students(k, campusK.at) : 0;
  };
  const AMB_KID = /child/, AMB_OLD = /senior/; let ambAd = [.45, .01];
  // show: how solid people are drawn. air: the player is up in the air, so there are no near citizens and nobody to step round.
  function ambFrame(dt, px, pz, h, wKey, low, show = 1, air = false) {
    if (!ambArs || disposed || globalThis.__koopNoAmbient || !(walkers || peopleOn())) { streamPaths.leave(); amb?.hide(); ambGh.length = 0; return; } // 숨긴 먼 군중이 보이지 않는 장애물로 남지 않게
    // hanbok visitors near a hanok quarter (hanok-wardrobe.js): the far crowd is cast again when the player crosses its edge
    if (hanokOn !== (!inNorth && (ambHanok.near ? ambHanok.near(px, pz, toX, toZ, hanokOn) : HANOK_AT.some(([la, lo]) => abs(px - toX(lo)) < 900 && abs(pz - toZ(la)) < 900)))) {
      hanokOn = !hanokOn; streamPaths.leave(); amb?.dispose(); amb = ambP = null; ambGh.length = 0; ambKey = '';
    }
    if (!amb) {
      // wait for npc-places (umbrella kit, nightlife districts) a few seconds; without it the crowd still runs, dry and plain
      if (!pl && (ambWait += dt) < 8) return;
      if (ambP) return;
      const loading = ambP = Promise.all([import('./ambient-crowd.js'),
        inNorth ? import('./north-wardrobe.js').catch(e => {
          console.warn('[amb] KP clothing unavailable', e.message);
          return null;
        }) : null, hanokOn ? import('./hanok-wardrobe.js').catch(() => null) : null]);
      loading.then(([m, clothes, hanok]) => {
        // A crossing can finish in either direction during the imports.
        if (disposed || !ambArs || ambP !== loading) return;
        northClothes = clothes; if (hanok) ambHanok = hanok;
        const ids = ambArs.map(a => a.id), kids = ids.map((id, k) => AMB_KID.test(id) ? k : -1).filter(k => k >= 0), youth = ids.map((id, k) => /youth/.test(id) ? k : -1).filter(k => k >= 0), work = ids.map((id, k) => /worker/.test(id) ? k : -1).filter(k => k >= 0), office = ids.map((id, k) => /office/.test(id) ? k : -1).filter(k => k >= 0), old = ids.map((id, k) => AMB_OLD.test(id) ? k : -1).filter(k => k >= 0);
        amb = m.createAmbientCrowd({ THREE, scene, away: peopleAway, trouble, load: walkers, max: 900, tail: 800, archs: ambArs, umb: pl?.umbKit?.(),
          dress: (clothes || hanok)?.dressWalker,
          look: (id, sd, hM, garment) => {
            if (streetLook) return streetLook.look(id, sd, garment);
            const hs = .93 + (sd % 15) * .01;
            const got = { hs, ...lookFor(null, id, sd, hM * hs) }; return hanok ? hanok.colour(got, id, sd, garment) : got;
          },
          // seniors and kids by the hour's group mix (citizen-density groupMixAt), else office, youth and workers
          // and by the school gates when school lets out (npc-places schoolOut: children by a primary school, students by a middle
          // or high school, the same share as the near crowd there)
          pick: function pick(sd, oldP, usable, x, z, adult) {
            if (streetLook) return streetLook.pick(ids, usable, sd, oldP, adult, effH());
            if (inNorth) { // Anonymous adult fallback if an optional file is missing.
              const adults = usable.filter(i => !kids.includes(i));
              return adults[(sd >>> 0) % adults.length] ?? usable[0];
            }
            const so = !adult && !oldP && pl?.schoolOut && x !== undefined ? pl.schoolOut(x, z, effH(), isWeekend()) : 0, sc = so && ((sd >>> 7) % 1000) / 1000 < (pl.scAr ?? .5) * (ambM.onCounted(x, z, toX, toZ) ? .1 : 1); // a school's pupils are few among the people of a counted street (estimated)
            const kd = !adult && (so ? sc && so === 1 : ambKids > 0 && (sd % 1000) / 1000 < ambKids), ra = ((sd >>> 13) % 1000) / 1000;
            pick.school = !!so; // children by a school gate at school-out walk with friends, not with a parent
            const adP = ((sd >>> 17) % 1000) / 1000 < studentShare(x ?? ambE.px, z ?? ambE.pz) ? youth : ra < ambAd[1] ? work : ra < ambAd[1] + (1 - ambAd[1]) * ambAd[0] ? office : youth;
            let pool = (oldP ? old : kd ? kids : sc && !adult ? youth : adP).filter(k => usable.includes(k));
            if (!pool.length && !oldP && !kd && !(sc && !adult)) pool = usable.filter(k => !kids.includes(k) && !old.includes(k));
            return (pool.length ? pool : usable)[(sd >>> 4) % (pool.length || usable.length)];
          } });
        amb.sim.fights = fightsOf(amb.sim); amb.sim.callers = createWalkerCallers(amb.sim, amb.sim.fights.voices.say); ambM = m;
      }).catch(e => {
        if (ambP !== loading || disposed) return;
        console.warn('[amb] off', e.message);
        if (!inNorth) ambArs = null;
      });
      return;
    }
    let nets = sidewalks.active(floor(px / CS), floor(pz / CS));
    // A new tile makes the near citizens choose again in this same step. The far crowd keeps the old graph for one more step, so the
    // two do not add up to one long frame.
    const wait = refreshN !== ambRefresh && ambNets?.length > 0 && !inNorth && d2(px, pz, ambE.px, ambE.pz) < 60; // not after a jump
    ambRefresh = refreshN;
    if (wait) nets = ambNets;
    const north = inNorth ? streamer.korea?.north : null;
    if (!amb.prepareNets(nets, north, px, pz)) { streamPaths.leave(); ambGh.length = 0; ambKey = ''; return; }
    if (inNorth) {
      ambE.arrival = h >= 6 && h < 21 ? north?.firstPasser : null;
      // Pick once at spawn. Walkers carried between detail tiers keep their
      // clothes even if the weather changes while in view.
      streetLook = northClothes?.wardrobe(north?.capitalAt?.(px, pz), SLEEVE.value);
    }
    const day = weekday(), wkEnd = day === 0 || day === 6;
    const late = h < 6 ? wkEnd : day === 5 || day === 6; // Friday or Saturday night, including holiday eves
    const thin = guests.thin ?? 1, key = `${~~(h * 4)}:${wKey}:${wkEnd}:${late}:${thin}`; // thin: a place with visitors of its own (public/rides/visitors.js) keeps fewer walkers on the streets far behind it
    // A replaced tile can leave the number of networks unchanged.
    const netsChanged = nets.length !== ambNets?.length || nets.some((net, i) => net !== ambNets[i]);
    if (inNorth) {
      // Visual spacing only. No population claim or shared population accumulator.
      const pace = (h >= 6 && h < 21 ? .028 : .006) * (low ? .4 : 1);
      ambE.netsChanged = key !== ambKey || netsChanged;
      if (ambE.netsChanged) {
        ambKey = key; ambRho.clear(); ambFlow.clear(); ambCapF.clear();
        for (const net of nets) for (const ch of net.chs) ambRho.set(ch.tx + ',' + ch.tz, pace);
        ambKids = 0;
        Object.assign(ambE, { oldShare: .14, pairs: .12, hurry: 1, stopMul: 1, hail: 0, tipsy: 0, umb: wKey === NK[26] ? .65 : 0 });
      }
    } else if (!wait && (key !== ambKey || netsChanged || !!ambMx !== ambHubMx)) {
      ambHubMx = !!ambMx;
      // people per chunk and the chain weight sum per chunk, once per quarter hour or net change
      ambKey = key; ambLen.clear(); ambRho.clear(); ambFlow.clear(); ambCapF.clear(); ambE.netsChanged = true; const isRainW = wKey === NK[26];
      const share = ambM.AMB.share, cw = ambM.chainWeight, zs = new Map();
      for (const n of nets) for (const c of n._pzc ? [...n.chs, ...n._pzc.filter(q => q.yd)] : n.chs) {
        const k = c.tx + ',' + c.tz, w = c.l * (c.v || .5) * cw(c);
        ambLen.set(k, (ambLen.get(k) || 0) + w);
        const z = zs.get(k) || zs.set(k, { w: 0, s: 0, cm: 0 }).get(k); z.w += w; z.s += w * (share[c.zn] ?? ambM.AMB.shareOther);
        if (c.zn === 'commercial' || c.zn === 'subway') z.cm += w;
      }
      // subway riders: each Seoul exit (app-ext/subway.js mxSeoul) passes metroRate people a minute each way x SEOUL_METRO_K
      // (about 990 an hour at 08:20 on a weekday), each about 110 s on the pavement within 150 m; rail terminals RAIL_HUBS
      // (railHubPeople) within 220 m. People per unit chain weight near each source, added in density(). Estimated
      ambHub.clear();
      if (!lastRc) {
        const src = [], mxR = ambMx ? (ambMx.metroRate(h, wkEnd) + ambMx.metroUpRate(h, wkEnd)) * ambMx.SEOUL_METRO_K * 110 / 60 : 0;
        // each station by its own hours (regional-crowd stationHourF: real taps per station and hour, same people over the day)
        const mU = mxR > 0 ? ambMx.metroUpRate(h, wkEnd) : 0, mD = mxR > 0 ? ambMx.metroRate(h, wkEnd) : 0, sF = ambMx?.stationHourF, sfC = new Map();
        const stF = n => { let f = sfC.get(n); if (f === undefined) sfC.set(n, f = sF && mU + mD > 0 ? (sF(n, h, wkEnd, 0) * mU + sF(n, h, wkEnd, 1) * mD) / (mU + mD) : 1); return f; };
        if (mxR > 0) for (const m of scene.userData.mxSeoul?.() || []) if (abs(m.mx - px) < 500 && abs(m.mz - pz) < 500) src.push([m.mx, m.mz, 150, mxR * stF(m.s), 0]);
        for (const [la, lo, n, sh] of ambM.RAIL_HUBS || []) { const x = toX(lo), z = toZ(la); if (abs(x - px) < 600 && abs(z - pz) < 600) src.push([x, z, 220, ambM.railHubPeople(n, sh, h, wkEnd) * (isRainW ? .97 : 1), 0]); }
        if (src.length) {
          for (const q of src) {
            const by = [];
            for (const n of nets) for (const c of n.chs) if ((c.x - q[0]) ** 2 + (c.z - q[1]) ** 2 < q[2] * q[2]) { by.push(c); q[4] += c.l * (c.v || .5) * cw(c); }
            if (q[4] > 0) for (const c of by) ambHub.set(c, (ambHub.get(c) || 0) + q[3] / max(q[4], 60));
          }
        }
      }
      ambPkM = ambM.parkPerM ? ambM.parkPerM(h, wkEnd, new Date(Date.now() + 9 * 36e5).getUTCMonth(), wKey === NK[26]) : 0; // park path visitors (estimated)
      const isRain = wKey === NK[26], rain = isRain ? .7 : 1, mul = min(2.5, max(1, pl?.mul?.(px, pz, h, wkEnd) || 1));
      // night: the day curves empty the streets by 22:00, so a share of the evening (19:30) crowd stays out (ambient-crowd NIGHT,
      // estimated): nightlife districts most, later on Friday and Saturday nights, other shopping streets less, homes least
      const nk = ambM.nightKeep, night = nk(h, 'cm', late) > 0, mulE = night ? min(2.5, max(1, pl?.mul?.(px, pz, 20, wkEnd) || 1)) : 1;
      const hd = !lastRc && ambM.inHongdae(px, pz, toX, toZ, 1500) ? ambM.hongdaeHour(h, day) : 0;
      let kidW = 0, oldW = 0, nW = 0, nlP = 0, offW = 0, youW = 0, fldW = 0;
      for (const [k, W] of ambLen) {
        const [tx, tz] = k.split(',').map(Number), z = zs.get(k);
        let out = (dens ? dens.outdoorAt(tx, tz, h, wkEnd) : 600 * (h > 6 && h < 23 ? 1 : .1)) * mul;
        if (hd && dens && ambM.inHongdae((tx + .5) * CS, (tz + .5) * CS, toX, toZ)) out = dens.weekdayMean(tx, tz) * hd; // the hours counted there, not the model's
        else if (night && dens) {
          const nl = pl?.nightW?.((tx + .5) * CS, (tz + .5) * CS) || 0, cmF = z.w ? z.cm / z.w : 0;
          const keep = nl * nk(h, 'nl', late) + (1 - nl) * (cmF * nk(h, 'cm', late) + (1 - cmF) * nk(h, 'res', late));
          // the evening crowd is often above the pavement cap on busy streets, so the night share thins the cap too
          const eve = dens.outdoorAt(tx, tz, 20.5, wkEnd) * mulE;
          out = max(out, eve * keep); if (eve > 0) ambCapF.set(k, min(1, out / eve));
        }
        ambRho.set(k, out * (z.w ? z.s / z.w : .2) * outF(h) * rain * thin / max(500, W)); // people per unit chain weight
        ambFlow.set(k, dens?.flowAt(tx, tz, h, wkEnd) || null);
        const g = ageMix(dens?.groupMixAt(tx, tz, h, wkEnd), curSido); if (g) { kidW += g[3]; oldW += g[4]; offW += g[0]; youW += g[1]; fldW += g[2]; nW++; }
      }
      for (const n of nets) for (const c of n.chs) { if (c._cn === undefined) c._cn = ambM.counted(c, toX, toZ); if (c._cn) c.cnt = c._cn.n * ambM.hourOf(c._cn.at, h, day) * outF(h) * rain * thin; }
      if (hd) { const all = nets.flatMap(n => n.chs); if (all.some(c => c._hd === undefined)) ambM.markHongdae(all, toX, toZ); for (const c of all) if (c._hd) c.cnt = c._hd * hd * outF(h) * rain * thin; }
      // adults by the hour's group mix: office, young, field workers; few of the last are seen in work clothes (workClothes)
      { const t = offW + youW + fldW; ambAd = t > 0 ? [offW / t, fldW / t * ambM.workClothes(h, wkEnd)] : [.45, .01]; }
      ambKids = nW ? kidW / nW * .6 : .04; ambE.oldShare = nW ? oldW / nW : .17; ambE.hurry = rain < 1 ? 1.08 : 1;
      // who is out at night: hardly any children after 21:00, fewer older people; in nightlife districts more groups, a slower
      // stroll and more people standing outside bars and shops (estimated)
      nlP = night ? pl?.nightW?.(px, pz) || 0 : 0;
      if (night) { const t = h < 6 ? h + 24 : h; ambKids *= max(0, 22 - t); ambE.oldShare *= t > 23 ? .3 : .6; }
      ambE.pairs = .2 + .2 * nlP;
      // threes: weekday lunch in office and shopping streets (coworkers walk out together, 11:30 to 13:30), friends at night (estimated)
      ambE.trio = (!wkEnd && h >= 11.5 && h < 13.5 ? .45 : .12) + .2 * nlP;
      // students leave school in pairs and threes (estimated): near a gate at school-out more pairs and threes
      if (pl?.schoolOut?.(px, pz, h, wkEnd)) { ambE.pairs = max(ambE.pairs, .45); ambE.trio = max(ambE.trio, .5); } ambE.stopMul = 1 + 1.5 * nlP; if (!isRain && nlP > 0) ambE.hurry = .92;
      ambE.umb = isRain ? pl?.umbKit?.().share?.() ?? 1 : weather?.mode === 'snow' ? SNOW_UMB / 100 : 0;
      // late at night: people hail taxis at the kerb (Seoul late-night taxi shortage peaks 23 to 1 h in Gangnam, Hongdae,
      // Jongno) and some walk home tipsy. Chance per walking event and share of new walkers, by hour, estimated
      { const t = h < 6 ? h + 24 : h, hc = .035 * (t < 22.5 || t > 28 ? 0 : t < 23.5 ? t - 22.5 : t <= 25 ? 1 : max(0, (28 - t) / 3)); // about 8% of people out at the peak hailing (each waits 25 to 95 s)
        const tc = t < 21.5 || t > 29 ? 0 : t < 25 ? (t - 21.5) * .043 : .15 * max(0, (29 - t) / 4);
        ambE.hail = nlP * hc * (late ? 1.3 : 1) * (isRain ? 1.3 : 1); ambE.tipsy = nlP * tc * (late ? 1.3 : 1); }
    }
    ambNets = nets;
    // squares and setbacks beside main roads (ambient-crowd plazaChains): one net a frame, cached on the net, added to the walk graph
    if (netsChanged) ambPzL = null;
    // Cheonggyecheon and Seongbukcheon walkways (stream-walks.js): footway lines the chunks do not carry, added once to each net when the channel data is in
    streamPaths.visit(nets, netsChanged);
    if (cgcD && (pathsReady || netsChanged)) {
      pathsReady = false;
      for (const n of nets) if (!n._cgc && n.fw && streamPaths.byStream(n)) {
        n._cgc = 1;
        const w = cgcD.flatMap(d => streamWalks(d, n.tx, n.tz, CS));
        if (w.length) { n.fw.push(...w); n._ydOk = 0; ambPzL = null; }
      }
    }
    if (!ambPzL) {
      const todo = nets.find(n => !n._pzOk || n.fw?.length && !n._ydOk);
      if (todo) {
        // about 1 ms a frame (a dense station net is several ms of ground lookups in one go); then the park and yard footways
        const t0 = performance.now(), r = !todo._pzOk ? ambM.plazaChains(todo.chs, ambE.pave, ambE.ground, todo._pzR ||= ambM.ambRand(todo.chs.length * 7919 + (todo.chs[0]?.p?.[0] | 0)), .8) : ambM.yardChains(todo, ambYd, .8);
        (todo._pzc ||= []).push(...r); if (!r.more) todo._pzOk ? todo._ydOk = 1 : todo._pzOk = 1;
        ambPzMs = max(ambPzMs * .9, performance.now() - t0); ambE.pzMs = ambPzMs;
      }
      else { ambPzL = nets.slice(); for (const n of nets) if (n._pzc?.length) ambPzL.push({ chs: n._pzc }); ambE.netsChanged = true; ambKey = ''; } // density again with the footways
    }
    ambE.nets = ambPzL || nets; ambE.px = px; ambE.pz = pz;
    ambE.hour = h; ambE.rain = wKey === NK[26];
    // other people the far walkers step around: the near citizens and the player
    let n = 0; const O = ambOth;
    if (!air) {
      O[n++] = px; O[n++] = pz;
      for (const a of active) if (!a.ab && n < O.length - 1) { O[n++] = a.x; O[n++] = a.z; }
      for (const a of crowd) if (!a.ab && n < O.length - 1) { O[n++] = a.x; O[n++] = a.z; }
    }
    ambE.nOth = n >> 1; ambE.show = show; ambE.air = air;
    const cj = globalThis.__game?.cj; ambE.avoid = !air && cj?.avoid ? cj.avoid : null;
    ambE.car = PC.on && !air ? PC : null;
    ambE.passing = !air && driving(); // 차로 지나가는 동안에는 가까운 사람을 줄이지 않는다
    ambE.pedestrianHit = pedestrianHit; ambE.injure = injureWalker;
    ambE.low = low && !inNorth; // phones: a smaller far crowd (ambient-crowd AMB.lowPeople)
    // falling snow: SNOW_UMB of the far crowd under umbrellas (ambE.umb above, the same share as npc-places); on snow or ice
    // everyone steps shorter at the same cadence (ambient-crowd snowK, the near tier's wxWalk speed)
    { const wm = weather?.mode, sl = (weather?.snowCover ?? 0) >= 1, ic = !!weather?.icy; if (effW() !== NK[26]) ambE.umb = wm === 'snow' ? SNOW_UMB / 100 : 0; /* snow is not in the crowd key, so set it each frame */ ambE.snowK = wm === 'snow' || sl || ic ? wxWalk(false, wm, ic, sl) : 1; }
    amb.frame(dt, ambE, camera);
    ambE.netsChanged = false;
    // and the near citizens step around the far walkers (walking.js flow grid): proxies within 60 m, heading from yaw while walking
    const S = amb.sim, WK = S.STATES.WALK, CR = S.STATES.CROSS; ambGh.length = 0; ambGh.sim = S; // lamp-shade.js reads every walker, not only these proxies
    if (air) return;
    for (let i = 0; i < S.N && ambGh.length < 96; i++) {
      if (!S.ch[i] || S.fade[i] <= 0) continue;
      const gx = S.x[i], gz = S.z[i]; if (abs(gx - px) > 60 || abs(gz - pz) > 60) continue;
      const g = ambGhP[i] ||= { x: 0, y: 0, z: 0 }; g.x = gx; g.y = S.y[i]; g.z = gz;
      const w = g._walk, mv = S.st[i] === WK || S.st[i] === CR; if (w) { w.intentX = mv ? sin(S.yaw[i]) : 0; w.intentZ = mv ? cos(S.yaw[i]) : 0; }
      g.shade = S.fade[i];
      ambGh.push(g);
    }
  }
  let ambKids = .04, ambM = null, ambWait = 0, ambPzL = null, ambPzMs = 0, cgcD, cgcY = null, pathsReady = false;
  const streamPaths = streamArea(banks, signal => Promise.all([
    fetch(new URL('../data/cheonggyecheon.json', import.meta.url), { signal }),
    fetch(new URL('../data/seongbukcheon.json', import.meta.url), { signal }),
  ].map(f => f.then(r => r.json()))), d => {
    cgcD = d; cgcY = null; pathsReady = !!d;
    if (d) {
      const y = d.map(walkwayY);
      cgcY = (x, z) => { const a = y[0](x, z); return a === a ? a : y[1](x, z); };
    }
  }, CS);
  // ground on a walkway below street level (stream-walks.js): the channel's own walkway height (also under its bridges), else the terrain
  const lowY = (x, z) => { const y = cgcY ? cgcY(x, z) : NaN; return y === y ? y : heightAt(x, z); };
  const ambOth = new Float32Array(2 * 160), ambFlow = new Map(), ambCapF = new Map(); // by tile
  const ambGh = [], ambGhP = [], propGh = [], lampWho = { people: null, crowd: ambGh, onFoot: false }; // lampWho: lamp-shade.js reads the joints of the realistic people
  const ambCross = { x: 0, z: 0, y: 0, spd: 1.35, _np: {} };
  // footing for the park and yard footways (ambient-crowd yardChains): ground, not water, no roof, not a traffic lane (footway surfaces
  // are road kind 1 too, so the lane detail decides); trees only on
  // the flat (park groves under 55 m; hill and mountain trails above stay out)
  const ambYd = { CS, ground: (x, z) => ambE.ground(x, z), groundLow: lowY, foot: (x, z) => { const cv = coverAt?.(x, z), r = cv === 3 ? 'water' : rfA(x, z) > -1e9 ? 'roof' : (coll.inTrafficLane ? coll.inTrafficLane(x, z, heightAt(x, z)) : coll.kindAt?.(x, z) === 1) ? 'road' : cv === 1 && heightAt(x, z) >= 55 ? 'hill' : ''; if (r && ambYd.dbg) ambYd.dbg[r] = (ambYd.dbg[r] || 0) + 1; return !r; }, park: (x, z) => { const g = (x, z) => { const v = coverAt?.(x, z); return v === 1 || v === 2; }; if (!g(x, z)) return false; if (coverAt?.(x, z) === 2) return true; let n = 0; for (const [a, b] of [[40, 0], [-40, 0], [0, 40], [0, -40]]) n += g(x + a, z + b); return n >= 3 && heightAt(x, z) < 55; }, kind: (x, z) => coll.kindAt?.(x, z) };
  const ambE = {
    nets: [], yd: ambYd, px: 0, pz: 0, oldShare: .17, netsChanged: false, hurry: 1, oth: ambOth, nOth: 0, avoid: null, car: null,
    ok: c => c.kp ? inNorth : !c.bridge && !!hRd(c.tx, c.tz), // the far crowd keeps to the ground
    // people per metre on a chain: the chunk's people per unit weight x the chain's weight per metre (v x class)
    density: c => { const d = ((ambRho.get(c.tx + ',' + c.tz) || 0) + (ambHub.get(c) || 0)) * (c.v || .5) * ambM.chainWeight(c); if (c._hd || c._cn) return c.cnt; return c.yd && c.zn === 'park' && ambPkM ? max(d, c.pkK ? ambPkM * c.pkK * (globalThis.__game?.news?.crowd?.(c.x, c.z) ?? 1) : ambPkM) : d; }, // pkK: stream walkways (stream-walks.js), with the festival crowd of the day
    flow: c => ambFlow.get(c.tx + ',' + c.tz) || null,
    capF: c => ambCapF.get(c.tx + ',' + c.tz) ?? 1,
    // which side of the chain is the kerb: +1 for the +lat side (-tz, tx), else -1
    // nearest side first, out to 9 m (wide station pavements put the chain line several metres from the kerb)
    kerb: (x, z, nx, nz) => { for (let r = 1.5; r <= 9; r += 1.5) { if (coll.kindAt?.(x + nx * r, z + nz * r) === 1) return 1; if (coll.kindAt?.(x - nx * r, z - nz * r) === 1) return -1; } return 0; },
    // pavement on each side of the chain line (metres along +lat and -lat, .7 m steps to 12 m), null when the line is not on pavement.
    // open: paved urban ground with no building and no carriageway counts too (tower setbacks, station squares; cover 0, roofAt none)
    width: (x, z, nx, nz, open) => {
      // alleys without pavements (open 2: chain classes 5 and up on the road surface): people use the whole lane between the
      // walls, not a strip down the middle; up to 5 m each way, never into a marked traffic lane or under a roof
      if (open === 2 && coll.kindAt?.(x, z) === 1 && !coll.inTrafficLane?.(x, z, heightAt(x, z))) {
        const ok = (u, v) => { const k = coll.kindAt(u, v); return (k === 1 || k === 2) && !(rfA(u, v) > -1e9) && !coll.inTrafficLane?.(u, v, heightAt(u, v)); };
        let a = 0, b = 0;
        while (a < 5 && ok(x + nx * (a + .5), z + nz * (a + .5))) a += .5;
        while (b < 5 && ok(x - nx * (b + .5), z - nz * (b + .5))) b += .5;
        return [a, b];
      }
      if (!coll.kindAt || coll.kindAt(x, z) !== 2) return null;
      let a = 0, b = 0;
      while (a < 12 && ambE.pave(x + nx * (a + .7), z + nz * (a + .7), open)) a += .7;
      while (b < 12 && ambE.pave(x - nx * (b + .7), z - nz * (b + .7), open)) b += .7;
      if (ambE.pave(x + nx * (a + .35), z + nz * (a + .35), open)) a += .35; // a pavement of 4 m loses a third of its room to .7 m steps
      if (ambE.pave(x - nx * (b + .35), z - nz * (b + .35), open)) b += .35;
      return [a, b];
    },
    pave: (x, z, open) => { const k = coll.kindAt?.(x, z); if (k === 2 && coll.onTrack?.(x, z)) return false; return k === 2 || open === 2 ? (k === 1 || k === 2) && !(rfA(x, z) > -1e9) && !coll.inTrafficLane?.(x, z, heightAt(x, z)) : !!open && k === 0 && coverAt?.(x, z) === 0 && !(rfA(x, z) > -1e9); },
    // Paving a landmark lays over the ground counts too (plaza flagstones, meta.plat d, and walkable steps), as it does for the player
    // and the near citizens (groundAt): a square has no kerbed pavement, so the far crowd stood on the terrain under the paving, shoes
    // and contact shade hidden (Gwanghwamun Square .13 m). Only a top within .6 m above the pavement or terrain: no terrace, no deck.
    ground: (x, z) => { const s = swA(x, z), y = onSteps(x, z, s > -1e8 ? s : laid(x, z)), f = globalThis.__game?.landmarks?.platformAt?.(x, z, y, .6, true); return f > y ? f : y; },
    groundLow: lowY, // walkways below street level (stream-walks.js): not a pavement that overhangs the channel
    walk: (mx, mz, dx, dz, x, z, y, via, speed) => {
      if (!walkSignal(mx, mz, dx, dz) || sirens.on && sirens.near(mx, mz)) return false;
      const site = via?.[6]?.site;
      // A single-file landing cannot take a second wave through the
      // foreground walkers. Give those at the same crossing priority.
      if (site?.gateSlope) {
        for (const a of active) if (!a.ab && a._np?.via?.[6]?.site === site) return false;
        for (const a of crowd) if (!a.ab && a._np?.via?.[6]?.site === site) return false;
      }
      ambCross.x = x; ambCross.z = z; ambCross.y = y;
      ambCross.spd = site ? speed : 1.35;
      return crossingClear(ambCross, globalThis.__game?.traffic, pedGo, mx, mz, dx, dz, via);
    },
    red: (mx, mz, dx, dz) => !!pedGo && !pedGo(mx, mz, dx, dz, 0, 0) || sirens.on && sirens.near(mx, mz),
  };
  // 사람은 public/people/street.js가 그린다. 문제가 생기면 모두 치우고 잠시 뒤 다시 불러온다(people/switch.js). 그동안에도 시민은 계속 살고 말을 걸 수 있다
  const keepPeople = onGiveUp(() => { const old = nearAv; nearAv = nearP = null; old?.dispose(); amb?.reopen(); });
  function loadNear() {
    // Street updates can run while the game is still booting. Trying to
    // create the stage before its renderer exists disables people for the
    // whole visit. Leave nearP empty so drawNear can retry next frame.
    if (walkers || !peopleOn() || peopleAway() || !globalThis.__game?.renderer) return;
    nearP = import('../people/street.js').then(m => { if (peopleAway()) nearP = null; else if (!disposed) nearAv = m.createNearAvatars({ scene, THREE, ground: (x, z, y) => { const s = swA(x, z, 2); return abs(s - y) < .5 ? s : coll.surfaceAt?.(x, z, y, .5) ?? y; }, foot: groundNear }); }).catch(e => giveUp('street', e));
  }
  const indoor = [];
  // 거리 시민과 손님을 한 번에 넘긴다. 외출하는 가족만 거리 시민과 함께 고른다.
  function drawNear(dt, all, pos, speaker, passengers) {
    const visitors = passengers ?? (guestOnly || guests.length ? guests : coll.airport?.visitors ?? coll.outdoorVisitors ?? guests); // outdoorVisitors: people a street module keeps in place (market sellers)
    const list = guestOnly || visitors[0]?.guestScene ? indoor : all, n = list.length;
    for (const q of visitors) {
      if (q.playerMeeting && guestOnly && pos) leaveMeeting(q, pos);
      const a = stepGuest(q, kinds, dt);
      if (a) { list.push(a); pairs.push(q, a); }
    }
    room?.frame(dt, passengers, guestOnly, pairs, !visitors[0]?.guestScene); pairs.length = 0;
    const av = nearAv;
    if (!pos) av?.hideAll();
    else if (av) try { av.step(dt, list, speaker); } catch (e) { giveUp('street', e); }
    else if (!nearP && !globalThis.__koopNoNearAv) loadNear();
    if (list.length !== n) list.length = n; // 손님에게 거리의 생활 로직을 두 번 적용하지 않는다
  }
  // Once a frame, after everybody has moved.
  function finishDraw() { try { nearAv?.finish(); } catch (e) { giveUp('street', e); } }
  // Subway frames replace the street update. The same people
  // are drawn under this group while it is visible. It must be detached
  // before the disposable station is traversed.
  let metroGroup;
  // hall: the scene other players stand in there (online/univ-online.js). Their bodies are drawn with these people
  function metroGuests(dt, records, pos, hall = null) {
    if (!ready || disposed || !citizens.length) return;
    if (!metroGroup) {
      metroGroup = new THREE.Group();
      metroGroup.name = 'metro-citizens';
    }
    for (const q of records) {
      q.guestScene = metroGroup;
      if (q.lk) q.lk.guestScene = metroGroup;
      q.npc ??= citizens[hashString(q.id) % citizens.length];
    }
    uT.value = performance.now() / 1e3 % 1e4;
    dressForWeather();
    camera?.updateMatrixWorld();
    if (nearAv) { nearAv.lobby = metroGroup; nearAv.beside = hall; }
    drawNear(dt, indoor, pos, null, records);
    finishDraw();
    return metroGroup;
  }
  function endMetro() {
    if (!metroGroup) return;
    room?.end();
    if (nearAv) nearAv.lobby = nearAv.beside = null;
    nearAv?.hideAll();
    metroGroup.removeFromParent();
    metroGroup = null;
  }
  // 쉬는 날(토, 일, 공휴일, 대체공휴일)에는 굽힌 휴일 계획(routines.json plansRest)을 쓴다. 날이 바뀌면 다시 고른다 (__game.weekday로 고정 가능)
  let restOn = null, snOn = false, restT = 0, dayK = null;
  function applyDay(c) {
    if (c?.planW) c.plan = planForDay(c, restOn, dayK, snOn);
  }
  function restSync(force) {
    // 수능일(평일): 직장인 아침이 한 시간 늦다 (suneung-plan.js, 추정)
    const wd = weekday(), on = wd === 0 || wd === 6, sn = !on && suneungNow();
    // 그날의 일과(work-day.js dayPlan): 한국 날짜가 바뀌면 다시 고른다. 요일을 고정한 점검(__game.weekday)에서는 날짜로 가르지 않는다
    const dk = dayKey();
    if (!force && on === restOn && sn === snOn && dk === dayK) return;
    restOn = on; snOn = sn; dayK = dk;
    const body = ux?.life?.n;
    const residents = body && /^(national|kr):/.test(body.uuid) ? [...citizens, body] : citizens;
    startDay(residents, homeIn, on, dk, sn);
    regCit.updatePlans(applyDay);
  }
  function directions(px,pz,d,target = ride) {
    const heading = round(((atan2(target.x - px, pz - target.z) * 57.3 + 360) % 360) / 45) & 7;
    let html;
    if (ride.via) {
      // A long prefix can push the turn off a phone screen. Translate
      // the compass and the gate independently, before showing the goal.
      const hint = waterHint(st?.pos);
      html = hint ? `📍 <b>${hint}</b>` :
        `<b>${ride.gate[4]}</b> <span>${ui.rd.dirs[heading]}</span>, <span>${esc(ride.l)}</span> ${round(d+ride.left)}m`;
    } else {
      const direction = !ride.m ? ui.rd.dirs[heading] : ride.guide?.pending ? '<span>보도 확인 중</span>' :
        `<span>${target === ride ? '직선' : '보도'}</span> ${ui.rd.dirs[heading]}`;
      html = f(ride.m ? 30 : 1,[esc(ride.n.displayName),esc(ride.l),round(d),direction]);
    }
    if (ride.html !== html) tickerEl.innerHTML = ride.html = html;
    cls(tickerEl,'show',1);
  }
  // The drawer and the arrival event must agree even for a previous visit.
  // A bus passenger remains a grounded walker in the movement system.
  function atWalkingStop(distance, p = st?.pos, ground, gate, path) {
    if (!(distance <= 38) || !p || guestOnly || (st && st.mode !== 'walk') ||
        st?.inCar || st?.onGround === false || globalThis.__game?.traffic?.riding) return false;
    if (gate) return !st?.bike && !st?.seat && atCorner(distance,p,gate,path);
    return abs(p.y - (ground ?? heightAt(p.x,p.z))) <= 1.5 || abs(p.y - swA(p.x,p.z)) <= 1.5;
  }
  // Both crowd passes use the same sleeve, coat and mask uniforms.
  // Re-evaluate on arrival even if the last city check was a frame ago.
  function dressForWeather() {
    if (abs(uT.value - slvT) < 5) return;
    slvT = uT.value;
    const met = weather?.liveOn || weather?.climOn;
    const fc = met ? weather.feelsC : NaN, mo = new Date(Date.now() + 324e5).getUTCMonth() + 1;
    SLEEVE.value = sleeveShare(fc, mo);
    PAD.value = padOf(fc, mo);
    PUFF.value = puffOf(fc, mo);
    BEANIE.value = beanieShare(fc, mo);
    SCARF.value = scarfShare(fc, mo);
    const pm = met ? weather.liveData?.pm25 : null;
    MASK.value = maskShare(fc, mo, pm > 75 ? 3 : pm > 35 ? 2 : 0);
    if (inNorth) return;
    skyU ||= scene?.children?.find(o => o.material?.uniforms?.sunPosition)?.material.uniforms.sunPosition.value;
    const sv = skyU, L = sv && hy(sv.x, sv.z), el = sv && Math.atan2(sv.y, L);
    sunLow = sv && L > 1e-6 && el > .05 && el < .31 && /^(clear|wind)$/.test(weather?.mode ?? 'clear') && !(weather?.liveData?.cloudPct > 60) ? [sv.x / L, sv.z / L] : null;
    coldS = fc < -8 ? .22 : fc < 0 ? .13 : fc < 5 ? .05 : fc >= 5 ? 0 : mo === 12 || mo <= 2 ? .08 : 0;
  }
  const driving = () => st?.mode === 'drive' && abs(st.car?.speed || 0) > 5 || !!globalThis.__game?.traffic?.riding;
  // Seen from the air. Up to `near` metres the whole street is there as on the ground; from `soft` on the near citizens thin out, and above
  // it only the far crowd walks on, which costs less than the near one. People are about 10 pixels tall at `full` and gone at `top`
  // (4 to 7 pixels). Faster than `fast` m/s a street is out of the picture before its crowd has come in, so nobody is drawn.
  const AIR = { soft: 40, near: 55, full: 130, top: 170, fast: 70, lead: 90 };
  let airK = 1, airX = 0, airZ = 0, wNow;
  // seat.air: carried in a helicopter (life/carried.js)
  const craft = () => st?.mode === 'drive' ? !!globalThis.__game?.fleet?.isAircraft : !!st?.seat?.air;
  const height = p => st?.mode === 'fly' || craft() ? (p.y || 0) - heightAt(p.x, p.z) : 0;
  const aloft = p => height(p) > AIR.near;
  function crowdBelow(dt, p, up, low) {
    const v = st?.seat?.air ? hy(st.seat.vel.x, st.seat.vel.z) : craft() ? abs(st.car?.speed || 0) : hy(st.flyVel?.x || 0, st.flyVel?.z || 0);
    airK = cl(airK + (up < AIR.top && v < AIR.fast * (airK > 0 ? 1.15 : 1) ? dt / .8 : -dt / .5), 0, 1);
    const show = airK * cl((AIR.top - up) / (AIR.top - AIR.full), 0, 1);
    if (!(show > .02)) { streamPaths.leave(); amb?.hide(); ambGh.length = 0; return; }
    // The streets in view lie ahead of somebody looking down at a slant, not under them.
    const e = camera?.matrixWorld?.elements, fx = e ? -e[8] : 0, fz = e ? -e[10] : 0, l = hy(fx, fz) || 1, lead = min(AIR.lead, max(0, up - AIR.near) * 1.5), k = min(1, dt * 1.5);
    airX += (fx / l * lead - airX) * k; airZ += (fz / l * lead - airZ) * k;
    const x = p.x + airX, z = p.z + airZ;
    dressForWeather();
    if (coll.sidewalkAt) sidewalks.tick(floor(x / CS), floor(z / CS), low);
    ambFrame(dt, x, z, effH(), effW(wNow), low, show, true);
  }
  function hideStreet(dt, playerPos) {
    steps++;
    if (audience.active) audience.reset();
    if (song) endSong();
    shade?.hide();
    if (!inNorth && guests.length) drawNear(dt, indoor, guestOnly ? playerPos : null);
    else nearAv?.hideAll();
    finishDraw();
    contact = null; offering = false; courtesy.reset(); umbrella.reset(); stroll.reset();
    ringMesh.visible = false; pl?.props(); show(promptEl, 0); show(bub, 0); syncPill(false);
  }
  function update(dt, playerPos, tod = NK[24], wMode = NK[25]) {
    if (disposed) return;
    setNorth(northAt(playerPos.x, playerPos.z));
    if (!ready || !kinds.size) return;
    if ((restT -= dt) < 0) { restT = 20; restSync(); }
    const low = !!isLowSpec?.(), car = st?.car, kmh = abs(car?.speed || 0) * 3.6;
    if (ride && !ride.m && !guestOnly) {
      const { ag, boarded, x, z, tp } = ride;
      if (tp !== st.tpFrom || (boarded ? !roadDriver() : !canBoard(ag) || d2(x,z,playerPos.x,playerPos.z) <= 32)) setNav(0);
      else if (!boarded && roadDriver()) ride.boarded = ag.ab = true;
    }
    const up = height(playerPos), high = aloft(playerPos); wNow = wMode;
    if (!high) { airK = 1; airX = airZ = 0; }
    if (nearAv) nearAv.soft = up > AIR.soft && !guestOnly ? max(0, (AIR.near - up) / (AIR.near - AIR.soft)) : 1;
    if (inNorth || guestOnly || (!ride || ride.m) && aloft(playerPos)) { // guestOnly: 가게 안에서는 손님만, 창밖이 보이면 행인도
      hideStreet(dt, playerPos);
      if (high && !guestOnly) crowdBelow(dt, playerPos, up, low);
      else if (inNorth && !guestOnly || st?.window) { // st.window: the street is seen through the windows of a shop (interact/street-live.js), passers-by walk on there
        const { x, z } = playerPos;
        uT.value = performance.now() / 1e3 % 1e4;
        dressForWeather();
        if (coll.sidewalkAt) sidewalks.tick(floor(x / CS), floor(z / CS), low);
        ambFrame(dt, x, z, effH(), effW(wMode), low);
      } else { streamPaths.leave(); amb?.hide(); ambGh.length = 0; }
      if (ride?.guide) delete ride.guide;
      if (ride && !guestOnly) directions(playerPos.x, playerPos.z, d2(ride.x, ride.z, playerPos.x, playerPos.z));
      else if (guestOnly && !ride && ux?.life) ux.lifeStep(dt, playerPos.x, playerPos.z); // 15차 비평: 가게 안에서도 HUD가 계산대를 가리킨다 (전에는 바깥 안내가 그대로 멈춰 있었다)
      else cls(tickerEl,'show',0);
      return;
    }
    const mult = S.speedMult, sdt = dt * mult, walking = !st || st.mode === 'walk', RD = ui.rd;
    if (mult > 1) simClockH = (effH() + sdt / 120) % 24;
    const { x: px, z: pz } = playerPos, wKey = effW(wMode), h = effH(), key = crowdKey(wKey, h), py = heightAt(px, pz), tx0 = floor(px / CS), tz0 = floor(pz / CS);
    uT.value = performance.now() / 1e3 % 1e4;
    dressForWeather();
    const routesChanged = coll.sidewalkAt && sidewalks.tick(tx0, tz0, low);
    sim?.warm(tx0, tz0, isWeekend());
    if (routesChanged || low !== lastLow || key !== lastKey || marketChanged(px,pz) || lastBody !== ux?.life?.n || lastStalls !== scene.userData.streetStalls?.ver || d2(px, pz, lastPX, lastPZ) > 55) refreshActive(px, pz, tod, wMode);
    // Give walkers time to leave the view. Reuse the same crowd without rebuilding it.
    else if (simT >= nextGardenWalk) offerGarden(crowd,px,pz,h,low,wKey,false);
    simT += dt; socClk += sdt; if (bubCd > 0) bubCd = max(0, bubCd - dt);
    if ((socAcc += sdt) >= 3.2) { socAcc = 0; stepSocialNow(); }
    if ((evAcc += dt) >= .8 && active.length) {
      evAcc = 0;
      const wevs = applyWorldEvents(active, mkO(29, [car?.pos, kmh, !!car?.raceMode, h, wKey, socClk]), social, { getMemory: getMem, wallNow: Date.now() });
      if (wevs.length) {
        if (!quietMode) bump(1);
        const re = wevs.find(e => e.eventType === T.soc.we[2]), wa = re && findAg(re.uuid);
        if (wa) { wa.say = f(25, [re.name, re.place]); stepSocialNow(9, 8); }
        open && render();
      }
    }
    if (ride?.via && ride.tp !== st?.tpFrom) {
      const end = ride.via.at(-1);
      // Landing on a goal by teleport is not a walk. Keep the contact's
      // chosen destination, but don't send an arrival or a reward.
      if (atCorner(d2(px,pz,end[0],end[1]),playerPos,end)) setNav(0);
      else {
        ride.tp = st?.tpFrom;
        nextCorner(ride,entryCorner(ride.via,playerPos));
      }
    }
    if (ride) {
      const d = d2(ride.x, ride.z, px, pz), { m, ag: ra, n, l } = ride;
      if (ride.boarded) { ra.x = px; ra.y = playerPos.y; ra.z = pz; if (kmh > 98 && (ride.cd -= dt) <= 0) { ride.cd = 18; sayAt(RD.fast[+(n.age < 55)], aboard, onToast, 'info', n); } }
      // Street destinations have no floor. Use the local ground at the car,
      // not the pin 32 m up a slope, with the same 2.8 m step as surfaceAt.
      const near = ride.boarded && d <= 32, street = near && abs(playerPos.y - py) <= 2.8;
      if (near && !street && !ride.levelHint) {
        ride.levelHint = true;
        sayAt('이 근처 지상 도로에서 내려 주세요.', aboard, onToast, 'info', n);
      }
      if (street && !parked() && !ride.brake) {
        ride.brake = true;
        sayAt('여기서 잠깐 세워 주세요.', aboard, onToast, 'info', n);
      }
      const arrived = m && atWalkingStop(d,playerPos,py,ride.gate,ride);
      // A disconnect can precede the social tick that ends the visit.
      if ((arrived || street) && n.sim?.nsim && !sim?.visitingId(n)) setNav(0);
      else if (arrived && ride.via && nextCorner(ride,ride.corner+1)) {
        directions(px,pz,d2(ride.x,ride.z,px,pz));
      } else if (m ? arrived : street && parked()) {
        const [k0, k1, k2] = RD.sk;
        const at = Date.now();
        const paid = !m || social.journal.forCitizen(n).apply({type:'outing',action:'arrive',id:n.uuid,at,
          place:l,origin:ride.origin,kind:ride.kind,pin:ride.pin})?.first;
        if (m) S.outingHost = n;
        setNav(0);
        if (paid) {
          pAff.set(n.uuid, max(.7,pAff.get(n.uuid) || 0));
          if (!m) { repAdd('h'); deed(n.uuid, 'h', l); }
          const xp = m ? 90 : 120, won = m ? 5000 : 8500;
          const quests = globalThis.__game?.quests;
          if (quests?.addXp) quests.addXp(xp,won);
          else {
            const s = ldJ(k0, {}), p = ldJ(k1, {});
            s.xp = ~~s.xp + xp; s.won = ~~s.won + won;
            (p.xp ||= {})[k2] = max(~~p.xp[k2], s.xp); svJ(k0, s); svJ(k1, p);
          }
          addMem(getMem(n), fmtTpl(T.soc.mm[5 + m], [l]), at, .95, ...toLL(px, pz), [l]);
          saveMem(n);
          injectTopic(m ? RD.sRumor : RD.rumor, 1, n);
        }
        if (m) onToast?.(paid ? fmtTpl(RD.sDone,[n.displayName,l]) : `${l} 도착! 동네 시민에서 ${n.displayName} 씨에게 이야기해 보세요.`);
        else onToast?.(fmtTpl(RD.done[hashString(n.uuid) & 1],[l]));
      } else {
        // Keep the straight-line distance. An optional pavement cue adjusts
        // only the compass, and only on a verified, loaded approach.
        let hint;
        if (m && !ride.via && walking && d > 38 && d < 150 && !st?.inCar && st?.onGround !== false && !globalThis.__game?.traffic?.riding)
          hint = (ride.guide ||= outingGuide(sidewalks,coll,coverAt,CS))(ride,playerPos,routesChanged);
        else if (ride.guide) delete ride.guide;
        directions(px,pz,d,hint || ride);
      }
    } else if (ux?.life) ux.lifeStep(dt, px, pz); else cls(tickerEl, 'show', 0);
    // 추적 NPC 1명만 0.5초마다: 계획 행이 바뀌면 목적지 갱신, 실내 행 앵커에 닿으면 사라지고, 다음 실외 행에 그 앵커에서 다시 나온다
    if (trk && (trkT += dt) >= .5) {
      trkT = 0;
      const a = activeActor(trk.n.uuid), e = stepTrack(trk, h, wKey, ...(a && !a.ab && !talkingHere(a) && !(open && sel === trk.n) ? toLL(a.x, a.z, 6) : []));
      if (e & 1) aim(a);
      if (e === 2 && a) { active.splice(active.indexOf(a), 1); liveAct.delete(trk.n.uuid); }
      if (e === 3) refreshActive(px, pz, tod, wMode);
    }
    // 집으로: 계획 행이 집인 시민은 집이 220m 안이면 갈림길마다 집 쪽 길을 고르고, 45m 안에 닿으면 데리고 다니던 아이와 함께 집에 들어가 사라진다 (그 행 동안 다시 나오지 않음)
    if ((hmT += dt) > 1) {
      hmT = 0;
      // The door is up to 45 m off: whoever is watched walks on and goes in once nobody looks, or at the door itself.
      const goIn = (a, d) => {
        const gone = active.filter(k => k === a || k.npc.guardianUuid === a.npc.uuid);
        if (d > 5 && camera && gone.some(k => watched(k, px, pz))) return false;
        for (const k of gone) { active.splice(active.indexOf(k), 1); liveAct.delete(k.npc.uuid); }
        return true;
      };
      for (const a of [...active]) {
        // Finish the crossing before changing route or entering a building.
        if (a._np?.via || a._np?.meal || talkingHere(a)) continue;
        const n = a.npc, r = !a.ab && ride?.ag !== a && trk?.n !== n && n.plan && planAt(n, h), hm = r?.[3] === 'home' && n.anchors.home;
        // 목적: 지금 일과의 장소(일터, 여가, 장보기 등)가 1.5 km 안이면 갈림길마다 그쪽 길을 고른다 (한 번만 정함, 매 프레임 비용 없음)
        // 일과가 바뀌면 목적지도 바꾼다. 실내 일과(일, 점심, 카페, 장보기)와 정류장(출근길: 버스를 탄다)은 45m 안에 닿으면 들어가서 그 행 동안 나오지 않는다.
        //   바깥 일과(공원, 운동, 산책, 수다)는 닿으면 그 둘레를 걷는다 (목적지를 내려놓는다)
        if (!r) { a._rush = a._brisk = false; a._jog = null; continue; }
        const gk = r[0] + r[2];
        if (a._gk !== gk) { a._gk = gk; a._g = null; a._at = 0; a._nk = null; if (a._np) navDone(a); }
        if (!hm) {
          const an = r?.[3] && n.anchors[r[3]];
          if (!an || a.isCrowd) { schedulePace(a, r, h); continue; }
          const x = toX(an.lon), z = toZ(an.lat), d = d2(x, z, a.x, a.z);
          schedulePace(a, r, h, d);
          if (!a._g && !a._at && d < 1500) aim(a, [x, z]);
          if (!a._at && d > 60 && d < 700 && a._nk !== gk && navAim(a, x, z)) a._nk = gk; // 가까우면 실제 길을 찾아 걷는다
          if (d < 45 && !a._at) { if (/work|lunch|cafe|errand|commute/.test(r[2])) { if (goIn(a, d)) homeIn.set(n.uuid, r[0]); } else { a._at = 1; a._g = null; } }
          continue;
        }
        schedulePace(a, r, h);
        const x = toX(hm.lon), z = toZ(hm.lat), d = d2(x, z, a.x, a.z); if (d > 220) continue;
        if (!a._g) aim(a, [x, z]);
        if (d > 60 && a._nk !== gk && navAim(a, x, z)) a._nk = gk;
        if (d < 45 && goIn(a, d)) homeIn.set(n.uuid, r[0]);
      }
    }

    // [BLDG-B] regional bus riders (npc/regional-crowd.js createBusRiders): citizens board and leave dwelling regional buses; outside
    // the regions every borrowed citizen is given back
    rcEnv.h = h; rcEnv.wkEnd = isWeekend();
    const buses = busFleet(), bays = lastRc && scene.userData.tb;
    // a coach at a terminal bay takes its people from the bay queue below, not from the shelters and passers-by as well
    const kerb = bays?.some?.(b => b.real && (b.coach || b.clearing)) ? buses.filter(a => !bays.some(b => (b.coach || b.clearing)?.ag === a)) : buses;
    if (regRide && (lastRc || regRide.pending || regRide.pool || regRide.walking || regRide.homing)) regRide.frame(dt, simT, lastRc ? kerb : [], lastRc ? crowd : [], { unseen: ridersUnseen, px, pz });
    // [BLDG-B] regional metro entrances: people come up the stairs and go down (npc/regional-crowd.js createMetroFlow)
    if (regMet && (lastRc || regMet.pool || regMet.walking || regMet.homing)) regMet.frame(dt, simT, lastRc ? scene.userData.mx : [], lastRc ? crowd : [], { unseen: ridersUnseen, px, pz, h, wkEnd: isWeekend() });
    // 서울 지하철 출입구도 같은 흐름(regional-crowd.js SEOUL_METRO_K, 출구 자리는 app-ext/subway.js scene.userData.mxSeoul): 지방이 아닐 때만
    if (!lastRc && !metS && !metP && scene.userData.mxSeoul) metP = import('./regional-crowd.js').then(m => { if (!disposed) { metS = m.createMetroFlow({ k: m.SEOUL_METRO_K, late: m.SEOUL_METRO_LATE, pulse: 1, real: 1 }); metS.env = rcEnv; fetch(new URL('../data/seoul-metro-hours.json', import.meta.url)).then(r => (r.ok ? r.json() : null)).then(j => m.setMetroHours?.(j?.st), () => {}).finally(() => { if (!disposed) ambMx = m; }); } }, () => {});
    if (metS && !lastRc && Math.abs(simT - mxST) > 2) { mxST = simT; mxSN = (scene.userData.mxSeoul?.() || []).filter(m => Math.abs(m.mx - px) < 200 && Math.abs(m.mz - pz) < 200); } /* 2초마다 200 m 안 출구만(전체 1,800곳) */
    if (metS && (!lastRc || metS.pool || metS.walking || metS.homing)) metS.frame(dt, simT, !lastRc ? mxSN : [], !lastRc ? crowd : [], { unseen: ridersUnseen, px, pz, h, wkEnd: isWeekend() });
    // 서울 시내버스도 정류장에서 타고 내림(같은 createBusRiders, 서울 버스는 8~14초 정차): 지방이 아닐 때만
    if (!lastRc && !rideS && !rideP) rideP = import('./regional-crowd.js').then(m => { if (!disposed) { rideS = m.createBusRiders({ seoul: 1 }); rideS.env = rcEnv; rideS.onBoard = seatBook(m).board; rideS.onAlight = busSeats.alight; shelS = m.createShelterWait?.(rideS, { seoul: 1 }) || null; fetch(new URL('../data/seoul-bus-stop-hours.json', import.meta.url)).then(r => (r.ok ? r.json() : null)).then(j => m.setBusStopHours?.(j), () => {}); if (shelS) shelS.onBoard = rideS.onBoard; } }, () => {});
    if (rideS && (!lastRc || rideS.pending || rideS.pool || rideS.walking || rideS.homing)) rideS.frame(dt, simT, !lastRc ? buses : [], !lastRc ? crowd : [], { unseen: ridersUnseen, px, pz });
    // people waiting at Seoul shelters too (createShelterWait, the Seoul shelters on scene.userData.xsS): they board the city buses calling there
    if (shelS && (!lastRc || shelS.pool || shelS.walking)) {
      const ud = scene.userData; if ((ud.xsSV | 0) !== shelSV) { shelSV = ud.xsSV | 0; shelSL = ud.xsS || []; }
      shelS.frame(dt, simT, h, !lastRc ? shelSL : [], !lastRc ? buses : [], !lastRc ? crowd : [], { unseen: ridersUnseen, px, pz, ok: swOk, we: isWeekend(), liveCrowd });
    }
    // [BLDG-B] regional KTX stations: passengers out of the station doors after a train, travellers going in (createStationFlow)
    if (regKtx && (lastRc || regKtx.pool || regKtx.walking)) regKtx.frame(dt, simT, lastRc ? scene.userData.kx : [], lastRc ? crowd : [], { unseen: ridersUnseen, px, pz, h, now: performance.now() / 1e3 });
    // [BLDG-B] regional intercity terminals: boarding queues at the bays, people off arriving coaches (createTerminalFlow)
    if (regTerm && (lastRc || regTerm.pool || regTerm.walking)) regTerm.frame(dt, simT, lastRc ? scene.userData.tb : [], lastRc ? crowd : [], { unseen: ridersUnseen, px, pz, ok: swOk, liveCrowd });
    // [BLDG-B] regional bus shelters: people wait under them and board the buses calling there (createShelterWait); the city shelters
    // (xsP) and the visible village shelters, small shelters and poles from rural-stops.js.
    if (regShel && (lastRc || regShel.pending || regShel.pool || regShel.walking)) {
      const ud = scene.userData, local = ud.waitingStops ?? ud.xsK;
      if (shelCity !== ud.xsP || shelLocal !== local) {
        shelCity = ud.xsP;
        shelLocal = local;
        shelL = shelCity?.length && local?.length ? shelCity.concat(local) : shelCity?.length ? shelCity : local || [];
      }
      regShel.frame(dt, simT, h, lastRc ? shelL : [], lastRc ? kerb : [], lastRc ? crowd : [], { unseen: ridersUnseen, px, pz, ok: swOk, we: !!lastRc?.we, liveCrowd });
    }
    const all = active.concat(crowd); stepNeighborGreeting(all, simT, dt);
    // 서울에서 모르는 사람끼리는 인사하지 않는다: 관계(동료, 친구, 이웃)가 있거나, 동네 어르신끼리, 아이들끼리, 우연히 아는 사이(8%, 추정)일 때만 멈춰 목례하고 한마디
    for (const a of all) {
      const g = a._gr;
      if (!g || g.a !== a || g.checked) continue;
      g.checked = true;
      const b = g.b;
      const ph = ((a.hs0 ^ b.hs0) >>> 0) % 100, g1 = +a.npc?.age || 35, g2 = +b.npc?.age || 35, kn = a.npc?.rel?.some(r => r[0] === b.npc?.uuid) || b.npc?.rel?.some(r => r[0] === a.npc?.uuid);
      if (!(kn || ph < 8 || (g1 >= 55 && g2 >= 55 && ph < 35) || (g1 < 13 && g2 < 13 && ph < 40))) { a.grT = b.grT = 0; a.grW = b.grW = a._gr = b._gr = null; continue; }
      // 지방 도시의 어른끼리는 두 번에 한 번 그 지방 말씨로
      const L = ui.rc?.[g1 < 13 && g2 < 13 ? 'pk' : 'p'], sp = a.hs0 & 1 ? a : b, dl = curDia && g1 >= 13 && g2 >= 13 && ph % 2 ? curDia.lines[ph % curDia.lines.length][0] : '';
      g.first = sp;
      if (L) { sp.gm = g.until = simT + 2.4; sp.gl = g.line = dl || L[ph % L.length]; }
    }
    const shopper = (market || garden) && walking && !ride && !st?.bike && !st?.inCar && !st?.seat && st?.onGround !== false && playerPos;
    // 유모차와 끌개도 지나가는 사람이 비켜 가는 자리로 흐름 격자에 넣는다 (미는 사람 자신은 q.own으로 건너뜀)
    propGh.length = 0;
    // 앉은 부모 앞에 세워 둔 유모차도 같은 자리(앞 75 cm, 왼쪽 45 cm, npc-places와 같음)로 넣는다
    for (const a of all) if ((a.strl || a.trl && !a.sit) && (a._walk || a.sit) && propGh.length < 32) {
      const s0 = sin(a.yaw), c0 = cos(a.yaw), p = a._pgh ||= { x: 0, y: 0, z: 0 };
      if (a.strl && a.sit) { p.x = a.x + s0 * .75 + c0 * .45; p.z = a.z + c0 * .75 - s0 * .45; }
      else if (a.strl) { p.x = a.x + s0 * .7; p.z = a.z + c0 * .7; } else { p.x = a.x + c0 * .22 - s0 * .58; p.z = a.z - s0 * .22 - c0 * .58; }
      p.y = a._gy ?? a.y; (p._walk ||= { x: p.x, z: p.z }).own = a._walk || p; if (p._walk.intentX === undefined) p._walk.intentX = p._walk.intentZ = 0;
      propGh.push(p);
    }
    flow.frame(all, dt, shopper, px-pvX, pz-pvZ, ambGh, propGh);
    carFrame(dt); casualtyFrame(); hitCd -= dt; reacts.frame(all, simT); callers.frame(all); sirens.frame(simT, dt, px, pz); const hush = northAt(px, pz) ? null : memorialMinute.since; if (hush != null) amb?.sim.react.minute(memorialMinute.serial, hush); if (greetBack.busy) greetBack.frame(simT);
    steps++; stepped = 0; for (const k of kinds.values()) k.n = 0;
    let passReply = false, bestA = null, bestD = 1 / 0, talkA = null, talkD = 26, bubA = null, visibleEvent, visitor, bubD = quietMode ? 11 : 18.5, bx = 0, by = 0;
    const at = social.activeTopic, sn6 = sin(simT * 6), isR = wKey === NK[26];
    const clearWalk = !isR && wMode === NK[25] && weather?.mode !== 'snow';
    const pair = isR ? umbrella : stroll;
    const shareRain = umbrella.updateRain(isR, st?.rainHands);
    if (!clearWalk && stroll.actor) stroll.reset();
    const dxP = px - pvX, dzP = pz - pvZ, moved = hy(dxP,dzP);
    const canPass = walking && !open && !ride && !st?.seat && !st?.bike && !st?.inCar && st?.onGround !== false &&
      !globalThis.__game?.traffic?.riding && dt > 0 && dt <= .15 && moved <= 2.5 * dt;
    courtesy.frame(simT, dt, canPass);
    if (audience.active) audience.step(simT, dt, playerPos, st, walking && st && !open && !ride &&
      !st.bike && !st.inCar && !st.seat && !isR && weather?.mode !== 'snow' &&
      !ux?.life?.sleeping && !globalThis.__game?.traffic?.riding);
    const pvS = dt > 0 && moved < 5 ? moved / dt : 0, alt = (playerPos.y || py) - py, flyH = st?.mode === 'fly' && alt > 4; pvX = px; pvZ = pz;
    // Is the suit passing low and fast: lower than 7 m over the ground and faster than 12 m/s level (the speed at which it raises spray, vehicle-fx.js skim)
    const skim = st?.mode === 'fly' && alt < 7 && !!st.flyVel && hy(st.flyVel.x, st.flyVel.z) > 12;
    const stillPlayer = walking && !pvS && st?.onGround!==false && playerPos;
    const wxm = weather?.mode, icy = !!weather?.icy, snowL = (weather?.snowCover ?? 0) >= 1 /* 3 cm 넘게 쌓인 눈길도 조심조심(추정) */, late = h >= 23 || h < 5, wxS = (isR ? .18 : wxm === 'snow' ? .25 : wxm === 'wind' ? .15 : 0) + (late ? .12 : 0) + coldS, wxW = wxWalk(isR, wxm, icy, snowL), wxV = (wxW === 1 ? tempWalk(weather?.liveData?.tempC) : wxW) * (late ? .94 : 1);
    const acc = a => (a.hl ? NCOL[0] : a.talkT > 0 ? NCOL[1] : a.specT > 0 ? NCOL[2] : at && !a.isCrowd && social.hasTopic(a.npc.uuid, at) ? NCOL[3] : 0);

    noticeFrame(dt, playerPos, moved < 5 && dt > 0 ? dxP / dt : 0, moved < 5 && dt > 0 ? dzP / dt : 0, pvS < .3, isR);
    // Special cases in the frame scheduler should not deoptimize the
    // per-person loop. Step in order so companions see the same positions
    // and the closest interaction target still wins ties.
    const selected = open && sel ? sel.uuid : null;
    scenes.step(simT, dt, all, px, pz, h, selected);
    pl?.placeTalk(crowd, simT, px, pz, selected, coll);
    for (const a of all) stepActor(a);

    function stepActor(a) {
      a._gy = null;
      const cr = !!a.isCrowd; if (a.ab) return;
      const kind = kinds.get(a.arch); if (!kind || kind.n >= MAX_VIS || stepped >= MAX_VIS * 2) return;
      const distX = a.x - px, distZ = a.z - pz, distY = ((a.y ?? py) - (playerPos.y ?? py)) * 2.2;
      const dp = Math.sqrt(distX * distX + distY * distY + distZ * distZ);
      for (let i = 12; i < 15; i++) if (a[NK[i]] > 0) a[NK[i]] = max(0, a[NK[i]] - dt);
      if (a.chatGap > 0) a.chatGap -= dt;
      const rw = !ride?.m && ride?.ag === a, g = !cr && (a.cmp || isKid(a.npc) && a.npc.guardianUuid) ? liveAct.get(a.cmp || a.npc.guardianUuid) : null, nV = a.pts.length >> 1;
      if (g) g._led = simT;
      // A companion knows the way of the one they walk with, so that they can walk on when the two part.
      if (g && a.cmp && !g._np && !a._np && g.pts === g.ch?.p) { if (a.vi !== g.vi || a.pts !== g.pts) a._tv = -1; a.ch = g.ch; a.pts = g.pts; a.vi = g.vi; a.d = g.d; a.ln = g.ln; a.zone = g.zone; }
      let tx, tz;
      if (rw) { tx = px - 1.3; tz = pz - 1.3; }
      // 일행이 1초 넘게 서 있으면(가게 앞, 약속 장소) 뒤를 따르던 동료는 비스듬히 앞으로 나와 1.05 m 거리에서 마주 본다(F-formation, Kendon 1990).
      // 아이는 보호자 곁에 그대로 둔다. 건널목 대기 줄에서는 나란히 선다
      const grp = g && !g.ab && a.cmp && g.wt > 1 && g.wt < 99 && !g.sit && !g.xg && !g._crossWalk && !a.sit;
      // 손잡고 걷기 (추정): 8살 이하 아이(9~11살은 길을 건너는 동안만, 어린이 교통안전 교육의 손잡고 건너기)는 우산, 유모차가 없으면 보호자 왼쪽(빈손 쪽)에 붙어 손을 잡는다
      // 연인은 같은 손잡기를 쓴다 (walk-style.js coupleHold, 추정). 아이가 이미 그 손을 잡고 있으면 양보
      const cpl = !!(g && !g.ab && a.cmp && a.npc && g.npc && !isKid(a.npc) && !(g.hihK && g.hihK !== a && g.hihT > simT - .3) && coupleHold(a.hs0, g.hs0, a.npc.age, g.npc.age, a.npc.sex === T.ch.sx[0], g.npc.sex === T.ch.sx[0], g.activity, simT));
      a.hih = !!(g && !g.ab && a.st?.scene !== 'child' && (isKid(a.npc) && ((a.npc.age ?? 9) <= 8 || (a.npc.age ?? 9) <= 11 && (a.xg || g.xg || a._crossWalk || g._crossWalk || a.re || g.re)) && !(a.kdash > simT) || cpl) && !a.sit && !g.sit && !g.strl && !(a.soloCanopy || a.sharedCanopy || a.passGrip || g.soloCanopy || g.sharedCanopy || g.passGrip || g.liftGrip));
      if (a.hih) g.hihK = a, g.hihT = simT;
      // 아이와 걷는 보호자는 아이 걸음에 맞추고, 아이가 1.2 m 넘게 처지면 점점 늦추고 6 m 넘게 처지면 서서 기다린다 (어른이 아이와 걸으면 느려진다; 크기는 추정)
      // 일행 걸음 (Moussaid 외 2010, PLoS ONE: 낮은 밀도에서 속도 = 1.26 - .04 x 일행 수 m/s): 리더는 따라오는 동료 수만큼 조금 느리게 걷는다 (2명 3%, 3명 7%). 아이와 걷는 보호자는 아래 아이 걸음 규칙
      if (g && !g.ab && a.cmp && !isKid(a.npc)) { if (g._cnT !== simT) { g._cn = 0; g._cnT = simT; } g._cn++; }
      if (g && !g.ab && isKid(a.npc)) { const lag = -((a.x - g.x) * sin(g.yaw) + (a.z - g.z) * cos(g.yaw)); if (!(g._kidT === simT) || lag > g._kidLag) { g._kidLag = lag; g._kidSpd = a.spd0 || a.spd; } g._kidT = simT; }
      // 앞질러 뛰어가기 (추정): 4~11살 아이는 15~40초마다 셋에 한 번꼴로(5살 이하는 다섯에 한 번, 잡은 손을 놓고) 보호자보다 3.5 m 앞이 될 곳(보호자 걸음 3.5초 거리를 더함)으로 초속 2.8 m로 뛰어가 기다린다.
      // 보호자가 그 자리를 지나거나 길을 건너기 시작하면 다시 곁으로 온다. 비, 건널목, 기다리는 중에는 안 한다
      if (g && !g.ab && isKid(a.npc) && !a.sit && !g.sit) {
        const ag = a.npc.age ?? 9;
        if (!(a.kdN > simT)) {
          a.kdN = simT + 15 + (a.hs0 >>> 3) % 26;
          if (ag >= 4 && ag <= 11 && !isR && !g.xg && !g._crossWalk && !a.xg && !(g.wt > 0) && (Math.imul(a.hs0 ^ floor(simT), 2654435761) >>> 0) % 100 < (ag <= 5 ? 20 : 35)) {
            const f = 3.5 + 3.5 * min(1.5, g.spd || 0), x = g.x + sin(g.yaw) * f + cos(g.yaw) * (a.ks || 1) * .4, z = g.z + cos(g.yaw) * f - sin(g.yaw) * (a.ks || 1) * .4;
            if (swOk(x, z, 2)) { a.kdX = x; a.kdZ = z; a.kdash = simT + 7; }
          }
        }
        if (a.kdash > simT && ((g.x - a.kdX) * sin(g.yaw) + (g.z - a.kdZ) * cos(g.yaw) > -.6 || g.xg || g._crossWalk || a.xg)) a.kdash = 0;
      }
      if (rw) {} else if (grp) [tx, tz] = chatXY(g, a);
      else if (g && !g.ab && a.kdash > simT) { tx = a.kdX; tz = a.kdZ; }
      else if (a.hih) { tx = g.x - sin(g.yaw) * .12 + cos(g.yaw) * .42; tz = g.z - cos(g.yaw) * .12 - sin(g.yaw) * .42; if (!swOk(tx, tz, 2)) [tx, tz] = kidXY(g, 1); }
      else if (g && !g.ab) [tx, tz] = kidXY(g, a.soloCanopy && g.soloCanopy ? a.ks * 1.8 : a.ks); // 둘 다 우산을 쓰면 우산이 겹치지 않게 옆으로 더 벌어져 걷는다
      else { cacheWayTarget(a, stillPlayer); tx = a._tx; tz = a._tz; }
      // 한잔한 사람은 가는 쪽 좌우로 70 cm쯤 천천히 갈지자로 걷는다 (건널목, 일행 따라가기 중에는 곧게)
      if (a.tps && !g && !a.xg && !a._crossWalk && tx != null) { const dx = tx - a.x, dz = tz - a.z, L = hy(dx, dz); if (L > 3) { const o = .7 * sin(simT * .45 + (a.hs0 & 63)) / L; tx += dz * o; tz -= dx * o; } }
      const rem = d2(tx, tz, a.x, a.z);
      // [BLDG-B] crowd citizens are made without wt (mkA, isCrowd): `undefined < .05` is false, so they crossed without looking at the
      // pedestrian light; a missing wt counts as 0
      // [BLDG-B] and only on a steady walk light, now and .5 s on (pedGo steady): in its last seconds the walk light blinks, green and
      // off every .25 s (signalPhaseState blinkOn), and a look on a green flash could pass with the light off the next frame; sampling
      // (now, .25 and .5 s on) still missed the flash that ends steady again at 10.5 s on no-arrow lights (src/traffic/index.js
      // signalFlash, tests/ped-walk-steady.mjs)
      if (a._np?.meal?.waiting) stepMealWait(a, a._np.meal, isShopOpen);
      let leavingKerb = false;
      if (a.xg) a._crossWalk = true; else a._lrOn = a._red = 0;
      if (a.xg && !(a.wt >= .05) && !a.re?.hot) {
        const [mx, mz, dx, dz] = a.xg === 1 ? [(a.x + tx) / 2, (a.z + tz) / 2, tx - a.x, tz - a.z] : a.xg;
        if (walkSignal(mx,mz,dx,dz) && !(sirens.on && sirens.near(mx,mz)) && (!a._np?.via && !a._np?.meal || crossingClear(a, globalThis.__game?.traffic, pedGo, mx, mz, dx, dz))) {
          // 파란불로 바뀐 순간 모두 함께 떠나지 않는다: 반응 .4~1.8초, 화면을 보던 사람은 .8초 더 (보행자 출발 지연 관찰의 크기만 따른 추정)
          // 좌우 살피기는 파란불을 본 그 순간(기다리던 사람) 또는 바로 내려설 때 시작한다
          if (a._red) { a._red = 0; a.wt = .4 + ((((g && !g.ab ? g : a).hs0) >>> 3) % 15) * .1 + (a.ws === STY.screen && !g ? .8 : 0); } // 일행은 앞사람과 같은 때 함께 출발
          else leavingKerb = true;
          if (!a._lrOn) { a._lrOn = 1; a.lrT = crossLook(a.hs0, a.npc?.age, a.ws === STY.screen) ? simT : -1e9; }
        } else {
          // A vehicle can block the zebra for a whole 55 s cycle. Return
          // along the approach instead of waiting forever or stepping out.
          if (a._np?.via && simT - a._np.since > 57) finishCrossing(a, true);
          a.wt = .3; a._red = 1;
        }
      }
      const nc = a.talkT > 0 && a.w, spc = a.specT > 0, hl = a.hl && !ride, gr = a.grT > 0 && a.grW;
      // 맞장구: 듣는 쪽은 1.6~2.6초마다 고개를 끄덕인다 (한국어 대화는 맞장구가 잦다, Young과 Lee 2004; 간격은 추정)
      if (nc && !a.say && a.w !== st?.pos && !(a.nodAt > simT - 1.6 - (a.hs0 % 5) * .25) && !(a.lauAt > simT - 2.2)) {
        // 맞장구 열 번에 한두 번은 웃음 (외향적일수록 자주; 비율은 추정)
        a.bcN = (a.bcN || 0) + 1;
        if ((Math.imul(a.hs0 ^ a.bcN * 40503, 2654435761) >>> 0) % 100 < 10 + 8 * (a.b5?.[2] || 0)) {
          a.lauAt = simT;
          // 가까우면 웃음소리도 (laugh-sound.js, 말풍선과 같은 음절). 좌우는 카메라 오른쪽 축으로
          if (dp < LAUGH_R && camera) { const e = camera.matrixWorld.elements; laugh(dp, { kind: a.hs0 % 3, male: a.npc?.sex === T.ch.sx[0], seed: a.hs0 >>> 5, old: (a.npc?.age || 0) >= 60, pan: ((a.x - px) * e[0] + (a.z - pz) * e[2]) / max(dp, 1) }); }
        } else a.nodAt = simT;
      }
      if (a.chatNod) {
        if (nc && a.w === st?.pos) a.nodAt = simT;
        a.chatNod = false;
      }
      const reserved = a.meetUntil > h && a.wt > 0;
      if (a.plazaLook && (a.plazaLook.line !== a.gm || simT - a.plazaLook.at > 2.2 || dp > 6 ||
          !walking || open || ride || reserved || nc || spc || hl || gr || !canStop(a))) a.plazaLook = null;
      const arriving = reserved && walking && !ride && !st?.bike && !st?.inCar && st?.onGround !== false &&
        !globalThis.__game?.traffic?.riding && dp < 8 && dp > .55 && canPauseForChat(a) && seeGuest(a,playerPos,coll);
      // Look up briefly, with no booking or waypoint. The player can keep
      // walking, open the existing drawer, or leave the friend to carry on.
      const back = a.walkBack;
      let glance = false;
      if (back) {
        const leave = reserved || ux?.hasMeeting || !walking || dp > 5 || simT > back.end ||
          !canStop(a) || saved[a.npc.uuid]?.bond?.revision !== back.revision;
        glance = !leave && back.look > simT && canPass && dp > 1 && dp < 4.8 &&
          !(a.wt > 0) && canPauseForChat(a) && seeGuest(a,playerPos,coll);
        if (back.look && !glance) { a.meetTurn = undefined; back.look = 0; }
        if (leave) {
          if (a.gm === back.bubble) a.gm = 0;
          a.walkBack = undefined;
        }
      }
      if (!arriving && !glance && a.meetTurn) a.meetTurn.arc = 0;
      const tk = open && sel && sel.uuid === a.npc?.uuid && dp < 4.5 && sameLevel(a,playerPos) && clearForChat(a,playerPos,coll) &&
        (!cr ? canStop(a) : walking && !ride && !st?.bike && !st?.inCar && st?.onGround !== false &&
          !globalThis.__game?.traffic?.riding && canPauseForChat(a) && paved(a.x,a.z));
      let welcome, linger = false;
      // A second face-to-face rendezvous may end with a few steps together.
      // The friend waits only while the invitation can actually be seen.
      const date = a.afterMeet;
      if (date && !(tk && !date.until)) {
        const turn = saved[date.id]?.bond, promise = social.journal.recall(date.id)?.promise;
        // A quick reply can arrive before the meeting wave finishes.
        const waving = date.wave && !date.until && a.wv > 0;
        const ready = canPass && clearWalk && pl && !ux?.life?.sleeping && !ux?.hasMeeting && !reserved &&
          a.npc.uuid === date.id && ux?.life?.n?.uuid === date.body && date.start <= h && h < date.end &&
          turn?.friends && turn.revision === date.revision &&
          !(promise?.style === 'quiet' && promise.place === curGu) &&
          dp < 3.6 && dp > .55 && nV > 1 && canPauseForChat(a) && seeGuest(a,playerPos,coll) &&
          !coll.inTrafficLane?.(a.x,a.z,a.y) && !coll.inTrafficLane?.(px,pz,playerPos.y) &&
          (waving || a.wt > 0 && a.wt <= .5 && !date.until || canJoinWalk(a,playerPos,simT,paved));
        if (!ready || date.until && simT > date.until && !(a.strollUntil > simT || pair.actor === a)) {
          a.afterMeet = undefined;
          if (a.rainBit === MEET_STREET) {
            if (a.gm === a.bondUntil) a.gm = 0;
            a.strollUntil = 0; a.bondRead = false;
            if (stroll.actor === a) stroll.reset();
          }
        } else if (!waving && !(a.wt > 0)) {
          date.until ||= simT + 1;
          if (!date.offered && !(a.gm > simT)) {
            welcome = {line:'나란히 걸을까요? 제가 맞출게요.',event:{type:'bondGreeting',bond:turn,walk:true,date:true}};
            linger = true;
          } else if (date.offered && simT < date.until && !date.started) {
            if (a.bondRead && dp < 1.44 && pvS > .4 && rem > .34 &&
                (tx-a.x)*dxP + (tz-a.z)*dzP > .7*rem*moved) {
              date.room = offerRoom(a,playerPos,dxP,dzP,coll);
              date.leg = a.vi;
              date.fx = (tx-a.x)/rem;
              date.fz = (tz-a.z)/rem;
              date.started = !!date.room || dp < 1.22;
            }
            linger = !date.started;
          }
        }
      }
      // Do not greet someone who is still standing in the conversation.
      if (a.playerMeeting) leaveMeeting(a, playerPos);
      if (a.bondLeave && dp > 9) {
        a.gw = a.bondLeave = 0;
        a.rainHeard &= ~(OTHER_STREET | SHARED_STREET);
      }
      if (dp < 11 && a.npc && deeds.get(a.npc.uuid) && sameLevel(a, playerPos) && dread.step(a, dp, simT)) a.gw = simT + 90;
      // 아는 시민(호감 .1 이상이거나 대화한 적 있음)은 길에서 먼저 알아보고 잠깐 서서 손 흔들며 인사한다. 계속 함께 있는 동안에는 한 번만 가까워진다.
      // 단골 얼굴: 대화하지 않아도 20분 넘게 간격을 두고 세 번 마주친 시민은 얼굴을 익혀 먼저 아는 척한다 (seen, localStorage)
      if (!reserved && !a.afterMeet && walking && dp < 4.5 && !(a.chatGap > 0 || a.gw > simT) && !a.bondLeave && a.npc && canStop(a) && sameLevel(a,playerPos)) {
        const guest = a.npc.sim?.nsim, entries = guest ? visitSeen ??= Object.create(null) : seen;
        a.gw = simT + 90; const u = a.npc.uuid, cm = chatMap.get(u), sn = entries[u] ||= [0,0], now = Date.now(); let af = pAff.get(u) || 0, fr = 0;
        const dd = deeds.get(u), dl = dd && now - dd[2] < 2.6e9 &&
          (dd[0] === 'b' && dd[1] === 'sorry' ? apologyGreetings : ui.rc?.d?.[dd[0] === 'h' && !dd[1] ? 'j' : dd[0]]);
        const bond = guest ? ux?.visitBond(u) : saved[u]?.bond;
        const hello = bond && bondGreeting(bond,now,curGu,a);
        const encounter = playerMeeting(a, now);
        if (!hello?.quiet && !encounter.seen) {
          encounter.seen = true;
          if (now - sn[1] > 12e5) { sn[0]++; sn[1] = now; svSeen(entries); if (sn[0] === 3 && af <= .1) { pAff.set(u, af = .12); fr = 1; } }
        }
        if (hello?.quiet) {
          // Leave room to make amends. No friendly wave or free affinity.
          a.gw = simT + 3;
        } else if (dl && !(hello && dd[0] === 'j') && (!dd[3] || (a.hs0 + (simT | 0)) % 2 === 0)) {
          if (!dd[3]) { dd[3] = 1; deeds.set(u,dd); } a.gm = simT + 5; a.gl = fmtTpl(dl[a.hs0 % dl.length], [dd[1]]);
          if (dd[0] === 'x' || dd[0] === 'f' || dd[0] === 'w') { a.ang = simT + 5; pAff.set(u, max(0, af - .02)); }
          else if (dd[0] === 'b') { if (dd[1] === 'sorry') a.wv = 1.5; }
          else {
            a.wv = 2.2;
            const gain = greetingGain(encounter, .02);
            if (gain) pAff.set(u, min(1, max(af, .12) + gain));
          }
        } else {
        const history = social.journal.recall(u), tip = history?.tip;
        const pending = tip && !history.visits && !tip.noticed && tip.place === curGu && tip.until > now;
        // Let a conversation finish before the first wave. Reuse the existing proximity timer.
        const wave = promiseWelcome(history?.promise,curGu,now,a.activity);
        if (pending && (open || nc || hl)) a.gw = simT + 3;
        const silent = history?.promise?.style === 'quiet' && history.promise.place === curGu;
        const rainBit = !silent && walkGreeting(saved[u],now,shareRain,clearWalk,a,toX,toZ);
        if (isWalkOffer(rainBit) && !(a.rainHeard & rainBit) && (open || nc || hl)) a.gw = simT + 3;
        const rm = rep[curGu], rk = !silent && rm && Date.now() - rm.t < 2.6e8 && !(af > .1 || cm?.length) && a.hs0 % 10 < 2 && ui.rc?.g?.[rm.k];
        const witness = canWaveBack(history,curGu,now), route = a.outingRoute;
        const start = route && walkingPoint(route.first);
        const outing = !witness && !silent && start && canWelcome(history?.outing,now) &&
          (!route.first.arrival || !ride && !st?.seat && !st?.inCar && !st?.bike && !globalThis.__game?.traffic?.riding &&
            !a.st && !a.sit && !a._escort && !a.cmp && history.promise?.phase !== 'declined' && seeGuest(a,playerPos,coll)) &&
          outingWelcome(route,history.outing,d2(px,pz,toX(start.lon),toZ(start.lat)));
        const free = !open && !nc && !hl && !gr && !spc && !rw && !(a.gm > simT);
        // A routine hello can wait for another pass. Keep an unanswered
        // promise or a chosen greeting style, and spend only what was seen.
        const routine = wave && history.promise.phase === 'kept' && !history.promise.style;
        const offer = free && hello && !silent && (!wave || routine) && clearWalk && canPass && pl &&
          !ux?.life?.sleeping && a.npc.uuid !== ux?.life?.n.uuid && canJoinWalk(a,playerPos,simT,paved) && inviteOnFoot(hello);
        const backAt = !silent && !rainBit && clearWalk &&
          (a.activity === 'social_chat' || a.activity === 'park_leisure') &&
          history?.promise?.phase !== 'declined' && reunionWalk(saved[u],a,now,toX,toZ,ux?.life);
        if (wave) {
          a.gw = simT + .25;
          if (free) welcome = offer || (routine && hello && bond.walked ? hello : wave);
        } else if (pending && !open && !nc && !hl && social.journal.apply({type:'notice',id:u,place:curGu,at:now})) {
          a.wv = 2.2; a.gm = simT + 5; a.gl = streetIntroduction(tip);
        } else if (!silent && canThankForSeat(history?.seat,now) && !globalThis.__game?.traffic?.riding) {
          a.gw = simT + .25;
          if (!open && !nc && !hl && !gr && !spc && !rw && !(a.gm > simT))
            welcome = {line:history.seat.guided ? '그때 제가 내릴 곳 알려 드렸죠? 자리 고마웠어요.' :
              '아, 버스에서 자리 양보해 주신 분이죠?',event:{type:'thankSeat'}};
        } else if (witness || outing) {
          // Retry if the listener is busy or another bubble wins the screen.
          a.gw = simT + 3;
          if (!open && !nc && !hl && !gr && !spc && !rw && !(a.gm > simT)) {
            // A walker can leave the 4.5 m range before a three-second retry.
            if (outing) a.gw = simT + .25;
            welcome = witness ? {line:witnessLine(history.cheer),event:{type:'waveBack',place:curGu}} : outing;
          }
        } else if (!silent && a.rehearsal && !song && !history?.freeze?.tune && parkArtist(a.npc, history?.freeze, now)) {
          a.gw = simT + .25;
          if (canPass && !isR && weather?.mode !== 'snow' && !st?.seat && !nc && !hl && !gr && !spc && !(a.gm > simT))
            welcome = {line:songOffer, event:{type:'songOffer', win:history.freeze}};
        } else if (hello && !silent) {
          a.gw = simT + .25;
          if (free) {
            if (offer || !bond.saidHi) welcome = offer || hello;
            else a.gw = simT + 3;
          }
        } else if (!silent && !open && !nc && !hl && !gr && !spc && !rw && rainBit && !(a.rainHeard & rainBit)) {
          a.rainUntil = a.courtesyUntil = a.gm = simT + 3.2;
          if (isWalkOffer(rainBit)) a.gw = simT + 12;
          a.rainGreeting = a.gm;
          a.rainBit = rainBit;
          a.gl = rainBit === SHARED_STREET ? '이 길 기억나요? 옆자리 비워 뒀어요.' :
            rainBit === OTHER_STREET ? '여기서도 만나네요. 같이 걸을까요? 제가 맞출게요.' :
            rainBit === 4 ? '여기서 우산 같이 썼죠? 오늘도 나란히 걸어요.' : shareRain ? '오늘도 우산 같이 쓸까요?' : '같이 우산 쓰고 걷던 날 기억나요?';
        } else if (backAt) {
          if (!(saved[u].walkHello >= backAt[1])) {
            a.gw = simT + .25;
            if (free && canPass && dp > 1 && !(a.wt > 0) && !a.rehearsal && !ux?.life?.sleeping &&
                !ux?.hasMeeting && !D.body.classList.contains?.('ui-modal') &&
                canPauseForChat(a) && paved(a.x,a.z) && paved(px,pz) && seeGuest(a,playerPos,coll) &&
                !coll.inTrafficLane?.(a.x,a.z,a.y) && !coll.inTrafficLane?.(px,pz,playerPos.y))
              welcome = {line:'어, 우리 또 이 길에서 만났네요!',event:{type:'walkBack',place:backAt[5][2]}};
          }
        } else if (rk) { a.gm = simT + 4; a.gl = rk[a.hs0 % rk.length]; if (rm.k !== 'x') a.wv = 2; }
        else if (!silent && (af > .1 || cm?.length)) {
          const gain = greetingGain(encounter, .02);
          if (gain) {
            a.wv = 2.2; a.gm = simT + 5; a.gl = fr ? ui.rc?.f?.[a.hs0 % 2] : greetFor(a, af, cm, h, isR);
            pAff.set(u, min(1, af + gain)); saveMem(a.npc);
          }
        }
        }
      }
      // 개인 공간: 낯선 플레이어가 0.85 m 안에 멈춰 서 있으면 사람마다 다른 시간(외향, 우호면 오래, 신경증이면 빨리) 뒤에 반 걸음 비키고 쳐다본다.
      // 우호성이 낮거나 신경증이 높으면 얼굴을 찡그린다. 거리와 시간은 추정 (Hall 1966 개인 거리 0.45~1.2 m)
      if (walking && pvS < .3 && dp < .85 && !a.sit && !a.st && !a.kdT && !a.cmp && !(a.talkT > 0) && !a.hl && !(a.spT > simT - 4) && a.npc && !((pAff.get(a.npc.uuid) || 0) > .1) && !saved[a.npc.uuid]?.bond && !a.bondUntil && !a.afterMeet && !(a.gm > simT) && sameLevel(a, playerPos)) { // 아는 사람, 친구, 약속 상대는 가까이 서도 비키지 않는다
        const [, , E = 0, A = 0, N = 0] = a.b5 || [];
        if ((a.psT = (a.psT || 0) + dt) > cl(1.4 + .3 * E + .2 * A - .35 * N, .5, 2.6)) {
          const ax = (a.x - px) / max(dp, .05), az = (a.z - pz) / max(dp, .05), sd = a.hs0 & 1 ? 1 : -1, c = Math.cos(.7 * sd), s2 = Math.sin(.7 * sd);
          a.spX = ax * c - az * s2; a.spZ = ax * s2 + az * c; a.spT = simT + .65; a.bkT = simT; a.psT = 0;
          if (A < -.3 || N > .7) a.ang = simT + 1.8;
        }
      } else a.psT = 0;
      // 부딪힘: 걷는 플레이어가 빠르게 몸을 부딪치면 밀려 비틀하고 돌아보며 한마디 한다 (아는 사이면 웃어넘긴다)
      const dh = flyH || walking && pvS > 1.3 ? hy(a.x - px, a.z - pz) : Infinity;
      // 몸이 밀리고 넘어지는 힘은 interact/contact.js가 정한다(a.shv). 그 모듈이 없을 때만 여기서 한 걸음 비킨다
      const shv = a.shv?.fresh ? a.shv : null, down = !!shv?.fall; if (shv) shv.fresh = false;
      if (walking && (shv ? shv.hard > .1 : pvS > 1.3 && dh < .62 && !globalThis.__game?.contact) && !(a.bkT > simT - 4 && !down) && !(a._sbs > simT - .5) && !a.sit && (!a.kdT || down) && a.npc && sameLevel(a,playerPos)) {
        const k = shv || a.wt > 99 ? 0 : .3 / max(dh, .1); a.x += (a.x - px) * k; a.z += (a.z - pz) * k; a.bkT = simT; a.wt = max(a.wt || 0, 1.1); a.ph = 0;
        const stamp = deed(a.npc.uuid, 'b');
        const af = pAff.get(a.npc.uuid) || 0, B = ui.rc?.b; if (B) { a.gm = simT + 2.6; a.gl = B[af > .3 ? 2 : (a.mo || 0) < 0 || (a.b5?.[3] ?? (a.hs0 % 3 ? 1 : -1)) < -.5 ? 1 : 0][a.hs0 % 2]; }
        if (down) { a.gm = simT + 4; a.gl = FALLEN[af > .3 ? 2 : a.hs0 % 2]; }
        const after = af <= .3 ? max(0, af - (down ? .03 : .01)) : af;
        if (after !== af) pAff.set(a.npc.uuid,after);
        if (!open && !ride && !hl && a.npc.age >= 19 && a.npc.uuid && (canStop(a) || down))
          contact = {id:a.npc.uuid, hit:simT, stamp, before:af, after};
      }
      // 하늘을 나는 플레이어 (게임적 허용, 40m 아래로 낮게 날 때만 시민을 그린다): 45m 안 사람 몇몇은 멈춰 올려다보고, 일부는 휴대폰으로 찍는다
      if (flyH && dh < 45 && canStop(a) && !(a.fr > simT - 40) && !a.sit && !a.st && !(a.wt > 99) && a.hs0 % 10 < 4) { a.fr = simT; a.wt = max(a.wt || 0, 3 + a.hs0 % 3); a.ph = a.hs0 % 3 < 2; }
      // A low fast pass right beside them startles a walker (estimate): within 9 m level (skim) they step half a pace aside and look round.
      // The step and the turn of the head are those of the personal space rule. Not again within 8 s. A pass faster than 25 m/s also
      // makes people up to 60 m away glance (street-events.js 'pass'); a glance moves nobody, so the step below still happens
      if (skim && canStop(a) && !(a.spT > simT - 8) && !a.sit && !a.st && !a.kdT && !(a.wt > 99)) {
        const near = hy(a.x - px, a.z - pz);
        if (near < 9) { a.spX = (a.x - px) / max(near, .05); a.spZ = (a.z - pz) / max(near, .05); a.spT = simT + .65; a.bkT = simT; a.wt = max(a.wt || 0, 1.6); }
      }
      // 걷다 멈춰 문자 보내기 (추정): 화면 보며 걷던 사람은 평균 80초에 한 번꼴로 그 자리에 5~9초 서서 휴대폰을 두 손으로 본다. 일행, 건널목, 25초 안에 또는 하지 않는다
      // 쉬어 가기 (추정): 75세 이상은 혼자 걷다가 평균 2분에 한 번꼴로 6~12초 멈춰 숨을 고른다 (노인 보행은 짧게 걷고 쉬기를 되풀이한다는 방향만 따름)
      if (a.gaitMode === 1 && !g && canPauseAlone(a,pair.actor,simT)) {
        if (+a.npc?.age >= 75 && !(a.rsS > simT - 40) && Math.random() < dt / 120) {
          a.rsS = simT; a.wt = 6 + (a.hs0 % 7); a.ph = 0; a.restCue = 1;
        } else if (a.ws === STY.screen && !a.trl && !(a.txS > simT - 25) && Math.random() < dt * .0125) {
          a.txS = simT; a.wt = 5.5 + (a.hs0 % 4); a.ph = 1;
        }
      }
      if (notice.on) notice.step(a, dp);
      if (sirens.on) sirens.step(a, canStop(a) && !a.sit && !a.st && !a.cmp && !(a.wt > 99));
      if (hush != null && !a.cmp) memorialMinute.step(a, hush, canStop(a) && !a.sit && !a.st && !(a.wt > 99));
      if (a.wv > 0) a.wv -= dt;
      const ps = !rw && (glance || linger || a.plazaLook || nc || spc || tk || hl || gr || a.wt > 0 || a.wv > 0 || (g && (g.talkT > 0 || g.grT > 0 || g.wt > 0)));
      let mv = false, lx = 0, lz = 0, lk = 0, keepUp = .35;
      const startX = a.x, startZ = a.z;
      const kr = rw ? 0 : carReact(a, dt);
      if (kr === 1 && !(a.kdT > 0)) reacts.fallen(a);
      if (tk && a.re) reacts.finish(a);
      const re = kr || rw || a.ab || a.st?.loud ? null : reacts.step(a, dt, g, tx, tz);
      if (kr || ps || rw || g) { a._clear = 0; a._pace = a.spd; }
      if (kr) mv = kr === 2;
      else if (re) { mv = re.mv; lx = re.lx; lz = re.lz; lk = re.lk; a._pace = a.re?.v || 0; }
      else if (a.spT > simT && !a.sit) {
        // 낯선 플레이어가 너무 가까이 서 있으면 반 걸음 비켜 선다 (몸은 비키는 쪽, 고개는 플레이어)
        const nx = a.x + a.spX * .9 * dt, nz = a.z + a.spZ * .9 * dt;
        if (swOk(nx, nz, 1)) { a.x = nx; a.z = nz; mv = true; lx = a.spX; lz = a.spZ; lk = 8; } else a.spT = 0;
      }
      else if (nc && !a.sit && !a.st && a.w !== st?.pos && !a.w.sit && hy(a.w.x - a.x, a.w.z - a.z) > (a.gaitMode > 0 ? 1.22 : 1.35)) {
        // 이야기할 때는 서로 1.1~1.3 m까지 다가선다 (아는 사이 대화 거리, Hall 1966 개인 거리; 정확한 한국 값은 추정)
        const d = hy(a.w.x - a.x, a.w.z - a.z), ux = (a.w.x - a.x) / d, uz = (a.w.z - a.z) / d, stp = min(d - 1.2, a.spd * .8 * dt);
        if (stp > 0 && swOk(a.x + ux * stp, a.z + uz * stp, 1)) { a.x += ux * stp; a.z += uz * stp; mv = true; lx = ux; lz = uz; lk = 7; a.talkT = max(a.talkT, 1.2); }
      }
      else if (grp && !nc && !hl && !tk) {
        if (rem > .3) { const stp = min(rem - .25, max(.5, a.spd * .7) * dt); lx = (tx - a.x) / rem; lz = (tz - a.z) / rem; a.x += lx * stp; a.z += lz * stp; mv = true; lk = 6; }
        else { lx = g.x - a.x; lz = g.z - a.z; lk = 4; }
      }
      else if (a.st?.trail && a.wt > 0) mv = pl.stepBench(a,dt,nc || hl || tk,turnStride);
      else if (a.st && a.wt > 0 && !nc && !hl && !tk) {
        // Come to rest in front of a passer just as for a friend.
        // At high frame rates even 5 cm can be several steps.
        const s = a.st, r2 = d2(s.x, s.z, a.x, a.z);
        const meeting = s.peer && (!s.scene || s.scene === 'ask' || s.scene === 'way' || s.scene === 'child' || s.scene === 'elder' || s.scene === 'friend' || s.scene === 'quarrel' || s.scene === 'dropped' || s.scene === 'seeoff' || s.scene === 'photo' || s.scene === 'selfie' || s.scene === 'bye');
        const stride = (s.v || a.spd) * dt;
        // Check the last few centimetres of a queue step as well.
        // Snapping straight to the mark can cut into the next rider.
        const reach = meeting ? .0001 : s.kerb && !s.in ? .004 : s.scene || s.kerb ? min(.05, stride) : .15;
        if (r2 > reach) {
          let stp = min(r2, stride); lx = (s.x - a.x) / r2; lz = (s.z - a.z) / r2;
          // 줄 끝이나 대화 자리로 갈 때 서 있는 사람을 뚫고 지나가지 않게 옆으로 비켜 간다 (멈추지는 않는다; 마지막 0.9 m는 곧장)
          // Keep the approach on the pavement. A last-second sidestep
          // into the vehicle would miss the step and cross the next rider.
          const sv = !s.singleFile && !s.in && r2 > .9 && a._walk && flow.steer(a, lx, lz, a.spd, dt);
          const m = s.kerb, aimX = lx, aimZ = lz;
          if (sv && (sv.fx * lx + sv.fz * lz) > .3 && swOk(a.x + sv.fx * stp, a.z + sv.fz * stp, 1)) {
            if (!m || (a.z-m[6])*m[7] - (a.x-m[4])*m[8] > (s.behind ? 2.54 : 1.92) || sv.fz*m[7] >= sv.fx*m[8]) {
              lx = sv.fx; lz = sv.fz;
            }
          }
          if (s.obstacles && !s.in) {
            // Follow the tangent to the nearest waiting shoulder. Pick
            // the side with the original aim, before local steering.
            const clearance = s.singleFile ? .36 : .39;
            const limit = Math.min(1.15, r2 + .06);
            let best = Infinity, px, pz, dir;
            for (const q of s.obstacles) if (q._rd === 10 && !q.ab) {
              const vx = q.x-a.x, vz = q.z-a.z, gap = vx*lx + vz*lz;
              if (gap <= 0 || gap >= limit) continue;
              const side = vx*lz - vz*lx;
              const d = vx*vx + vz*vz;
              if (Math.abs(side) < clearance && d < best) {
                px = vx; pz = vz; best = d;
                // In a narrow strip, pass on the side the waiter is
                // clearing, even while they are still moving over.
                const target = s.singleFile && q.st || q;
                dir = (target.x-a.x)*aimZ < (target.z-a.z)*aimX ? -1 : 1;
              }
            }
            if (dir) {
              const r = Math.min(clearance*clearance, best);
              const run = Math.sqrt(best-r), radius = dir*Math.sqrt(r);
              const ux = (px*run - pz*radius)/best, uz = (pz*run + px*radius)/best;
              // If the walker started outside the strip, allow them to
              // approach it. Never cross the kerb into the bus.
              const lateral = uz*m[7] - ux*m[8];
              if ((a.z-m[6])*m[7] - (a.x-m[4])*m[8] + stp*lateral >= 1.91 &&
                  (swOk(a.x + ux*stp, a.z + uz*stp, 1) || s.singleFile && lateral <= 0 && !swOk(a.x, a.z, 1))) { lx = ux; lz = uz; }
            }
          }
          if (m && !s.in && s.boarders?.length > 1) {
            // Several people can set off at once, including from either
            // end of the line. Leave room even before they reach a slot.
            const space = .54;
            for (const p of s.boarders) {
              if (!p || p === a || p.ab) continue;
              const vx = p.x-a.x, vz = p.z-a.z, gap = vx*lx + vz*lz;
              if (gap <= 0 || gap >= space + stp) continue;
              const side = vx*lz - vz*lx;
              if (Math.abs(side) >= space) continue;
              const reach = Math.max(0, gap - Math.sqrt(space*space - side*side));
              if (stp <= reach) continue;
              // Slide the rest of this step past the shoulder, or
              // stop short if that takes us outside the pavement.
              const push = (stp - reach) * gap / ((vx*vx + vz*vz)*stp);
              const ux = lx - push*vx, uz = lz - push*vz;
              const x = a.x + ux*stp, z = a.z + uz*stp;
              if ((z-m[6])*m[7] - (x-m[4])*m[8] >= 1.88 && swOk(x, z, 1)) {
                lx = ux; lz = uz;
              } else stp = reach;
            }
          }
          // street-scenes.js: they turn before they set off, and keep their heading beside somebody they walk with (s.go)
          if (s.go && r2 < .8) {
            a.x += lx * stp; a.z += lz * stp; lx = sin(s.yaw); lz = cos(s.yaw);
            if (meeting) turnStride(a, lx, lz, dt); else lk = 6;
          }
          else {
            if (meeting && !s.follow) stp = meetStride(a, lx, lz, r2, s.v || a.spd, dt);
            else if (s.scene) stp *= turnStride(a, lx, lz, dt);
            else lk = 6;
            a.x += lx * stp; a.z += lz * stp;
          }
          mv = !m || stp > 0 && lx*lx + lz*lz > .0001;
          a.wt += dt;
        }
        else {
          a.x = s.x; a.z = s.z; mv = !!s.go; if (!s.peer) a.y = s.y; a.sit = !s.s; if (s.h) a.ab = 1;
          lx = sin(s.yaw); lz = cos(s.yaw);
          if (meeting) turnStride(a, lx, lz, dt); else lk = 4;
        }
      }
      // Company sets off once .35 m behind its place and then walks on while the other walks. One limit for both was a start and a stop every few frames.
      else if (!ps && (rw ? rem > 2.1 : g ? rem > (keepUp = a.gaitMode > 0 && g.gaitMode > 0 ? .05 : .35) : nV > 1)) {
        // The first leg off the bus leads straight through the opening.
        // The second starts with a turn onto the pavement. A new route
        // home can replace either leg without inheriting these limits.
        const alight = a._rd === 2 && a.pts === a._rb?.exitPath;
        const onStep = alight && a.vi === 1;
        // A narrow bollard gap needs a more precise launch point.
        // A point beside a post or a planter cannot be reached exactly. Close by and no nearer for a second counts as there, or they circle it for ever.
        if (rem > .34 && rem < 1.6 && !rw && !g && !a._np && !a._arc && !a.xg && !a._crossWalk) {
          if (a._nv !== a.vi || a._np0 !== a.pts || rem < a._nr - .05) { a._nv = a.vi; a._np0 = a.pts; a._nr = rem; a._nt = 0; } else a._nt += dt;
          // Whoever stepped round somebody and is level with the point already has it behind them: no walking back for it.
          const j = (a.vi - a.d) * 2, P = a.pts;
          if (j >= 0 && j < P.length && (tx - a.x) * (P[a.vi * 2] - P[j]) + (tz - a.z) * (P[a.vi * 2 + 1] - P[j + 1]) < 0) a._nt = 2;
        } else a._nt = 0;
        if (!(a._nt > 1) && (rem > .34 || g && rem > keepUp || onStep && rem > 0.004 || rem > .08 && (a._arc || a._np?.meal || a._np?.back || !a.vi && a._np?.via?.[6]?.site))) {
          lx = (tx - a.x) / rem; lz = (tz - a.z) / rem;
          let speed = rw ? min(5.4, max(a.spd, rem * .85)) : g ? max(a.spd, min(max(g.spd * 1.15, isKid(a.npc) && rem > 2.5 ? (a.kdash > simT ? 2.8 : 2) : 0), rem * 1.1)) :
            a._np?.speed || streetPace(a, dt, wxm === 'snow' || isR || icy || snowL, walking && dp < 2.6, lx, lz);
          if (!g && a._kidT > simT - .5) { const lg = a._kidLag; speed = min(speed, (a._kidSpd || speed) * 1.05) * (lg > 1.2 ? max(.4, 1 - (lg - 1.2) * .25) : 1); if (lg > 6 && !a.xg) a.wt = max(a.wt || 0, .5); }
          // Beside their company they fall in with its pace. Catching up at full speed they would stop and start again every other frame.
          if (g && !rw && rem < 1.2 && !(a.kdash > simT)) speed = min(speed, g.gaitMode > 0 ? max(.1, (g.gaitSpeed || 0) + (rem - .42) * 2.5) : .35 + rem);
          const sideBySide = clearWalk && canPass && dp < 3.6 && (a.rainBit === FRIEND_STREET || a.rainBit === MEET_STREET && a.afterMeet) &&
            (a.gm === a.bondUntil && a.gm > simT || a.strollUntil > simT || pair.actor === a) &&
            (a.bondRead || a.bondUntil > simT) && saved[a.npc.uuid]?.bond?.revision === a.bondRevision;
          a._pairNow = sideBySide; if (sideBySide) a._sbs = simT; // 나란히 걷는 친구와 어깨가 스치는 것은 부딪힘이 아니다
          if (sideBySide)
            speed = pair.match(a,speed,playerPos,dxP,dzP,lx,lz,simT,dt);
          else if (canPass && pair.actor === a)
            speed = pair.pace(a, speed, (dxP * lx + dzP * lz) / dt);
          // 건너는 중에 보행등이 깜빡이기 시작하면 걸음을 재촉한다 (1.3배, 초속 2.3 m까지, 추정). 일행은 앞사람을 따라 빨라진다
          if (a._crossWalk && !rw && !g && !a._np?.via?.[6]?.site) {
            if (!(a.hurN > simT)) { a.hurN = simT + .4; a.hur = rem > 2 && (pedGo && !walkSignal(a.x, a.z, lx, lz) || sirens.on && sirens.near(a.x, a.z)); }
            if (a.hur) speed = max(speed, min(2.3, speed * 1.3));
            if (a.rushT > simT) speed = max(speed, 2.8);
          }
          // Whoever has to turn back while walking stands for a moment first (1 to 2 s, estimated), whatever the reason.
          // Reaching a point of the way costs one frame without a step, so the last .4 s count.
          if (a.gaitSpeed > .4) a._wkT = simT;
          if (!rw && !g && !a._np && !a.xg && !a._crossWalk && !sideBySide && !a.ch?.sky && simT - a._wkT < .4 && rem > .6 &&
            !(simT - a._tbT < 5) && lx * sin(a.yaw) + lz * cos(a.yaw) < -.5) { a._tbT = simT; a.wt = max(a.wt || 0, 1 + (a.hs0 >>> 4) % 10 * .1); speed = 0; }
          if (a.ch?.bridge) speed *= bridgeM.stairPace(a);
          const clearing = onStep || alight && a.vi === 2 && d2(a.x, a.z, a.pts[2], a.pts[3]) < 2.04;
          const steer = !rw && !g && !clearing && flow.steer(a, lx, lz, speed, dt, sideBySide ? pair.shoulder : 0, playerPos, dxP, dzP);
          if (steer) {
            // A turn past the queue must not carry the walker back
            // through the bus. Keep braking when the path is blocked.
            const exit = alight && a._rb.exit;
            if (!exit || (a.z-exit.z)*exit.tx - (a.x-exit.x)*exit.tz > max(1.14, exit.depth - 0.22) ||
                steer.fz*exit.tx >= steer.fx*exit.tz) {
              lx = steer.fx; lz = steer.fz;
            }
            if (!alight && steer.yielding && !a.ch?.sky && !a._np && a.vi - a.d >= 0 && a.vi - a.d < nV) {
              a.vi -= a.d; a.d = -a.d; a._tv = -1; steer.blocked = 0;
            }
          }
          const pace = canPass && dp < 4.5 && steer && steer.scale > .94 && !welcome
            ? courtesy.scale(a, lx, lz, speed, playerPos, dxP / dt, dzP / dt, simT, dt) : 1;
          let stp = min(rem, speed * dt * (steer ? steer.scale : 1) * pace);
          // Keep the crossing and escort pace. Ordinary walkers can pivot first.
          if (stp > 0) {
            if (rw || g || a._crossWalk) lk = 6;
            else stp *= turnStride(a, lx, lz, dt);
          }
          // After the turn, a faster walker can catch the person who
          // just stepped down. Leave space until they part or the lead
          // walker switches to their onward route.
          const lead = alight && a.vi === 2 && a._rb.ahead;
          if (lead && !lead.ab && lead._rd === 2 && lead._rb && lead._rb.exit === a._rb.exit && lead.pts === lead._rb.exitPath) {
            const vx = lead.x - a.x, vz = lead.z - a.z;
            const dx = (tx - a.x) / rem, dz = (tz - a.z) / rem;
            const gap = vx*dx + vz*dz;
            if (gap > 0 && gap < 1.8 && abs(vx*dz - vz*dx) < .85) stp = min(stp, max(0, gap - .67));
          }
          // A sidestep can change the controlling light or its axis at a
          // skew junction. Avoid that side above, then verify the actual
          // first step. A blocked walker must keep checking the signal.
          if (leavingKerb && stp > 0) {
            const x=a.x+lx*stp, z=a.z+lz*stp;
            // A routed trip uses a fixed gate over the whole crossing.
            if (a.xg !== 1 || walkSignal((x+tx)*.5,(z+tz)*.5,tx-x,tz-z)) a.xg=0;
            else { stp=0; a.wt=.3; }
          }
          if (stp < .06 * dt) stp = 0; // no walking on the spot behind somebody
          a.x += lx * stp; a.z += lz * stp;
          mv = stp > 0;
          // Boxed in: short of a third of their own pace for .7 s. Nobody shuffles on the spot, they stand a moment and then try again.
          if (speed > 0 && !rw && !g && !a._np && !a.xg && !a._crossWalk && !sideBySide && stp < speed * dt * .33) {
            if ((a._slw = (a._slw || 0) + dt) > .7) { a._slw = 0; a.wt = max(a.wt || 0, .8 + ((a.hs0 >>> 5) + (simT | 0)) % 10 * .1); }
          } else if (a._slw > 0) a._slw -= 2 * dt;
          if (mv && !rw && !g && !leavingKerb && !a.xg && !a._crossWalk && !a._np && !sideBySide && pair.actor !== a) kerbStrip(a, nV, dt);
        } else if (a._arc) {
          // The original waypoint still lies ahead of the detour.
          // 가로 시설물 뒤에 또 장애물이 있으면 다음 걸음부터 다시 검사한다.
          if (a._arc === 2 || a._arc === 3) a._tv = -1;
          else { a._tx = a.pts[2*a.vi]; a._tz = a.pts[2*a.vi+1]; }
          a._arc = false;
        } else if (!rw && !g) {
          if (leavingKerb) a.xg=0;
          advanceWay(a, cr); if (!a.ch?.sky) idle(a, pair.actor); mv = !(a.wt > 0 || a.st);
        }
      } else if (nc) { lx = a.w.x - a.x; lz = a.w.z - a.z; lk = 7; }
      else if (spc) { lx = a.specX - a.x; lz = a.specZ - a.z; lk = 8; }
      else if (gr) { lx = a.grW.x - a.x; lz = a.grW.z - a.z; lk = 4.5; }
      else if (linger) { lx = a.bondRead ? tx - a.x : px - a.x; lz = a.bondRead ? tz - a.z : pz - a.z; lk = 4; }
      else if (arriving || glance) faceGuest(a,playerPos,simT,dt,isR || wxm === 'snow',tk || glance);
      else if (hl || tk || a.plazaLook) { lx = px - a.x; lz = pz - a.z; lk = a.plazaLook ? 3 : 5; }
      else if (a.restYaw != null && a.wt > 0 && !a.xg) { lx = sin(a.restYaw); lz = cos(a.restYaw); lk = 3; }
      else if (g && a.kdash > simT && !mv) { lx = g.x - a.x; lz = g.z - a.z; lk = 4; } // 앞질러 와서는 돌아서 보호자를 본다
      // out of the player's way with a sidestep, one shoulder turned when the player runs (notice-player.js)
      if ((a.ntX || a.ntZ) && notice.on && !kr && !a.sit && !a.st) {
        const x = a.x + a.ntX * dt, z = a.z + a.ntZ * dt;
        if (swOk(x, z, 2)) {
          a.x = x; a.z = z;
          if (!mv && a.ntX * a.ntX + a.ntZ * a.ntZ > .02) mv = true;
          if (a.ntB > simT && dp < 3.5) { const n = hy(lx, lz) || 1; lx = lx / n + .7 * (px - a.x) / max(dp, .3); lz = lz / n + .7 * (pz - a.z) / max(dp, .3); lk = max(lk, 6); }
        } else a.ntX = a.ntZ = 0;
      }
      if (!(a.wt > 0)) { a.restYaw = null; a.ph = 0; a.smk = 0; }
      const busy = mv || kr || re || a.plazaLook || a.st?.peer || nc || tk || gr || hl || spc || arriving || glance || linger || a.wv > 0;
      if (a.st?.sharedMeal) {
        a.snack = a.st.sharedMeal.bite(!busy && !isR && wxm !== 'snow' && !(a.gm > simT));
      } else if (a.snackAt != null) {
        if (isR || wxm === 'snow') {
          // 받기 전에는 대기만 멈춘다. 우산을 펴느라 내려놓은 꼬치는 다시 꺼내지 않는다.
          a.snackAt = simT - dt < a.snackAt ? a.snackAt + dt : null;
          a.snack = 0;
        } else a.snack = !busy && !a.stallDone && !(a.gm > simT) &&
          simT >= a.snackAt && simT < a.snackAt + 14 ? max(.001,simT-a.snackAt) : 0;
      }
      if (busy && a.circle?.peer) {
        a.circle.peer = null; a.circle.speaking = a.circle.wave = false; a.circle.nod = 0; a.murmur = '';
      }
      a.gesture = a.circle?.peer || a.circle?.wait && !busy ? 'none' : idleCue(a, dt, busy || a.snack, isR || wxm === 'snow', h, weather?.liveData?.tempC);
      if (a.ntT > simT && !mv && !a.sit) a.gesture = a.ntG;
      const idleMode = a.wt > 0 && a.sit ? -2 : a.wv > 0 || a.circle?.wave ? -3 : a.gesture === 'phone' ? -1 : 0;
      const phase = stepGait(a, mv ? hy(a.x - startX, a.z - startZ) : 0, dt, mv, idleMode);
      if (a.st?.rest && a.st.trail && !kr) pl.slideBench(a);
      // 막혀서 제자리에서 허우적대면(5초에 1.2m도 못 감) 오던 길로 걸어 돌아간다. 신호 대기와 A* 이동 중에는 길을 건너뛰지 않는다.
      if ((mv || !ps && !kr && a._walk?.scale < .08) && !a.st && !g && !rw && (a._sk = (a._sk || 0) + dt) > 5) {
        a._su = d2(a.x, a.z, a._sx, a._sz) < 1.2 ? (a._su || 0) + a._sk : 0;
        a._sx = a.x; a._sz = a.z; a._sk = 0;
        if (a._su > 8 && a._np && !a.xg && !a._crossWalk && !kr) retracePark(a,rem);
      }
      // Shuffling in the queue is not a reason to skip across on green.
      if (a.xg || a._crossWalk || a.ch?.sky) a._sk = a._su = 0;
      else if (a._su > 8 && !a._np && !a.st && !g && !rw && !ps && !kr && a.pts === a.ch?.p) {
        const prev = a.vi - a.d;
        if (prev >= 0 && prev < nV) { a.vi = prev; a.d = -a.d; a._tv = -1; }
        a._su = 0;
      }
      // A conversation at a bench turns the upper body, not the seat anchor.
      const onBench = a.sit && a.st?.seatHeight > 0;
      if (onBench) {
        const angle = a.st.yaw - a.yaw;
        a.yaw += atan2(sin(angle), cos(angle)) * min(1, dt * 12);
      } else if (lk) turn(a, lx, lz, min(1, dt * lk));

      let gy = a.y;
      // A stop between 30 cm samples can land on the other side of a curb.
      // Sample the final footprint once, then finish easing without probing.
      const settle = !mv && (!a.st || a.st.peer && !a.st.scene) && !a.sit && !rw && a._syT != null &&
        (a._syX !== a.x || a._syZ !== a.z || a._syT !== gy);
      if (!kr && (mv || gy == null || settle)) {
        const gdx = a.x - (a._syX ?? 1e9), gdz = a.z - (a._syZ ?? 1e9);
        const trip = a._np;
        let ty = a._syT;
        if (gy == null || ty == null || a._bank || gdx * gdx + gdz * gdz > (mv ? .09 : 0)) {
          // Only a moving foot on a solid bank follows its plane each frame.
          // A 30 cm sample and the curb speed cap can put it inside a steep hill.
          soleHit.bankY = -Infinity;
          ty = a._syT = groundAt(a, gy);
          if (ty === soleHit.bankY || a._bank) a._bank = ty === soleHit.bankY;
          a._syX = a.x; a._syZ = a.z;
          // On an ungated park trip a walker can descend 28 cm in one
          // floor sample. Estimate the short tangent only on bare ground.
          // Keep the collider cadence and never project a different deck.
          if (trip?.ch?.c === 7 && trip.gates?.length === 0) {
            const rise = abs(ty-heightAt(a.x,a.z)) < .015 ? heightAt(a.x+lx*.3,a.z+lz*.3)-ty : 0;
            const slope = abs(rise) < .35 ? rise/.3 : 0;
            trip.sx = lx*slope;
            trip.sz = lz*slope;
          }
        } else if (trip?.sx != null) ty += trip.sx*gdx + trip.sz*gdz;
        // Finish a stopped footstep on a 35 cm plaza edge in about a third
        // of a second (estimated). Keep the walking cadence and speed cap.
        gy = a.y = a._bank ? ty : easeY(gy, ty, dt, settle ? .65 : .5);
      }
      stepped++; kind.n++;
      if (a.buskLift) gy += a.buskLift;
      if (a.ntJ > simT - 2) gy += notice.lift(a);
      a._gy = gy; a._idx = steps;
      // 고개 돌리기: 걸어서 6.5m 안으로 지나가는 플레이어를 앞쪽에서 1.6초쯤 힐끗 보고 고개를 되돌린다(말 거는 상대면 계속 본다).
      // 사람마다 보는 성향이 다르고(아이는 더 자주), 걷다가 가끔 옆 가게 쪽도 본다
      const greeting = a.stall && a._cid === a.stall && a.nodAt > simT - .82;
      // Meet the visitor's eyes, glance toward the forecourt and look back.
      const point = a.plazaLook && simT - a.plazaLook.at > .75 && simT - a.plazaLook.at < 1.7 && a.plazaLook;
      const partner = tk || arriving || glance || greeting || (onBench && hl) ? playerPos : nc || gr || a.st?.peer || point || a.circle?.peer;
      turnHead(a, partner, onBench, hl || nc, mv, dp, g);
      writeAppearance(a, kind, phase, mv, gr, nc, hl, tk, g);
      if (a.st && !(a.wt > 0)) { pl?.free(a.st.k); a.st = a.sit = 0; }
      if (dp < bestD && (!walking || sameLevel(a,playerPos))) { bestD = dp; bestA = a; }
      if (reserved && walking && !ride && dp < 6 && ux?.atMeeting(a.npc)) visitor = a;
      if (welcome && !canStop(a)) welcome = null;
      if (!cr || welcome || a.gm > simT || (a.npc?.npc_id && nc)) {
        if (!cr && (hl || nc) && dp < talkD && sameLevel(a,playerPos)) { talkD = dp; talkA = a; }
        const amb = !quietMode && ((simT + (a.hs0 & 7)) % 9) < 3.6 ? (isR && dp < 11 ? RD.rainSay[a.hs0 & 1] : !isR && isKid(a.npc) && dp < 9 ? RD.kidSay[a.hs0 & 1] : curDia && !isR && dp < 8 ? curDia.lines[(a.hs0 >>> 3) % curDia.lines.length][0] : '') : '';
        // 군중 시민은 인사할 때(a.gm)만 말풍선, 혼잣말(amb)은 없음
        const bt = !open && camera && (welcome ? welcome.line : hl && dp < 15 ? a.hs2 : a.gm > simT && dp < 12 ? a.gl : walking && nc && !a.say && a.lauW > .05 && dp < 10 ? LAUGH[a.hs0 % 3] : walking && (nc || spc) && (bubU === a.npc.uuid || bubCd <= 0) ? a.say : cr ? '' : amb);
        // A distant taxi hail must not replace the reply from right beside us.
        const reply = bt && !welcome && !hl && a.courtesyUntil > simT && a.gm === a.courtesyUntil && dp < 5;
        // A silent wave only needs to be in view. It never competes for the bubble.
        const handOnly = welcome?.event?.type === 'promise' && !welcome.line && camera;
        if ((handOnly || bt && (reply || !passReply && dp < (hl ? 15 : bubD))) && (tmpV.set(a.x, gy + a.hM + .32, a.z).project(camera), abs(tmpV.z) < 1 && abs(tmpV.x) < .92 && abs(tmpV.y) < .92)) {
          if (handOnly) {
            if (social.journal.apply({...welcome.event,id:a.npc.uuid,at:Date.now()})) {
              a.wv = 2.2; a.gw = simT + 90;
            }
          } else {
            passReply = reply; visibleEvent = welcome?.event; a._bt = bt; bubA = a; bubD = hl ? dp * .7 : dp; bx = (tmpV.x * .5 + .5) * innerWidth | 0; by = (-tmpV.y * .5 + .5) * innerHeight | 0;
          }
        }
      }
    }

    // Style changes and occasional gestures take different paths from
    // movement. Keep their type feedback out of the per-person motion loop.
    function refreshWalkStyle(a) {
      const n = a.npc;
      a.wsT = simT + .8 + (a.hs0 & 7) * .05;
      // 유모차 미는 사람 (walk-style.js pushesStroller, 추정). 가게 일 하는 사람과 앉은 사람은 빼고, 정해지면 그 사람은 계속 민다
      a.xl = a.sit && !a.stall && a.st?.tableYaw == null ? seatCross(a.hs0, n?.age ?? 30, n?.sex !== T.ch.sx[0], simT) : 0; // 벤치에서 다리 꼬기 (추정)
      a.sph = a.sit && !a.stall && seatPhoneOn(a.hs0, n?.age ?? 30, simT); // 벤치에 앉으면 꽤 많은 시간 휴대폰을 본다 (추정, 두 손으로 든다)
      a.rl = !!a.ch?.bridge && a.pts === a.ch.p && bridgeM.takesRail(a); // a hand on the rail (people/habits.js)
      a.strl = !a.stall && !a.ch?.bridge && (a.sit ? !!a.strl : a.arch !== 'kr-senior-m' && pushesStroller(a.hs0, n?.age ?? 0, h, isR, a.activity, curSido)); // 앉아 쉬는 동안에도 유모차는 옆에 세워 둔다
      a.wet = isR && !(a.soloCanopy || a.sharedCanopy || a.passGrip || a.liftGrip) && !a.sit; // 우산 없이 비를 맞는 중 (손으로 머리를 가린다)
      // 낮은 해 눈부심 (추정): 맑은 날 해가 3~18도 높이에 있고 그쪽으로 35도 안을 보고 걸으면 25%가 몇 초씩 손 차양을 한다 (사람마다 해시, 15초 주기 가운데 6초)
      a.vis = !!sunLow && !a.wet && !a.sit && a.gaitMode === 1 && !a.carry && !a.strl && !a.trl && !a.sbg && !a.hih && !isKid(a.npc) && (Math.imul(a.hs0 ^ 0x3c6ef372, 0x85ebca6b) >>> 0) % 100 < 25 &&
        sin(a.yaw) * sunLow[0] + cos(a.yaw) * sunLow[1] > .82 && ((simT + (a.hs0 & 15)) % 15) < 6;
      const marketNearby = !a.stall && !a.strl && inTradMk(a);
      a.trl = !a.stall && !a.ch?.bridge && !a.strl && (a.sit ? !!a.trl : pullsTrolley(a.hs0, n?.age ?? 0, n?.sex !== T.ch.sx[0], h, isR, a.activity, marketNearby)); // 장바구니 끌개 (walk-style.js, 추정)
      if (a.buy && a.buy.who !== n) a.buy = undefined; // 가게에서 사 들고 나온 것 (purchase.js): 그 사람이 들고 다닌다
      a.sbg = !a.stall && !a.strl && !a.trl && !a.st?.loud ? a.buy?.code || shopBag(a.hs0, a.activity, marketNearby, h, isR) || (a.nocup === n ? 0 : takeoutCup(a.hs0, a.activity, h, isR, n?.age, SLEEVE.value >= 1)) : 0; // 장 본 봉지, 테이크아웃 컵 (walk-style.js, 추정)
      // 한잔한 사람 (추정): 금토 밤 번화가에서 먼 군중과 같은 몫(ambE.tipsy, 22시 넘어 늘어 새벽 1시 무렵 가장 많음). 20~65세, 사람마다 고정
      a.tps = !!a.drunk || !a.stall && !a.sit && !a.strl && (n?.age ?? 30) >= 20 && (n?.age ?? 30) <= 65 && (Math.imul(a.hs0, 0x27d4eb2d) >>> 0) % 1000 < (ambE.tipsy || 0) * 1000;
      a.wsN = a.sit || a.re?.hot ? 0 : pickStyle({ seed: a.hs0, age: n?.age, male: n?.sex === T.ch.sx[0], b5: a.b5, mood: a.md, activity: a.activity, carry: !!a.carry || a.strl || a.trl || !!a.sbg || a.hih || a.hihT > simT - .5, cane: a.arch === 'kr-senior-m' && !!a.carry || a.strl || a.trl || a.hih || a.hihT > simT - .5, rush: a._rush || a._brisk },
        { conversation: a._wt?.focus && a.ws !== STY.call, tempC: weather?.liveData?.tempC, hour: h, rain: isR, t: simT, umbrella: !!(a.soloCanopy || a.sharedCanopy || a.passGrip || a.liftGrip), wait: !!(a.xg && a.wt > 0) });
    }

    function writeAppearance(a, kind, phase, mv, gr, nc, hl, tk, g) {
      // 자세 q: 게임용 추정. 60세부터 허리가 굽고, 오늘 부정 정서가 긍정보다 크거나 스트레스가 있으면 어깨와 고개가 처지고 걸음이 느려진다.
      // 기분 좋은 젊은 사람은 가슴을 펴고 조금 빨리 걷는다. 마음 모형이 늦게 오면 그때 한 번 다시 계산한다
      if (a.pq == null || (PY && !a.pqP)) {
        const n = a.npc, age = +n?.age || 35; let sq = cl((age - 60) / 30, 0, 1) * .8, up = 0;
        if (PY && n && age >= 13) { try { const { p, t } = PY.state(n), v = t.pa - t.na; sq += cl(-v / 10, 0, .4) + (p.stress ? .1 : 0); if (age < 60) up = cl((v - 2.5) / 4, 0, 1); a.mo = [-.5, 0, .2, .45][t.mood] ?? 0; a.b5 = p.b5; a.sr = p.stress && t.na >= t.pa ? p.src : ''; a.md = t.mood; } catch {} a.pqP = 1; }
        if (n && age < 13) a.mo = .35;
        if (!n || age < 13) sq = up = 0;
        a.sq = cl(sq, 0, 1); a.up = up; a.spd0 ??= a.spd;
        // 성격별 걸음 (추정): 성실성, 외향성, 개방성이 높을수록 빠르고 신경증이 높을수록 느리다 (보행 속도와 성격 연구의 방향만 따름, 크기는 게임 추정 +-10%)
        if (a.b5 && !a.gP) { const [O, C, E, , N] = a.b5; a.spd0 *= cl(1 + .03 * C + .03 * E + .02 * O - .03 * N, .9, 1.1); a.gP = 1; }
      }
      // 날씨와 시간: 비에는 움츠리고 서두르고, 눈길에는 움츠리고 조심조심, 바람에는 어깨를 웅크린다. 한밤중에는 지쳐서 처지고 느려진다
      const sq = max(cl(a.sq + wxS, 0, 1), a.re?.pose === 'duck' || a.re?.pose === 'squat' ? 1 : a.re?.pose === 'puff' ? .8 : 0), up = a.up * (wxS ? .3 : 1);
      const crowdPose = stepPosture(a, simT, sq, up);
      // 걸음걸이 개성(walk-style.js): 나이, 성별, 성격, 기분, 활동, 기온, 휴대폰 사용으로 1초마다 고른다. 우산과 손잡이를 잡으면 팔은 그쪽이 맡는다
      if (!(a.wsT > simT)) {
        refreshWalkStyle(a);
        // Don't start a walking phone pose in either rig at the counter.
        if (a.stall && (a.wsN === STY.call || a.wsN === STY.screen)) a.wsN = 0;
      }
      // 바꿀 스타일은 팔다리가 몸 옆을 지날 때(switchOk) 적용해 팔 폭과 보폭이 튀지 않게 한다. 서 있거나 앉았거나 뛰면 바로
      if (a.rl && (a.wsN === STY.call || a.wsN === STY.screen || a.wsN === STY.pocket || a.wsN === STY.behind)) a.wsN = 0; // the hand is for the rail
      if (a.wsN !== undefined && a.wsN !== a.ws && (a.sit || a.ws === undefined || switchOk(phase, a.gaitMode === 1))) { if (a.ws !== undefined) { a.wsP = a.ws; a.wsB = 1; } a.ws = a.wsN; a.wsPh = a.ws === STY.call || a.ws === STY.screen; }
      // 직전 스타일과 0.4초 동안 섞는다
      if (a.wsB > 0) a.wsB = Math.max(0, a.wsB - dt * 2.5);
      // 보폭과 속도(STYLES 6, 7열): 다리 동작 폭이 줄면 같은 거리에 발걸음이 잦아지고(gait.js), 휴대폰을 보면 조금 느려진다. 바뀔 때는 1초쯤에 걸쳐 따라간다
      a.wsK = strideOf(a.ws) * (wxm === 'snow' || icy || snowL ? wxW : 1); /* 눈길, 빙판: 같은 발걸음 빠르기로 보폭이 짧아짐(느려진 속도 wxW만큼, 추정) */ a.wsV = (a.wsV ?? 1) + (paceOf(a.ws) - (a.wsV ?? 1)) * Math.min(1, dt * 1.2);
      a.spd = a.spd0 * (1 + .06 * up - .1 * a.sq) * wxV * a.wsV * (a.strl ? .9 : a.trl ? .93 : 1) * (a.tps ? .8 : 1) * (a._cnT > simT - .5 && !(a._kidT > simT - .5) ? grpPace(a._cn) : 1) * (a.ntVt > simT ? a.ntV : 1); // 유모차를 밀면 10%, 끌개를 끌면 7%, 한잔하면 20% 느리게 (추정)
      writeHands(a, phase, mv, g);
      // 표정: 오늘 기분으로 입꼬리. 말 거는 상대나 인사할 때는 더 웃는다
      const ms = a.ang > simT ? -.9 : a.lauW > .05 ? .95 : cl((a.mo || 0) * (isR || wxS > .2 ? .4 : 1) + (hl || nc || tk || gr || a.nodWeight || a.wv > 0 ? .5 : a.chat ? .3 : 0), -.99, .99);
      // 자세와 표정을 한 수씩에 담는다 (visualPose)
      a.stance = a.gaitMode + (a.sit ? 0 : .38 * styPose(crowdPose, a.ws, a.wsP, a.wsB)); a.mien = kind.i + (ms >= 0 ? .19 * ms : .19 - .19 * ms);
    }

    // Where hands meet and what hangs from them: people/habits.js and npc-places.js read the same points.
    function writeHands(a, phase, mv, g) {
      // 손잡고 걷기: 보호자 왼손과 아이 오른손 사이 한 점(a.hH)에서 만난다
      a.sbH = null; a.smH = null; a.smP = null;
      const hk = a.hih ? a : a.hihK?.hih && a.hihT > simT - .3 && liveAct.get(a.hihK.npc?.uuid) === a.hihK ? a.hihK : null, hg = hk && (hk === a ? g : a);
      a.hH = null;
      if (hk && hg) {
        const sk = sin(hk.yaw), ck = cos(hk.yaw), sg = sin(hg.yaw), cg = cos(hg.yaw), yk = hk._gy ?? hk.y ?? 0, ygd = hg._gy ?? hg.y ?? 0;
        const H = { x: (hg.x + cg * .2 * (hg.hs || 1) + hk.x - ck * .16 * (hk.hs || 1)) / 2 + (sg + sk) * .03, z: (hg.z - sg * .2 * (hg.hs || 1) + hk.z + sk * .16 * (hk.hs || 1)) / 2 + (cg + ck) * .03 };
        H.y = Math.min(ygd + .72 * (hg.hM || 1.7) / 1.7, yk + .66 * (hk.hM || 1.2));
        const far = hy(hg.x + cg * .2 - (hk.x - ck * .16), hg.z - sg * .2 - (hk.z + sk * .16)) > .7;
        if (!far) a.hH = H;
      }
      // 장 본 봉지: 빈손(왼쪽)을 몸 옆 21 cm, 키의 47% 높이에 내려 들고 걸을 때 팔은 조금만 흔든다(무거운 봉지). 봉지 모양(npc-places)도 같은 점 a.sbH를 쓴다
      else if (a.sbg && !a.sit && !a.hih && !(a.hihT > simT - .5) && !(a.soloCanopy || a.sharedCanopy || a.passGrip || a.liftGrip)) {
        const cup = a.sbg >= 4, s0 = sin(a.yaw), c0 = cos(a.yaw), hs = a.hs || 1, X = (cup ? .19 : .21) * hs, Z = (cup ? .09 : .02) * hs + (mv ? (cup ? .015 : .035) * sin(6.2832 * phase) : 0), Y = (cup ? .53 : .47) * (a.hM || 1.65);
        a.sbS = mv && !cup ? .14 * sin(6.2832 * phase - .6) : 0; // 컵은 팔꿈치를 조금 굽혀 몸 옆 앞에 들고 흔들지 않는다
        a.sbH = { x: a.x + c0 * X + s0 * Z, y: (a._gy ?? a.y ?? 0) + Y, z: a.z - s0 * X + c0 * Z };
      }
      // 담배: 빈손(왼쪽)이 허리 앞(쉼)과 입(한 모금) 사이를 오간다. 사람과 연기(npc-places)도 a.smH, a.smP를 쓴다
      else if (a.smk && !mv && !a.sit) {
        const [kk, p] = smokeBeat(simT - a.smk), s0 = sin(a.yaw), c0 = cos(a.yaw), hs = a.hs || 1, hM = a.hM || 1.65;
        const X = (.13 - .08 * kk) * hs, Z = (.2 - .05 * kk) * hs, Y = hM * (.56 + .29 * kk);
        a.smH = { x: a.x + c0 * X + s0 * Z, y: (a._gy ?? a.y ?? 0) + Y, z: a.z - s0 * X + c0 * Z }; a.smP = p >= 0 ? p : null;
      }
    }

    function turnHead(a, partner, onBench, highlighted, mv, dp, g) {
      let ht = 0; a.chat = 0;
      if (a.st?.peer && !mv) a.chat = 1;
      if (partner && (!a.sit || onBench)) {
        if (onBench || a.circle?.peer) a.chat = 1;
        const r = atan2(partner.x - a.x, partner.z - a.z) - a.yaw;
        ht = cl(atan2(sin(r), cos(r)), -1.05, 1.05);
      } else if (walking && dp < 6.5 && !a.sit) {
        const r = atan2(px - a.x, pz - a.z) - a.yaw, rr = atan2(sin(r), cos(r));
        a.gzT = (a.gzT || 0) + dt;
        const quietNod = a.bondLeave && a.nodAt > simT - .64;
        if (abs(rr) < 1.9 && (highlighted || a.gm > simT || quietNod || a.spT > simT - 1.6 || (a.gzT < 1.6 + (a.hs0 & 3) * .3 && ((a.hs0 >>> 5) % 10) < (a.npc && isKid(a.npc) ? 8 : cl(6 + round((a.b5?.[2] || 0) * 1.5), 2, 9))))) ht = cl(rr, -1.05, 1.05);
      } else if (a.fr > simT - 5 || a.bkT > simT - 2) { const r = atan2(px - a.x, pz - a.z) - a.yaw; ht = cl(atan2(sin(r), cos(r)), -1.05, 1.05);
      } else {
        if (dp > 9) a.gzT = 0;
        // 같이 걷는 일행(동료, 친구, 보호자와 아이): 몇 초마다 서로 쳐다보며 이야기하고 웃는다. 상대도 이쪽을 돌아본다
        const bud = g || (a._bdT > simT && a._bd), ph = (simT * .22 + (a.hs0 % 13) / 13) % 1;
        if (bud && hy(bud.x - a.x, 0, bud.z - a.z) < 4 && (g ? ph < .42 : 1)) {
          const r = atan2(bud.x - a.x, bud.z - a.z) - a.yaw, rr = atan2(sin(r), cos(r));
          if (abs(rr) < 2) { ht = cl(rr, -1.05, 1.05); a.chat = 1; if (g) { g._bd = a; g._bdT = simT + .25; } }
        } else if (mv && ((simT * .11 + (a.hs0 % 97) / 97) % 1) < .08) ht = (a.hs0 >>> 2) & 1 ? .65 : -.65;
      }
      if (a.gesture === 'phone' || a.wsPh && a.gaitMode > 0) ht = 0;
      if (a.ntL > simT && !a.sit) ht = notice.head(a);
      else if (a.snT > simT && a.snR) { const r = atan2(a.snR.x - a.x, a.snR.z - a.z) - a.yaw, q = atan2(sin(r), cos(r)); ht = abs(q) > 2.6 ? 0 : cl(q, -1.15, 1.15); }          // a siren goes by
      if (a.re) { const p = reacts.gaze(a); if (p) { const r = atan2(p.x - a.x, p.z - a.z) - a.yaw; ht = cl(atan2(sin(r), cos(r)), -1.05, 1.05); } else ht = a.re.hot ? 0 : ht; if (a.re.mate) a.chat = 1; }
      if (a.dgL > simT && PC.on) { const r = atan2(PC.x - a.x, PC.z - a.z) - a.yaw; ht = cl(atan2(sin(r), cos(r)), -1.05, 1.05); }
      // 건널목에 내려서는 첫 걸음에 왼쪽(가까운 차로의 차가 오는 쪽), 이어 오른쪽을 본다 (walk-style.js crossLook, 몫은 추정)
      { const lr = simT - (a.lrT ?? -1e9); if (lr < 1.35 && !a.sit) ht = lr < .7 ? .95 : -.85; }
      // 경적 (추정): 25 m 안에서 차가 빵 울리면 .25~.6초 뒤 그쪽을 1초 남짓 돌아본다. 화면을 보던 사람은 절반만, 앉은 사람은 고개만
      const hnk = globalThis.__koopHonk, hkA = hnk && (performance.now() - hnk.t) / 1000 - .25 - (a.hs0 % 5) * .08;
      if (hkA > 0 && hkA < 1.3 && (hnk.x - a.x) ** 2 + (hnk.z - a.z) ** 2 < 625 && !(a.wsPh && a.hs0 & 8)) { const r = atan2(hnk.x - a.x, hnk.z - a.z) - a.yaw; ht = cl(atan2(sin(r), cos(r)), -1.05, 1.05); }
      a.hdY = (a.hdY || 0) + (ht - (a.hdY || 0)) * min(1, dt * 3.5);
      if (a.snack) a.hdY = cl(a.hdY,-.25,.25);
      if (a._av) a.eyeYaw = ht - a.hdY;
    }

    if ((shareRain || clearWalk && stroll.pending) && canPass && pl && !ux?.life?.sleeping && bestD < 2.6 && (!isR || bestA.npc?.uuid !== ux?.life?.n.uuid)) {
      const companion = pair.partner(bestA,all,simT);
      const action = pair.step(companion,playerPos,dxP,dzP,simT,dt);
      if (isR) umbrella.place(playerPos);
      if (action === 'together') rememberWalk(companion);
      const afterMeet = action === 'stroll' && companion.rainBit === MEET_STREET && companion.afterMeet;
      if (afterMeet) {
        const n = companion.npc, at = Date.now(), life = ux?.life;
        if (life) companion.shared = life.lastWalk = {id:n.uuid,at,day:life.done,body:afterMeet.body,tp:st?.tpFrom,bump:companion.bkT,
          start:afterMeet.start,end:afterMeet.end,revision:afterMeet.revision,request:afterMeet.request};
        addMem(getMem(n), `${afterMeet.place}에서 만나 얘기하다가 나란히 걸었다.`, at, .8,
          ...toLL(companion.x,companion.z), ['p','meetWalk',afterMeet.place]);
        // An appointment can fulfil a friend's invitation in the same walk.
        finishFriendWalk(saved[n.uuid]?.bond,companion,simT);
        saveMem(n);
        observeWalk();
        if (life) stopAhead(companion,life.lastWalk);
        companion.afterMeet = undefined;
        companion.bondRead = false;
        companion.nodAt = simT;
      }
      if (action === 'stroll' && (companion.rainBit === OTHER_STREET || companion.rainBit === SHARED_STREET)) {
        const record = saved[companion.npc.uuid];
        if (record) {
          record[companion.rainBit === SHARED_STREET ? 'sharedSeen' : 'strollSeen'] = Date.now();
          delete record.walkOffer;
          if (companion.rainBit === SHARED_STREET) svJ(memKey,saved);
        }
      }
      if (action === 'stroll' && (companion.rainBit === 4 || companion.rainBit === OTHER_STREET)) {
        const n = companion.npc;
        const second = companion.rainBit === OTHER_STREET;
        addMem(getMem(n), second ? '다른 길에서 우연히 만나 다시 발을 맞춰 걸었다.' : '우산을 같이 썼던 길에서 다시 나란히 걸었다.', Date.now(), .8,
          ...toLL(companion.x,companion.z), ['p',second ? 'sharedStreet' : 'stroll']);
        saveMem(n);
      }
      const withFriend = action === 'stroll' && companion.rainBit === FRIEND_STREET;
      let reply;
      if (withFriend) {
        reply = finishFriendWalk(saved[companion.npc.uuid]?.bond,companion,simT,observeWalk);
        if (reply === '' && companion.gm === companion.bondUntil) companion.gm = 0;
        if (reply !== undefined) svJ(memKey,saved);
      }
      const promise = action && social.journal.recall(companion.npc.uuid)?.promise;
      if (action && (!withFriend || reply) && !(promise?.style === 'quiet' && promise.place === curGu) &&
          (!(companion.gm > simT) || companion.gm === companion.rainUntil)) {
        companion.gl = withFriend ? reply :
          afterMeet ? '아까 바로 헤어졌으면 아쉬웠겠어요.' :
          action === 'stroll' && companion.rainBit === SHARED_STREET ? '오늘은 말 안 해도 발이 딱 맞네요.' :
          action === 'stroll' && companion.rainBit === OTHER_STREET ? '이 길에 오면 그 발소리부터 찾겠어요.' :
          action === 'stroll' ? '그날은 빗소리만 들렸는데, 오늘은 발소리가 딱 맞네요.' :
          action === 'wait' ? '잠깐만 기다려 주세요. 같이 가요.' :
          action === 'invite' ? '우산 같이 써요. 옆으로 오세요.' :
          umbrella.waited ? '기다려 줘서 고마워요. 어깨 젖지 않게 이쪽으로 와요.' : '빗소리 들으며 걸으니 좋네요.';
        companion.rainUntil = companion.courtesyUntil = companion.gm = simT + 2.5;
      }
    } else if (pair.actor) pair.reset();
    // Grips are input to the pose. Only afterwards do we know which
    // of the simple props still need to be drawn this frame.
    const drawProps = pl?.prepareProps(all, isR);
    // Defer the bubble before recording a greeting as seen on landscape phones.
    if (bubA && D.body.classList.contains?.('mb-land') && D.querySelector('#god-vg, #god-wish:not(.min), #hud.xp')) bubA = null;
    drawNear(dt, all, playerPos, bubA);
    finishDraw();
    drawProps?.();
    ambFrame(dt, px, pz, h, wKey, low);
    if (!flyH) {
      // The people bring their own shade. Vehicles need this one, and the lamps at night.
      lampWho.people = nearAv?.levels; lampWho.onFoot = walking && st?.onGround && !st.bike && !st.inCar && !st.seat && !globalThis.__game?.traffic?.riding;
      (shade ||= footShade(THREE, scene)).update(playerPos, tod === 'night', globalThis.__game, lampWho);
    } else shade?.hide();

    if (song) {
      const a = song.actor;
      if (!canPass || isR || weather?.mode === 'snow' || !active.includes(a) || !canStop(a) ||
          !sameLevel(a,playerPos) || st?.seat || a.st || a.talkT > 0 || a.hl) endSong();
      else {
        const visible = bubA === a && a._bt === a.gl;
        if (!song.step(simT, dt, playerPos, moved, visible)) song = null;
        if (visible) a._bt = a.gl;
      }
    }
    show(bub, bubA);
    if (bubA) {
      if (bubA.buskLine && bubA.buskLine === bubA.gm && bubA._bt === bubA.gl) bubA.buskSeen = simT;
      // Spend the one-time reply only when the actual bubble is visible.
      if (visibleEvent?.type === 'bondGreeting') {
        bubA.gl = bubA._bt; bubA.gw = simT + 90; bubA.gm = bubA.bondUntil = simT + 4;
        if (visibleEvent.walk) {
          bubA.rainGreeting = bubA.rainUntil = bubA.gm;
          bubA.rainBit = visibleEvent.date ? MEET_STREET : FRIEND_STREET;
          if (visibleEvent.date) {
            bubA.afterMeet.offered = true;
            bubA.afterMeet.until = bubA.gm;
          }
          bubA.rainHeard &= ~bubA.rainBit;
          bubA.bondRead = false;
          bubA.bondRevision = visibleEvent.bond.revision;
          bubA.nodAt = simT;
        } else {
          if (visibleEvent.wave && !bubA.sit) bubA.wv = 2.2;
          else bubA.nodAt = simT;
          if (acknowledgeHello(visibleEvent.bond)) bubA.gw = simT + 12;
          svJ(memKey,saved);
        }
      } else if (visibleEvent?.type === 'walkBack') {
        const record = saved[bubA.npc.uuid];
        bubA.gl = bubA._bt; bubA.gm = simT + 3; bubA.gw = simT + 90;
        record.walkHello = Date.now();
        bubA.chatGap = 3;
        bubA.walkBack = {at:record.walkHello, place:visibleEvent.place, revision:record.bond.revision,
          look:simT+1.85,bubble:bubA.gm,end:simT+15};
        svJ(memKey,saved);
      } else if (visibleEvent?.type === 'songOffer') {
        song = stepSong(bubA, visibleEvent.win, simT, social.journal);
      } else if (visibleEvent && social.journal.apply({...visibleEvent,id:bubA.npc.uuid,at:Date.now()})) {
        bubA.wv = 2.2; bubA.gm = simT + 5; bubA.gw = simT + 90; bubA.gl = bubA._bt;
        const p = visibleEvent.type === 'outing' && bubA.outingRoute?.street?.arrival;
        if (p) {
          bubA.plazaLook = {x:toX(p.lon), z:toZ(p.lat), at:simT, line:bubA.gm};
          if (isR || wxm === 'snow') {
            bubA.wv = 0;
            bubA.nodAt = simT;
          }
        }
      }
      // A competing line must not consume a neighbour's first recollection.
      if (bubA.rainGreeting === bubA.gm && bubA.gm > simT && bubA._bt === bubA.gl) {
        const bit = bubA.rainBit;
        // A glimpse must not spend a walk. Use the same consecutive visible
        // frames that unlock walking and acknowledge only this conversation.
        const turn = bit === FRIEND_STREET && saved[bubA.npc.uuid]?.bond;
        if (!isWalkOffer(bit)) bubA.rainHeard |= bit;
        else if (clearWalk && canPass && pl && !ux?.life?.sleeping && bubA.npc.uuid !== ux?.life?.n.uuid &&
            (bit !== MEET_STREET || bubA.afterMeet && canJoinWalk(bubA,playerPos,simT,paved)) &&
            (bit !== FRIEND_STREET || turn && !turn.greeted && turn.revision === bubA.bondRevision && canJoinWalk(bubA,playerPos,simT,paved)) &&
            stroll.readOffer(bubA,simT,dt)) {
          bubA.gw = simT + 90;
          const record = saved[bubA.npc.uuid];
          if (bit === MEET_STREET) bubA.bondRead = bubA.bondLeave = true;
          else if (turn) {
            // Reading does not finish a walk. Let a later encounter retry,
            // without repeating the invitation while still in earshot.
            bubA.bondRead = bubA.bondLeave = true;
            turn.saidHi = true;
            svJ(memKey,saved);
          } else if ((bit === OTHER_STREET || bit === SHARED_STREET) && record) {
            bubA.bondLeave = true;
            record.walkOffer = Date.now();
            svJ(memKey,saved);
          }
        }
      }
      if (!bubA.hl && bubU !== bubA.npc.uuid) { bubU = bubA.npc.uuid; bubCd = 25; }
      if (bub._line !== bubA._bt) bub.textContent = bub._line = bubA._bt;
      bub._u = bubA.npc.uuid;
      cls(bub, 'courtesy', passReply);
      cls(bub, 'hail', bubA.hl && !ride);
      bub.style.transform = f(31, [bx, by]);
    } else if (bubU && bubCd < 20) bubU = '';

    // Don't let someone passing between us steal the meeting prompt.
    // Keep physical proximity for encounters and an outstanding apology.
    if (contact && (simT - contact.hit >= 7 || !walking || ride)) contact = null;
    const apology = contact && canApologize(contact,bestA,playerPos,simT);
    if (visitor && !apology) bestA = talkA = visitor;
    nearest = bestD <= 18 ? bestA : null;
    const rn = ride ? null : (walking ? talkA : (bestA?.hl && bestD <= 20 ? bestA : null)), rx = ride ? ride.x : rn?.x, rz = ride ? ride.z : rn?.z;
    if ((ringMesh.visible = rx != null)) {
      ringMat.color.setHex(ride ? (ride.m ? NCOL[4] : NCOL[0]) : acc(rn) || NCOL[4]);
      ringMesh.scale.setScalar(ride?.gate ? 4.5 : ride ? 22 + sin(simT * 3.5) * 2.2 : 1.15 + .14 * sn6);
      ringMesh.position.set(rx, ride ? (ride.gate?.[2] ?? heightAt(rx, rz)) + .32 : rn.y + rn.hM + .16 + sin(simT * 3) * .035, rz);
      ringMesh.rotation.y = simT * 1.2;
    }
    const onP = bestA && !open && (apology || visitor ||
      (bestA.hl && !ride ? bestD <= 10 && canBoard(bestA) : walking && bestD <= 4.5 && seeGuest(bestA,playerPos,coll)));
    show(promptEl, onP);
    offering = !!(onP && apology);
    if (onP) {
      const label = offering ? `<kbd>E</kbd><b>${esc(bestA.npc.displayName)}</b> <span>${isDown(bestA) ? '일으켜 주기' : '사과하기'}</span>`
        : bestA.hl && !ride ? fmtTpl(roadDriver() ? RD.prCar : RD.prWalk, [esc(bestA.npc.displayName), esc(bestA.rd?.l || bestA.npc.districtShort)])
        : f(0, [esc(bestA.npc.displayName), esc(bestA.npc.districtShort), esc(bestA.spawnTag || occOf(bestA.npc))]);
      // Keep the same tap target and translated text while the action hasn't changed.
      if (label !== lastPrompt) {
        cls(promptEl,'apology',offering);
        promptEl.innerHTML = lastPrompt = label;
      }
    }
    syncPill(true); sim?.tick(all, dt);
  }

  function dispose() {
    cancelUI?.();
    shade?.dispose();
    busSeats?.reset();
    endMetro();
    disposed = true; ready = false; removeEventListener('koop:act',rememberSupport); globalThis.__koopGreet?.delete(waved); sim?.dispose(); historyStore.dispose(); removeEventListener('koop:body',changeBody); nearAv?.dispose(); keepPeople(); pl?.dispose(); setNav(0); closeDrawer(); removeEventListener('keydown', onKey, true);
    kinds.clear(); guMap.clear(); guC.length = subPts.length = hubPts.length = 0; scene.remove(ringMesh);
    streamPaths.leave();
    unlist(); amb?.dispose(); amb = null;
    ringGeo.dispose(); ringMat.dispose();
    [promptEl, tickerEl, drawerEl, bub, pillEl].forEach(x => x.remove());
    active.length = crowd.length = social.feed.length = 0;
    sidewalks.clear();
    [memMap, chatMap, pAff, social.edges, social.topics, social._cd, liveAct, liveCr].forEach(m => m.clear());
  }

  const getJ = (p, m = 'json') => p === cityRulesPath && m === 'json' ? cityRules()
    : fetch(p).then(r => { if (!r.ok) throw Error(p); return r[m](); });
  // [BLDG-B] the evening walk home (regional-crowd.js homeward): hour, weekend, the regional road graph (traffic), the walkable test
  // ok(x, z) (-2 water, -1 roof, else the collider kind: 0 open ground, 1 carriageway, 2 pavement) and lit(x, z) (a pedestrian light
  // covers it), handed to the bus riders and the metro flow as their env
  // All the near-stop flows borrow from the same roster. A reused slot
  // must not keep the old passenger alive, so compare the actor as well.
  const liveCrowd = { has:a => liveCr.get(a._cid) === a };
  // Traffic already maintains this list. Avoid scanning cars and trucks
  // twice a frame for the same few doors, including on low spec devices.
  const busFleet = () => {
    const t = globalThis.__game?.traffic;
    return t?.cityBuses ?? t?.agents ?? [];
  };
  // Rejoin a loaded sidewalk at the kerb or the end of the alighting
  // path. Keep the actor where they are, never warp to a sampled point.
  function joinWalk(a, goal) {
    const net = sidewalks.at(floor(a.x / CS), floor(a.z / CS));
    const hit = net && nearestChainAt(net.chs, a.x, a.z, 2.5);
    if (!hit || hit[0].wy) return false;
    const [ch, f] = hit, p = ch.p;
    let i = 0;
    while (i + 2 < ch.u.length && ch.u[i + 1] < f * ch.l) i++;
    const j = 2 * i, dx = p[j+2] - p[j], dz = p[j+3] - p[j+1];
    const d = (goal.x - a.x) * dx + (goal.z - a.z) * dz < 0 ? -1 : 1;
    const vi = d > 0 ? i + 1 : i, x = p[2*vi], z = p[2*vi+1];
    if ((goal.x - a.x) * (x - a.x) + (goal.z - a.z) * (z - a.z) < 0) return false;
    if (!swOk((a.x + x) / 2, (a.z + z) / 2)) return false;
    Object.assign(a, { ch, pCh:null, pts:p, d, vi, _tv:-1, _g:[goal.x, goal.z], zone:ch.zn });
    return true;
  }
  const rcEnv = { liveCrowd, pavement: swOk, toX, toZ, joinWalk, h: NaN, wkEnd: false, graph: () => globalThis.__game?.traffic?.graph, ...createHomeProbes(coll, coverAt), lit: (x, z) => !!globalThis.__game?.traffic?.pedLight?.(x, z) };
  // [BLDG-B] loaded on the first regional refresh (about 4 KB); the refresh after it arrives uses it
  // [BLDG-B] promM: the regional-crowd module once loaded; promL: the beach and seafront promenade lines (props/promenades.json beaches,
  // props/seafronts.json fronts), [] until fetched or when missing
  let promM = null, promL = null, pedL = null, wallL = null;
  import('./bridge-walks.js').then(async m => { const list = await m.load(assetUrl('data/road-structures.bin')); if (!disposed) { bridgeM = m; overBridges = list; if (!active.length && !crowd.length) { sidewalks.clear(); lastKey = ''; } } }).catch(() => {}); // without them people stay on the ground; loaded late, streets with people on them stay as they are
  let busSeats;
  // Either rider flow can load first. Both must see the same offers and
  // both must stop seeing them when the player changes bodies.
  const seatBook = m => busSeats ||= m.createBusSeats({
    trip:() => globalThis.__game?.traffic?.busTrip,
    journal:() => social.journal, self:() => ux?.life?.n?.uuid
  });
  let rideS = null, rideP = null, shelS = null, shelSV = -1, shelSL = []; /* 서울 버스 타고 내리기, 정류장에서 기다리기 */
  let metS = null, metP = null, mxSN = [], mxST = -1e9; /* 서울 지하철 출입구 흐름 */
  let regC = null, regP = null, lastRc = null, regCap = null, lastDem = [], lastRej = [0, 0, 0], lastCands = 0, regRide = null, regMet = null, regKtx = null, regTerm = null, regShel = null, shelL = [], shelCity, shelLocal;
  // a rider may appear or vanish only where the player does not see it: outside the view or 70 m away
  const rF = new THREE.Frustum(), rM = new THREE.Matrix4(), rV = new THREE.Vector3();
  let rFt = -1;
  const stallBody = new THREE.Sphere(new THREE.Vector3(),1.2);
  // Would the player notice them gone? Within 25 m being out of the picture is no cover: one turn of the head and they are missing (estimated).
  const watched = (a, px, pz) => { const d = d2(a.x, a.z, px, pz); return d < 120 && (d < 25 || !stallUnseen(a)); };
  const stallUnseen = a => !Number.isFinite(a._gy) || ridersUnseen(a.x,a.z,a._gy);
  // little scenes among the people walking past (street-scenes.js)
  const binAt = {}, binMesh = name => (binAt[name]?.parent ? binAt[name] : binAt[name] = scene.getObjectByName(name));
  const scenes = held.scenes = createStreetScenes({ blow, faint, hp: a => CA.hp(a.npc?.uuid), male: a => a.npc?.sex === T.ch.sx[0], stairs: (x, z) => !!mxSN?.some(m => hy(m.x - x, m.z - z) < 4.5), ok: (x, z, y) => swOk(x, z) && seatClear(x, z, y), lot: (x, z, y) => okW(x, z) && seatClear(x, z, y), wall: (x, z) => rfA(x, z) > -1e8, unseen: (x, z, y) => ridersUnseen(x, z, y), hidden: (x, z, y) => ridersUnseen(x, z, y) || behindWall(x, z, y),
    weekend: isWeekend, wx: () => effW() === NK[26] ? 'rain' : weather?.mode, harsh: () => { const c = weather?.feelsC; return c < -12 || c > 33; }, quiet: () => quietMode, street, leaf: createShopDoor({ THREE }), directions: (x, z) => pl?.directions?.(x, z), bins: (x, z, r) => openings(binMesh, x, z, r), shop: (x, z, y) => globalThis.__game?.openShop?.(x, z, y),
    // some places on the pavements within 60 m, as walkers start on them
    // want: the caller takes only the first spot that passes it, so the search stops there (a shop door asked 260 samples: 28 ms in one frame)
    spots: (cx, cz, want) => { const { x = cx, z = cz } = cx == null ? st?.pos || {} : {}, out = [], r0 = cx == null ? 15 : 0, r1 = cx == null ? 56 : 9; if (x == null) return out;
      const near = sidewalks.active(floor(x / CS), floor(z / CS)).flatMap(n => n.chs).filter(c => c.c <= 6 && !c.wy && !c.low && !isoCh(c) && hRd(c.tx, c.tz) && abs(c.x - x) < r1 + 4 + c.l * .5 && abs(c.z - z) < r1 + 4 + c.l * .5);
      for (let i = 0; i < 260 && near.length && out.length < 60; i++) { const sp = sampleChain(near[floor(Math.random() * near.length)], Math.random(), floor(Math.random() * 1e6), [], 0), d = sp && Math.hypot(sp.x - x, sp.z - z); if (d > r0 && d < r1) { const q = Object.assign(sp, { y: swA(sp.x, sp.z) }); if (want?.(q)) return [q]; out.push(q); } } return want ? [] : out; } });
  const ridersUnseen = (x, z, feet) => {
    if (!camera) return false; // No view to confirm a safe off-screen reposition.
    if (rFt !== simT) { rFt = simT; camera.updateMatrixWorld(); rF.setFromProjectionMatrix(rM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    if (feet != null) {
      stallBody.center.set(x,feet+.9,z);
      return !rF.intersectsSphere(stallBody);
    }
    return hy(x - camera.position.x, z - camera.position.z) > 70 || !rF.containsPoint(rV.set(x, camera.position.y, z));
  };
  // a building stands between the camera and the place. Only for a camera near the ground: from above one looks over the roofs.
  const behindWall = (x, z, y = swA(x, z)) => {
    const c = camera?.position; if (!c || c.y - (y ?? 0) > 6) return false;
    const n = Math.ceil(hy(x - c.x, z - c.z) / 1.5); for (let i = 1; i < n; i++) if (rfA(c.x + (x - c.x) * i / n, c.z + (z - c.z) * i / n) > c.y + 1) return true;
    return false;
  };
  const inflate = ab => new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  const regCrowd = () => regC || (regP ||= Promise.all([import('./regional-crowd.js'), import('../journey/market-data.js'), getJ('data/country/fivedays.json').catch(() => null)])
    .then(([m, d, five]) => {
      if (disposed) return;
      regC = m.createRegionalCrowd({ ...d.MARKET_DATA, towns: five?.markets, churches: () => scene.userData.churches }, (la, lo) => [toX(lo), toZ(la)]); /* 교회 자리: props/church-lights.js */ lastKey = '';
      // promenade lines for the beach walks; the chunk nets built before they came are built again (chunkNets cleared)
      // [BLDG-B] and the hill park trails (props/hill-walks.json, regional-crowd.js HILL_WALKS)
      // [BLDG-B] and the folk village lanes (props/village-walks.json: plain chains, regional-crowd.js VISIT_SITES floors)
      // [BLDG-B] and the city river walks (props/river-walks.json: promenade chains)
      // [BLDG-B] and the pedestrian shopping streets (traffic-ext/car-free.json rows, regional-crowd.js pedLines)
      // [BLDG-B] and the garden park walks (props/park-walks.json: promenade chains, regional-crowd.js PARK_WALKS) with bldg-d's garden
      //   paths (props/garden-walks.json sites[*].w rows [kind, x0, z0, ...], when that file is there; they are the same OSM paths, so a
      //   site there replaces park-walks.json's walks park-<site>)
      if (m.promChains) Promise.all(['props/promenades.json', 'props/seafronts.json', 'props/hill-walks.json', 'props/village-walks.json', 'props/river-walks.json', 'traffic-ext/car-free.json', 'traffic-ext/car-free-more.json', 'props/park-walks.json', 'props/garden-walks.json', 'props-ext/wall-walks.json'].map(p => getJ(p).catch(() => null))).then(([pr, sf, hw, vw, rw, cf, cfm, pkw, gdw, wwj]) => {
        if (disposed) return;
        const pairs = a => { const o = []; for (let i = 0; i + 1 < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
        promL = [...(pr?.beaches || []).map(b => ({ ...b, beach: 1 })), ...(sf?.fronts || []), ...(hw?.walks || []).map(b => ({ ...b, hill: 1 })), ...(vw?.walks || []), ...(rw?.walks || [])].flatMap(b => b.paths.map((q, i) => ({ P: pairs(q), water: b.water[i], ...(b.hill ? { hill: 1 } : {}), ...(b.plain ? { plain: 1 } : {}), ...(b.beach ? { beach: 1 } : {}) })));
        // (the garden walks go with the street lines: they cross and follow the garden's own lanes, class 3 and 4 tile roads that
        //   traffic-ext/car-free.js closes inside the outline, which the promenade rule okW refuses)
        const gWalks = [...(pkw?.walks || []).filter(w => !gdw?.sites?.[w.id.replace(/^park-/, '')]).flatMap(w => w.paths), ...Object.values(gdw?.sites || {}).flatMap(g => (g.w || []).map(r => r.slice(1)))].map(q => ({ P: pairs(q), water: 1, ped: 1 }));
        pedL = m.pedLines && manifest?.origin ? [...m.pedLines(cf?.w, manifest.origin), ...m.pedLines(cfm?.w, manifest.origin), ...m.pedLines(cfm?.wMore, manifest.origin), ...gWalks] : null;
        // [BLDG-B] the walkway on top of the city walls (props-ext/wall-walks.json, regional-crowd.js wallLines)
        wallL = m.wallLines ? m.wallLines(wwj) : null;
        beachKeys = new Map();
        for (const line of promL) if (line.beach) for (const [x,z] of line.P) {
          const tx = floor(x / CS), tz = floor(z / CS), id = tx * 65536 + tz;
          if (!beachKeys.has(id)) beachKeys.set(id, tx + ',' + tz);
        }
        promM = m; sidewalks.clear(); lastKey = '';
        // the sand of the other beaches outside Seoul (data/country/beaches.json)
        import('../beaches/walk-lines.js').then(w => w.load()).then(L => { if (!disposed) { promL.push(...L); sidewalks.clear(); lastKey = ''; } }, () => {});
      });
      regRide = m.createBusRiders(); regMet = m.createMetroFlow(); regRide.env = regMet.env = rcEnv; import('../journey/metro-times.js').then(t => { regMet.times = t.entranceFlow; }, () => {}); /* real hours and headways of provincial stations */ regKtx = m.createStationFlow(); regTerm = m.createTerminalFlow?.() || null; regShel = m.createShelterWait?.(regRide) || null;
      regRide.onBoard = seatBook(m).board; regRide.onAlight = busSeats.alight;
      if (regShel) regShel.onBoard = busSeats.board;
      regCap = m.createRegionalCap(p => fetch(assetUrl(p)).then(r => (r.ok ? r.arrayBuffer().then(inflate) : null)), cells => { if (dens?.addCells?.(cells)) lastKey = ''; }, getJ('data/npc/korea-capacity.json'));
    })
    .catch(e => console.warn('[npc] regional crowd off', e.message)), null);
  getJ('data/seoul-markets.json').then(j => { if (!disposed && Array.isArray(j)) tradMk = j.filter(m => m?.c).map(m => [toX(m.c[1]), toZ(m.c[0])]); }).catch(() => {});
  // 시민 생활 밀도: NPC 준비와 독립 로드(실패해도 기존 군중 휴리스틱 유지). 도착하면 다음 갱신에 반영
  const simReady = Promise.all([getJ('data/citizens/capacity.bin', 'arrayBuffer'), getJ('data/citizens/curves.json')])
    .then(([b, c]) => { if (!disposed) { dens = createCitizenDensity(b, c); lastKey = ''; } return import(/* @vite-ignore */ new URL('npc/npc-sim.js', D.baseURI).href).then(m => { if (!disposed) { sim = m.create(b, {
        // A new world can reuse the same numeric IDs. Do not carry an
        // answer about a particular visit into a different community.
        leaveCommunity:() => {
          visitSeen = null;
          deeds.leaveCommunity();
          if (contact?.id?.startsWith('nsim:')) { contact = null; offering = false; }
          if (ux) ux.leaveCommunity();
          else {
            if (ride?.n?.sim?.nsim) setNav(0);
            social.leaveCommunity();
          }
          // The UI may not have been loaded yet when a server is changed.
          for (const map of ux ? [memMap] : [memMap,pAff,chatMap])
            for (const id of map.keys()) if (id.startsWith('nsim:')) map.delete(id);
        },
        reunionPicker:weekend => social.journal.reunionPicker(curGu,Date.now(),weekend,saved),
        shareNews:(a,b) => { const at = Date.now(); introduceNeighbour(social.journal,a,b,curGu,at); exchangeNews(social.journal,a,b,at); }, dongs: SEOUL_DONGS, toLL, cam: camera, unseen: (x, z, feet) => ridersUnseen(x, z, feet), ok: swOk, coll, hr: effH, ux: () => ux, ts: onToast }); lastKey = ''; } }); })
    .catch(e => console.warn('[CIT-1] citizen density off:', e.message));
  let pl = null;
  const readyPromise = Promise.all([
    getJ(NC.u[0]), getJ('data/npc/seoul-citizens.json'), getJ('data/npc/templates.json'),
    getJ('data/npc/routines.json').catch(() => ({})),
  ]).then(([pack, data, tpl, rt]) => {
    const ars = pack.archetypes || [];
    if (disposed) return;
    setNpcTemplates(T = tpl);
    import(/* @vite-ignore */ new URL('npc/npc-places.js', D.baseURI).href).then(m => m.create({ getJ, toX, toZ, scene, ar: T.ar, THREE, ok: (x, z, seller) => (seller ? okW(x, z) : swOk(x, z)) && !coll.push({ x, z }, .45), pg: () => manifest.playgrounds, wx: () => weather?.mode, bl: (x, z) => coll.byChunk?.get(floor(x / CS) + ',' + floor(z / CS)) })).then(x => { pl = x; lastKey = ''; }, e => console.warn('[places] off', e.message)); ui = tpl.ui;
    // The start screen can warm the simulation before a citizen is chosen.
    // Restore the saved body on entry even if no drawer is opened.
    const start = D.getElementById('start');
    if (start && !start.disabled && D.getElementById('loading')?.style.display !== 'none') {
      start.addEventListener('click', ensureUI, { once: true });
      cancelUI = () => start.removeEventListener?.('click', ensureUI);
    } else ensureUI();
    citizens = data.citizens || []; for (const c of citizens) { placeStationGuide(c); attachRoutine(c,rt); }
    loadNamed(citizens);
    S.outingHost = social.journal.lastGuide(findNpc);
    restSync(true);
    for (const c of citizens) for (const [u, , v] of c.rel || []) { const o = citizens.find(x => x.uuid === u), e = o && social.getEdge(c, o); if (e) e.affinity = max(e.affinity, v); }
    const seen = new Set();
    for (const c of citizens) {
      const g = c.districtShort || NID[11]; (guMap.get(g) || guMap.set(g, []).get(g)).push(c);
      NC.ak.forEach((ak, i) => {
        const a = c.anchors?.[ak], k = a && `${ak[0]}:${a.lat},${a.lon}`;
        if (k && !seen.has(k)) { seen.add(k); (i ? hubPts : subPts).push([toX(a.lon), toZ(a.lat)]); }
      });
    }
    for (const [gu, list] of guMap) { let sx = 0, sz = 0; for (const c of list) { sx += toX(c.anchors.home.lon); sz += toZ(c.anchors.home.lat); } guC.push([gu, sx / list.length, sz / list.length]); }
    import(/* @vite-ignore */ new URL('npc/psyche.js', D.baseURI).href).then(m => m.load(D.baseURI, { rain: () => effW() === NK[26] })).then(p => { PY = p; }, () => {});
    ars.forEach((a, i) => kinds.set(a.id, { i, h: a.heightM || 1.68, n: 0 })); ambArs = ars;
    scene.add(ringMesh); ready = true; bump(0);
    if (st?.pos) { const t = todOf(), w = effW(); refreshActive(st.pos.x, st.pos.z, t, w); update(.016, st.pos, t, w); }
  });

  if (st?.pos) onTeleport(st.pos);
  return {
    onTeleport, metroGuests, endMetro,
    get busSeat() { return busSeats?.view(); },
    // The posture and mood of this frame, social cues and weather included, for the PC version. Nothing for somebody who did not move in it.
    // The same clock as timed actions. The shader clock wraps and the
    // neighbourhood clock starts when the population finishes loading.
    get simTime() { return simT; },
    visualPose(a) {
      if (a._idx !== steps) return;
      return [a.stance, a.mien, uT.value, +masked(a.lk) | +longSleeve(a.lk)<<1 | (PAD.value>.02?4:PAD.value>0?8:0)];
    },
    readyPromise, get ready() { return ready; }, social, get refreshCount() { return refreshN; }, get terminalFlow() { return regTerm; }, get shelterWait() { return regShel; },
    get encounters() { return sim?.so?.log; },
    get open() { return open; }, get nearAv() { return nearAv; }, get citizens() { return citizens; }, get rest() { return restOn; }, hide, get active() { return active; }, get crowd() { return crowd; },
    strike, strikable, room, scenes, get metroGroup() { return metroGroup || null; }, get inNorth() { return inNorth; }, get activeGu() { return curGu; }, get quietMode() { return quietMode; }, get nearest() { return nearest; }, get ride() { return ride; },
    openDrawer, closeDrawer, interactNearest, get talkingTo() { return open && sel?.uuid; },
    setQuietMode: v => { quietMode = !!v; if (quietMode) show(bub, 0); return quietMode; },
    set pedGo(f) { pedGo = f; },
    get guests() { return guests; }, set guests(v) {
      if (guests !== v && (guestOnly || guests[0]?.guestScene)) nearAv?.hideAll();
      guests = Array.isArray(v) ? v : [];
    },
    set guestOnly(v) {
      // Street actors pause behind the door, even those right by it.
      if (v && !guestOnly) { endMeetings(active); endMeetings(crowd); }
      guestOnly = !!v;
    },
    get guestOnly() { return guestOnly; }, pool: (x, z) => poolFor(x, z, curGu)[1], stepWalk: (p, d, ar, hs) => stepWalkPhase(p, d, ar, hs),
    async startNamed(intent, point, profile) {
      await readyPromise; await ensureUI();
      if (disposed || !ux) throw Error('Citizen manager unavailable');
      const result = makeNamed(citizens, intent, point, profile, restOn), n = result.citizen;
      if (result.fresh) {
        applyDay(n);
        guMap.get(n.districtShort)?.push(n);
        lastKey = '';
      }
      await ux.liveAs(n, 1);
      return result;
    },
    saveNamedLook(profile) {
      const n = ux?.life?.n;
      if (!n?.local) return;
      const saved = saveNamedLook(n, profile);
      if (!saved) onToast?.('시민을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.');
      return saved;
    },
    get underSharedUmbrella() { return umbrella.covers(st?.pos); },
    canMeet: a => ux?.canMeet?.(a),
    canContact: id => ux?.canContact(id), atWalkingStop,
    meetingSpot: (u,end) => ux?.meetingSpot?.(u,end),
    // 매대 너머 보이는 상인만 먼저 시선을 맞추고 가볍게 목례한다.
    // 대화와 손 인사는 존중하고, 소매를 정리하는 중이면 다음 확인까지 기다린다.
    greetStall({x,z}) {
      const a = pl?.vendorKey && liveCr.get(pl.vendorKey(x,z));
      if (!a || a.stallDone || !camera || !Number.isFinite(a._gy) || !sameLevel(a,st.pos) ||
          open || ride || ux?.life?.sleeping || st.bike || st.inCar || st.onGround === false || !canStop(a)) return;
      if (a.gm > simT || a.wv > 0 || a.nodAt > simT-1 || a.bondLeave || a.ang > simT) return true;
      if (a.talkT > 0 || a.grT > 0 || a.specT > 0 || a.gesture && a.gesture !== 'none') return;
      tmpV.set(a.x,a._gy+a.hM*.9,a.z).project(camera);
      if (!(abs(tmpV.z)<1 && abs(tmpV.x)<.9 && abs(tmpV.y)<.9)) return;
      const id = a.npc.uuid, promise = social.journal.recall(id)?.promise;
      if (promise?.style === 'quiet' && promise.place === curGu || bondGreeting(saved[id]?.bond, Date.now())?.quiet) return true;
      a.restIn = max(a.restIn || 0,1.5);
      a.nodAt = simT + .16;
      return true;
    },
    takeCompanion(shop,preview,admission) {
      const life = ux?.life, w = life?.lastWalk;
      if (!w || ride || open || ux.hasMeeting || !atWalkingStop(0)) return;
      const actor = activeActor(w.id), promise = social.journal.recall(w.id)?.promise;
      if (!shop || !actor || !ux.canContact(w.id) || promise?.style === 'quiet' && promise.place === curGu ||
          !atMealDoor(w,actor,shop) ||
          !(hy(st.pos.x-shop.x,st.pos.z-shop.z) <= 5 && hy(actor.x-shop.x,actor.z-shop.z) <= 5)) return;
      const n = tableCompanion(life,actor,saved[w.id]?.bond,Date.now(),effH(),st,coll,admission);
      if (n && !preview) w.entered = true;
      return n;
    },
    friendIds: () => friendIds(saved,Date.now()),
    who: findNpc, resolveCitizen, get unread() { return unread; }, aff: u => pAff.get(u) || 0, chatLog: u => chatMap.get(u) || [], occ: n => n ? occOf(n) : '', incoming: (u, t) => { if (!u || !t || !findNpc(u)) return; const m = chatMap.get(u) || []; m.push({ r: 0, t }); if (m.length > 30) m.shift(); chatMap.set(u, m); }, /* 31차: 폰으로 받은 문자(가족)를 그 사람 대화방에 */
    chat: async (u, t) => { if (!ux) await ensureUI(); return ux?.chat(u,t); },
    lm: async o => (await ensureUI(), ux?.lm(o)),
    liveAs: async (...args) => (await readyPromise, await ensureUI(), ux?.liveAs(...args)), get life() { return ux?.life; }, get regionalCrowd() { return lastRc; }, get rcFlows() { return { ride: regRide, metro: regMet, metroSeoul: metS, rideSeoul: rideS, shelterSeoul: shelS }; },
    // Only report published paths. Cached neighbours can still be missing their crossings.
    get ambient() { return amb; }, get ambOb() { return amb?.ob; },
    get walkNets() { return sidewalks.active(floor(lastPX / CS), floor(lastPZ / CS)); },
    // [BLDG-B] console: (await __game.ensureNpc()).countInView() -> people placed, in the camera view within 120 m, and why none would show
    countInView() {
      camera.updateMatrixWorld(); const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), V = new THREE.Vector3();
      const all = [...active, ...crowd], cp = camera.position, vis = a => F.containsPoint(V.set(a.x, (a.y ?? 0) + 1, a.z)) && hy(a.x - cp.x, a.z - cp.z) < 120;
      const hidden = !ready ? 'not ready (data loading)' : !kinds.size ? 'no citizen kinds' : !ride && st?.pos && aloft(st.pos) ? 'fly mode: citizens hidden' : '';
      const nets = [...chunkNets.values()].map(n => n.chs.length);
      return { lowSpec: !!isLowSpec?.(), shelters: regShel && { ...regShel.stats, waiting: regShel.waiting, pool: regShel.pool, perCall: regShel.stats.perCall.slice(-20) }, terminals: regTerm && { ...regTerm.stats, queues: regTerm.queues, pool: regTerm.pool, bays: scene.userData.tb?.length | 0 }, ktx: regKtx && { ...regKtx.stats, pool: regKtx.pool, walking: regKtx.walking, doors: scene.userData.kx?.length | 0, arrivals: (scene.userData.kxS || []).map(S => [S.name, S.arr.length]) }, metro: regMet && { ...regMet.stats, pool: regMet.pool, walking: regMet.walking, entrancesPlaced: scene.userData.mx?.length | 0 }, busRiders: regRide && { ...regRide.stats, perCall: regRide.stats.perCall.slice(-12), pool: regRide.pool, walking: regRide.walking }, inView: all.filter(vis).length, active: active.length, crowd: crowd.length, hour: +effH().toFixed(2), place: curGu, regional: lastRc, walkNets: nets.length, walkChains: nets.reduce((a, b) => a + b, 0), crowdWanted: Math.round(lastDem.reduce((a, d) => a + d, 0)), cands: lastCands, rejected: { noSpot: lastRej[0], tooNear: lastRej[1], tooFar: lastRej[2] }, minD: warmed ? 38 : 7, hidden: hidden || (!nets.some(Boolean) ? 'no walking paths here (sidewalks not built yet?)' : null) };
    }, get simH() { return onlineHour() ?? (ux?.life ? simClockH : null); },
    // 이 시민이 지금 거리에 나온다면 서는 곳: 거리 명단(refreshActive)과 같은 swFor 목표. 집에 들어가 있으면 null (public/god/heart.js 큰 지도)
    whereNow(n) { if (!n?.plan) return null; const h = effH(); if (atHome(n, h)) return null; const t = swFor(n, h, effW(), NK[27], n.districtShort)?.target; return t && Number.isFinite(+t.lat) ? { lat: +t.lat, lon: +t.lon, label: t.label, home: planAt(n, h)?.[3] === 'home' } : null; },
    // 탈것(택시 등)이 걸린 시간만큼 깃든 시민의 일과 시계를 앞당긴다 (분). 깃들지 않았으면 아무것도 안 한다
    advClock(m) { if (ux?.life) advanceLife(S, m); },
    // 20차: 깃든 동안 T, 시계 누르기는 그 사람의 시계를 다음 시간대로 (npc-ui skipBand). 깃들지 않았으면 null
    skipBand(until) { return ux?.life ? ux.skipBand?.(until) ?? null : null; },
    startRide: x => setNav(x, 0), startSpot: x => setNav(x, 1), sendUtterance, injectTopic, stepSocialNow, update, dispose,
  };
}
