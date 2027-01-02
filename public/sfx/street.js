// 거리 소리 재생: 화면의 차가 지나가는 소리(거리, 속도, 좌우, 도플러), 먼 도로와 번화가 바탕음, 사람 웅성임과 이웃의 발소리, 횡단보도 음향신호기,
// 버스 정류장 문, 가게 문, 물가, 새와 곤충. 열차, 배, 분수는 world-sounds.js. sfx.js 가 만들고 화면마다 update 를 부른다(메뉴 '효과음'을 따른다).
// 건물에 가리고 벽에 되울리는 소리, 시장, 학교 운동장, 지하철 출입구, 골목 실외기, 분수와 폭포도 여기서 낸다. 계산은 street-core.js 와 street-places.js. 녹음은 street/ 의 CC0, CC BY 파일(출처 street/LICENSE.txt)이고 처음 필요할 때만 받는다. 없으면 그 소리만 빠진다.
// 소리의 자리는 모두 화면에 보이는 것에서 얻는다. 가까운 것부터 정해진 수만 울려 휴대폰에서도 가볍다.
import { distGain, groundSurface, passBy } from './sfx-core.js';
import { bandGains, STREET } from './engine-voice.js';
import { vehicleMix, streetRev, doppler, airCut, panOf, pickVehicles, beds, signalWave, chimeWave, SIGNAL, pressShare, parseSignals, wildlife, GREEN, findWater } from './street-core.js';
import { watchZones, zonesNear } from '../lib/school-zones.js';
import { blocked, behind, surround, echoWave, marketLevel, playTime, zoneDist, metroOpen, fanShare, hasSignal, GREEN_SAY, nearestJets } from './street-places.js';

const { hypot, abs, min, max, floor } = Math;
const ENGINE = { car: 'engine_car', diesel: 'engine_diesel', moto: 'engine_moto', ev: 'ev_avas' };
const LOUD = 1.7; // 내 발소리, 빗소리(sfx.js)와 견준 거리 소리 전체 크기. 6 m 앞을 시속 50 km 로 지나는 차가 보통 비보다 조금 크게(그려서 잰 값으로 맞춤)

