// 효과음: 발소리(걷기, 달리기, 착지, 바닥별), 빗소리, 바람, 천둥, 차 엔진(전기차는 저속 경고음), 타고 내리는 문과 시동, 타이어 미끄러짐, 충돌,
// 폭발과 불, 헬기,경비행기, 따릉이, 물에 뛰어들기와 헤엄, 버스 문과 버스 안, 지하철 도착, 낙하산, 경찰 헬기,
// 휴대폰 카메라 셔터, 할 일 완료. 여객기, 열차, 건널목, 배, 트랙터, 분수는 world-sounds.js, 지나가는 차, 번화가, 횡단보도, 물가, 새는 street.js. 다른 모듈은 __koopSfx.cue(이름) 로 한 번 나는 소리를 부른다.
// 메뉴 설정 '효과음'(ui/menu.js fx, 기본 켜짐)을 켤 때만 불러온다. 계산은 sfx-core.js, 문맥은 경적,거리 소리와 같은 globalThis.__koopAC.
// 표본은 sfx/manifest.json 에 적힌 것만 처음 들릴 때 받는다(초기 전송량 0). 표본이 없거나 못 받으면 그 소리는 그 자리에서 합성한다.
// 화면마다 한 번 상태를 읽어 목표가 바뀔 때만 음량을 예약한다. 탭이 숨거나 끄면 소리를 줄이고 고리를 멈춘다.
import { stepsBetween, engineKind, engineMix, rainLevel, rainShelter, crashLevel, groundSurface, windLevel, suitMix, thunderAt, distGain, impactSound, passBy } from './sfx-core.js';
import { createEngineVoice, createEngineStore } from './engine-voice.js';
import { createStreet } from './street.js';
import { streetRev } from './street-core.js';
import { createWorldSounds } from './world-sounds.js';
import { createReacts } from './street-reacts.js';
import { createHeld } from './held.js';

const TAU = .12, MASTER = .55;
/** 사이렌 소리. 2026-12-11에 껐다가 2026-12-25 요청(출동과 이송 때 사이렌을 켜고 달린다)으로 다시 켰다 */
const SIRENS = true, WAIL = ['siren_ambulance', 'siren_fire', 'siren_police', 'siren_tow'];
/** 달리는 사이렌의 이름. 견인차의 사이렌은 실제로는 법에 없지만 요청으로 낸다: 출동하거나 태우고 가는 차(sr, 도착해 quiet이면 조용하다)와 쫓는 순찰차(pursuit). 없으면 null */
export const sirenOf = a => (a.sr && !a.quiet || a.pursuit ? a.kind === 'ambulance' ? WAIL[0] : a.kind === 'firetruck' ? WAIL[1] : a.kind === 'tow' ? WAIL[3] : WAIL[2] : null);
// 다른 모듈이 자기 합성음 대신 부르는 짧은 표본: 켤 때 미리 받아 둔다(첫 소리부터 녹음으로)
export const CUES = ['horn', 'horn_street', 'kiosk_tap', 'card_pay', 'shop_chime', 'lift_ding', 'shop_door', 'home_door', 'shower', 'sizzle', 'suit_clink', 'sonic_boom', 'descend', 'ripple_chime',
  'race_beep', 'race_go', 'race_cp', 'race_fanfare', 'phone_ring', 'firework', 'pond_splash', 'temple_bell', 'yaho', 'laugh_m', 'laugh_f', 'note', 'shutter', 'reward', 'subway_arrive', 'door_open', 'door_close', 'puddle', 'switch', 'wings'];

