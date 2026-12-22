// 거리 소리 재생: 화면의 차가 지나가는 소리(거리, 속도, 좌우, 도플러), 먼 도로와 번화가 바탕음, 사람 웅성임과 이웃의 발소리, 횡단보도 음향신호기,
// 버스 정류장 문, 가게 문, 물가, 새와 곤충. 열차, 배, 분수는 world-sounds.js. sfx.js 가 만들고 화면마다 update 를 부른다(메뉴 '효과음'을 따른다).
// 계산은 street-core.js. 녹음은 street/ 의 CC0, CC BY 파일(출처 street/LICENSE.txt)이고 처음 필요할 때만 받는다. 없으면 그 소리만 빠진다.
// 소리의 자리는 모두 화면에 보이는 것에서 얻는다. 가까운 것부터 정해진 수만 울려 휴대폰에서도 가볍다.
import { distGain, groundSurface, passBy } from './sfx-core.js';
import { vehicleMix, doppler, airCut, panOf, pickVehicles, beds, signalWave, chimeWave, SIGNAL, pressShare, parseSignals, wildlife, GREEN, findWater } from './street-core.js';

const { hypot, abs, min, max, floor } = Math;
const ENGINE = { car: 'engine_car', diesel: 'engine_diesel', moto: 'engine_moto', ev: 'ev_avas' };
const LOUD = 1.7; // 내 발소리, 빗소리(sfx.js)와 견준 거리 소리 전체 크기. 6 m 앞을 시속 50 km 로 지나는 차가 보통 비보다 조금 크게(그려서 잰 값으로 맞춤)

