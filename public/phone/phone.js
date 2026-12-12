// 인게임 스마트폰 (I 키): 왼쪽에서 꺼내는 폰과 도시 앱. 지연 로드 청크라 부팅 JS에 들어가지 않는다.
// 정류장, 대여소, 역 위치는 실제 데이터(Overture Maps, 서울 지하철 좌표). 도착 시간과 자전거 수는 배차 간격 기반 예상치다.
// Vite 번들 밖 모듈(public/llm, public/interact와 같은 방식): 처음 폰을 꺼낼 때 한 번 받는다. 자전거에 쓰는 three.js 클래스 7개만 main.js가 넘겨 준다(트리셰이킹 유지).
// 화면 문구와 요금표는 public/data/phone.json.
const D = document, mkEl = (t, p, par) => { const e = D.createElement(t); if (p) Object.assign(e, p); par?.appendChild(e); return e; };
const ldJ = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } }, svJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''), U = p => new URL(p, D.baseURI).href;
const { hypot: H, round: R, floor: F, max: X, min: N, sin, cos, atan2, ceil, sqrt, PI } = Math;
const KEY = 'seoulworld-rpg.phone.v1', $ = id => D.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const mix = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; }, mh = s => mix(hash(s));
const nextArr = (seed, h) => h - (Date.now() / 1e3 + hash(seed) % h) % h;
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => s.replace(/[가-힣]/g, c => CHO[F((c.charCodeAt(0) - 44032) / 588)]);
const norm = s => s.toLowerCase().replace(/\s+/g, ''), match = (t, q) => !q || norm(t).includes(q) || cho(norm(t)).includes(q);
const kst = () => new Date().toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });

// src/transit-points.js parseTransitPoints 복제 (STPT v1, Overture Maps 정류장, 대여소 점). 번들 밖이라 직접 읽는다.
const parseSTPT = ab => {
  const dv = new DataView(ab); if (ab.byteLength < 16 || dv.getUint32(0, true) !== 0x54505453 || dv.getUint16(4, true) !== 1) return null;
  const step = dv.getUint16(6, true) / 1000, count = dv.getUint32(8, true), nb = dv.getUint32(12, true);
  const oZ = 16 + count * 2, oK = oZ + count * 2, oN = oK + count + (count & 1), oS = oN + count * 2;
  if (!count || ab.byteLength < oS + nb) return null;
  const names = new TextDecoder().decode(new Uint8Array(ab, oS, nb)).split('\n'), pts = [];
  for (let i = 0; i < count; i++) pts.push({ k: dv.getUint8(oK + i), x: dv.getInt16(16 + i * 2, true) * step, z: dv.getInt16(oZ + i * 2, true) * step, name: names[dv.getUint16(oN + i * 2, true)] || '' });
  return pts;
};