export function createSfx({ G = () => globalThis.__game, AC = globalThis.AudioContext || globalThis.webkitAudioContext, doc = globalThis.document, base = doc?.baseURI, fetchFn = globalThis.fetch?.bind(globalThis), raf = globalThis.requestAnimationFrame?.bind(globalThis) } = {}) {
  let ctx = null, master = null, on = false, frame = 0, manifest = null, noise = null;
  const bufs = new Map(), loading = new Map(), loops = {}, targets = new WeakMap(), lastV = new WeakMap();
  let engine = null, engineStore = null, rideAt = 0;
  const ridden = { a: null, v: 0, thr: 0, gear: 0 };
  // 내 차와 거리의 차가 같은 엔진 녹음을 나눠 쓴다
  const engines = () => engineStore ||= createEngineStore({ ctx, load, json: f => fetchFn(new URL('sfx/' + f, base).href).then(r => (r.ok ? r.json() : null)) });
  const ownEngine = () => engine ||= createEngineVoice({ ctx, out: () => reacts.amb, ramp, store: engines() });
  let lastPhase = NaN, lastT = 0, airT = 0, lastMode = '', lastAir = false, lastFlash = 0, lastSwim = false, lastStroke = 0, lastVy = 0, lastWreck = false, jets = [], lastImpact = {}, lastRide = false, lastChute = false, heliObj = null, heliLook = 0, lastDoor = -1e9, sirens = {}, nearT = 0, street = null, reacts = null, wasGround = true, lastCrash = -Infinity, lastSpeed = 0, stepI = 0, roofT = 0, roofed = false, roofX = NaN, roofZ = NaN, worldAt = 0;

  const ensure = () => {
    if (!AC) return null;
    try { ctx ||= globalThis.__koopAC ||= new AC(); } catch { return null; }
    if (!master) { master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); reacts = createReacts({ ctx, out: master, sample, edges, touch: !!doc?.body?.classList?.contains?.('mb-touch') }); }
    return ctx;
  };
  const wake = () => { if (on && ctx?.state === 'suspended') ctx.resume?.().catch?.(() => {}); };
  const ramp = (p, v, tau = TAU) => { if (targets.get(p) === v) return; p.setTargetAtTime(v, ctx.currentTime, tau); targets.set(p, v); };

  // 표본 목록: { name: ["file.mp3", ...] }. 없으면 빈 목록(모두 합성)
  const list = () => (manifest ||= fetchFn ? fetchFn(new URL('sfx/manifest.json', base).href).then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({}));
  // 이름의 표본 하나(여럿이면 차례로)를 고른다. 아직 없으면 받기 시작하고 null(이번에는 합성)
  // 슈트의 고리는 다른 소리와 같은 표본을 따로 돌린다 (표본은 한 번만 받아 푼다)
  const SAME = { suit_air: 'wind', suit_jet: 'jet_roar', suit_skim: 'boat_wash', door: 'shop_door', pay: 'card_pay', siren_tow: 'siren_ambulance' };
  // 이름 끝의 번호는 그 이름의 몇 번째 표본인지를 뜻한다(hit_person_2: hit_person 의 둘째)
  const takes = (m, name) => { const t = m[name] ? null : /^(.+)_(\d+)$/.exec(name), f = t && m[t[1]]?.[t[2] - 1]; return m[name] || (f ? [f] : []); };
  function sample(name, pick = 0) {
    name = SAME[name] || name;
    const got = bufs.get(name);
    if (got) return got.length ? got[pick % got.length] : null;
    if (!loading.has(name)) loading.set(name, list().then(m => Promise.all(takes(m, name).map(f => fetchFn(new URL('sfx/' + f, base).href).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))))))
      .then(b => bufs.set(name, b), () => bufs.set(name, [])));
    return null;
  }
  const load = f => fetchFn(new URL('sfx/' + f, base).href).then(r => (r.ok ? r.arrayBuffer() : null));
  const white = () => {
    if (noise) return noise;
    const n = ctx.sampleRate * 2 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let s = 0x2f6e2b1; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = (s >>> 0) / 2 ** 31 - 1; }
    return (noise = b);
  };

  // 한 번 나는 소리. 표본이 있으면 그것을, 없으면 synth(out, t) 로 합성
  function shot(name, gain, synth, rate = 1, delay = 0) {
    if (!ensure() || ctx.state !== 'running' || !(gain > .002)) return;
    const t = ctx.currentTime + delay, g = ctx.createGain(); g.gain.value = gain; g.connect(master);
    const b = sample(name, stepI += 1 + (Math.random() * 3 | 0)); // 같은 발소리가 연달아 나지 않게 건너뛰며 고름
    if (b) { const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (.94 + Math.random() * .12); s.connect(g); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(t); return; }
    const end = synth(g, t); setTimeout(() => g.disconnect(), (end - ctx.currentTime) * 1e3 + 200);
  }
  // MP3 는 앞뒤에 인코더 무음을 붙인다. 고리는 이음매가 맞춰져 있으니 그 무음만 빼고 돌린다(초)
  const seams = new WeakMap(); // 같은 표본은 한 번만 훑는다
  function edges(b) { let e = seams.get(b); if (!e) seams.set(b, e = findEdges(b)); return e; }
  function findEdges(b) {
    const d = b.getChannelData(0), n = d.length; let i = 0, j = n - 1;
    while (i < n && Math.abs(d[i]) < 1e-3) i++;
    while (j > i && Math.abs(d[j]) < 1e-3) j--;
    return j - i > b.sampleRate * .5 ? [i / b.sampleRate, (j + 1) / b.sampleRate] : [0, b.duration];
  }
  // 걸린 고리 소리. 표본이 들어오면 합성 고리를 표본으로 바꾼다
  function loop(name, synth, key = name) {
    let L = loops[key];
    if (!L) { L = loops[key] = { g: ctx.createGain(), src: null, real: false, rate: 1 }; L.g.gain.value = 0; L.g.connect(reacts.amb); }
    if (!L.src || !L.real) {
      const b = sample(name);
      if (b || !L.src) {
        try { L.src?.stop(); } catch {} L.src?.disconnect();
        if (b) { L.src = ctx.createBufferSource(); L.src.buffer = b; L.src.loop = true; [L.src.loopStart, L.src.loopEnd] = edges(b); L.src.connect(L.g); L.src.start(0, L.src.loopStart); L.real = true; }
        else { L.src = synth(L.g); L.real = false; }
      }
    }
    return L;
  }
  const setRate = (L, r) => (L.real ? ramp(L.src.playbackRate, Math.min(2, r), .08) : L.src.setRate?.(r));
  const quiet = name => { const L = loops[name]; if (L) ramp(L.g.gain, 0); };

  // ---- 합성 ----
  const noiseSrc = () => { const s = ctx.createBufferSource(); s.buffer = white(); s.loop = true; return s; };
  function synthStep(out, t, run) {
    const s = noiseSrc(), f = ctx.createBiquadFilter(), e = ctx.createGain(), d = run ? .07 : .09;
    f.type = 'bandpass'; f.frequency.value = (run ? 1300 : 900) * (.85 + Math.random() * .3); f.Q.value = 1.1;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .004); e.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f).connect(e).connect(out); s.start(t, Math.random()); s.stop(t + d + .02); s.onended = () => s.disconnect();
    return t + d;
  }
  function synthCrash(out, t, big) {
    const s = noiseSrc(), f = ctx.createBiquadFilter(), e = ctx.createGain(), o = ctx.createOscillator(), oe = ctx.createGain(), d = big ? .9 : .4;
    f.type = 'lowpass'; f.frequency.setValueAtTime(big ? 5000 : 3500, t); f.frequency.exponentialRampToValueAtTime(400, t + d);
    e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(.001, t + d);
    o.frequency.setValueAtTime(big ? 70 : 110, t); o.frequency.exponentialRampToValueAtTime(40, t + .25);
    oe.gain.setValueAtTime(big ? 1.2 : .7, t); oe.gain.exponentialRampToValueAtTime(.001, t + .3);
    s.connect(f).connect(e).connect(out); o.connect(oe).connect(out);
    s.start(t, Math.random()); s.stop(t + d); o.start(t); o.stop(t + .32);
    return t + d;
  }
  function synthRain(out) {
    const s = noiseSrc(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 450; lp.type = 'lowpass'; lp.frequency.value = 5200;
    s.connect(hp).connect(lp).connect(out); s.start(); return s;
  }
  function synthSkid(out) {
    const s = noiseSrc(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 6;
    s.connect(f).connect(out); s.start(); return s;
  }
  // 엔진: 톱니파(점화 주파수)와 그 절반 높이 삼각파를 낮게 걸러 웅웅거림. rate 1 = 공회전 근처
  const synthEngine = hz => out => {
    const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), m = ctx.createGain();
    a.type = 'sawtooth'; b.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 2; m.gain.value = .5;
    a.frequency.value = hz; b.frequency.value = hz / 2;
    a.connect(f); b.connect(f); f.connect(m).connect(out); a.start(); b.start();
    return {
      stop() { try { a.stop(); b.stop(); } catch {} }, disconnect() { m.disconnect(); },
      setRate: r => { ramp(a.frequency, hz * r, .08); ramp(b.frequency, hz * r / 2, .08); ramp(f.frequency, 500 + 600 * r, .08); },
    };
  };
  function synthAvas(out) { // 전기차 저속 경고음: 맥놀이 나는 두 사인파
    const a = ctx.createOscillator(), b = ctx.createOscillator(), m = ctx.createGain(); a.frequency.value = 520; b.frequency.value = 523; m.gain.value = .25;
    a.connect(m); b.connect(m); m.connect(out); a.start(); b.start();
    return { stop() { try { a.stop(); b.stop(); } catch {} }, disconnect() { m.disconnect(); }, setRate: r => { ramp(a.frequency, 520 * r, .1); ramp(b.frequency, 523 * r, .1); } };
  }

  function synthBell(out) { // 건널목 종: 1초에 두 번 울리는 두 음
    const a = ctx.createOscillator(), b = ctx.createOscillator(), beat = ctx.createOscillator(), m = ctx.createGain(); a.frequency.value = 712; b.frequency.value = 1431; beat.type = 'square'; beat.frequency.value = 2; m.gain.value = .15;
    beat.connect(m.gain); a.connect(m); b.connect(m); m.connect(out); a.start(); b.start(); beat.start();
    return { stop() { try { a.stop(); b.stop(); beat.stop(); } catch {} }, disconnect() { m.disconnect(); } };
  }
  const world = createWorldSounds({ loop, quiet, ramp, setRate, shot, ready: n => { if (ensure()) sample(n); }, engine: synthEngine, hiss: synthRain, bell: synthBell, thud: (o, t) => synthCrash(o, t, false) }, G);

  // 다른 모듈이 하는 동안만 나는 고리: held.js. 듣는 자리는 cue와 같고, 차 안에서는 작게
  const held = createHeld({ sample, loop, quiet, ramp, setRate, listener() { const st = G()?.st, drive = st?.mode === 'drive' && st.car?.pos; return st?.pos ? { x: (drive || st.pos).x, z: (drive || st.pos).z, env: drive ? .6 : 1 } : null; } });
  const hold = (...a) => { if (on && ensure() && ctx.state === 'running') held.hold(...a); };

  let voice, warned=false;
  function announce(message, volume = .52) {
    const synth=globalThis.speechSynthesis;
    if (!on || !synth || synth.speaking || doc?.hidden || !globalThis.SpeechSynthesisUtterance) return;
    const utterance=new SpeechSynthesisUtterance(message);
    utterance.lang='ko-KR';
    utterance.volume=volume;
    utterance.rate=1.08;
    voice=utterance;
    utterance.onend=utterance.onerror=()=>{ if (voice===utterance) voice=null; };
    synth.speak(utterance);
  }
  function railSound(t) {
    const moving=t && !t.closedNow && (t.ride || t.z>t.path.platform-12) && t.trainSpeed>0;
    if (moving) {
      const v=Math.round(t.trainSpeed)/83;
      const motor=loop('metro_motor',synthEngine(48));
      setRate(motor,.72+v*2.7);
      ramp(motor.g.gain,.03+.068*v,.12);
      ramp(loop('metro_wheels',synthRain).g.gain,.035+.21*v,.13);
      const braking=t.ride ? t.ride.stop!==t.ride.index : t.trainAge<0;
      if (braking) {
        const brake=loop('metro_brake',synthAvas);
        ramp(brake.g.gain,.035*(1-v),.08);
        setRate(brake,1.65+.7*v);
      } else quiet('metro_brake');
    } else for (const name of ['metro_motor','metro_wheels','metro_brake']) quiet(name);
    const closing=t && !t.closedNow && t.z>t.path.platform && t.trainAge>7.45 && t.trainAge<9;
    if (closing && !warned) for (const delay of [0,.28,.56]) {
      const osc=ctx.createOscillator(), env=ctx.createGain(), at=ctx.currentTime+delay;
      osc.frequency.value=868;
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(.075,at+.015);
      env.gain.linearRampToValueAtTime(0,at+.17);
      osc.connect(env); env.connect(master); osc.start(at); osc.stop(at+.19);
    }
    warned=!!closing;
  }

  // ---- 한 화면 ----
  function tick() {
    frame = on ? raf?.(tick) || 0 : 0;
    if (!on || !ensure()) return;
    const g = G(); if (!g?.st) return;
    const now = performance.now(), dt = Math.min(.1, lastT ? (now - lastT) / 1e3 : 0); lastT = now;
    const hidden = !!doc?.hidden;
    ramp(master.gain, hidden || ctx.state !== 'running' ? 0 : MASTER, .3);
    if ((hidden || !g.st.metro) && voice) { globalThis.speechSynthesis?.cancel(); voice=null; }
    if (hidden) return;
    held.step(now);
    if (g.st.metro || loops.metro_motor || warned) railSound(g.st.metro);
    const st = g.st, mode = st.mode, fleet = g.fleet, car = st.car, lift = st.stay?.over === false && Number.isFinite(st.stay.ag?.slot) ? st.stay.ag : null, riding = !!g.traffic?.riding || !!lift; // lift: 뒷자리에 탄 택시, 순찰차, 구급차(life/carried.js)
    const driving = mode === 'drive' && !fleet?.isAircraft && car;

    // 발소리: 걷거나 달릴 때 다리 그림이 땅에 닿는 박자마다. 자전거, 헤엄, 탈것 안에서는 없음
    const swim = !!st.swimP?.on, walk = mode === 'walk' && !riding && !st.bike && !swim;
    const sp = g.velVec ? Math.hypot(g.velVec.x, g.velVec.z) : 0, run = sp > 3, P = st.pos || { x: 0, y: 0, z: 0 };
    const W = g.weather, indoor = !!(st.home?.active || doc?.body?.classList?.contains?.('ci-inside') && !doc.body.classList.contains('ci-door')); // ci-door: the shop door stands open, the street is heard
    if (walk && st.onGround && sp > .5 && Number.isFinite(lastPhase)) {
      const n = stepsBetween(lastPhase, st.walkPhase);
      if (n) {
        // 발밑 소리: 실내, 눈, 풀,흙, 젖은 길. 그 외(콘크리트,아스팔트)는 걷기와 뛰기 표본이 따로 있다
        const local=W?.winter?.at(P.x,P.y,P.z), h = g.heightAt?.(P.x, P.z), surf = groundSurface({ indoor, cover: g.coverAt?.(P.x, P.z) ?? 0, ground: !(P.y > (h ?? P.y) + .6), snow: local?.snow ?? W?.snowCover ?? 0, wet: local?.wet ?? W?.wetCover ?? 0 });
        const name = surf ? 'step_' + surf : run ? 'step_run' : 'step_walk', rate = surf && run ? 1.12 : 1;
        for (let k = n; k > 0; k--) shot(name, run ? .5 : .32, (o, t) => synthStep(o, t, run), rate);
      }
    }
    lastPhase = st.walkPhase;
    // 착지: 0.35초 넘게 떠 있다가 닿으면 한 번 크게
    if (walk && !st.onGround) airT += dt; else { if (walk && !wasGround && airT > .35) shot('step_land', .7, (o, t) => synthStep(o, t, true)); airT = 0; }
    wasGround = !!st.onGround;

    // 비: 지붕, 고가 아래에서는 빗방울이 직접 들리지 않아 조금 작게, 실내와 차량은 더 차폐
    const flying = mode === 'drive' && !!fleet?.isAircraft, coll = g.streamer?.collider, raining = W?.mode === 'rain';
    if (raining && !indoor && !driving && !flying && mode !== 'fly' && (coll?.roofAt || coll?.roadCeilAt)) {
      if (now >= roofT || Math.hypot(P.x - roofX, P.z - roofZ) > 2) {
        roofT = now + 250; roofX = P.x; roofZ = P.z;
        const py = P.y || 0, y1 = py + 8;
        let roofTop = -Infinity;
        if (coll.roofAt) {
          const lastRoof = coll.lastRoof;
          try { roofTop = coll.roofAt(P.x, P.z, y1 - .6); } finally { coll.lastRoof = lastRoof; }
        }
        const deckBottom = coll.roadCeilAt?.(P.x, P.z, py + 1.6, y1) ?? Infinity;
        roofed = roofTop > py + 1.6 && roofTop <= y1 || deckBottom > py + 1.6 && deckBottom < y1;
      }
    } else { roofed = false; roofT = 0; }
    const shelter = rainShelter({ indoor, roofed: !!roofed, driving, flying: flying || mode === 'fly' });
    const rain = rainLevel(W?.mode, W?.liveData?.precipMm) * shelter;
    if (rain > 0) ramp(loop('rain', synthRain).g.gain, rain * .5, .8); else quiet('rain');
    // 바람: 실제(또는 평년) 풍속. 슈트 비행의 바람은 아래 suitMix
    const chute = !!fleet?.paraOpen, wind = chute ? Math.max(.5, windLevel(W?.liveData?.windSpeedMs, W?.mode)) : mode === 'fly' || flying ? 0 : windLevel(W?.liveData?.windSpeedMs, W?.mode) * (indoor ? .15 : driving ? .35 : 1); // 낙하산이 펴진 동안은 바람이 크게
    if (wind > 0) ramp(loop('wind', synthRain).g.gain, wind * .3, 1.2); else quiet('wind');
    // 슈트 비행: 바람, 분사, 물 스침
    const F = mode === 'fly' && st.flight;
    if (F) {
      if (lastMode !== 'fly') for (const n of ['crash_small', 'crash_big', 'splash', 'step_land']) sample(n);
      const v = st.flyVel, m = suitMix({ speed: Math.hypot(v.x, v.y, v.z), thrust: F.thrust, near: Math.max(g.flightFx?.feel?.near || 0, F.gust.length() / 7), skim: F.skim == null ? 0 : 1 - (F.h - 1) / 6 });
      const air = loop('suit_air', synthRain), jet = loop('suit_jet', synthRain);
      ramp(air.g.gain, m.air, .12); setRate(air, m.airRate); ramp(jet.g.gain, m.jet, .12); setRate(jet, m.jetRate);
      if (m.skim > 0) ramp(loop('suit_skim', synthRain).g.gain, m.skim, .12); else quiet('suit_skim');
    } else { quiet('suit_air'); quiet('suit_jet'); quiet('suit_skim'); }
    // 천둥: 번개 빛(weather.flash)이 켜지는 순간부터 거리만큼 늦게
    const fl = W?.flash || 0;
    if (fl > 0 && !lastFlash) { const th = thunderAt(); shot('thunder', th.gain * (indoor ? .5 : 1), (o, t) => synthCrash(o, t, true), th.far ? .85 : 1, th.delay); }
    lastFlash = fl;

    // 따릉이: 페달과 체인 소리, 빠를수록 크고 빠르게
    if (mode === 'walk' && st.bike && st.onGround && sp > .5) { const L = loop('bike', synthSkid); ramp(L.g.gain, Math.min(1, sp / 6) * .4, .15); setRate(L, .75 + Math.min(.6, sp / 16)); } else quiet('bike');

    // 물: 들어가는 순간 첨벙(떨어진 속도만큼), 헤엄치면 팔 젓는 박자(swim.js 의 ph 가 한 바퀴 돌 때)마다
    if (swim && !lastSwim) shot('splash', Math.min(1, .35 + Math.abs(lastVy) / 12), (o, t) => synthCrash(o, t, false));
    const ph = st.swimP?.ph ?? 0;
    if (swim && lastSwim && ph < lastStroke - .5 && sp > .2) shot('swim', .4, (o, t) => synthStep(o, t, false));
    lastSwim = swim; lastStroke = ph; lastVy = st.vy || 0;

    // 타고 내리기: 문 닫는 소리, 내연기관은 이어서 시동. 전기차는 문 소리만, 스쿠터는 시동만
    if (mode === 'drive' && lastMode !== 'drive') for (const n of ['crash_small', 'crash_big', 'glass_side', 'glass_screen', 'scrape']) sample(n); // 첫 충돌에 늦지 않게 미리 받는다
    if (mode !== lastMode && lastMode) {
      const spec = fleet?.currentSpec, kind = engineKind(spec), door = now - lastDoor > 1500; // 탈취 동작이 방금 문 소리를 냈으면 또 내지 않음
      if (mode === 'drive' && kind !== 'air') {
        if (kind !== 'moto' && door) shot('door_close', .55, (o, t) => synthStep(o, t, true));
        if (kind === 'moto') shot('moto_start', .5, (o, t) => synthCrash(o, t, false));
        else if (kind === 'car' || kind === 'diesel') shot('engine_start', .45, (o, t) => synthCrash(o, t, false), kind === 'diesel' ? .8 : 1, .45);
      } else if (mode === 'drive' && kind === 'air' && door) shot('door_close', .45, (o, t) => synthStep(o, t, true));
      else if (lastMode === 'drive' && !lastAir && engineKind(spec) !== 'moto' && door) shot('door_close', .55, (o, t) => synthStep(o, t, true));
    }
    lastMode = mode; lastAir = flying;
    // 버스 타고 내리기: 공기 문 소리
    const ride = g.traffic?.riding || null;
    if (!!ride !== lastRide) shot('bus_door', .5, (o, t) => synthCrash(o, t, false));
    lastRide = !!ride;
    // 낙하산: 펴지는 순간 천 소리(펴진 동안의 바람은 위 바람 고리에서)
    if (chute && !lastChute) shot('chute_open', .6, (o, t) => synthCrash(o, t, false));
    lastChute = chute;

    // 헬기, 경비행기: 회전익과 프로펠러 고리. 빠를수록 조금 높게
    if (flying && car && fleet.currentId !== 'airliner') {
      const spec = fleet.currentSpec, name = spec?.kind === 'heli' ? 'heli' : 'plane', v = Math.hypot(g.velVec?.x || 0, g.velVec?.y || 0, g.velVec?.z || 0);
      const L = loop(name, synthEngine(name === 'heli' ? 22 : 60)); ramp(L.g.gain, .5, .4); setRate(L, .9 + Math.min(1, v / (spec?.maxSpeed || 70)) * .3);
      quiet(name === 'heli' ? 'plane' : 'heli');
    } else { quiet('heli'); quiet('plane'); }

    // 여객기와 둘레의 열차, 배, 농기계. 지하철 안에서는 바깥이 들리지 않는다.
    // 고리는 천천히 바뀌니 0.05초마다. 항공기를 타면 바퀴가 닿는 일이 한 화면에만 적히므로 화면마다
    if (st.metro) world.stop(); else if (flying || st.airRide || now >= worldAt) { worldAt = now + 50; world.step(now, dt, driving || flying ? car.pos : P, (indoor || st.hallEye) && !st.airRide ? .2 : driving ? .6 : 1); }

    // 부러진 소화전 물줄기: 물보라 그림(road-effects, 6초)과 같은 동안, 가장 가까운 것 하나, 끝 1초는 줄어듦
    let jet = 0;
    for (let i = jets.length - 1; i >= 0; i--) {
      const J = jets[i], left = J.end - now; if (left <= 0) { jets.splice(i, 1); continue; }
      const L = driving ? car.pos : P; jet = Math.max(jet, distGain(Math.hypot(J.x - L.x, J.z - L.z), 10, 150) * Math.min(1, left / 1e3));
    }
    if (jet > 0) ramp(loop('water_jet', synthRain).g.gain, jet * .4, .2); else quiet('water_jet');

    // 내 차 폭발과 불: 차 안이면 그대로, 밖이면 거리만큼 작게
    if (car?.pos) {
      const d = driving ? 0 : Math.hypot(car.pos.x - P.x, car.pos.z - P.z), near = distGain(d, 8, 220), hp = car.hp ?? 100;
      if (car.wrecked && !lastWreck) shot('explosion', Math.max(.25, near), (o, t) => synthCrash(o, t, true));
      lastWreck = !!car.wrecked;
      const burn = hp < 100 ? near * (car.fire ?? 0) : 0;
      if (burn > 0) ramp(loop('fire', synthRain).g.gain, burn * .35, .5); else quiet('fire');
    }

    // 차
    if (driving) {
      const spec = fleet.currentSpec, kind = engineKind(spec), v = car.speed || 0, acc = dt ? (Math.abs(v) - Math.abs(lastSpeed)) / dt : 0;
      const E = fleet.motion; // 손으로 몰 때의 실제 페달, 회전수, 미끄러짐(app-ext/fleet-drive.js)
      const mix = engineMix(kind, v, spec?.maxSpeed, car.wrecked ? 0 : E ? Math.min(1, Math.max(0, E.thr) * (E.shift > 0 ? .3 : 1) + (car.boosting ? .3 : 0)) : Math.max(0, Math.min(1, acc / 4 + (car.boosting ? .6 : 0))), E?.rpm);
      if (mix.gain > 0 && !car.wrecked) {
        // 실제 녹음(engine-voice.js). 받는 동안과 못 받았을 때는 예전 고리 하나로 낸다
        const real = ownEngine().play(kind, mix.rpm, mix.throttle, mix.gain * .45), name = kind === 'moto' ? 'engine_moto' : kind === 'diesel' ? 'engine_diesel' : 'engine_car';
        for (const k of ['engine_car', 'engine_moto', 'engine_diesel']) if (real || k !== name) quiet(k);
        if (!real) { const L = loop(name, synthEngine(kind === 'moto' ? 70 : kind === 'diesel' ? 32 : 45)); ramp(L.g.gain, mix.gain * .45, .1); setRate(L, mix.rate); }
      } else { engine?.quiet(); for (const k of ['engine_car', 'engine_moto', 'engine_diesel']) quiet(k); }
      if (mix.avas > 0) { const L = loop('ev_avas', synthAvas); ramp(L.g.gain, mix.avas * .16, .15); setRate(L, mix.rate); } else quiet('ev_avas');
      ramp(loop('road', synthRain).g.gain, mix.road * .18, .3);
      // 타이어: 마른 포장에서는 끼익, 젖은 길에서는 작게, 눈과 흙에서는 울지 않고 바닥 긁는 소리만 커진다
      const under=car.pos && W?.winter?.at(car.pos.x,car.pos.y,car.pos.z), slide = Math.max(Math.abs(car.slip ?? car.drift ?? 0), 0), wet = (under?.wet ?? Math.max(W?.wet || 0, W?.wetCover || 0)) > .3, loose = (under?.snow ?? W?.snowCover ?? 0) > .35 || (E?.ground || 0) > .5;
      const squeal = E ? Math.max(Math.abs(v) > 4 ? E.slide * E.slide * .8 : 0, E.spin * .9, E.abs && Math.abs(v) > 5 ? .3 : 0) : Math.abs(v) > 6 && slide > .12 ? Math.min(1, (slide - .12) * 3) : 0;
      const skid = loose ? 0 : squeal * (wet ? .3 : 1);
      if (skid > .03) { const L = loop('skid', synthSkid); ramp(L.g.gain, skid * .3, .06); setRate(L, .82 + Math.min(.3, Math.abs(v) / 90)); } else quiet('skid');
      if (loose) ramp(loop('road', synthRain).g.gain, Math.min(.4, mix.road * .3 + squeal * .2), .12);
      lastSpeed = v;
    } else {
      // 버스를 타고 있으면 실내에서 듣는 디젤 엔진과 바닥 소음
      const bus = !!ride || !!lift;
      if (lift) ridden.a = lift;
      else if (bus && now >= rideAt) { // 탄 버스: 가장 가까운 버스(실내 카메라가 그 안에 있다)
        rideAt = now + 250; let near = 40; ridden.a = null;
        for (const a of g.traffic.agents || []) if (a.active && a.isBus) { const d = Math.hypot(a.motion[4] - P.x, a.motion[6] - P.z); if (d < near) { near = d; ridden.a = a; } }
      }
      const kind = bus && ridden.a ? passBy(ridden.a).kind : 'diesel'; let real = false;
      if (bus && ridden.a && kind !== 'ev') { // 실제 속도로 고른 기어와 회전수로 낸다. 전기 버스는 바닥 소음만
        const v = Math.abs(ridden.a.motion[1]); if (dt > 0) ridden.thr += (Math.max(0, Math.min(1, (v - ridden.v) / dt / 1.3)) - ridden.thr) * Math.min(1, dt * 2.5); ridden.v = v;
        const R = streetRev(kind, v, ridden.thr, true, ridden); real = ownEngine().play(kind, R.rpm, ridden.thr, .12 + .08 * ridden.thr + .06 * R.rpm, R.hz);
      } else engine?.quiet();
      const old = !!ride && kind !== 'ev' && !real;
      for (const k of ['engine_car', 'engine_moto', 'ev_avas', 'skid', ...(old ? [] : ['engine_diesel']), ...(bus ? [] : ['road'])]) quiet(k);
      if (old) { const L = loop('engine_diesel', synthEngine(32)); ramp(L.g.gain, .18, .4); setRate(L, .75); }
      if (bus) ramp(loop('road', synthRain).g.gain, .08, .4);
      lastSpeed = 0;
    }

    // 사이렌과 공기 브레이크: 0.25초마다 둘레의 차를 본다
    if (now >= nearT) {
      nearT = now + 250; const was = sirens; sirens = {};
      const A = g.traffic?.agents, L = driving ? car.pos : P;
      if (A?.length) for (const a of A) {
        const m = a.motion; if (!m || !a.active) continue;
        const d = Math.hypot(m[4] - L.x, m[6] - L.z);
        // 사이렌: 종류마다 가장 가까운 하나, 500 m 안. 다가오면 높게, 멀어지면 낮게 들린다(도플러)
        const w = SIRENS && d < 1200 && sirenOf(a); if (w) sample(w); // 멀리서 미리 받아 둔다
        if (w && d < 500 && !(sirens[w]?.d < d)) sirens[w] = { d, a, rate: was[w]?.a === a ? 343 / (343 + Math.max(-40, Math.min(40, (d - was[w].d) / .25))) : 1 };
        // 버스와 대형 트럭이 막 섰을 때 공기 브레이크. 35 m 안
        const v0 = lastV.get(a) || 0, v1 = Math.abs(m[1]); lastV.set(a, v1);
        if (d < 60 && v1 > .5 && passBy(a).air) sample('air_brake');
        if (d < 35 && v0 > .5 && v1 < .2 && passBy(a).air) shot('air_brake', distGain(d, 6, 35) * .35 * (indoor ? .2 : driving ? .5 : 1), (o, t) => synthStep(o, t, false));
      }
    }
    // 지나가는 차, 번화가, 횡단보도, 물가, 새
    if (ctx.state === 'running') {
      if (!street) { street = createStreet({ ctx, engines: engines(), out: reacts.amb, running: reacts.running, sample, edges, load, touch: !!doc?.body?.classList?.contains?.('mb-touch'), say: m => announce(m, .4) }); reacts.attach(street); }
      street.update(g, now, { indoor: indoor || !!st.hallEye, driving, riding, flying: flying || mode === 'fly' }); if (!st.metro && !st.space) reacts.update(g, now); // 거리의 반응: street-reacts.js
    }

    // 내가 몰거나 타고 있는 차의 사이렌은 지붕 너머로 조금 작게
    const mine = SIRENS && driving && fleet.sirenOn ? fleet.sirenSound || WAIL[2] : null;
    for (const k of WAIL) {
      const q = sirens[k], v = q ? (q.a === lift ? .5 : distGain(q.d, 25, 500) * (indoor ? .3 : driving || riding ? .7 : 1)) : 0, g1 = Math.max(v, k === mine ? .5 : 0) * .4;
      if (g1 > 0 && sample(k)) { const L = loop(k, null); ramp(L.g.gain, g1, .3); ramp(L.src.playbackRate, (k === 'siren_tow' ? .84 : 1) * (q && v >= g1 / .4 && q.a !== lift ? q.rate : 1), .25); } else quiet(k);
    }

    // 경찰 헬기와 응급헬기(traffic-ext/police-heli.js, air-ambulance.js, 장면 이름 police-heli, air-ambulance). 거리만큼 작게
    if (now >= heliLook) { heliLook = now + 2e3; const Q = driving ? car.pos : P; let bd = Infinity; heliObj = null; for (const o of g.scene?.children || []) if (o.visible && (o.name === 'air-ambulance' || o.name === 'police-heli')) { const d = Math.hypot(o.position.x - Q.x, o.position.z - Q.z); if (d < bd) { bd = d; heliObj = o; } } } // 여러 대면 가장 가까운 것
    const hp3 = heliObj?.visible && heliObj.position, Lh = driving ? car.pos : P;
    const hg = hp3 ? distGain(Math.hypot(hp3.x - Lh.x, hp3.y - (Lh.y || 0), hp3.z - Lh.z), 40, 700) : 0;
    if (hg > 0) ramp(loop('heli_outside', synthEngine(22)).g.gain, hg * .45 * (indoor ? .3 : 1), .5); else quiet('heli_outside');
  }

  // 부딪힘(차, 사람, 자전거, 길거리 소품, 가로등, 신호등, 나무, 소화전): traffic-ext 의 충돌 계산이 종류와 닿는 속도, 자리를 넘긴다.
  // 듣는 자리(차 안이면 차, 아니면 사람)에서 멀수록 작게. 같은 종류는 0.25초에 한 번. 바로 뒤에 오는 차 쪽 충격(hit)은 겹치지 않게 넘긴다
  function impact(kind, speed, x, z, breaks = false) {
    if (!on) return;
    const s = impactSound(kind, speed, breaks), now = performance.now(), g = G(), st = g?.st;
    if (!s || now - (lastImpact[s.name] ?? -1e9) < 250) return;
    lastImpact[s.name] = now; lastCrash = now;
    const L = st?.mode === 'drive' && st.car?.pos ? st.car.pos : st?.pos, d = L && Number.isFinite(x) ? Math.hypot(x - L.x, z - L.z) : 0, k = distGain(d, 10, 200);
    if (s.jet) jets.push({ x, z, end: now + s.jet * 1e3, life: s.jet * 1e3 });
    shot(s.name, s.gain * k, kind === 'person' ? (o, t) => synthStep(o, t, true) : (o, t) => synthCrash(o, t, s.name === 'crash_big' || s.name.endsWith('_fall')));
  }

  // 내가 몰지 않는 탈것이 터지는 소리(traffic-ext/vehicle-wear.js). 배는 물이 차며 가라앉으므로 물소리
  function blast(x, z, boat) {
    if (!on) return;
    const st = G()?.st, L = st?.mode === 'drive' && st.car?.pos ? st.car.pos : st?.pos, k = L ? distGain(Math.hypot(x - L.x, z - L.z), 12, 400) : 0;
    if (k > .01) shot(boat ? 'splash' : 'explosion', k, (o, t) => synthCrash(o, t, !boat));
  }

  // 다른 모듈이 부르는 한 번 나는 소리. 자리(x, z)를 주면 거리만큼 작게. o: { delay 초, rate 재생 속도, dur 초(그동안 되풀이), lp 낮은 통과 Hz, pan -1..1, own, late }
  // late 면 표본을 아직 못 받았을 때 합성하지 않고, 1.2초 안에 들어오면 그때 낸다
  // own 이면 부른 쪽에 자기 합성음이 있다: 표본이 없거나(효과음 꺼짐, 아직 못 받음) 소리를 낼 수 없으면 false 를 돌려 그쪽이 합성음을 내게 한다.
  // 표본으로 냈으면 true. own 이 아니면 표본이 없을 때 여기서 합성한다
  function cue(name, gain = .5, x, z, o = {}) {
    if (!on || !name || !ensure() || ctx.state !== 'running') return false;
    const st = G()?.st, L = st?.mode === 'drive' && st.car?.pos ? st.car.pos : st?.pos;
    const k = L && Number.isFinite(x) ? distGain(Math.hypot(x - L.x, z - L.z), 10, 160) : 1;
    if (name.startsWith('door_')) lastDoor = performance.now();
    // 거리의 경적: 울린 차의 자리(__koopHonk)를 방금 남겼으면 그쪽에서 들리게 하고, 둘 중 한 가지 경적을 고른다. 크기는 부른 쪽이 이미 줄였다
    const hk = name === 'horn' && !Number.isFinite(x) ? globalThis.__koopHonk : null;
    if (hk && street && performance.now() - hk.t < 60) { o = { ...street.where(hk.x, hk.z), rate: .94 + Math.random() * .12, ...o }; if (Math.random() < .5 && sample('horn_street')) name = 'horn_street'; }
    const b = sample(name, stepI += 1 + (Math.random() * 3 | 0));
    if (!b && o.late) { // 처음 쓰는 소리
      const t0 = performance.now(); loading.get(name)?.then(() => { if (bufs.get(name)?.length && performance.now() - t0 < 1200) cue(name, gain, x, z, { ...o, late: false }); });
      return true;
    }
    if (!b) { if (o.own) return false; shot(name, gain * k, (out, t) => synthStep(out, t, true), o.rate || 1, o.delay || 0); return true; }
    if (!(gain * k > .002)) return true;
    const t = ctx.currentTime + (o.delay || 0), g = ctx.createGain(), src = ctx.createBufferSource();
    g.gain.value = gain * k; src.buffer = b; src.playbackRate.value = o.rate || 1;
    let head = g; // 메아리처럼 멀고 둔한 소리: 낮은 통과, 좌우
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); head = p; }
    head.connect(master);
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; src.connect(f); f.connect(g); } else src.connect(g);
    if (o.dur) { src.loop = true; [src.loopStart, src.loopEnd] = edges(b); g.gain.setValueAtTime(gain * k, t + Math.max(0, o.dur - .25)); g.gain.linearRampToValueAtTime(0, t + o.dur); src.start(t, src.loopStart); src.stop(t + o.dur + .05); }
    else src.start(t);
    src.onended = () => { src.disconnect(); g.disconnect(); };
    return src; // 부른 쪽이 일찍 멈출 수 있게
  }

  // 충돌: fleet-damage 가 세기(m/s)를 넘긴다. 벽에 붙어 미는 동안 매 화면 부르므로 0.35초에 한 번만
  function hit(imp) {
    if (!on) return;
    const c = crashLevel(imp), now = performance.now();
    if (!c || now - lastCrash < 350) return; // 방금 impact 가 소리를 냈으면 넘김
    lastCrash = now;
    shot(c.big ? 'crash_big' : 'crash_small', c.gain, (o, t) => synthCrash(o, t, c.big));
  }

  // 턱을 넘거나 떨어져 스프링이 바닥을 칠 때: 둔한 쿵 소리 k 0..1
  let lastThump = 0;
  function thump(k) {
    const now = performance.now(); if (!on || !(k > .05) || now - lastThump < 160) return;
    lastThump = now; shot('door_close', Math.min(.6, .12 + k * .5), (o, t) => synthCrash(o, t, false), .55 + Math.random() * .08);
  }

  function set(v) {
    on = !!v;
    if (on) {
      globalThis.__koopSfx = api;
      if (!ensure()) return;
      reacts.set(true); wake(); for (const ev of ['pointerdown', 'keydown', 'touchstart']) doc?.addEventListener?.(ev, wake, { passive: true });
      // Each cue also comes by itself when it is first needed. The whole set waits for the city, the people and the cars.
      const cues = () => { if (on) for (const n of CUES) sample(n); }, when = globalThis.__koopWhen;
      if (when) when('calm', 4e4).then(cues); else cues();
      if (!frame && raf) frame = raf(tick);
    } else {
      if (voice) { globalThis.speechSynthesis?.cancel(); voice=null; }
      if (master && ctx) ramp(master.gain, 0, .1);
      // 다 줄인 뒤 고리를 멈춘다
      held.clear(); reacts?.set(false); street?.dispose(); street = null; engine?.stop(.6);
      setTimeout(() => { if (on) return; for (const L of Object.values(loops)) { try { L.src?.stop(); } catch {} L.src?.disconnect(); L.g.disconnect(); } for (const k in loops) delete loops[k]; }, 600);
    }
  }
  const api = { set, hit, thump, impact, blast, cue, hold, tick, announce, get on() { return on; }, get loops() { return loops; }, get street() { return street; }, get reacts() { return reacts; }, get engine() { return engine; },
    /** For places with sounds of their own (rides/ride-sound.js): the running context, the way out that this switch and the shocks act on, the seams of a loop, and the shared recordings */
    port: () => (on && ensure() ? { ctx, out: reacts.amb, edges, sample } : null) };
  return api;
}