export function createStreet({ ctx, out, sample, edges, load, touch = false, rnd = Math.random }) {
  // 모든 거리 소리는 낮은 통과(실내, 차 안)와 가벼운 눌림(여러 대가 겹쳐도 찢어지지 않게)을 거친다
  const bus = ctx.createGain(), mute = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor?.();
  mute.type = 'lowpass'; mute.frequency.value = 18000; bus.gain.value = 0; bus.connect(mute);
  if (comp) { comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25; mute.connect(comp); comp.connect(out); } else mute.connect(out);
  const set = new WeakMap(), ramp = (p, v, tau = .1) => { const o = set.get(p); if (o !== undefined && abs(o - v) <= abs(v) * .004) return; p.setTargetAtTime(v, ctx.currentTime, tau); set.set(p, v); };
  const MAX = touch ? 4 : 6, voices = new Map(), loops = {}, ears = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
  let rankAt = 0, voiceAt = 0, bedAt = 0, waterAt = 0, shopAt = 0, wildAt = 0, green = 0, water = null, walkers = [], signals = null, askedSignals = false, lights = [], lightAt = 0, stepped = 0;
  const heard = new Map(), busWait = new WeakMap(), gait = new WeakMap();
  let sig = null, chime = null;

  const source = (b, loop) => { const s = ctx.createBufferSource(); s.buffer = b; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = edges(b); } return s; };
  const panner = () => ctx.createStereoPanner?.() || ctx.createGain();
  const pan = (p, v, tau) => { if (p.pan) ramp(p.pan, v, tau); };
  const pickN = (() => { let i = 0; return () => (i += 1 + (rnd() * 3 | 0)); })();

  // 자리에서 한 번 나는 소리
  function shot(name, gain, x, z, { ref = 6, reach = 90, rate = 1, delay = 0, vary = .06 } = {}) {
    const d = hypot(x - ears.x, z - ears.z), k = gain * distGain(d, ref, reach); if (!(k > .003)) return false;
    const b = sample(name, pickN()); if (!b) return false;
    const s = source(b), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = panner();
    f.type = 'lowpass'; f.frequency.value = airCut(d); g.gain.value = k; if (p.pan) p.pan.value = panOf(x - ears.x, z - ears.z, ears.rx, ears.rz);
    s.playbackRate.value = rate * (1 - vary + rnd() * vary * 2);
    s.connect(f); f.connect(g); g.connect(p); p.connect(bus); s.onended = () => { s.disconnect(); p.disconnect(); }; s.start(ctx.currentTime + delay);
    return true;
  }
  // 이어지는 바탕음. 크기가 0 이면 잠시 뒤 고리를 멈춘다
  function bed(name, gain, { lp = 18000, at = null, tau = 1.2, rate = 1 } = {}) {
    let L = loops[name];
    if (!(gain > .004)) { if (L) { ramp(L.g.gain, 0, tau * .6); if (!L.end) L.end = ctx.currentTime + tau * 4; else if (ctx.currentTime > L.end) { stop(L.s); L.p.disconnect(); delete loops[name]; } } return; }
    if (!L) {
      const b = sample(name); if (!b) return;
      L = loops[name] = { s: source(b, true), f: ctx.createBiquadFilter(), g: ctx.createGain(), p: panner(), end: 0 };
      L.f.type = 'lowpass'; L.f.frequency.value = lp; L.g.gain.value = 0; L.s.connect(L.f); L.f.connect(L.g); L.g.connect(L.p); L.p.connect(bus);
      L.s.start(0, L.s.loopStart + rnd() * max(0, L.s.loopEnd - L.s.loopStart - .1));
    }
    L.end = 0; ramp(L.g.gain, gain, tau); ramp(L.f.frequency, lp, .4); ramp(L.s.playbackRate, rate, .3);
    pan(L.p, at ? panOf(at.x - ears.x, at.z - ears.z, ears.rx, ears.rz) : 0, .3);
  }
  const stop = s => { try { s.stop(); } catch {} s.disconnect(); };

  // ---- 차 ----
  function release(a, V) { for (const g of [V.tg, V.eg]) g.gain.setTargetAtTime(0, ctx.currentTime, .1); voices.delete(a); setTimeout(() => { stop(V.t); if (V.e) stop(V.e); V.p.disconnect(); }, 600); }
  function addVoice(a, wet) {
    const { kind, air: big } = passBy(a), tb = sample(wet > .35 ? 'tyres_wet' : 'tyres'), eb = sample(ENGINE[kind]); if (!tb) return;
    const V = { kind, big, t: source(tb, true), e: eb && source(eb, true), tg: ctx.createGain(), eg: ctx.createGain(), f: ctx.createBiquadFilter(), p: panner(), v: abs(a.motion[1]), d: NaN, at: 0, thr: 0, vary: .94 + rnd() * .12 };
    V.f.type = 'lowpass'; V.tg.gain.value = V.eg.gain.value = 0;
    V.t.connect(V.tg); V.e?.connect(V.eg); V.tg.connect(V.f); V.eg.connect(V.f); V.f.connect(V.p); V.p.connect(bus);
    for (const s of [V.t, V.e]) if (s) s.start(0, s.loopStart + rnd() * max(0, s.loopEnd - s.loopStart - .1));
    voices.set(a, V);
  }
  function drive(a, V, t, wet) {
    const m = a.motion, dx = m[4] - ears.x, dz = m[6] - ears.z, dy = (m[5] || 0) + .6 - ears.y, d = max(1.5, hypot(dx, dy, dz)), v = abs(m[1]), dt = t - V.at;
    if (V.at && dt > 0) { const acc = (v - V.v) / dt; V.thr += (max(0, min(1, acc / 2.2)) - V.thr) * min(1, dt * 4); }
    // 다가오는 속도: 차의 방향과 자리로 셈한다(화면이 느려도 튀지 않게)
    const closing = -((m[7] || 0) * dx + (m[8] || 0) * dz) / d * m[1], mix = vehicleMix(V.kind, v, V.thr, wet, V.big), dop = doppler(closing), k = distGain(d, 5, 95);
    V.v = v; V.at = t; V.d = d;
    ramp(V.tg.gain, mix.tyre * k * .55); ramp(V.t.playbackRate, mix.tyreRate * dop * V.vary, .06);
    if (V.e) { ramp(V.eg.gain, (V.kind === 'ev' ? mix.avas : mix.engine) * k); ramp(V.e.playbackRate, min(2.2, mix.rate * dop * V.vary), .08); }
    ramp(V.f.frequency, airCut(d)); pan(V.p, panOf(dx, dz, ears.rx, ears.rz), .06);
  }

  // ---- 음향신호기 ----
  function crossing(g, now, hour) {
    if (!signals) { if (!askedSignals) { askedSignals = true; load('street/signals.bin').then(b => { signals = b && parseSignals(b); }, () => {}); } return; }
    if (now >= lightAt) {
      lightAt = now + 300; lights = [];
      const near = hypot(ears.x, ears.z) < 32000 ? signals.near(ears.x, ears.z, 70) : [];
      const heads = near.length ? g.traffic?.getSignalState?.().heads || [] : [];
      for (const [x, z] of near) {
        let H = null, bd = 25; for (const h of heads) { const d = hypot(h.x - x, h.z - z); if (d < bd) { bd = d; H = h; } }
        if (H) lights.push({ key: x + ',' + z, x: H.x, z: H.z, green: H.ped > 0, d: hypot(H.x - ears.x, H.z - ears.z) });
      }
      for (const l of lights) {
        const h = heard.get(l.key) || { green: null, src: null, last: 0 };
        // 빨간불에서 녹색으로 바뀌는 순간에만 시작. 버튼을 누른 사람이 있었는지는 추정 비율로 고른다. 한 번에 두 곳까지
        if (l.green && h.green === false && !h.src && rnd() < pressShare(hour) && [...heard.values()].filter(q => q.src).length < 2) begin(h, l);
        if (l.green) h.last = now;
        h.green = l.green; h.x = l.x; h.z = l.z; h.seen = now; heard.set(l.key, h);
      }
    }
    for (const [key, h] of heard) {
      if (h.src && now - h.last > 700) { h.g.gain.setTargetAtTime(0, ctx.currentTime, .02); const { src, p } = h; h.src = null; setTimeout(() => { stop(src); p.disconnect(); }, 200); }
      if (h.src) { const d = hypot(h.x - ears.x, h.z - ears.z); ramp(h.g.gain, .16 * distGain(d, 5, 75)); ramp(h.f.frequency, airCut(d)); pan(h.p, panOf(h.x - ears.x, h.z - ears.z, ears.rx, ears.rz), .08); }
      else if (now - (h.seen || 0) > 5000) heard.delete(key);
    }
  }
  function begin(h, l) {
    const buf = w => { const d = w(ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); return b; };
    sig ||= buf(signalWave); chime ||= buf(chimeWave);
    const t = ctx.currentTime, one = ctx.createBufferSource(); one.buffer = chime;
    h.src = ctx.createBufferSource(); h.src.buffer = sig; h.src.loop = true; h.g = ctx.createGain(); h.f = ctx.createBiquadFilter(); h.f.type = 'lowpass'; h.p = panner();
    h.g.gain.value = .16 * distGain(l.d, 5, 75); one.connect(h.f); h.src.connect(h.f); h.f.connect(h.g); h.g.connect(h.p); h.p.connect(bus);
    one.start(t); h.src.start(t + SIGNAL.chime + .1); stats.crossings++;
  }

  const stats = { crossings: 0, doors: 0, steps: 0, shops: 0, birds: 0 };
  const silence = () => { for (const [a, V] of [...voices]) release(a, V); for (const k in loops) bed(k, 0); for (const h of heard.values()) if (h.src) { stop(h.src); h.p.disconnect(); h.src = null; } };

  function update(g, now, { indoor = false, driving = false, riding = false, flying = false } = {}) {
    const st = g.st, W = g.weather, P = driving ? st.car.pos : st.pos; if (!P) return;
    const e = g.camera?.matrixWorld?.elements; ears.x = P.x; ears.y = (P.y || 0) + (driving ? 1.1 : 1.6); ears.z = P.z; if (e) { ears.rx = e[0]; ears.rz = e[2]; }
    const height = max(0, (P.y || 0) - (g.heightAt?.(P.x, P.z) ?? P.y ?? 0)), open = driving && g.fleet?.currentSpec?.kind === 'moto';
    if (st.metro || st.space || height > 1500) { if (voices.size || Object.keys(loops).length) silence(); ramp(bus.gain, 0, .3); return; } // 지하철 안, 우주
    ramp(bus.gain, LOUD * (indoor ? .28 : open ? .8 : driving ? .5 : riding ? .4 : flying ? .55 : 1), .3); ramp(mute.frequency, indoor ? 650 : open ? 18000 : driving || riding ? 1500 : 18000, .3);
    const t = ctx.currentTime, wet = W?.wetCover || 0, rain = W?.mode === 'rain' ? 1 : W?.mode === 'snow' ? .5 : 0, hour = Number(g.hour ?? g.clockH?.()) || 0, A = g.traffic?.agents;

    if (now >= rankAt) {
      rankAt = now + 250;
      const list = pickVehicles(A, ears, MAX, { playing: voices, skip: g.traffic?.riding ? A?.reduce((b, a) => (a.active && a.isBus && (!b || dist(a) < dist(b)) ? a : b), null) : null });
      const keep = new Set(list.map(x => x[1]));
      for (const [a, V] of [...voices]) if (!keep.has(a) || !a.active || abs(hypot(a.motion[4] - ears.x, a.motion[6] - ears.z) - V.d) > 60) release(a, V); // 자리가 확 바뀐 차(다시 쓰인 칸)는 새로 시작
      for (const [, a] of list) if (!voices.has(a)) addVoice(a, wet);
      // 정류장에 선 버스: 문 여는 소리, 떠날 때 닫는 소리
      if (A) for (const a of A) if (a.isBus && a.active) {
        if (dist(a) < 90) sample('bus_door'); // 첫 정차부터 들리게 미리 받는다
        const w = a.motion[2] > 0 && abs(a.motion[1]) < .3, was = busWait.get(a); busWait.set(a, w);
        if (was !== undefined && was !== w && shot('bus_door', .4, a.motion[4], a.motion[6], { ref: 5, reach: 60, delay: w ? .3 : 0, rate: w ? 1 : 1.06 })) stats.doors++;
      }
      crossing(g, now, hour);
      walkers = [];
      if (height < 4 && !driving) for (const L of [g.npc?.active, g.npc?.crowd]) if (L) for (const a of L) { const d = hypot(a.x - P.x, a.z - P.z); if (d < 9 && a.gaitMode > 0) walkers.push([d, a]); }
      walkers.sort((p, q) => p[0] - q[0]); walkers.length = min(walkers.length, touch ? 2 : 3);
    }
    if (now >= voiceAt) { voiceAt = now + 50; for (const [a, V] of voices) drive(a, V, t, wet); }
    // 이웃의 발소리: 다리 그림의 반 바퀴마다 한 발
    for (const [, a] of walkers) {
      const n = floor((a.p || 0) * 2), was = gait.get(a); gait.set(a, n);
      if (was === undefined || was === n || now - stepped < 60) continue;
      const s = groundSurface({ indoor, cover: g.coverAt?.(a.x, a.z) ?? 0, snow: W?.snowCover || 0, wet });
      if (shot(s ? 'step_' + s : 'step_walk', .13, a.x, a.z, { ref: 2, reach: 12, vary: .1 })) { stepped = now; stats.steps++; }
    }

    if (now >= bedAt) {
      bedAt = now + 500;
      let cars = 0, near = 0, people = 0; const count = (x, z) => { const d = hypot(x - P.x, z - P.z); if (d < 34) people += min(1, 7 / max(1, d)); };
      if (A) for (const a of A) if (a.active && abs(a.motion[1]) > 1.5) { cars++; if (hypot(a.motion[4] - P.x, a.motion[6] - P.z) < 60) near++; }
      for (const L of [g.npc?.active, g.npc?.crowd]) if (L) for (const a of L) count(a.x, a.z);
      const S = g.npc?.ambient?.sim; if (S?.x) for (let i = 0; i < S.N; i++) if (!S.live || S.live[i]) count(S.x[i], S.z[i]);
      const b = beds({ cars, near, people, hour, height });
      bed('roar', b.roar * .3, { lp: 1400 }); bed('avenue', b.avenue * .34); bed('crowd', b.crowd * .22 * (rain ? .7 : 1), { lp: 3800 });

    }
    if (now >= waterAt) {
      waterAt = now + 1500; let n = 0, k = 0;
      if (g.coverAt) {
        for (const r of [12, 30, 55]) for (let i = 0; i < 8; i++) { const a = i / 4 * Math.PI + r; n++; if (GREEN.has(g.coverAt(P.x + r * Math.cos(a), P.z + r * Math.sin(a)))) k++; }
        green = k / n; water = height < 40 ? findWater((x, z) => g.coverAt(x, z) === 3, P.x, P.z) : null;
      }
      const w = water ? distGain(max(water.d, height), 8, 75) : 0;
      bed('shore', water?.wide ? w * .45 : 0, { at: water?.d ? water : null, tau: 1.5 }); bed('stream', water?.stream ? w * .4 : 0, { at: water?.d ? water : null, tau: 1.5 });
      const Y = new Date(Date.now() + 324e5), doy = g.month ? (g.month - .5) * 30.4 : (Date.UTC(Y.getUTCFullYear(), Y.getUTCMonth(), Y.getUTCDate()) - Date.UTC(Y.getUTCFullYear(), 0, 1)) / 864e5;
      const L = wildlife({ hour, doy, green, rain, tempC: W?.liveData?.tempC }), low = max(0, 1 - height / 80);
      bed('sparrows', L.sparrow * low * .2, { tau: 2.5, lp: 9000 }); bed('cicada', L.cicada * low * .4, { tau: 3 }); bed('crickets', L.cricket * low * .25, { tau: 3 });
      // 가끔 한 마리씩: 까치(한 해 내내), 봄과 여름의 지저귐. 둘레 아무 데서나
      if (now >= wildAt) {
        const away = () => { const a = rnd() * 6.283, r = 14 + rnd() * 28; return [P.x + r * Math.cos(a), P.z + r * Math.sin(a)]; };
        if (wildAt && height < 60) { const m = L.magpie * .5, s = L.song; if (rnd() < s) { if (shot('birds', .3, ...away(), { ref: 9 })) stats.birds++; } else if (rnd() < m) { if (shot('magpie', .5, ...away(), { ref: 9 })) stats.birds++; } }
        wildAt = now + 6000 + rnd() * 16000;
      }
    }
    // 문 연 가게(식당, 카페): 가까운 사람이 있을 때 이따금 문 여닫는 소리와 종소리
    if (now >= shopAt) {
      if (shopAt && !indoor && !driving && !flying && height < 4 && walkers.length) { const S = g.interact?.mealStops?.(P.x, P.z), s = S?.length && S[min(S.length - 1, rnd() * 4 | 0)]; if (s && shot(rnd() < .35 ? 'shop_chime' : 'shop_door', .16, s.x, s.z, { ref: 4, reach: 26 })) stats.shops++; }
      shopAt = now + 14000 + rnd() * 26000;
    }
  }
  const dist = a => hypot(a.motion[4] - ears.x, a.motion[6] - ears.z);
  const where = (x, z) => ({ pan: panOf(x - ears.x, z - ears.z, ears.rx, ears.rz), lp: airCut(hypot(x - ears.x, z - ears.z)) });
  return { update, where, stats, get voices() { return voices; }, get loops() { return loops; }, get heard() { return heard; }, get lights() { return lights; }, get green() { return green; }, get water() { return water; }, bus,
    dispose() { silence(); setTimeout(() => { for (const k in loops) { stop(loops[k].s); delete loops[k]; } bus.disconnect(); mute.disconnect(); comp?.disconnect(); }, 700); } };
}