export function snowMuffle(cover){
  const k=Math.max(0,Math.min(1,cover||0));
  return {gain:1-.19*k,cut:18000-8700*k};
}
export function createStreet({ ctx, out, sample, edges, load, touch = false, rnd = Math.random, say = null, running = null, engines = null }) {
  // 모든 거리 소리는 낮은 통과(실내, 차 안)와 가벼운 눌림(여러 대가 겹쳐도 찢어지지 않게)을 거친다
  const bus = ctx.createGain(), mute = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor?.();
  mute.type = 'lowpass'; mute.frequency.value = 18000; bus.gain.value = 0; bus.connect(mute);
  if (comp) { comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25; mute.connect(comp); comp.connect(out); } else mute.connect(out);
  const set = new WeakMap(), ramp = (p, v, tau = .1, near = abs(v) * .004) => { const o = set.get(p); if (o !== undefined && abs(o - v) <= near) return; p.setTargetAtTime(v, ctx.currentTime, tau); set.set(p, v); };
  // 차 소리는 초에 20번 고친다. 예약(setTargetAtTime)은 소리 스레드와 자물쇠를 나눠 써서 비싸므로 귀에 안 들리는 차이(크기와 높은 소리 2 % = 0.17 dB, 좌우 0.004)는 건너뛴다
  const FINE = .02;
  const MAX = touch ? 4 : 6, voices = new Map(), loops = {}, ears = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
  let rankAt = 0, voiceAt = 0, bedAt = 0, waterAt = 0, shopAt = 0, wildAt = 0, green = 0, water = null, walkers = [], signals = null, askedSignals = false, lights = [], lightAt = 0, stepped = 0;
  let coll = null, room = { echo: 0, alley: 0, side: null, deck: false }, roomAt = 0, places = null, schools = null, unwatch = null, placeAt = 0, dogAt = 0, probeAt = 0, spokeAt = -1e9, inside = false;
  let clock = 0;
  const heard = new Map(), busWait = new WeakMap(), gait = new WeakMap();
  let sig = null, chime = null;

  const source = (b, loop) => { const s = ctx.createBufferSource(); s.buffer = b; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = edges(b); } return s; };
  const panner = () => ctx.createStereoPanner?.() || ctx.createGain();
  const pan = (p, v, tau) => { if (p.pan) ramp(p.pan, v, tau, .004); };
  const pickN = (() => { let i = 0; return () => (i += 1 + (rnd() * 3 | 0)); })();

  // 벽과 다리 밑의 되울림. 트인 곳에서는 이음을 끊어 계산이 들지 않는다
  const echoes = {};
  function echo(name, wet, sec) {
    let E = echoes[name];
    if (!(wet > .015)) { if (E?.on) { ramp(E.g.gain, 0, .4); if (!E.end) E.end = ctx.currentTime + 2.5; else if (ctx.currentTime > E.end) { bus.disconnect(E.g); E.on = false; } } return; }
    if (!ctx.createConvolver) return;
    if (!E) {
      E = echoes[name] = { g: ctx.createGain(), c: ctx.createConvolver(), on: false, end: 0 }; const b = ctx.createBuffer(2, floor(ctx.sampleRate * sec), ctx.sampleRate);
      for (let i = 0; i < 2; i++) b.getChannelData(i).set(echoWave(ctx.sampleRate, sec, 77 + i * 1013).subarray(0, b.length)); E.c.normalize = false; E.c.buffer = b; E.g.gain.value = 0; E.g.connect(E.c); E.c.connect(mute);
    }
    if (!E.on) { bus.connect(E.g); E.on = true; } E.end = 0; ramp(E.g.gain, wet, .5);
  }
  const hidden = (x, y, z) => blocked(coll, ears, x, y, z);

  // 자리에서 한 번 나는 소리
  function shot(name, gain, x, z, { ref = 6, reach = 90, rate = 1, delay = 0, vary = .06 } = {}) {
    const d = hypot(x - ears.x, z - ears.z), full = gain * distGain(d, ref, reach); if (!(full > .003)) return false; const far = behind(hidden(x, ears.y, z), airCut(d)), k = full * far.gain;
    const b = sample(name, pickN()); if (!b) return false;
    const s = source(b), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = panner();
    f.type = 'lowpass'; f.frequency.value = far.lp; g.gain.value = k; if (p.pan) p.pan.value = panOf(x - ears.x, z - ears.z, ears.rx, ears.rz);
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
  function release(a, V) { for (const g of [V.tg, V.eg]) g.gain.setTargetAtTime(0, ctx.currentTime, .1); voices.delete(a); setTimeout(() => { stop(V.t); if (V.e) stop(V.e); for (const b of V.rec || []) { stop(b.s); b.g.disconnect(); } V.p.disconnect(); }, 600); }
  function addVoice(a, wet) {
    const { kind, air: big } = passBy(a), tb = sample(wet > .35 ? 'tyres_wet' : 'tyres'), eb = kind === 'ev' ? sample(ENGINE.ev) : null; if (!tb) return;
    const V = { kind, big, t: source(tb, true), e: eb && source(eb, true), tg: ctx.createGain(), eg: ctx.createGain(), f: ctx.createBiquadFilter(), p: panner(), v: abs(a.motion[1]), d: NaN, at: 0, thr: 0, occ: 0, occAt: 0, vary: .94 + rnd() * .12 };
    V.f.type = 'lowpass'; V.tg.gain.value = V.eg.gain.value = 0;
    V.t.connect(V.tg); V.e?.connect(V.eg); V.tg.connect(V.f); V.eg.connect(V.f); V.f.connect(V.p); V.p.connect(bus);
    for (const s of [V.t, V.e]) if (s) s.start(0, s.loopStart + rnd() * max(0, s.loopEnd - s.loopStart - .1));
    V.occ = occlude(a); V.occAt = clock; voices.set(a, V);
  }
  // 엔진: 실제 녹음(engine-voice.js)의 고리 둘. 받는 동안은 타이어 소리만 나고, 못 받았으면 예전 고리 하나로 낸다
  const mixed = [];
  function addEngine(V) {
    const set = engines?.get(V.kind, STREET[V.kind]);
    if (set === null) return;
    if (set) { const at = ctx.currentTime + .02 + rnd() * .2; V.set = set; V.rec = set.bands.map((b, i) => engines.start(set, i, V.eg, at)); return; } // 여러 대가 같은 순간에 시작해 한 대처럼 겹치지 않게 조금씩 어긋난다
    const b = sample(ENGINE[V.kind]); if (!b) return;
    V.e = source(b, true); V.e.connect(V.eg); V.e.start(0, V.e.loopStart + rnd() * max(0, V.e.loopEnd - V.e.loopStart - .1));
  }
  const occlude = a => hidden(a.motion[4], (a.motion[5] || 0) + .6, a.motion[6]);
  // 울리는 차들이 건물에 가린 정도의 평균
  const shade = () => { let k = 0; for (const V of voices.values()) k += V.occ / voices.size; return k; };
  function drive(a, V, t, wet) {
    const m = a.motion, dx = m[4] - ears.x, dz = m[6] - ears.z, dy = (m[5] || 0) + .6 - ears.y, d = max(1.5, hypot(dx, dy, dz)), v = abs(m[1]), dt = t - V.at;
    if (V.at && dt > 0) { const acc = (v - V.v) / dt; V.thr += (max(0, min(1, acc / 2.2)) - V.thr) * min(1, dt * 4); }
    // 다가오는 속도: 차의 방향과 자리로 셈한다(화면이 느려도 튀지 않게)
    const closing = -((m[7] || 0) * dx + (m[8] || 0) * dz) / d * m[1], rev = V.kind === 'ev' ? null : streetRev(V.kind, v, V.thr, V.big, V), mix = vehicleMix(V.kind, v, V.thr, wet, V.big, rev?.rpm), dop = doppler(closing), far = behind(V.occ, airCut(d)), k = distGain(d, 5, 95) * far.gain;
    V.v = v; V.at = t; V.d = d;
    const tyre = mix.tyre * k * .55; ramp(V.tg.gain, tyre, .1, tyre * FINE); ramp(V.t.playbackRate, mix.tyreRate * dop * V.vary, .06);
    if (rev && !V.e && !V.rec) addEngine(V);
    if (V.e || V.rec) { const eng = (V.kind === 'ev' ? mix.avas : mix.engine) * k; ramp(V.eg.gain, eng, .1, eng * FINE); if (V.e) ramp(V.e.playbackRate, min(2.2, mix.rate * dop * V.vary), .08); }
    if (V.rec) { bandGains(V.set.bands, rev.hz, 1, mixed); V.rec.forEach((b, i) => { ramp(b.g.gain, mixed[i], .1, FINE); ramp(b.s.playbackRate, rev.hz / V.set.bands[i].hz * dop * V.vary, .08); }); }
    ramp(V.f.frequency, far.lp, .1, far.lp * FINE); pan(V.p, panOf(dx, dz, ears.rx, ears.rz), .06);
  }

  // ---- 음향신호기 ----
  function crossing(g, now, hour) {
    if (!signals) { if (!askedSignals) { askedSignals = true; load('street/signals.bin').then(b => { signals = b && parseSignals(b); }, () => {}); } return; }
    if (now >= lightAt) {
      lightAt = now + 300; lights = [];
      const near = hypot(ears.x, ears.z) < 32000 ? signals.near(ears.x, ears.z, 70) : [], official = near.length || hypot(ears.x, ears.z) < 32000 && signals.near(ears.x, ears.z, 700).length;
      if (near.length) {
        const heads = g.traffic?.getSignalState?.().heads || [];
        for (const [x, z] of near) {
          let H = null, bd = 25; for (const h of heads) { const d = hypot(h.x - x, h.z - z); if (d < bd) { bd = d; H = h; } }
          if (H) lights.push({ key: x + ',' + z, x: H.x, z: H.z, green: H.ped > 0, d: hypot(H.x - ears.x, H.z - ears.z) });
        }
      } else if (!official && now >= probeAt) {
        // 공식 자리 자료가 없는 곳(서울 밖): 교차로마다 시도별 설치율로 고른 추정. 둘레에 없으면 3초 뒤에 다시 본다
        for (const h of g.traffic?.getSignalState?.().heads || []) { const d = hypot(h.x - ears.x, h.z - ears.z); if (d < 70 && hasSignal(h.cx, h.cz) && !lights.some(l => hypot(l.x - h.x, l.z - h.z) < 6)) lights.push({ key: h.x.toFixed(0) + ',' + h.z.toFixed(0), x: h.x, z: h.z, green: h.ped > 0, d }); }
        if (!lights.length) probeAt = now + 3000;
      }
      for (const l of lights) {
        const h = heard.get(l.key) || { green: null, src: null, last: 0 };
        // 빨간불에서 녹색으로 바뀌는 순간에만 시작. 버튼을 누른 사람이 있었는지는 추정 비율로 고른다. 한 번에 두 곳까지
        if (l.green && h.green === false && !h.src && rnd() < pressShare(hour) && [...heard.values()].filter(q => q.src).length < 2) begin(h, l, now);
        if (l.green) h.last = now;
        h.green = l.green; h.x = l.x; h.z = l.z; h.seen = now; if (h.src) h.occ = hidden(l.x, ears.y + 1, l.z); heard.set(l.key, h);
      }
    }
    for (const [key, h] of heard) {
      if (h.src && now - h.last > 700) { h.g.gain.setTargetAtTime(0, ctx.currentTime, .02); const { src, p } = h; h.src = null; setTimeout(() => { stop(src); p.disconnect(); }, 200); }
      if (h.src) { const d = hypot(h.x - ears.x, h.z - ears.z); const far = behind(h.occ || 0, airCut(d)); ramp(h.g.gain, .16 * distGain(d, 5, 75) * far.gain); ramp(h.f.frequency, far.lp); pan(h.p, panOf(h.x - ears.x, h.z - ears.z, ears.rx, ears.rz), .08); }
      else if (now - (h.seen || 0) > 5000) heard.delete(key);
    }
  }
  function begin(h, l, now) {
    const buf = w => { const d = w(ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); return b; };
    sig ||= buf(signalWave); chime ||= buf(chimeWave);
    const t = ctx.currentTime, one = ctx.createBufferSource(); one.buffer = chime;
    h.src = ctx.createBufferSource(); h.src.buffer = sig; h.src.loop = true; h.g = ctx.createGain(); h.f = ctx.createBiquadFilter(); h.f.type = 'lowpass'; h.p = panner();
    h.g.gain.value = .16 * distGain(l.d, 5, 75); one.connect(h.f); h.src.connect(h.f); h.f.connect(h.g); h.g.connect(h.p); h.p.connect(bus);
    one.start(t); h.src.start(t + SIGNAL.chime + .1); stats.crossings++;
    // 가까이 서 있을 때만 안내 말(기기의 한국어 음성). 짧은 사이에 되풀이하지 않는다
    if (say && l.d < 14 && now - spokeAt > 45000) { spokeAt = now; stats.voices++; setTimeout(() => { if (h.src) say(GREEN_SAY); }, SIGNAL.chime * 1000 + 100); }
  }

  const stats = { crossings: 0, doors: 0, steps: 0, shops: 0, birds: 0, voices: 0, dogs: 0 };
  // ---- 장소 ---- 서울의 시장, 학교, 지하철 출입구 자리. 다른 모듈이 이미 받은 파일이라 새로 내려받지 않는다
  function findPlaces() {
    places = { markets: [], exits: [] };
    const json = (f, use) => load('../data/' + f).then(b => { if (b) use(JSON.parse(new TextDecoder().decode(b))); }).catch(() => {}), X = lon => (lon - 126.978) * 88237.38, Z = lat => -(lat - 37.5665) * 110950;
    json('market-gates-seoul.json', d => { places.markets.push(...d.m.map(([, lat, lon]) => [X(lon), Z(lat)])); }); json('seoul-markets.json', d => { places.markets.push(...d.flatMap(m => [m.c, ...m.a || [], ...m.m || []]).map(q => [X(q[1]), Z(q[0])])); });
    json('subway-stations.json', d => { places.exits = d.stations.flatMap(q => (q.exits || []).map(e => [X(e[1]), Z(e[0])])); });
  }
  function placeSounds(g, now, P, hour, height, calm) {
    const near = (list, r) => { let best = null, bd = r; for (const p of list) { const dx = p[0] - P.x, dz = p[1] - P.z; if (abs(dx) < bd && abs(dz) < bd) { const d = hypot(dx, dz); if (d < bd) { bd = d; best = p; } } } return best && { x: best[0], z: best[1], d: bd }; };
    if (!places && hypot(P.x, P.z) < 32000) findPlaces();
    // school grounds: Seoul first, the rest of the country once the player is there (lib/school-zones.js, shared with the street props)
    unwatch ||= watchZones(a => { schools = a; });
    const low = max(0, 1 - height / 60), Y = new Date(Date.now() + 324e5), month = g.month || Y.getUTCMonth() + 1, tempC = g.weather?.liveData?.tempC;
    const M = places && near(places.markets, 110); bed('market', M ? marketLevel(M.d, hour) * low * calm * .26 : 0, { at: M?.d > 25 ? M : null, tau: 1.5, lp: 5200 });
    let S = null; const play = schools ? playTime(hour, Y.getUTCDay(), month, g.month ? 15 : Y.getUTCDate()) : 0;
    if (play) for (const q of Array.isArray(schools) ? schools : zonesNear(schools, P.x, P.z, 320, true)) if (abs(q[0] - P.x) < 320 && abs(q[1] - P.z) < 320) { const e = zoneDist(q, P.x, P.z); if (e.d < 140 && !(S?.d <= e.d)) S = e; }
    const sf = S && behind(hidden(S.x, ears.y, S.z), airCut(S.d)); bed('children', S ? play * distGain(max(S.d, 6), 16, 140) * sf.gain * low * calm * .22 : 0, { at: S?.d > 8 ? S : null, tau: 1.5, lp: sf?.lp });
    let E = metroOpen(hour) && height < 4 ? places && near(places.exits, 22) : null; if (metroOpen(hour) && height < 4) for (const m of g.scene?.userData?.mx || []) { const d = hypot(m.mx - P.x, m.mz - P.z); if (d < (E?.d ?? 22)) E = { x: m.mx, z: m.mz, d }; }
    bed('metro_gate', E ? distGain(max(E.d, 2), 4, 22) * .13 : 0, { at: E?.d > 1.5 ? E : null, lp: 2600, tau: .8 });
    const f = height < 6 ? room.alley * fanShare(month, hour, tempC) * (1 - min(1, voices.size / 5)) : 0;
    bed('fan', f * .15, { at: room.side, tau: 1.5, lp: 3200 });
    // 주택가 골목: 이따금 멀리서 개 짖는 소리
    if (now >= dogAt) { if (dogAt && room.alley > .3 && height < 6) { const a = rnd() * 6.283, r = 25 + rnd() * 30; sample('dog'); if (shot('dog', .5, P.x + r * Math.cos(a), P.z + r * Math.sin(a), { ref: 7, reach: 90 })) stats.dogs++; } dogAt = now + 40000 + rnd() * 80000; }
  }

  const silence = () => { for (const [a, V] of [...voices]) release(a, V); for (const k in loops) bed(k, 0); for (const h of heard.values()) if (h.src) { stop(h.src); h.p.disconnect(); h.src = null; } };

  function update(g, now, { indoor = false, driving = false, riding = false, flying = false } = {}) {
    const slow = now - clock > 100; clock = now; coll = indoor ? null : g.streamer?.collider; const st = g.st, W = g.weather, P = driving ? st.car.pos : st.pos; if (!P) return;
    const e = g.camera?.matrixWorld?.elements; ears.x = P.x; ears.y = (P.y || 0) + (driving ? 1.1 : 1.6); ears.z = P.z; if (e) { ears.rx = e[0]; ears.rz = e[2]; }
    const height = max(0, (P.y || 0) - (g.heightAt?.(P.x, P.z) ?? P.y ?? 0)), open = driving && g.fleet?.currentSpec?.kind === 'moto';
    if (st.metro || st.space || height > 1500) { if (voices.size || Object.keys(loops).length) silence(); ramp(bus.gain, 0, .3); return; } // 지하철 안, 우주
    const damp=snowMuffle(W?.lying ?? W?.snowCover);
    inside = indoor || driving || riding; ramp(bus.gain, LOUD * damp.gain * (indoor ? .28 : open ? .8 : driving ? .5 : riding ? .4 : flying ? .55 : 1), .3); ramp(mute.frequency, indoor ? 650 : open ? damp.cut : driving || riding ? 1500 : damp.cut, .3);
    const t = ctx.currentTime, wet = W?.wetCover || 0, rain = W?.mode === 'rain' ? 1 : W?.mode === 'snow' ? .5 : 0, hour = Number(g.hour ?? g.clockH?.()) || 0, A = g.traffic?.agents;

    // 무거운 셈(차 고르기, 벽, 바탕음, 장소, 물가)은 때가 겹쳐도 한 화면에 하나만 한다. 나머지는 다음 화면들에서 차례로
    //   (초당 10장이 안 되면 밀리지 않게 한 번에)
    let free = true; const due = at => now >= at && (slow || free && !(free = false));
    if (due(rankAt)) {
      rankAt = now + 250;
      const list = pickVehicles(A, ears, MAX, { playing: voices, skip: g.st?.stay?.ag || (g.traffic?.riding ? A?.reduce((b, a) => (a.active && a.isBus && (!b || dist(a) < dist(b)) ? a : b), null) : null) });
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
      if (height < 4 && !driving) for (const L of [g.npc?.active, g.npc?.crowd]) if (L) for (const a of L) { const d = hypot(a.x - P.x, a.z - P.z); if (d < 9 && a.gaitMode > 0 && !running?.has(a)) walkers.push([d, a]); }
      walkers.sort((p, q) => p[0] - q[0]); walkers.length = min(walkers.length, touch ? 2 : 3);
    } else if (!slow) { // 울리는 차가 건물에 가렸는지는 한 화면에 한 대씩, 저마다 0.25초쯤마다 다시 본다
      let old = null, car = null; for (const [a, V] of voices) if (now - V.occAt >= 200 && !(old?.occAt <= V.occAt)) { old = V; car = a; }
      if (old) { old.occ = occlude(car); old.occAt = now; }
    }
    if (slow) for (const [a, V] of voices) if (V.occAt < now) { V.occ = occlude(a); V.occAt = now; }
    if (due(roomAt)) {
      roomAt = now + 1000; room = height < 25 && coll ? surround(coll, P.x, P.y || 0, P.z) : { echo: 0, alley: 0, side: null, deck: false };
      const out = driving && !open ? .4 : 1; echo('street', room.deck ? 0 : room.echo * .3 * out, .6); echo('deck', room.deck ? .4 * out : 0, 1.7);
    }
    if (now >= voiceAt) { voiceAt = now + 50; for (const [a, V] of voices) drive(a, V, t, wet); }
    // 이웃의 발소리: 다리 그림의 반 바퀴마다 한 발
    for (const [, a] of walkers) {
      const n = floor((a.p || 0) * 2), was = gait.get(a); gait.set(a, n);
      if (was === undefined || was === n || now - stepped < 60) continue;
      const local=W?.winter?.at(a.x,a._gy??a.y??g.st.pos.y,a.z);
      const s = groundSurface({ indoor, cover: g.coverAt?.(a.x, a.z) ?? 0, snow: local?.snow ?? W?.snowCover ?? 0, wet:local?.wet??wet });
      if (shot(s ? 'step_' + s : 'step_walk', .13, a.x, a.z, { ref: 2, reach: 12, vary: .1 })) { stepped = now; stats.steps++; }
    }

    if (due(bedAt)) {
      bedAt = now + 500; const dim = shade();
      let cars = 0, near = 0, people = 0; const count = (x, z) => { const d = hypot(x - P.x, z - P.z); if (d < 34) people += min(1, 7 / max(1, d)); };
      if (A) for (const a of A) if (a.active && abs(a.motion[1]) > 1.5) { cars++; if (hypot(a.motion[4] - P.x, a.motion[6] - P.z) < 60) near++; }
      for (const L of [g.npc?.active, g.npc?.crowd]) if (L) for (const a of L) count(a.x, a.z);
      const S = g.npc?.ambient?.sim; if (S?.x) for (let i = 0; i < S.N; i++) if (!S.live || S.live[i]) count(S.x[i], S.z[i]);
      const b = beds({ cars, near, people, hour, height });
      bed('roar', b.roar * .3, { lp: 1400 }); bed('avenue', b.avenue * .34 * (1 - .7 * dim), { lp: dim > .05 ? 9000 - 7800 * dim : 18000 }); bed('crowd', b.crowd * .22 * (rain ? .7 : 1), { lp: 3800 });
    }
    if (due(placeAt)) { placeAt = now + 1000; if (indoor || flying) for (const k of ['market', 'children', 'metro_gate', 'fan']) bed(k, 0); else placeSounds(g, now, P, hour, height, 1 - rain * .5); }
    if (due(waterAt)) {
      waterAt = now + 1500; let n = 0, k = 0;
      if (g.coverAt) {
        for (const r of [12, 30, 55]) for (let i = 0; i < 8; i++) { const a = i / 4 * Math.PI + r; n++; if (GREEN.has(g.coverAt(P.x + r * Math.cos(a), P.z + r * Math.sin(a)))) k++; }
        green = k / n; water = height < 40 ? findWater((x, z) => g.coverAt(x, z) === 3, P.x, P.z) : null;
      }
      const w = water ? distGain(max(water.d, height), 8, 75) : 0;
      bed('shore', water?.wide ? w * .45 : 0, { at: water?.d ? water : null, tau: 1.5 }); bed('stream', water?.stream ? w * .4 : 0, { at: water?.d ? water : null, tau: 1.5 });
      // 움직이는 분수와 폭포(청계폭포 따위)
      const J = height < 60 ? nearestJets(globalThis.__koopJets, P.x, P.z) : {};
      for (const [k, q, v] of [['water_jet', J.jets, .3], ['waterfall', J.fall, .36]]) { const far = q && behind(hidden(q.x, q.y + .5, q.z), airCut(q.d)); bed(k, q ? q.level * distGain(max(q.d, height), 7, 90) * v * far.gain : 0, { at: q?.d > 1 ? q : null, lp: far?.lp }); }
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
  // 자리에서 듣는 크기, 낮은 통과, 좌우(건물에 가린 만큼까지). street-reacts.js 가 쓴다
  const place = (x, z, ref, reach) => { const d = hypot(x - ears.x, z - ears.z), far = behind(hidden(x, ears.y, z), airCut(d)); return { k: distGain(d, ref, reach) * far.gain, lp: far.lp, pan: panOf(x - ears.x, z - ears.z, ears.rx, ears.rz) }; };
  return { update, where, place, shot, ears, get inside() { return inside; }, stats, get voices() { return voices; }, get loops() { return loops; }, get heard() { return heard; }, get lights() { return lights; }, get green() { return green; }, get water() { return water; }, get room() { return room; }, get shade() { return shade(); }, get echoes() { return echoes; }, bus,
    dispose() { unwatch?.(); silence(); setTimeout(() => { for (const k in loops) { stop(loops[k].s); delete loops[k]; } bus.disconnect(); for (const k in echoes) echoes[k].c.disconnect(); mute.disconnect(); comp?.disconnect(); }, 700); } };
}