export async function createPhone({ G, THREE, assetUrl = U, toast, safeTeleport, toggleCar, ws = {} }) {
  D.head.appendChild(mkEl('link', { rel: 'stylesheet', href: U('phone/phone.css') }));
  const J = await fetch(new URL('data/phone.json', D.baseURI)).then(r => r.json()), T = J.t, FA = J.fare, f = (k, v) => fmt(T[k], v);
  const won = n => n.toLocaleString() + T.won, dist = m => (m < 1e3 ? R(m) + 'm' : (m / 1e3).toFixed(1) + 'km');
  const mmss = s => (s < 60 ? `<em>${s < 45 ? T.soon : F(s) + T.sec}</em>` : `<em>${F(s / 60)}${T.min}</em> ${F(s % 60)}${T.sec}`);
  const st = G.st, P = st.pos, O = G.manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const sv = ldJ(KEY, {}), save = () => svJ(KEY, sv);
  sv.msgs ||= []; sv.shots ||= [];
  const dd = p => H(p.x - P.x, p.z - P.z), dir = p => J.dir[(R(atan2(p.x - P.x, P.z - P.z) / (PI / 4)) + 12) % 8];
  const near = (arr, n, r = Infinity) => arr.map(p => [dd(p), p]).filter(a => a[0] < r).sort((a, b) => a[0] - b[0]).slice(0, n);
  const msg = (from, t, u) => { sv.msgs.unshift({ from, t, u, at: Date.now() }); sv.msgs.length = N(sv.msgs.length, 30); sv.unread = (sv.unread || 0) + 1; save(); };

  // 업적: 폰에서 한 일을 세고(sv.cnt), 목표에 닿으면 보상을 지갑에 넣는다. 목록과 보상은 phone.json ach.
  sv.cnt ||= {}; sv.ach ||= [];
  const achVal = k => k === 'chat' ? sv.ct.length : k === 'home' ? +!!sv.home : k === 'gu' ? data.q?.stats?.().visitedDistricts || 0 : sv.cnt[k] || 0;
  const cnt = (k, n = 1, mx) => { sv.cnt[k] = mx ? X(sv.cnt[k] || 0, n) : (sv.cnt[k] || 0) + n; save(); achCheck(); };
  function achCheck() {
    for (const [id, e, n, , k, g, w] of J.ach) if (!sv.ach.includes(id) && achVal(k) >= g) {
      sv.ach.push(id); save(); toast(f('achT', { e, n }));
      if (w && data.q) { data.q.addWon(w); msg('🏆 ' + T.ach, f('achMsg', { n, p: won(w) })); }
    }
  }
  // 길안내 음성: 브라우저 음성 합성(ko-KR). 설정은 지도 앱에서 켜고 끈다.
  sv.voice ??= 1;
  const speak = t => { try { if (!sv.voice || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} };
  const relDir = a => Math.abs(a) > 2.4 ? T.vBack : a > .5 ? T.vRight : a < -.5 ? T.vLeft : T.vFwd;

  // 데이터: 장소 색인, 지하철(노선 순서 포함), 정류장/대여소 점. 필요할 때 한 번만 받는다.
  const data = {}, need = (k, fn) => { if (!(k in data)) { data[k] = undefined; fn().then(v => { data[k] = v; refresh(); }, () => { data[k] = null; }); } return data[k]; };
  let places = null;
  const allPlaces = () => places ||= [
    ...(G.manifest.places || []).map(p => { const [e, k] = J.kind[p.kind] || J.kind.place; return { name: p.name, x: p.x, z: p.z, e, k }; }),
    ...(ws.heroLandmarks || []).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { name: l.name, x, z, e: '⭐', k: T.landmark + (l.gu || '') }; }),
    ...(G.manifest.namedBuildings || []).map(b => ({ name: b[3], x: b[0], z: b[1], e: '🏢', k: T.bldg + R(b[2]) + 'm' })),
  ];
  const find = (q, n = 30) => {
    q = norm(q);
    if (!q) return near(allPlaces(), n, 3e3);
    const out = []; for (const p of allPlaces()) if (match(p.name, q)) out.push([dd(p), p]);
    return out.sort((a, b) => a[0] - b[0]).slice(0, n);
  };
  const subway = () => need('sub', async () => {
    const [s, j] = await Promise.all([G.ensureSubway(), fetch(U('data/subway-stations.json')).then(r => r.json())]);
    return { list: s.stations.map(t => ({ s: t, name: t.name, x: t.exitX ?? t.x, z: t.exitZ ?? t.z })), lines: j.lines || {}, routes: j.routes || {}, links: j.links || {}, raw: (j.stations || []).map(t => { const [x, z] = toXZ(t.lat, t.lon); return { ...t, x, z }; }), rideTo: t => s.rideTo(t) };
  });
  const tp = () => need('tp', async () => {
    const t = parseSTPT(await fetch(assetUrl('data/seoul-transit-points.bin')).then(r => r.arrayBuffer())); if (!t) return null;
    const bus = [], bike = [];
    for (const p of t) if (p.k < 2) (p.k ? bike : bus).push(p);
    return { bus, bike };
  });
  const quests = () => need('q', () => G.ensureQuests());
  const pay = (w, what) => {
    const q = data.q; if (!q) { toast(T.noWallet); quests(); return false; }
    if (!q.addWon(-w)) { toast(f('poor', { w: what, f: won(w), b: won(q.state.won) })); return false; }
    return true;
  };

  // 가게(공공데이터 상가정보, 청크별 s_*.json: [x, z, 각도, 업종, 이름]). 업종 0 음식, 4 생활서비스(공인중개사 포함).
  const shopC = new Map(), shops = () => {
    const tx = F(P.x / 500), tz = F(P.z / 500), k = 'sh' + tx + ',' + tz;
    return need(k, async () => {
      const out = [];
      await Promise.all([-1, 0, 1].flatMap(a => [-1, 0, 1].map(async b => {
        const key = `${tx + a},${tz + b}`, f = G.manifest.chunks?.[key]?.sFile; if (!f) return;
        if (!shopC.has(key)) shopC.set(key, fetch(assetUrl('chunks/' + f)).then(r => (r.ok ? r.json() : []), () => []));
        for (const r of await shopC.get(key)) if (r[4] && r[4] !== '업소명없음') out.push({ x: r[0], z: r[1], c: r[3], name: r[4] });
      })));
      return out;
    });
  };
  const menuOf = n => J.menu.find(m => !m[0] || new RegExp(m[0], 'i').test(n));

  // 음악: Web Audio로 코드 진행, 베이스, 멜로디, 드럼을 실시간 합성한다 (음원 파일 없음).
  let ac = null, out = null, mus = null, vol = sv.vol ?? .5;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const tone = (f, t, d, type, v) => {
    const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.value = f;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .02); e.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(e).connect(out); o.start(t); o.stop(t + d + .05);
  };
  let nz = null;
  const hit = (t, d, v, hp) => {
    nz ||= (() => { const b = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; return b; })();
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = nz; f.type = 'highpass'; f.frequency.value = hp;
    e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f).connect(e).connect(out); s.start(t); s.stop(t + d);
  };
  const kick = t => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); e.gain.setValueAtTime(.5, t); e.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(e).connect(out); o.start(t); o.stop(t + .25); };
  const playMusic = i => {
    stopMusic(); ac ||= globalThis.__koopAC ||= new AudioContext(); ac.resume();
    out = ac.createGain(); out.gain.value = vol * .5; out.connect(ac.destination);
    const [name, bpm, wave, prog, scale, sw] = J.music[i], e8 = 30 / bpm; let t = ac.currentTime + .08, n = 0, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    mus = { i, name, id: setInterval(() => {
      while (t < ac.currentTime + .35) {
        const ch = prog[F(n / 16) % prog.length], b = n % 16, sv8 = b % 2 ? e8 * (sw - .5) * .6 : 0, tt = t + sv8;
        if (!b) for (const m of ch) tone(hz(m), tt, e8 * 15, wave === 'sawtooth' ? 'triangle' : wave, .045);
        if (b % 4 === 0) tone(hz(ch[0] - 24), tt, e8 * 3.4, 'sine', .22);
        if (b % 2 === 0 && rnd() < .55) { const r = ch[0] + 12, deg = scale[F(rnd() * scale.length)]; tone(hz(r + deg), tt, e8 * (1 + F(rnd() * 3)), wave, .05); }
        if (b % 8 === 0) kick(tt); if (b % 8 === 4) hit(tt, .18, .16, 1200); hit(tt, .05, b % 2 ? .035 : .06, 6000);
        t += e8; n++;
      }
    }, 90) };
    toast('🎵 ' + name); refresh();
  };
  const stopMusic = () => { if (!mus) return; clearInterval(mus.id); out?.gain.setTargetAtTime(0, ac.currentTime, .08); mus = null; refresh(); };

  // 배달: 주문 후 거리만큼 기다리면 도착
  let pick = null, order = null;
  // 길안내: 화면 위쪽 나침반 칩, 카메라 기준 방향 화살표.
  let nav = null;
  const navEl = mkEl('div', { id: 'ph-nav', innerHTML: '<i>⬆</i><span></span><small></small>' }, D.body);
  const setNav = p => { nav = p && (p.live ? p : { name: p.name, x: p.x, z: p.z, meet: p.meet, lucky: p.lucky }); navEl.style.display = nav ? 'flex' : 'none'; if (nav) { nav.th = J.vTh.findIndex(t => t < dd(nav)); toast(f('navGo', { n: nav.name })); speak(f('vStart', { n: nav.name, d: dist(dd(nav)).replace('km', T.vKm).replace('m', T.vM) })); } };

  // 따릉이: 걷기 속도를 자전거 속도로 바꾸고(walking.js st.bike) 발 아래에 자전거를 붙인다(st.onWalk).
  let bikeM = null; const wheels = [];
  const mkBike = () => {
    const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .55 }), gr = M(0x2fa84f), bk = M(0x1f2937), wh = M(0xf1f5f9);
    const V = (a, b, c) => new THREE.Vector3(a, b, c), seg = (a, b, m = gr, r = .026) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), m);
      c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(c);
    };
    for (const z of [-.52, .52]) {
      const p = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(.31, .035, 6, 20), bk);
      t.rotation.y = PI / 2; p.add(t, new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .09, 8).rotateZ(PI / 2), wh)); p.position.set(0, .34, z); g.add(p); wheels.push(p);
    }
    seg(V(0, .34, -.52), V(0, .3, 0)); seg(V(0, .3, 0), V(0, .84, -.14)); seg(V(0, .34, -.52), V(0, .8, -.12));
    seg(V(0, .3, 0), V(0, .76, .4)); seg(V(0, .34, .52), V(0, .98, .38), bk, .022); seg(V(-.26, .98, .36), V(.26, .98, .36), bk, .018);
    const box = (w, h, d, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(0, y, z); g.add(b); };
    box(.17, .06, .27, .87, -.15, bk); box(.34, .2, .26, .86, .64, wh);
    g.traverse(o => { o.castShadow = true; }); G.scene.add(g); return g;
  };
  const onWalk = (person, mv) => {
    bikeM.position.copy(person.position); bikeM.rotation.y = st.yaw; bikeM.visible = true;
    for (const w of wheels) w.rotation.x = st.walkPhase / .53;
    const u = person.userData, s = sin(st.walkPhase * .5) * (mv ? .42 : 0);
    person.position.y += .12; u.la.rotation.x = u.ra.rotation.x = -1.05; u.ll.rotation.x = -.95 + s; u.rl.rotation.x = -.95 - s;
  };
  const bikeOn = on => { st.bike = on; st.onWalk = on ? onWalk : null; if (on) (bikeM ||= mkBike()).visible = true; else if (bikeM) bikeM.visible = false; };
  if (sv.bike) bikeOn(true);

  // 택시: 호출, 배차 5초 뒤 탑승, 목적지까지 이동.
  let trip = null;
  const taxiFare = p => R((FA.taxi + X(0, ceil((dd(p) * 1.3 - 1600) / 131)) * 100) * (G.env.tod === 'night' ? 1.2 : 1) / 100) * 100;
  const callTaxi = p => {
    if (trip) return toast(T.taxiBusy);
    const fare = taxiFare(p); if (!pay(fare, T.taxi)) return;
    const plate = f('plate', { a: 10 + hash(p.name) % 80, b: 1000 + hash(p.name + 'n') % 9000 });
    trip = { p, fare, plate, t: performance.now() + 5e3 }; toast(f('taxiOk', { p: plate })); refresh();
  };
  const fl = mkEl('div', { id: 'ph-fl' }, D.body);
  const ride = async () => {
    const { p, fare, plate } = trip;
    fl.style.background = '#000'; fl.style.opacity = 1; close();
    await new Promise(r => setTimeout(r, 450)); await safeTeleport(p.x, p.z, p.name);
    fl.style.opacity = 0; trip = null; if (nav && H(nav.x - p.x, nav.z - p.z) < 60) setNav(null);
    msg('🚕 ' + T.taxi, f('taxiDone', { p: plate, n: p.name, f: won(fare) })); cnt('taxi');
  };

  // 카메라: 지금 화면을 찍어 폰 앨범(최대 12장)에 저장한다.
  const fulls = new Map();
  const snap = () => {
    const r = G.renderer, c = r.domElement; r.render(G.scene, G.camera);
    const fc = mkEl('canvas', { width: c.width, height: c.height }), x = fc.getContext('2d'), fx = J.camF[sv.fx || 0];
    x.filter = fx[2]; x.drawImage(c, 0, 0); x.filter = 'none';
    if (fx[3]) { const g = x.createRadialGradient(c.width / 2, c.height / 2, N(c.width, c.height) * .35, c.width / 2, c.height / 2, H(c.width, c.height) * .55); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${fx[3]})`); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    if (sv.stamp) { const z = R(c.height / 22); x.font = `700 ${z}px ui-monospace, monospace`; x.textAlign = 'right'; x.fillStyle = '#ffb347'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.fillText(new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }), c.width - z, c.height - z); }
    const full = fc.toDataURL('image/jpeg', .9), s = N(c.width, c.height), t = mkEl('canvas', { width: 240, height: 240 });
    t.getContext('2d').drawImage(fc, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, 240, 240);
    const id = Date.now();
    sv.shots.unshift({ id, where: $('where')?.textContent || '', img: t.toDataURL('image/jpeg', .72) }); sv.shots.length = N(sv.shots.length, 12); fulls.set(id, full); save();
    fl.style.background = '#fff'; fl.style.opacity = .85; setTimeout(() => (fl.style.opacity = 0), 90);
    if (data.q?.activeMission?.kind === 'photo') data.q.capturePhoto();
    toast(T.snapT); cnt('shot'); refresh();
  };

  // 화면 틀
  const root = mkEl('div', { id: 'ph', innerHTML: '<div class=ph-b><div class=ph-s><div class=ph-st><span></span><span>5G 🔋</span></div><div class=ph-v></div><div class=ph-hb></div></div></div>' }, D.body);
  const scr = root.querySelector('.ph-s'), view = root.querySelector('.ph-v'), tm = root.querySelector('.ph-st span');
  let open = false, cur = null, acts = [], q = '';
  const A = fn => (acts.push(fn), acts.length - 1);
  const btn = (l, fn, c = '', dis) => `<button class="btn ${c}" data-k=${A(fn)}${dis ? ' disabled' : ''}>${l}</button>`;
  const row = (e, t, s, r, fn) => `<button class=row data-k=${A(fn)}><span class=e>${e}</span><span class=t><b>${esc(t)}</b>${s ? `<small>${s}</small>` : ''}</span><span class=r>${r || ''}</span></button>`;
  const card = (h, b) => `<div class=card><h4>${h}</h4>${b}</div>`, m = s => `<span class=m>${s}</span>`, note = s => `<div class=note>${s}</div>`;
  const arr = (a, b) => `<div class=arr><span>${a}</span><span>${b}</span></div>`, h4 = s => `<h4 style="margin:12px 2px 6px">${s}</h4>`;
  const wait = card('', m(T.loading)), stnNav = n => ({ ...n, name: n.name + T.stnSfx });
  const lnB = (id, L) => `<span class=ln style="background:${L[id]?.color || '#64748b'}">${esc(String(id).replace('신분당', '신'))}</span>`;
  const placeRows = (fn, extra) => find(q).map(([d, p]) => row(p.e, p.name, `${esc(p.k)}, ${dir(p)}${T.dirSfx}`, dist(d) + (extra ? '<br>' + extra(p) : ''), () => fn(p))).join('') || note(T.none);
  const search = ph => `<input id=ph-q placeholder="${ph}" value="${esc(q)}" autocomplete=off><div id=ph-l></div>`;
  const shut = fn => () => { close(); fn(); };

  // 메시지 앱: 시민과 주고받는 대화(npc 모듈의 대본 대화, 또는 사용자가 켠 브라우저 LLM)와 프로필 옆 창.
  // 시민은 Nemotron-Personas-Korea 합성 페르소나라 실존 인물이 아니다.
  const npcR = () => need('npc', () => G.ensureNpc().then(n => n.readyPromise.then(() => n)));
  const face = n => n.age < 14 ? '🧒' : n.age >= 62 ? (n.sex === '여자' ? '👵' : '👴') : n.sex === '여자' ? '👩' : '👨';
  const ago = t => { const s = (Date.now() - t) / 1e3; return s < 60 ? T.now : s < 3600 ? F(s / 60) + T.minAgo : s < 86400 ? F(s / 3600) + T.hrAgo : F(s / 86400) + T.dayAgo; };
  let chatU = null, typing = 0;
  sv.ct ||= [];
  const lastOf = u => sv.ct.find(c => c.u === u)?.l;
  const remember = (u, l) => { const n = G.npc?.who(u); if (!n) return; sv.ct = [{ u, n: n.displayName, l: String(l).slice(0, 40), at: Date.now() }, ...sv.ct.filter(c => c.u !== u)].slice(0, 20); save(); achCheck(); };
  const drawChat = () => {
    const box = view.querySelector('#ph-chat'); if (!box) return;
    const ms = G.npc?.chatLog?.(chatU) || [];
    box.innerHTML = ms.map(x => `<div class="cb${x.r ? ' me' : ''}${x.o ? ' old' : ''}">${esc(x.t)}</div>`).join('') + (typing ? '<div class="cb dots"><i></i><i></i><i></i></div>' : '');
    box.scrollTop = box.scrollHeight;
  };
  const say = async t => {
    t = String(t || '').trim(); const u = chatU, npc = G.npc; if (!t || typing || !u || !npc) return;
    typing = 1; const inp = view.querySelector('#ph-say'); if (inp) inp.value = '';
    const p = npc.chat(u, t); drawChat(); await p.catch(() => {}); typing = 0;
    const ms = npc.chatLog(u); remember(u, ms.at(-1)?.t || t); if (chatU === u) drawChat();
  };
  const openChat = async u => {
    chatU = u; typing = 1; if (cur !== 'msg') go('msg'); else render();
    const npc = await G.ensureNpc(); await npc.readyPromise; await npc.chat(u).catch(() => {}); typing = 0;
    remember(u, npc.chatLog(u).at(-1)?.t || ''); if (chatU === u) drawChat();
  };
  // 브라우저 AI(선택): 켜면 시민 서랍과 같은 설정을 쓰고, 모델을 받는 동안은 미리 써둔 대사로 답한다.
  let lmOn = false; G.ensureNpc?.().then(n => n.lm?.()).then(v => { lmOn = !!v; }, () => {});
  const lmT = async () => { const n = G.npc; if (!n?.lm) return; lmOn = !!(await n.lm(!lmOn)); lmOn && toast(T.aiHint); render(); };
  const chatView = () => {
    const n = G.npc?.who(chatU); if (!n) return wait;
    setTimeout(drawChat);
    return `<button class=chd data-k=${A(() => profile(chatU))}><i>${face(n)}</i><span><b>${esc(n.displayName)}</b><small>${esc(n.occupation || '')}, ${esc(n.districtShort || '')}</small></span><em>${T.pfOpen}</em></button>`
      + `<button class="lmb${lmOn ? ' on' : ''}" data-k=${A(lmT)}>${lmOn ? T.aiOn : T.aiOff}</button>`
      + '<div id=ph-chat></div><div class=chips>' + J.qr.map(x => `<button data-k=${A(() => say(x))}>${esc(x)}</button>`).join('') + '</div>'
      + `<div class=cin><input id=ph-say placeholder="${T.sayPh}" autocomplete=off maxlength=120><button data-k=${A(() => say(view.querySelector('#ph-say')?.value))}>${T.send}</button></div>`;
  };

  // 프로필 옆 창 (E 키 가게 정보 창과 같은 자리, 같은 모양)
  const pf = mkEl('div', { id: 'ph-pf' }, D.body); let pfU = null, pacts = [];
  const PA = fn => (pacts.push(fn), pacts.length - 1), pb = (l, fn, c = '') => `<button class="pb ${c}" data-p=${PA(fn)}>${l}</button>`;
  const pfClose = () => { pfU = null; pf.classList.remove('on'); };
  function profile(u) {
    const npc = G.npc, n = npc?.who(u); if (!n) return;
    pfU = u; pacts = [];
    const a = npc.aff(u), ag = npc.active.find(x => x.npc.uuid === u), an = n.anchors || {}, li = (k, v) => v ? `<div class=li><span>${k}</span><b>${esc(v)}</b></div>` : '';
    const ll = an.leisure, meet = ag ? () => setNav({ live: 1, name: n.displayName, get x() { return ag.x; }, get z() { return ag.z; } })
      : ll && (() => { const [x, z] = toXZ(ll.lat, ll.lon); setNav({ name: ll.label, x, z }); });
    const rel = (n.rel || []).map(([v, k]) => { const o = npc.who(v); return o ? `<button data-p=${PA(() => profile(v))}>${esc(J.rk[k] || '')} ${esc(o.displayName)}</button>` : ''; }).join('');
    pf.innerHTML = `<div class=hd><b>${T.pfT}</b><button data-p=${PA(pfClose)}>✕</button></div><div class=bd>`
      + `<div class=top><i>${face(n)}</i><div><b>${esc(n.displayName)}</b><small>${f('pfSub', { a: n.age, s: esc(n.sex), d: esc(n.districtShort) })}</small><small>${esc(n.occupation || '')}</small></div></div>`
      + `<div class=aff><span>${T.relL[a >= .5 ? 2 : a > .08 ? 1 : 0]}</span><div><i style="width:${X(4, R(a * 100))}%"></i></div></div>`
      + '<div class=btns>' + pb(T.pfChat, () => { openChat(u); }, 'b') + (meet ? pb(ag ? T.pfMeet : T.pfLeisure, () => { meet(); refresh(); }) : '') + pb(T.pfMore, () => { pfClose(); close(); G.openNpc(u); }) + '</div>'
      + li(T.pfHome, an.home?.label) + li(T.pfWork, an.work?.label) + li(T.pfLeis, ll?.label) + li(T.pfMar, n.marital_status) + li(T.pfFam, n.family_type) + li(T.pfHouse, n.housing_type) + li(T.pfEdu, n.education_level)
      + (rel ? `<h5>${T.pfRel}</h5><div class=rl>${rel}</div>` : '')
      + [['pfAbout', n.persona], ['pfHob', n.hobbies_and_interests], ['pfJob', n.professional_persona], ['pfFood', n.culinary_persona]].map(([k, v]) => v ? `<h5>${T[k]}</h5><p>${esc(v)}</p>` : '').join('')
      + `<div class=nt>${T.pfNote}</div></div>`;
    pf.classList.add('on'); pf.querySelector('.bd').scrollTop = 0;
  }
  pf.onclick = e => { const b = e.target.closest('[data-p]'); if (b) pacts[+b.dataset.p]?.(); };

  // 재미 앱 공통: 지갑에 돈 넣기
  const gain = (w, from, t) => { const q = data.q; if (q && w > 0) { q.addWon(w); if (from) msg(from, t); } };

  // 피드(SNS): 시민 게시물은 시각 구간과 시민 데이터(여가, 직장, 동네)로 정해지는 가상 글. 내 게시물은 카메라 사진.
  sv.lk ||= []; sv.my ||= [];
  const hue = k => `hsl(${hash(k) % 360} 55% 42%)`;
  const feed = () => {
    const cs = G.npc?.citizens || [], b = F(Date.now() / 18e4), out = [];
    for (let i = 0; i < 12 && cs.length; i++) {
      const k = b - i, c = cs[mh('sns' + k) % cs.length], an = c.anchors || {}, tp = J.sns[mh('t' + k) % J.sns.length];
      out.push({ k: 'p' + k, c, at: k * 18e4 + mh('m' + k) % 18e4, e: J.snsE[mh('e' + k) % J.snsE.length], t: fmt(tp, { p: an.leisure?.label || c.districtShort, w: an.work?.label || an.home?.label || c.districtShort, d: c.districtShort, h: an.home?.label || c.districtShort }), l: 3 + mh('l' + k) % 240 });
    }
    return out;
  };
  const myLikes = p => F(sqrt((Date.now() - p.at) / 6e4) * 7) + hash(p.id) % 5;
  const like = k => { const i = sv.lk.indexOf(k); i < 0 ? sv.lk.unshift(k) : sv.lk.splice(i, 1); sv.lk.length = N(sv.lk.length, 60); save(); refresh(); };

  // 로또 6/45: 5분마다 추첨. 당첨 번호는 회차 번호로 정해진다(모두 같은 번호). 즉석 복권은 세 칸을 긁는다.
  const LR = 3e5, L0 = Date.UTC(2026, 11, 1), lround = () => F((Date.now() - L0) / LR), lpick = new Set();
  const ldraw = r => { const o = new Set(); for (let i = 0; o.size < 6; i++) o.add(1 + mh('lotto' + r + ':' + i) % 45); return [...o].sort((a, b) => a - b); };
  const ball = (n, hit = 1) => `<i class=ball style="background:${['#fbc400', '#69c8f2', '#ff7272', '#aaa', '#b0d840'][F((n - 1) / 10)]};opacity:${hit ? 1 : .35}">${n}</i>`;
  sv.lt ||= [];
  const lbuy = nums => { if (!pay(FA.lotto, T.lotto)) return; sv.lt.unshift({ r: lround(), n: nums }); sv.lt.length = N(sv.lt.length, 20); lpick.clear(); cnt('lotto'); toast(f('lottoBuy', { r: lround() })); refresh(); };
  const lauto = () => { const o = new Set(); while (o.size < 6) o.add(1 + F(Math.random() * 45)); return [...o].sort((a, b) => a - b); };
  function lottoCheck() {
    const r = lround(); let ch = 0;
    for (const t of sv.lt) if (t.r < r && t.w == null) {
      const w = ldraw(t.r), h = t.n.filter(x => w.includes(x)).length, pz = J.lottoP.find(x => x[0] === h)?.[1] || 0;
      t.w = pz; ch = 1;
      if (pz) { if (data.q) { gain(pz, T.lotto, f('lottoWin', { r: t.r, h, p: won(pz) })); cnt('win'); } else t.w = null; }
    }
    if (ch) { save(); if (cur === 'lotto') refresh(); }
  }
  let sc = null;
  const scratch = () => {
    if (!pay(FA.scratch, T.scratch)) return;
    const x = Math.random(), tier = J.scratchP.find(p => (x < p[0])), sy = J.scratchS;
    const cells = tier ? [tier[2], tier[2], tier[2]] : (() => { const a = [0, 1, 2].map(() => sy[F(Math.random() * sy.length)]); if (a[0] === a[1] && a[1] === a[2]) a[2] = sy[(sy.indexOf(a[2]) + 1) % sy.length]; return a; })();
    sc = { c: cells, o: [0, 0, 0], p: tier ? tier[1] : 0 }; refresh();
  };
  const scrOpen = i => { if (!sc || sc.o[i]) return; sc.o[i] = 1; if (sc.o.every(Boolean)) { if (sc.p) { gain(sc.p); toast(f('scrWin', { p: won(sc.p) })); cnt('win'); } else toast(T.scrLose); sc.done = 1; } refresh(); };

  // 주식: 가상 회사(실존 기업 아님). 가격은 시각만으로 정해지는 부드러운 잡음이라 새로고침해도 같은 값.
  sv.stk ||= {};
  const snz = (k, t) => { const i = F(t), a = mh(k + i) / 4294967296, b = mh(k + (i + 1)) / 4294967296, u = t - i, w = u * u * (3 - 2 * u); return (a + (b - a) * w) * 2 - 1; };
  const price = (c, t = Date.now() / 1e3) => { let l = 0; for (const [p, a] of [[15, .12], [120, .3], [900, .55], [7200, .8], [86400, 1]]) l += a * snz(c[0] + p, t / p); const v = c[3] * Math.exp(l * c[4]); return v > 1e4 ? R(v / 50) * 50 : v > 1e3 ? R(v / 10) * 10 : R(v); };
  let stSel = null;
  const spark = (c, w = 250, h = 64) => {
    const now = Date.now() / 1e3, ps = Array.from({ length: 61 }, (_, i) => price(c, now - (60 - i) * 10)), lo = Math.min(...ps), hi = Math.max(...ps), up = ps[60] >= ps[0];
    return `<svg viewBox="0 0 ${w} ${h}" class=spk><polyline fill=none stroke="${up ? '#ef4444' : '#3b82f6'}" stroke-width=2 points="${ps.map((p, i) => `${(i / 60 * w).toFixed(1)},${(h - 4 - (p - lo) / (hi - lo || 1) * (h - 8)).toFixed(1)}`).join(' ')}"/></svg>`;
  };
  const chg = c => { const a = price(c), b = price(c, Date.now() / 1e3 - 600), d = (a - b) / b * 100; return `<em style="color:${d >= 0 ? '#f87171' : '#60a5fa'}">${d >= 0 ? '+' : ''}${d.toFixed(2)}%</em>`; };
  const trade = (c, n) => {
    const p = price(c), h = sv.stk[c[0]] || [0, 0];
    if (n > 0) { if (!pay(p * n, c[1])) return; sv.stk[c[0]] = [h[0] + n, h[1] + p * n]; toast(f('stBuy', { n: c[1], q: n, p: won(p * n) })); }
    else { const q = N(-n, h[0]); if (!q) return; gain(p * q); if (p * q > h[1] / h[0] * q) cnt('profit'); sv.stk[c[0]] = [h[0] - q, h[1] * (h[0] - q) / h[0]]; toast(f('stSell', { n: c[1], q, p: won(p * q) })); }
    save(); refresh();
  };

  // 퀴즈: 실제 지하철역 노선과 랜드마크 자치구로 내는 문제. 맞히면 상금.
  let qz = null, qzS = 0;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = F(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickN = (all, ok, n) => shuffle([ok, ...shuffle(all.filter(x => x !== ok)).slice(0, n - 1)]);
  const newQuiz = () => {
    const S = data.sub, hl = (ws.heroLandmarks || []).filter(l => l.gu), gus = (ws.districts || []).map(d => d.name);
    if (S && Math.random() < .55) {
      const one = S.list.filter(s => s.s.lines?.length === 1), s = one[F(Math.random() * one.length)], L = Object.keys(S.lines), ok = s.s.lines[0];
      qz = { q: f('qzLine', { n: s.name }), a: ok, o: pickN(L, ok, 4).map(x => [x, /^\d$/.test(x) ? x + T.line : x]) };
    } else if (hl.length && gus.length) {
      const l = hl[F(Math.random() * hl.length)];
      qz = { q: f('qzGu', { n: l.name }), a: l.gu, o: pickN(gus, l.gu, 4).map(x => [x, x]) };
    } else qz = null;
  };
  const answer = x => {
    if (!qz || qz.r) return; qz.r = x;
    if (x === qz.a) { qzS++; cnt('quiz', qzS, 1); const w = FA.quiz * N(qzS, 5); gain(w); toast(f('qzOk', { p: won(w), s: qzS })); } else { qzS = 0; toast(T.qzNo); }
    refresh();
  };

  // 지하철 노선도: 실제 역 좌표(subway-stations.json)에 인접역 연결(links, Wikidata)을 그린다. 연결이 없는 노선은 routes 순서로 잇는다.
  let mv = null, mSel = null;
  const rideSub = (S, t) => {
    const [[d0, n0] = []] = near(S.list, 1), s2 = S.list.find(x => x.s.id === t.id) || S.list.find(x => x.name === t.name); if (!s2 || !n0) return;
    if (d0 >= 80) { toast(f('subFar', { n: n0.name })); return setNav(stnNav(n0)); }
    if (s2 === n0) return toast(T.subHere);
    const km = H(s2.x - n0.x, s2.z - n0.z) * 1.2 / 1e3, fare = FA.sub + X(0, ceil((N(km, 50) - 10) / 5)) * 100 + X(0, ceil((km - 50) / 8)) * 100;
    if (pay(fare, T.subway)) { close(); S.rideTo(s2.s); msg(T.card, f('subPay', { a: n0.name, b: s2.name, f: won(fare) })); }
  };
  const drawMap = () => {
    const svg = view.querySelector('#ph-sm'), S = data.sub; if (!svg || !S) return;
    const w = svg.clientWidth || 270, h = svg.clientHeight || 330, k = mv.s, by = new Map(S.raw.map(t => [t.id, t])), nm = new Map(S.raw.map(t => [t.name, t]));
    const x0 = mv.x - w * k / 2, z0 = mv.z - h * k / 2, inV = t => t.x > x0 - 50 * k && t.x < x0 + w * k + 50 * k && t.z > z0 - 20 * k && t.z < z0 + h * k + 20 * k, p = t => `${R(t.x)} ${R(t.z)}`;
    svg.setAttribute('viewBox', `${x0} ${z0} ${w * k} ${h * k}`);
    let o = '';
    for (const [l, L] of Object.entries(S.lines)) {
      const ed = S.links[l]; let d = '';
      if (ed?.length) for (const [a, b] of ed) { const A1 = by.get(a), B1 = by.get(b); if (A1 && B1) d += `M${p(A1)}L${p(B1)}`; }
      else { const pts = (S.routes[l] || []).map(n => nm.get(n)).filter(Boolean); if (pts.length > 1) d = 'M' + pts.map(p).join('L'); }
      if (d) o += `<path d="${d}" stroke="${L.color}" stroke-width="${3.2 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`;
    }
    for (const t of S.raw) if (inV(t)) {
      const tr = t.lines?.length > 1, sel = t.id === mSel;
      o += `<circle cx="${R(t.x)}" cy="${R(t.z)}" r="${(sel ? 6 : tr ? 3.6 : 2.6) * k}" fill="${sel ? '#facc15' : '#fff'}" stroke="#111827" stroke-width="${(tr ? 1.4 : 1) * k}"/>`;
      if (k < 14 || sel || (tr && k < 40)) o += `<text x="${R(t.x + 5 * k)}" y="${R(t.z + 3 * k)}" font-size="${(sel ? 11 : 9) * k}" fill="#e2e8f0" stroke="#0f1420" stroke-width="${2.4 * k}" paint-order="stroke" font-weight="700">${esc(t.name)}</text>`;
    }
    if (nav) o += `<circle cx="${R(nav.x)}" cy="${R(nav.z)}" r="${5 * k}" fill="#2563eb" stroke="#fff" stroke-width="${1.5 * k}"/>`;
    o += `<circle cx="${R(P.x)}" cy="${R(P.z)}" r="${12 * k}" fill="#ef4444" opacity=".2"/><circle cx="${R(P.x)}" cy="${R(P.z)}" r="${4.5 * k}" fill="#ef4444" stroke="#fff" stroke-width="${1.6 * k}"/>`;
    svg.innerHTML = o;
    if (svg.dataset.on) return; svg.dataset.on = 1;
    let dn = null;
    svg.onpointerdown = e => { dn = { x: e.clientX, y: e.clientY, mx: mv.x, mz: mv.z, mv: 0 }; svg.setPointerCapture(e.pointerId); };
    svg.onpointermove = e => { if (!dn) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; if (H(dx, dy) > 4) dn.mv = 1; mv.x = dn.mx - dx * mv.s; mv.z = dn.mz - dy * mv.s; const W = svg.clientWidth, Hh = svg.clientHeight; svg.setAttribute('viewBox', `${mv.x - W * mv.s / 2} ${mv.z - Hh * mv.s / 2} ${W * mv.s} ${Hh * mv.s}`); };
    svg.onpointerup = e => {
      const d0 = dn; dn = null; if (!d0) return; if (d0.mv) return drawMap();
      const r = svg.getBoundingClientRect(), wx = mv.x + (e.clientX - r.left - r.width / 2) * mv.s, wz = mv.z + (e.clientY - r.top - r.height / 2) * mv.s;
      let best = null, bd = 14 * mv.s; for (const t of data.sub.raw) { const q = H(t.x - wx, t.z - wz); if (q < bd) { bd = q; best = t; } }
      mSel = best?.id || null; refresh();
    };
    svg.onwheel = e => { e.preventDefault(); e.stopPropagation(); zoom(e.deltaY > 0 ? 1.25 : .8); };
  };
  const zoom = f0 => { mv.s = X(2, N(160, mv.s * f0)); drawMap(); };

  // 날씨 예보: Open-Meteo(CC BY 4.0) 시간별, 주간 예보와 대기질. 지금 내 위치 좌표로 받는다. 못 받으면 예보 칸을 숨긴다.
  const llNow = () => [O.lat - P.z / O.kz, O.lon + P.x / O.kx].map(v => v.toFixed(3));
  const fc = () => need('fc', async () => {
    const [la, lo] = llNow(), q = `latitude=${la}&longitude=${lo}&timezone=Asia%2FSeoul`;
    const [a, b] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${q}&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&forecast_days=7&forecast_hours=24`).then(r => r.ok ? r.json() : null),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=pm10,pm2_5`).then(r => r.ok ? r.json() : null).catch(() => null),
    ]);
    return a?.hourly ? { ...a, air: b?.current } : null;
  });
  const wIc = (c, day = 1) => { const r = J.wc.filter(x => x[0] <= c).at(-1) || J.wc[0]; return day || c > 2 ? r[1] : '🌙'; };
  const pmG = (v, cut) => { const i = cut.findIndex(c => v <= c), g = i < 0 ? 3 : i; return `<b style="color:${J.pmC[g]}">${J.pmL[g]}</b> ${R(v)}㎍/㎥`; };

  // 붕어빵 굽기: 틀 6개. 반죽을 붓고 노릇하게 익었을 때 꺼내면 팔린다. 덜 익거나 타면 버린다. 40초 한 판, 번 돈은 지갑으로.
  let bg = null, bgI = 0;
  const BG = J.bung;
  const bState = c => c < BG.ok ? 0 : c < BG.burn ? 1 : 2;
  const bTick = () => {
    if (!bg) return; const now = performance.now(), left = X(0, bg.end - now);
    const g = view.querySelector('.bung'); if (cur !== 'bung' || !g) { if (!left) bEnd(); return; }
    g.querySelectorAll('button').forEach((b, i) => {
      const t = bg.m[i], c = t == null ? -1 : (now - t) / 1e3, st2 = c < 0 ? 'e' : ['r', 'g', 'b'][bState(c)];
      b.className = st2; b.firstChild.textContent = c < 0 ? '🫗' : '🐟'; b.lastChild.style.width = c < 0 ? '0' : N(100, c / BG.burn * 100) + '%';
    });
    const hd = view.querySelector('.bhd'); if (hd) hd.innerHTML = f('bungHd', { t: (left / 1e3).toFixed(1), n: bg.n, c: bg.c, p: won(bg.w) });
    if (!left) bEnd();
  };
  const bStart = () => { bg = { end: performance.now() + BG.sec * 1e3, m: Array(6).fill(null), n: 0, c: 0, w: 0, bad: 0 }; clearInterval(bgI); bgI = setInterval(bTick, 100); refresh(); };
  const bTap = i => {
    if (!bg) return; const t = bg.m[i], now = performance.now();
    if (t == null) { bg.m[i] = now; return bTick(); }
    const st2 = bState((now - t) / 1e3); bg.m[i] = null;
    if (st2 === 1) { bg.n++; bg.c++; bg.w += BG.price * N(bg.c, 5); } else { bg.c = 0; bg.bad++; toast(st2 ? T.bungBurn : T.bungRaw); }
    bTick();
  };
  function bEnd() {
    clearInterval(bgI); const g0 = bg; bg = null; if (!g0) return;
    sv.bungBest = X(sv.bungBest || 0, g0.n); cnt('bung', g0.n, 1);
    if (g0.w) gain(g0.w); toast(f('bungEnd', { n: g0.n, p: won(g0.w) })); bLast = g0; refresh();
  }
  let bLast = null;
  const fcView = () => {
    const F0 = fc(); if (F0 === undefined) return card(T.fcT, m(T.loading)); if (!F0) return note(T.fcNo);
    const hr = F0.hourly, dl = F0.daily, a = F0.air, wd = T.wd;
    const hs = hr.time.map((t, i) => `<div><small>${i ? +t.slice(11, 13) + T.hr : T.now}</small><span>${wIc(hr.weather_code[i], hr.is_day[i])}</span><b>${R(hr.temperature_2m[i])}°</b><small class=pp>${hr.precipitation_probability[i] ? hr.precipitation_probability[i] + '%' : ''}</small></div>`).join('');
    const lo = Math.min(...dl.temperature_2m_min), hi = Math.max(...dl.temperature_2m_max);
    const ds = dl.time.map((t, i) => { const a1 = (dl.temperature_2m_min[i] - lo) / (hi - lo || 1) * 100, b1 = (dl.temperature_2m_max[i] - lo) / (hi - lo || 1) * 100;
      return `<div class=dr><span class=dn>${i ? wd[new Date(t + 'T12:00:00+09:00').getUTCDay()] : T.today}</span><span>${wIc(dl.weather_code[i])}</span><small class=pp>${dl.precipitation_probability_max[i] ? dl.precipitation_probability_max[i] + '%' : ''}</small><small>${R(dl.temperature_2m_min[i])}°</small><div class=tb><i style="left:${a1}%;width:${X(4, b1 - a1)}%"></i></div><b>${R(dl.temperature_2m_max[i])}°</b></div>`; }).join('');
    return card(T.fcH, `<div class=hrs>${hs}</div>`) + card(T.fcD, ds)
      + (a ? card(T.air, arr(T.pm10, pmG(a.pm10, [30, 80, 150])) + arr(T.pm25, pmG(a.pm2_5, [15, 35, 75]))) : '')
      + card(T.sun, arr('🌅 ' + T.sunrise, dl.sunrise[0].slice(11)) + arr('🌇 ' + T.sunset, dl.sunset[0].slice(11))) + note(T.fcSrc);
  };

  // 오목: 13줄 판에서 컴퓨터와 둔다. 컴퓨터는 칸마다 공격(내 줄)과 수비(상대 줄) 점수를 매겨 가장 높은 곳에 둔다.
  const ON = 13;
  let om = null;
  const omRun = (b, i, p) => {
    const x = i % ON, y = F(i / ON); let sc = 0, five = 0;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      let n = 1, op = 0;
      for (const sg of [1, -1]) for (let k = 1; ; k++) {
        const xx = x + dx * sg * k, yy = y + dy * sg * k; if (xx < 0 || yy < 0 || xx >= ON || yy >= ON) break;
        const v = b[yy * ON + xx]; if (v === p) n++; else { if (!v) op++; break; }
      }
      if (n >= 5) five = 1;
      sc += n >= 5 ? 1e7 : n === 4 ? (op === 2 ? 2e5 : op ? 8e3 : 0) : n === 3 ? (op === 2 ? 4e3 : op ? 150 : 0) : n === 2 ? (op === 2 ? 120 : op ? 12 : 0) : op;
    }
    return [sc, five];
  };
  const omAi = () => {
    const b = om.b; let best = -1, bs = -1;
    for (let i = 0; i < b.length; i++) if (!b[i]) {
      const x = i % ON, y = F(i / ON); let nb = 0;
      for (let dy = -2; dy <= 2 && !nb; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < ON && yy < ON && b[yy * ON + xx]) { nb = 1; break; } }
      if (!nb) continue;
      const v = omRun(b, i, 2)[0] * 1.1 + omRun(b, i, 1)[0] + Math.random() * 3;
      if (v > bs) { bs = v; best = i; }
    }
    return best < 0 ? (ON * ON - 1) / 2 : best;
  };
  const omPut = i => {
    if (!om || om.over || om.b[i] || om.wait) return;
    om.b[i] = 1; om.last = i;
    if (omRun(om.b, i, 1)[1]) { om.over = 1; const w = FA.omok; gain(w); cnt('omok'); toast(f('omWin', { p: won(w) })); return refresh(); }
    om.wait = 1; refresh();
    setTimeout(() => {
      if (!om) return; const j = omAi(); om.b[j] = 2; om.last = j; om.wait = 0;
      if (omRun(om.b, j, 2)[1]) { om.over = 2; toast(T.omLose); }
      else if (!om.b.includes(0)) om.over = 3;
      refresh();
    }, 280);
  };

  // 오늘의 운세: 날짜와 띠로 정해지는 재미용 운세. 행운의 장소는 실제 랜드마크라 길안내가 된다.
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const fortune = () => {
    const d = today(), t = sv.tti, r = k => mh(d + t + k), hl = ws.heroLandmarks || [], st5 = k => 1 + r(k) % 5;
    const lm = hl[r('p') % (hl.length || 1)], food = J.menu[r('f') % J.menu.length], col = J.ftC[r('c') % J.ftC.length];
    return { all: st5('a'), mo: st5('m'), lv: st5('l'), hp: st5('h'), txt: J.ft[st5('a') - 1][r('t') % J.ft[0].length], lm, food: food[3]?.[0]?.[0] || food[2], fe: food[1], col };
  };
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  const APPS = {
    map: [() => (nav ? card('🧭 ' + esc(nav.name), m(f('navLeft', { d: dist(dd(nav)), r: dir(nav) })) + btn(T.navEnd, () => { setNav(null); refresh(); }, 'k')) : '')
      + search(T.mapPh) + btn(T.bigMap, shut(() => G.map.toggleBig(st)), 'k') + btn(sv.voice ? T.voiceOn : T.voiceOff, () => { sv.voice = +!sv.voice; save(); speak(T.voiceTest); refresh(); }, 'k'),
    () => placeRows(p => { setNav(p); refresh(); })],
    sub: [() => {
      const S = subway(), [[d, n] = []] = S ? near(S.list, 1) : []; if (!n) return wait;
      const rows = n.s.lines.map(l => {
        const r = S.routes[l] || [], i = r.indexOf(n.name), ring = r[0] === r.at(-1);
        const ds = i < 0 ? [T.up, T.down] : (ring ? [r[i + 1] || r[1], r[i - 1] || r.at(-2)] : [i > 0 && r[0], i < r.length - 1 && r.at(-1)]).filter(Boolean).map((x, k) => x + T.way + (ring ? (k ? T.outer : T.inner) : ''));
        return ds.map((x, k) => arr(lnB(l, S.lines) + ' ' + esc(x), mmss(nextArr(n.name + l + k, J.lineHw[l] || 300)))).join('');
      }).join('');
      return card(`🚇 ${esc(n.name)}${T.stnSfx} ${m(dist(d))}`, rows + (d < 80 ? note(f('inStn', { f: won(FA.sub) })) : btn(T.navTo, () => setNav(stnNav(n)))))
        + search(T.stnPh) + note(T.subNote);
    }, () => {
      const S = data.sub; if (!S) return '';
      const qq = norm(q), [[d0, n0]] = near(S.list, 1);
      return S.list.filter(s => match(s.name, qq)).map(s => [dd(s), s]).sort((a, b) => a[0] - b[0]).map(([d, s]) => {
        const km = H(s.x - n0.x, s.z - n0.z) * 1.2 / 1e3, fare = FA.sub + X(0, ceil((N(km, 50) - 10) / 5)) * 100 + X(0, ceil((km - 50) / 8)) * 100;
        return row(s.s.lines.map(l => lnB(l, S.lines)).join(''), s.name + T.stnSfx, s.s.gu, d0 < 80 ? won(fare) : dist(d), () => {
          if (d0 >= 80) { toast(f('subFar', { n: n0.name })); return setNav(stnNav(n0)); }
          if (s === n0) return toast(T.subHere);
          if (pay(fare, T.subway)) { close(); S.rideTo(s.s); msg(T.card, f('subPay', { a: n0.name, b: s.name, f: won(fare) })); }
        });
      }).join('');
    }],
    bus: [() => {
      const D2 = tp(); if (D2 === undefined) return wait; if (!D2) return card('🚌', m(T.noData));
      const lines = Object.entries(ws.busLines || {}).flatMap(([c, l]) => l.map(b => ({ ...b, c: J.busC[c] || '#64748b' }))), seen = new Set();
      const stops = near(D2.bus, 40, 900).filter(([, s]) => !seen.has(s.name) && seen.add(s.name)).slice(0, 4), lv = G.traffic.nearestBus?.(P, 700);
      return (lv ? card(f('liveBus', { n: esc(lv.showNo ?? lv.lineNo) }), m(`${esc(lv.showName ?? lv.lineName)}, ${dist(lv.dist)}`) + btn(T.busRide, shut(() => G.traffic.toggleBusRide()), '', lv.dist > 16) + (lv.dist > 16 ? note(T.busNear) : '')) : '')
        + (stops.map(([d, s]) => {
          const h = hash(s.name), ls = lines.length ? [...new Set([0, 1, 2].slice(0, 2 + h % 2).map(k => lines[(h >>> (k * 5)) % lines.length]))] : [];
          return card(`🚏 ${esc(s.name)} ${m(`${dist(d)}, ${dir(s)}${T.dirSfx}`)}`, ls.map(b => arr(`<span class=ln style="background:${b.c}">${esc(b.no)}</span> ${esc(b.name)}`, mmss(nextArr(s.name + b.no, b.headwayMin * 60)))).join('')
            + btn(T.navTo, () => setNav(s), 'k'));
        }).join('') || card(T.noStop, ''))
        + note(f('busNote', { f: won(FA.bus) }));
    }],
    bike: [() => {
      const D2 = tp(); if (D2 === undefined) return wait; if (!D2) return card(T.bike, m(T.noData));
      const ns = near(D2.bike, 5, 2e3), [d0, s0] = ns[0] || [Infinity], at = d0 < 30;
      let top;
      if (sv.bike) {
        const mn = (Date.now() - sv.bike) / 6e4, over = X(0, ceil((mn - 60) / 5)) * 200;
        top = card(T.bikeUse, arr(T.useTime, `<em>${F(mn)}${T.min}</em>`) + (over ? arr(T.over, won(over)) : '')
          + btn(at ? f('giveBack', { n: esc(s0.name) }) : T.giveFar, () => {
            if (over && !pay(over, T.over)) return;
            sv.bike = 0; save(); bikeOn(false); cnt('bike'); msg(T.bike, f('bikeBack', { n: s0.name, m: F(mn), o: over ? ', ' + T.over + ' ' + won(over) : '' })); toast(T.bikeBackT); refresh();
          }, 'g', !at));
      } else top = card(f('bikePass', { f: won(FA.bike) }), at ? m(f('atDock', { n: esc(s0.name) })) + btn(T.rent, () => {
        if (st.mode !== 'walk') return toast(T.walkOnly);
        if (!pay(FA.bike, T.bike)) return;
        sv.bike = Date.now(); save(); bikeOn(true); toast(T.bikeGo); refresh();
      }, 'g') : m(T.rentFar));
      return top + ns.map(([d, s]) => row('🚲', s.name, f('bikes', { r: dir(s), n: 3 + hash(s.name + new Date().getHours()) % 12 }), dist(d), () => setNav(s))).join('') + note(T.bikeNote);
    }],
    taxi: [() => {
      if (trip) {
        const s = (trip.t - performance.now()) / 1e3;
        return card('🚕 ' + trip.plate, m(f('taxiTrip', { n: esc(trip.p.name), f: won(trip.fare) })) + arr(T.eta, `<em>${s > 0 ? F(s) + T.sec : T.riding}</em>`));
      }
      return (nav ? card(T.toNav, m(f('est', { n: esc(nav.name), f: won(taxiFare(nav)) })) + btn(T.callTaxi, () => callTaxi(nav), 'y')) : '')
        + search(T.taxiPh) + btn(T.myCar, shut(() => toggleCar(true)), 'k') + btn(T.garage, shut(() => G.fleet.toggleGarage(true)), 'k') + note(f('taxiNote', { f: won(FA.taxi) }));
    }, () => (trip ? '' : placeRows(callTaxi, p => won(taxiFare(p))))],
    food: [() => {
      if (order) { const s = (order.t - performance.now()) / 1e3; return card(f('ordering', { s: esc(order.s) }), m(`${esc(order.m)}, ${won(order.p)}`) + arr(T.foodEta, `<em>${s > 0 ? (s >= 60 ? F(s / 60) + T.min + ' ' : '') + F(s % 60) + T.sec : T.soon}</em>`)); }
      const S = shops(); if (S === undefined) return wait;
      if (pick) {
        const [, e, kind, items] = menuOf(pick.name), d = dd(pick), tip = 3000;
        return btn(T.back, () => { pick = null; refresh(); }, 'k') + card(`${e} ${esc(pick.name)} ${m(`${kind}, ${dist(d)}`)}`, items.map(([nm, pr]) => btn(f('order', { m: esc(nm), p: won(pr) }), () => {
          if (order) return toast(T.busyOrder); if (!pay(pr + tip, T.food)) return;
          order = { s: pick.name, m: nm, p: pr + tip, t: performance.now() + N(180, 35 + d / 9) * 1e3 }; pick = null; refresh();
        }, 'k')).join('')) + note(f('foodNote', { f: won(tip) }));
      }
      const fs = near(S.filter(x => x.c === 0), 12, 1500);
      return (fs.map(([d, x]) => { const [, e, kind] = menuOf(x.name); return row(e, x.name, `${kind}, ${dir(x)}${T.dirSfx}`, dist(d), () => { pick = x; refresh(); }); }).join('') || card(T.noShop, '')) + note(f('foodNote', { f: won(3000) }));
    }],
    home: [() => {
      const h = sv.home, S = shops(), hd = h ? dd(h) : 0;
      const top = h ? card(`${T.myHome} ${m(`${esc(h.name)}, ${dist(hd)}`)}`, btn(T.goHome, async () => { close(); fl.style.background = '#000'; fl.style.opacity = 1; await new Promise(r => setTimeout(r, 400)); await safeTeleport(h.x, h.z, h.name); fl.style.opacity = 0; }, 'g')
        + btn(hd < 40 ? T.rest : T.restFar, () => { const ps = ws.todPresets || [], i = (ps.findIndex(t => t.id === G.env.tod) + 1) % ps.length; G.env.applyTod(i); toast(f('rested', { t: ps[i]?.label || '' })); refresh(); }, 'k', hd >= 40)
        + btn(T.homeNav, () => setNav(h), 'k')) : card(T.myHome, m(T.noHome));
      if (S === undefined) return top + wait;
      const ag = near(S.filter(x => x.c === 4 && /공인중개|부동산/.test(x.name)), 1, 1500)[0]?.[1];
      const ls = near(allPlaces().filter(p => p.e === '🏢'), 6, 1200);
      return top + card(ag ? f('agent', { n: esc(ag.name) }) : T.agentNone, ls.map(([d, p]) => {
        const hgt = +(p.k.match(/\d+/) || [20])[0], pr = 30000 + R(hgt / 10) * 2000;
        return row('🏢', p.name, f('listing', { h: hgt, p: won(pr) }), dist(d), () => {
          if (h?.name === p.name) return; if (!pay(pr, T.estate)) return;
          sv.home = { name: p.name, x: p.x, z: p.z }; save(); msg(T.estate, f('homeMsg', { n: p.name, p: won(pr) })); toast(f('contract', { n: p.name })); refresh();
        });
      }).join('')) + note(T.homeNote);
    }],
    music: [() => (mus ? `<div class="card mus"><div class=eq><i></i><i></i><i></i><i></i><i></i></div><b>${esc(mus.name)}</b>${btn(T.stop, stopMusic, 'k')}</div>` : '')
      + h4(T.stations) + J.music.map((x, i) => row(mus?.i === i ? '🔊' : '🎵', x[0], x[1] + ' BPM', '', () => playMusic(i))).join('')
      + `${h4(T.vol)}<input type=range min=0 max=1 step=.05 value=${vol} id=ph-vol style="padding:0;height:24px">` + note(T.musicNote)],
    job: [() => {
      const Q = quests(); if (!Q) return wait;
      const a = Q.activeMission, dn = Q.state.jobsDone || {};
      return (a ? card(f('doing', { n: esc(a.title || '') }), m(`${esc(a.targetName || '')}, ${dist(dd(a))}`) + btn(T.navTo, () => setNav({ name: a.targetName, x: a.x, z: a.z }))) : '')
        + T.jobs.map(([k, t, d, b, c]) => card(t, m(d + f('done', { n: dn[k] || 0 })) + btn(b, shut(() => Q.startJob(k)), c))).join('');
    }],
    cam: [() => {
      quests(); const a = data.q?.activeMission;
      return (a?.kind === 'photo' ? card(T.photoM, m(`${esc(a.targetName)}, ${dist(dd(a))}`)) : '')
        + '<div class=chips>' + J.camF.map((x, i) => `<button class="${(sv.fx || 0) === i ? 'on' : ''}" data-k=${A(() => { sv.fx = i; save(); refresh(); })}>${esc(x[0])} ${esc(x[1])}</button>`).join('') + `<button class="${sv.stamp ? 'on' : ''}" data-k=${A(() => { sv.stamp = !sv.stamp; save(); refresh(); })}>${T.stamp}</button></div>`
        + btn(T.snap, snap) + btn(T.hud, () => { const e = $('hud').style; e.display = e.display === 'none' ? '' : 'none'; }, 'k')
        + h4(f('album', { n: sv.shots.length })) + '<div class=shots>'
        + sv.shots.map(s => `<img src="${s.img}" title="${esc(s.where)}" data-k=${A(() => mkEl('a', { href: fulls.get(s.id) || s.img, download: `koreaworld-${s.id}.jpg` }).click())}>`).join('') + '</div>' + note(T.albumNote);
    }],
    msg: [() => {
      const npc = npcR(); if (chatU) return npc ? chatView() : wait;
      const act = (G.npc?.active || []).filter(a => a.npc).slice(0, 8), seen = new Set(act.map(a => a.npc.uuid)), ct = sv.ct.filter(c => !seen.has(c.u));
      return h4(T.near) + (act.map(({ npc: n, x, z }) => row(face(n), n.displayName, esc(lastOf(n.uuid) || n.occupation || n.districtShort || ''), dist(H(x - P.x, z - P.z)), () => openChat(n.uuid))).join('') || m(npc === undefined ? T.loading : T.noNpc))
        + (ct.length ? h4(T.contacts) + ct.map(c => row('💬', c.n, esc(c.l), ago(c.at), () => openChat(c.u))).join('') : '')
        + (npc ? btn(T.npcList, shut(() => G.openNpc()), 'k') : '') + h4(T.inbox)
        + (sv.msgs.map(x => `<div class=bub${x.u ? ` data-k=${A(() => openChat(x.u))}` : ''}><b>${esc(x.from)}</b><br>${esc(x.t)}${note(new Date(x.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</div>`).join('') || note(T.noMsg));
    }],
    wx: [() => {
      const w = need('wx', () => G.ensureWeather()); if (!w) return wait;
      const L0 = w.liveData || {}, F1 = fc(), L = !L0.updatedAt && F1 ? { ...L0, tempC: F1.hourly.temperature_2m[0], updatedAt: 1 } : L0, E = G.env, chip = (on, l, fn) => `<button class="${on ? 'on' : ''}" data-k=${A(() => { fn(); setTimeout(refresh, 60); })}>${esc(l)}</button>`;
      return `<div class=card style="text-align:center"><div style="font-size:42px;font-weight:800">${L.tempC != null ? R(L.tempC) + '°' : '-'}</div><b>${esc(w.label || '')}</b>${m('<br>' + f('wind', { s: L.windSpeedMs?.toFixed?.(1) ?? '-', d: J.dir[R(((L.windDirDeg || 0) % 360) / 45) % 8] }))}${note(L.updatedAt ? T.live : T.dflt)}</div>`
        + fcView()
        + h4(T.wxSet) + '<div class=chips>' + (w.modes || []).map(x => chip(x === w.mode, (w.labels || {})[x] || x, () => w.setWeather(x))).join('') + '</div>'
        + h4(T.todSet) + '<div class=chips>' + (ws.todPresets || []).map((t, i) => chip(t.id === E.tod, t.label, () => E.applyTod(i))).join('') + '</div>';
    }],
    pay: [() => {
      const Q = quests(); if (!Q) return wait;
      const s = Q.stats();
      return `<div class=card>${m(T.bal)}<div style="font-size:30px;font-weight:800;letter-spacing:-.03em">${won(Q.state.won)}</div>${m(f('lv', { l: 1 + F(sqrt(s.xp / 80)), x: s.xp.toLocaleString() }))}</div>`
        + card(T.rec, arr(T.gu, s.visitedDistricts + ' / 25') + arr(T.photos, s.photosTaken) + arr(T.jobN, Object.values(s.jobsDone).reduce((a, b) => a + b, 0) + T.times))
        + btn(T.questOpen, shut(() => G.quests.toggle(true)), 'k') + note(f('fares', { s: won(FA.sub), b: won(FA.bus), k: won(FA.bike), t: won(FA.taxi) }));
    }],
    smap: [() => {
      const S = subway(); if (!S) return wait;
      mv ||= { x: P.x, z: P.z, s: 12 }; setTimeout(drawMap);
      const t = mSel && S.raw.find(x => x.id === mSel);
      return `<div class=smw><svg id=ph-sm></svg><div class=smz><button data-k=${A(() => zoom(.6))}>+</button><button data-k=${A(() => zoom(1 / .6))}>−</button><button data-k=${A(() => { mv.x = P.x; mv.z = P.z; drawMap(); })}>◎</button></div></div>`
        + (t ? card(`${t.lines.map(l => lnB(l, S.lines)).join('')} ${esc(t.name)}${T.stnSfx} ${m(esc(t.gu || '') + ', ' + dist(dd(t)))}`, '<div class=two>' + btn(T.navTo, () => { setNav(stnNav(t)); refresh(); }, 'k') + btn(T.smRide, () => rideSub(S, t)) + '</div>') : note(T.smNote))
        + '<div class=chips>' + Object.entries(S.lines).map(([l, L]) => `<span class=ln style="background:${L.color}">${esc(L.name || l)}</span>`).join('') + '</div>';
    }],
    bung: [() => {
      quests();
      if (!bg) return `<div class="card bcard"><div style="font-size:54px">🐟</div><h4 style="justify-content:center">${T.bungT}</h4>${m(T.bungHow)}</div>`
        + (bLast ? card(T.bungLast, arr(T.bungSold, bLast.n + T.ea) + arr(T.bungBad, bLast.bad + T.ea) + arr(T.bungEarn, won(bLast.w))) : '')
        + btn(T.bungGo, bStart, 'y') + note(f('bungBest', { n: sv.bungBest || 0, p: won(BG.price) }));
      setTimeout(bTick);
      return `<div class=bhd></div><div class=bung>${bg.m.map((_, i) => `<button data-k=${A(() => bTap(i))}><span></span><i></i></button>`).join('')}</div>` + note(T.bungTip);
    }],
    omok: [() => {
      quests(); om ||= { b: new Int8Array(ON * ON), over: 0, wait: 0, last: -1 };
      const hd = om.over === 1 ? f('omWin', { p: won(FA.omok) }) : om.over === 2 ? T.omLose : om.over === 3 ? T.omDraw : om.wait ? T.omThink : T.omTurn;
      return `<div class=bhd>${hd}</div><div class=om>${Array.from(om.b, (v, i) => `<button data-k=${A(() => omPut(i))}>${v ? `<i class="s${v}${i === om.last ? ' l' : ''}"></i>` : ''}</button>`).join('')}</div>`
        + (om.over ? btn(T.omNew, () => { om = null; refresh(); }, 'y') : btn(T.omGive, () => { om = null; refresh(); }, 'k')) + note(f('omNote', { p: won(FA.omok), w: sv.cnt.omok || 0 }));
    }],
    luck: [() => {
      if (sv.tti == null) return card(T.ftPick, '<div class=tti>' + J.tti.map(([e, n], i) => `<button data-k=${A(() => { sv.tti = i; save(); refresh(); })}>${e}<small>${n}</small></button>`).join('') + '</div>');
      const o = fortune(), [e, n] = J.tti[sv.tti], got = sv.luckDay === today();
      return `<div class="card ftc"><div class=fe>${e}</div><b>${f('ftHd', { n, d: today().slice(5).replace('-', '/') })}</b><div class=stars>${stars(o.all)}</div><p>${esc(o.txt)}</p></div>`
        + card(T.ftDet, arr(T.ftMo, `<span class=stars>${stars(o.mo)}</span>`) + arr(T.ftLv, `<span class=stars>${stars(o.lv)}</span>`) + arr(T.ftHp, `<span class=stars>${stars(o.hp)}</span>`))
        + card(T.ftLucky, arr(T.ftCol, `<span style="color:${o.col[1]}">● </span>${esc(o.col[0])}`) + arr(T.ftFood, `${o.fe} ${esc(o.food)}`) + (o.lm ? arr(T.ftPlace, '⭐ ' + esc(o.lm.name)) : ''))
        + (o.lm ? btn(got ? T.ftGot : f('ftGo', { n: esc(o.lm.name) }), () => { const [x, z] = toXZ(o.lm.lat, o.lm.lon); setNav({ name: o.lm.name, x, z, lucky: 1 }); refresh(); }, got ? 'k' : 'g') : '')
        + btn(T.ftChange, () => { sv.tti = null; save(); refresh(); }, 'k') + note(T.ftNote);
    }],
    set: [() => {
      const tg = (on, l, fn) => row(on ? '🟢' : '⚪', l, '', on ? T.on : T.off, () => { fn(); save(); refresh(); });
      return h4(T.wall) + '<div class=wall>' + J.wall.map((w, i) => `<button class="${(sv.wall || 0) === i ? 'on' : ''}" style="background:${w}" data-k=${A(() => { sv.wall = i; save(); refresh(); })}></button>`).join('') + '</div>'
        + card(T.setSound, tg(!sv.dnd, T.dnd, () => { sv.dnd = !sv.dnd; }) + tg(!!sv.voice, T.voiceSet, () => { sv.voice = +!sv.voice; }) + `${m(T.vol)}<input type=range min=0 max=1 step=.05 value=${vol} id=ph-vol style="padding:0;height:24px;margin:4px 0 0">`)
        + card(T.about, arr(T.myNum, sv.num ||= '010-' + (1e3 + mh('n' + Date.now()) % 9e3) + '-' + (1e3 + mh('m' + Date.now()) % 9e3)) + arr(T.myPh, sv.shots.length) + arr(T.contacts, sv.ct.length) + arr(T.achN, `${sv.ach.length} / ${J.ach.length}`))
        + note(T.setNote);
    }],
    ach: [() => {
      quests(); const dn = J.ach.filter(a => sv.ach.includes(a[0])).length;
      return `<div class=card><h4>${T.achT2}</h4>${m(f('achSum', { a: dn, b: J.ach.length }))}<div class=bar><i style="width:${R(dn / J.ach.length * 100)}%"></i></div></div>`
        + J.ach.map(([id, e, n, d, k, g, w]) => { const ok = sv.ach.includes(id), v = N(achVal(k), g); return `<div class="ach${ok ? ' ok' : ''}"><i>${ok ? e : '🔒'}</i><span><b>${esc(n)}</b><small>${esc(d)}</small><div class=bar><i style="width:${R(v / g * 100)}%"></i></div></span><em>${ok ? '✓' : `${v}/${g}`}${w ? `<br><small>${won(w)}</small>` : ''}</em></div>`; }).join('');
    }],
    sns: [() => {
      if (!npcR()) return wait;
      const mine = sv.my.map(p => ({ ...p, s: sv.shots.find(x => x.id === p.id) })).filter(p => p.s), tl = mine.reduce((a, p) => a + myLikes(p), 0);
      const nxt = sv.shots.find(x => !sv.my.some(p => p.id === x.id));
      return `<div class=card><h4>${T.myFeed}</h4>${m(f('feedSt', { p: mine.length, l: tl.toLocaleString(), f: F(tl / 4) }))}${nxt ? btn(T.post, () => { sv.my.unshift({ id: nxt.id, at: Date.now(), w: nxt.where }); sv.my.length = N(sv.my.length, 12); save(); toast(T.posted); cnt('post'); refresh(); }) : note(T.postNo)}</div>`
        + [...mine.map(p => ({ me: 1, k: 'm' + p.id, at: p.at, img: p.s.img, t: p.w, l: myLikes(p) })), ...feed()].sort((a, b) => b.at - a.at).map(p => {
          const lk = sv.lk.includes(p.k), who = p.me ? `<b>${T.me}</b>` : `<button class=au data-k=${A(() => profile(p.c.uuid))}>${face(p.c)} <b>${esc(p.c.displayName)}</b></button>`;
          return `<div class=post><div class=ph>${who}<small>${ago(p.at)}</small></div>`
            + (p.img ? `<img src="${p.img}">` : `<div class=pi style="background:${hue(p.k)}">${p.e}</div>`)
            + `<div class=pt><button data-k=${A(() => like(p.k))}>${lk ? '❤️' : '🤍'}</button> ${T.likes} ${(p.l + lk).toLocaleString()}</div><p>${esc(p.t)}</p></div>`;
        }).join('') + note(T.snsNote);
    }],
    lotto: [() => {
      quests(); const r = lround(), left = L0 + (r + 1) * LR - Date.now(), w = ldraw(r - 1);
      const tix = sv.lt.slice(0, 6).map(t => {
        const W = t.r < r ? ldraw(t.r) : null;
        return `<div class=tix><small>${f('round', { r: t.r })}</small>${t.n.map(n => ball(n, !W || W.includes(n))).join('')}<span>${W ? (t.w ? `<em>${won(t.w)}</em>` : t.w === 0 ? T.lose : T.checking) : T.waitDraw}</span></div>`;
      }).join('');
      return card(f('lastDraw', { r: r - 1 }), `<div class=balls>${w.map(n => ball(n)).join('')}</div>${m(f('nextDraw', { t: `${F(left / 6e4)}${T.min} ${F(left / 1e3 % 60)}${T.sec}` }))}`)
        + btn(f('autoBuy', { f: won(FA.lotto) }), () => lbuy(lauto()), 'g')
        + h4(f('pickN', { n: lpick.size })) + '<div class=lg>' + Array.from({ length: 45 }, (_, i) => `<button class="${lpick.has(i + 1) ? 'on' : ''}" data-k=${A(() => { lpick.has(i + 1) ? lpick.delete(i + 1) : lpick.size < 6 && lpick.add(i + 1); refresh(); })}>${i + 1}</button>`).join('') + '</div>'
        + btn(T.pickBuy, () => lbuy([...lpick].sort((a, b) => a - b)), '', lpick.size < 6)
        + h4(T.myTix) + (tix || note(T.noTix))
        + h4(T.scratch) + (sc ? `<div class=scr>${sc.c.map((c, i) => `<button data-k=${A(() => scrOpen(i))}>${sc.o[i] ? c : '❔'}</button>`).join('')}</div>${note(sc.done ? (sc.p ? f('scrWin', { p: won(sc.p) }) : T.scrLose) : T.scrTap)}` : '')
        + ((!sc || sc.done) ? btn(f('scrBuy', { f: won(FA.scratch) }), scratch, 'y') : '') + note(T.lottoNote);
    }],
    stock: [() => {
      const Q = quests(); if (!Q) return wait;
      let val = 0, cost = 0; for (const c of J.stk) { const h = sv.stk[c[0]]; if (h?.[0]) { val += h[0] * price(c); cost += h[1]; } }
      const pl = val - cost, c = J.stk.find(x => x[0] === stSel), h = c && (sv.stk[c[0]] || [0, 0]);
      return `<div class=card>${m(T.stVal)}<div style="font-size:24px;font-weight:800">${won(val)}</div>${m(`${T.stPl} <em style="color:${pl >= 0 ? '#f87171' : '#60a5fa'}">${pl >= 0 ? '+' : ''}${won(R(pl))}</em>, ${T.bal} ${won(Q.state.won)}`)}</div>`
        + (c ? `<div class=card><h4>${c[2]} ${esc(c[1])} ${chg(c)}</h4><div style="font-size:22px;font-weight:800">${won(price(c))}</div>${spark(c)}${m(f('stHold', { q: h[0], a: h[0] ? won(R(h[1] / h[0])) : '-' }))}`
          + '<div class=two>' + btn(T.buy1, () => trade(c, 1)) + btn(T.buy10, () => trade(c, 10)) + '</div><div class=two>' + btn(T.sell1, () => trade(c, -1), 'k', !h[0]) + btn(T.sellAll, () => trade(c, -h[0]), 'k', !h[0]) + '</div></div>' : '')
        + J.stk.map(x => row(x[2], x[1], esc(x[5]) + (sv.stk[x[0]]?.[0] ? ', ' + f('stQ', { q: sv.stk[x[0]][0] }) : ''), `${won(price(x))}<br>${chg(x)}`, () => { stSel = x[0]; refresh(); view.querySelector('.ph-c').scrollTop = 0; })).join('')
        + note(T.stNote);
    }],
    quiz: [() => {
      const S = subway(); quests(); if (!S) return wait;
      if (!qz) newQuiz(); if (!qz) return wait;
      return `<div class=card><h4>${T.qzT}</h4>${m(f('qzStreak', { s: qzS, p: won(FA.quiz * N(qzS + 1, 5)) }))}<div class=qq>${esc(qz.q)}</div></div>`
        + qz.o.map(([v, l]) => `<button class="btn ${qz.r ? (v === qz.a ? 'g' : v === qz.r ? 'r' : 'k') : 'k'}" data-k=${A(() => answer(v))}>${esc(l)}</button>`).join('')
        + (qz.r ? btn(T.qzNext, () => { newQuiz(); refresh(); }) : '') + note(T.qzNote);
    }],
  };

  // 다른 번들 밖 모듈이 앱을 붙인다: { id, e, l, c, render(ui) -> html, live?, badge?() } (G.phoneApps에 넣거나 addApp)
  const ext = {}, ui = { A, btn, row, card, m, note, h4, esc, dist, dd, dir, setNav: p => { setNav(p); refresh(); }, refresh: () => refresh(), go: id => go(id), close: () => close(), toast };
  const addApp = d => { if (!d?.id || ext[d.id] || APPS[d.id]) return; ext[d.id] = d; APPS[d.id] = [() => d.render(ui)]; if (!J.apps.some(a => a[0] === d.id)) J.apps.push([d.id, d.e, d.l, d.c]); if (open && !cur) render(); };
  for (const d of G.phoneApps || []) addApp(d);
  const camFx = () => { G.renderer.domElement.style.filter = open && cur === 'cam' && !call ? J.camF[sv.fx || 0][2].replace('none', '') : ''; };
  const icon = ([id, e, l, c]) => `<button class=ph-a data-k=${A(() => go(id))}><i style="--c:${c}">${e}${id === 'msg' && sv.unread ? `<b class=bd>${sv.unread}</b>` : id === 'music' && mus ? '<b class=bd>♪</b>' : id === 'food' && order ? '<b class=bd>🛵</b>' : ext[id]?.badge?.() ? `<b class=bd>${ext[id].badge()}</b>` : ''}</i>${l}</button>`;
  function render() {
    acts = []; scr.classList.toggle('app', !!cur || !!call); camFx(); scr.style.background = cur || call ? '' : J.wall[sv.wall || 0];
    if (call) { view.innerHTML = callView(); return; }
    if (!cur) {
      (G.phoneApps || []).forEach(addApp);
      const w = G.weather?.liveData, Q = data.q, sm = s => `<small>${s}</small>`;
      view.innerHTML = `<div class=ph-w><div class=big>${kst()}</div>${sm(esc($('where')?.textContent || '') + (w?.tempC != null ? `, ${R(w.tempC)}° ${esc(G.weather.label || '')}` : ''))}${Q ? sm('💳 ' + won(Q.state.won)) : ''}${nav ? sm(`🧭 ${esc(nav.name)} ${dist(dd(nav))}`) : ''}${mus ? sm(f('nowPlay', { n: esc(mus.name) })) : ''}</div><div class=ph-g>`
        + J.apps.filter(a => !J.dock.includes(a[0])).map(icon).join('') + '</div><div class=ph-dk>' + J.dock.map(id => icon(J.apps.find(a => a[0] === id))).join('') + '</div>';
      return;
    }
    const [fn, list] = APPS[cur];
    const cv = cur === 'msg' && chatU;
    view.innerHTML = `<div class=ph-h><button data-k=${A(cv ? () => { chatU = null; render(); } : () => go(null))}>${cv ? T.msgBack : T.home}</button><b>${J.apps.find(a => a[0] === cur)[2]}</b></div><div class="ph-c${cv ? ' cv' : ''}">${fn()}</div>`;
    const si = view.querySelector('#ph-say'); if (si) si.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); say(si.value); } };
    const inp = view.querySelector('#ph-q'), L = view.querySelector('#ph-l');
    if (L) { const up = () => { L.innerHTML = list(); }; up(); inp.oninput = () => { q = inp.value; up(); }; }
    const vr = view.querySelector('#ph-vol'); if (vr) vr.oninput = () => { vol = sv.vol = +vr.value; save(); if (out) out.gain.value = vol * .5; };
    if (cur === 'msg' && sv.unread) { sv.unread = 0; save(); }
  }
  function refresh() {
    if (!open || (view.contains(D.activeElement) && D.activeElement.tagName === 'INPUT')) return;
    const y = view.querySelector('.ph-c')?.scrollTop || 0; render(); const c = view.querySelector('.ph-c'); if (c) c.scrollTop = y;
  }
  const go = id => { if (!open) toggle(true); if (id !== cur) chatU = null; cur = id; q = ''; render(); view.classList.remove('in'); void view.offsetWidth; view.classList.add('in'); };
  view.onclick = e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) acts[+b.dataset.k]?.(); };
  root.querySelector('.ph-hb').onclick = () => go(null);

  function toggle(on = !open) {
    open = on; root.classList.toggle('on', open);
    if (open) {
      D.exitPointerLock?.();
      if (!sv.gift) G.ensureQuests().then(Q => { if (!sv.gift && Q.addWon(FA.gift)) { sv.gift = 1; msg(T.telco, T.giftMsg); } data.q = Q; refresh(); });
      else quests();
      render();
    } else { if (view.contains(D.activeElement)) D.activeElement.blur(); camFx(); }
    return open;
  }
  function close() { if (call?.s === 'ring') return hang(1); toggle(false); pfClose(); }

  // 시민 전화와 문자: 대화한 적 있는(친밀도 있는) 시민이 가끔 먼저 연락한다. 전화는 만날 장소를 정하고, 가면 대화가 이어진다.
  let call = null, ringI = 0, rg = null;
  const ring = on => {
    clearInterval(ringI); root.classList.toggle('ring', !!on); if (!on) return;
    try {
      ac ||= globalThis.__koopAC ||= new AudioContext(); ac.resume(); rg ||= ac.createGain(); rg.gain.value = .1 * (vol + .3); rg.connect(ac.destination);
      const beep = () => { const t = ac.currentTime; for (const [fq, dt] of [[988, 0], [1319, .12], [988, .5], [1319, .62]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = fq; e.gain.setValueAtTime(0, t + dt); e.gain.linearRampToValueAtTime(1, t + dt + .01); e.gain.exponentialRampToValueAtTime(.001, t + dt + .11); o.connect(e).connect(rg); o.start(t + dt); o.stop(t + dt + .13); } };
      beep(); ringI = setInterval(beep, 2000);
    } catch {}
  };
  const spot = n => { const an = n.anchors || {}, c = (an.leisure?.lat || an.work?.lat ? [an.leisure, an.work] : [an.home]).filter(a => a?.lat).map(a => { const [x, z] = toXZ(a.lat, a.lon); return { name: a.label, x, z }; }); return c.sort((a, b) => dd(a) - dd(b))[0]; };
  function startCall(u) {
    const n = G.npc?.who(u); if (!n || call) return false;
    const sp = spot(n), k = F(Math.random() * J.calls.length);
    call = { u, n, s: 'ring', sp, t: fmt(J.calls[k], { p: sp?.name || n.districtShort, d: n.districtShort }), at: Date.now() };
    if (!open) toggle(true); else render(); ring(1); return true;
  }
  function hang(miss) {
    if (!call) return; const c = call; ring(0); call = null;
    if (miss) msg('📞 ' + c.n.displayName, T.missed, c.u);
    render();
  }
  const callView = () => {
    const c = call, n = c.n, sec = F((Date.now() - c.at) / 1e3);
    return `<div class=call><i>${face(n)}</i><b>${esc(n.displayName)}</b><small>${c.s === 'ring' ? T.calling : `${T.onCall} ${F(sec / 60)}:${String(sec % 60).padStart(2, '0')}`}</small>`
      + (c.s === 'ring' ? `<div class=cbt><button class=no data-k=${A(() => hang(1))}>📵<span>${T.decline}</span></button><button class=yes data-k=${A(() => { c.s = 'on'; c.at = Date.now(); ring(0); cnt('call'); render(); speak(c.t); })}>📞<span>${T.accept}</span></button></div>`
        : `<div class=cq>“${esc(c.t)}”</div>` + (c.sp ? btn(f('meetGo', { p: esc(c.sp.name), d: dist(dd(c.sp)) }), () => { setNav({ ...c.sp, meet: c.u }); msg('📞 ' + n.displayName, f('promise', { p: c.sp.name }), c.u); hang(); }, 'g') : '') + btn(T.later, () => hang(), 'k'))
      + '</div>';
  };
  const contact = () => {
    const npc = G.npc; if (sv.dnd || !npc?.who || call || trip || !sv.ct.length) return;
    const cs = sv.ct.filter(c => npc.aff(c.u) > .02 && npc.who(c.u)); if (!cs.length) return;
    const c = cs[F(Math.random() * cs.length)], n = npc.who(c.u);
    if (Math.random() < .45) startCall(c.u);
    else { const t = fmt(J.texts[F(Math.random() * J.texts.length)], { p: spot(n)?.name || n.districtShort, d: n.districtShort }); msg('💬 ' + n.displayName, t, c.u); remember(c.u, t); toast(f('newText', { n: n.displayName })); refresh(); }
  };
  sv.nextC = X(sv.nextC || 0, Date.now() + 9e4); save();
  G.ensureUi?.().then(u => { u.addBusy?.(() => open || !!pfU); u.addHelp?.('📱 스마트폰', T.help); }, () => {});
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && pfU) { pfClose(); return; }
    if (!open) return;
    if (e.code === 'Escape') close();
    else if (e.code === 'Backspace' && D.activeElement?.tagName !== 'INPUT' && cur) { go(null); e.preventDefault(); }
  });

  // 0.1초마다 길안내 화살표, 1초마다 시계와 실시간 앱(도착 시간) 갱신.
  let tk = 0;
  setInterval(() => {
    if (nav) {
      const dx = nav.x - P.x, dz = nav.z - P.z, d = H(dx, dz), y = st.camYaw;
      if (d < 25) { const mt = nav.meet, lk = nav.lucky; toast(f('arrived', { n: nav.name })); if (lk && sv.luckDay !== today()) { sv.luckDay = today(); gain(FA.luck, '🔮 ' + T.luckT, f('ftBonus', { n: nav.name, p: won(FA.luck) })); } speak(f('vArr', { n: nav.name })); setNav(null); if (mt) { cnt('meet'); toast(T.met); openChat(mt); } refresh(); }
      else {
        navEl.firstChild.style.transform = `rotate(${atan2(dx * cos(y) - dz * sin(y), -dx * sin(y) - dz * cos(y))}rad)`;
        navEl.children[1].textContent = nav.name; navEl.children[2].textContent = dist(d);
        const th = J.vTh[nav.th]; if (th && d < th) { nav.th++; speak(f('vDist', { d: th >= 1e3 ? th / 1e3 + T.vKm : th + T.vM, r: relDir(atan2(dx * cos(y) - dz * sin(y), -dx * sin(y) - dz * cos(y))) })); }
      }
    }
    if (bikeM && st.mode !== 'walk') bikeM.visible = false;
    if (trip && !trip.go && performance.now() > trip.t) { trip.go = 1; ride(); }
    if (order && performance.now() > order.t) { toast(f('foodDone', { s: order.s, m: order.m })); msg(T.food, f('foodMsg', { s: order.s, m: order.m, p: won(order.p) })); cnt('food'); order = null; refresh(); }
    if (++tk % 10) return;
    tm.textContent = kst();
    if (open && (/sub|bus|bike|taxi|food|stock|lotto/.test(cur) || ext[cur]?.live)) refresh();
    lottoCheck();
    if (call) { if (call.s === 'ring' && Date.now() - call.at > 2e4) hang(1); else if (open) render(); }
    if (Date.now() > sv.nextC) { sv.nextC = Date.now() + (24e4 + Math.random() * 24e4); save(); contact(); }
    if (tk % 100 === 0) achCheck();
  }, 100);
  tm.textContent = kst();

  return { toggle, close, go, setNav, addApp, call: startCall, contact, get open() { return open; }, get nav() { return nav; } };
}
