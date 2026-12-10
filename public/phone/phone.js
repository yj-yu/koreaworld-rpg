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
  const msg = (from, t) => { sv.msgs.unshift({ from, t, at: Date.now() }); sv.msgs.length = N(sv.msgs.length, 30); sv.unread = (sv.unread || 0) + 1; save(); };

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
    return { list: s.stations.map(t => ({ s: t, name: t.name, x: t.exitX ?? t.x, z: t.exitZ ?? t.z })), lines: j.lines || {}, routes: j.routes || {}, rideTo: t => s.rideTo(t) };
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
    stopMusic(); ac ||= new AudioContext(); ac.resume();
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
  const setNav = p => { nav = p && { name: p.name, x: p.x, z: p.z }; navEl.style.display = nav ? 'flex' : 'none'; if (nav) toast(f('navGo', { n: nav.name })); };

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
    msg('🚕 ' + T.taxi, f('taxiDone', { p: plate, n: p.name, f: won(fare) }));
  };

  // 카메라: 지금 화면을 찍어 폰 앨범(최대 12장)에 저장한다.
  const fulls = new Map();
  const snap = () => {
    const r = G.renderer, c = r.domElement; r.render(G.scene, G.camera);
    const full = c.toDataURL('image/jpeg', .9), s = N(c.width, c.height), t = mkEl('canvas', { width: 240, height: 240 });
    t.getContext('2d').drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, 240, 240);
    const id = Date.now();
    sv.shots.unshift({ id, where: $('where')?.textContent || '', img: t.toDataURL('image/jpeg', .72) }); sv.shots.length = N(sv.shots.length, 12); fulls.set(id, full); save();
    fl.style.background = '#fff'; fl.style.opacity = .85; setTimeout(() => (fl.style.opacity = 0), 90);
    if (data.q?.activeMission?.kind === 'photo') data.q.capturePhoto();
    toast(T.snapT); refresh();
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

  const APPS = {
    map: [() => (nav ? card('🧭 ' + esc(nav.name), m(f('navLeft', { d: dist(dd(nav)), r: dir(nav) })) + btn(T.navEnd, () => { setNav(null); refresh(); }, 'k')) : '')
      + search(T.mapPh) + btn(T.bigMap, shut(() => G.map.toggleBig(st)), 'k'),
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
      return (lv ? card(f('liveBus', { n: esc(lv.lineNo) }), m(`${esc(lv.lineName)}, ${dist(lv.dist)}`) + btn(T.busRide, shut(() => G.traffic.toggleBusRide()), '', lv.dist > 16) + (lv.dist > 16 ? note(T.busNear) : '')) : '')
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
            sv.bike = 0; save(); bikeOn(false); msg(T.bike, f('bikeBack', { n: s0.name, m: F(mn), o: over ? ', ' + T.over + ' ' + won(over) : '' })); toast(T.bikeBackT); refresh();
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
        + btn(T.snap, snap) + btn(T.hud, () => { const e = $('hud').style; e.display = e.display === 'none' ? '' : 'none'; }, 'k')
        + h4(f('album', { n: sv.shots.length })) + '<div class=shots>'
        + sv.shots.map(s => `<img src="${s.img}" title="${esc(s.where)}" data-k=${A(() => mkEl('a', { href: fulls.get(s.id) || s.img, download: `koreaworld-${s.id}.jpg` }).click())}>`).join('') + '</div>' + note(T.albumNote);
    }],
    msg: [() => {
      const npc = G.npc, act = (npc?.active || []).filter(a => a.npc).slice(0, 8);
      if (!npc) G.ensureNpc?.().then(refresh);
      return card(T.near, act.map(({ npc: n }) => row('🙂', n.displayName, esc(n.occupation || n.districtShort || ''), T.talk, shut(() => G.openNpc(n.uuid)))).join('') || m(npc ? T.noNpc : T.loading))
        + (npc ? btn(T.npcList, shut(() => G.openNpc()), 'k') : '') + h4(T.inbox)
        + (sv.msgs.map(x => `<div class=bub><b>${esc(x.from)}</b><br>${esc(x.t)}${note(new Date(x.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</div>`).join('') || note(T.noMsg));
    }],
    wx: [() => {
      const w = need('wx', () => G.ensureWeather()); if (!w) return wait;
      const L = w.liveData || {}, E = G.env, chip = (on, l, fn) => `<button class="${on ? 'on' : ''}" data-k=${A(() => { fn(); setTimeout(refresh, 60); })}>${esc(l)}</button>`;
      return `<div class=card style="text-align:center"><div style="font-size:42px;font-weight:800">${L.tempC != null ? R(L.tempC) + '°' : '-'}</div><b>${esc(w.label || '')}</b>${m('<br>' + f('wind', { s: L.windSpeedMs?.toFixed?.(1) ?? '-', d: J.dir[R(((L.windDirDeg || 0) % 360) / 45) % 8] }))}${note(L.updatedAt ? T.live : T.dflt)}</div>`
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
  };

  function render() {
    acts = []; scr.classList.toggle('app', !!cur);
    if (!cur) {
      const w = G.weather?.liveData, Q = data.q, sm = s => `<small>${s}</small>`;
      view.innerHTML = `<div class=ph-w><div class=big>${kst()}</div>${sm(esc($('where')?.textContent || '') + (w?.tempC != null ? `, ${R(w.tempC)}° ${esc(G.weather.label || '')}` : ''))}${Q ? sm('💳 ' + won(Q.state.won)) : ''}${nav ? sm(`🧭 ${esc(nav.name)} ${dist(dd(nav))}`) : ''}${mus ? sm(f('nowPlay', { n: esc(mus.name) })) : ''}</div><div class=ph-g>`
        + J.apps.map(([id, e, l, c]) => `<button class=ph-a data-k=${A(() => go(id))}><i style="--c:${c}">${e}${id === 'msg' && sv.unread ? `<b class=bd>${sv.unread}</b>` : id === 'music' && mus ? '<b class=bd>♪</b>' : id === 'food' && order ? '<b class=bd>🛵</b>' : ''}</i>${l}</button>`).join('') + '</div>';
      return;
    }
    const [fn, list] = APPS[cur];
    view.innerHTML = `<div class=ph-h><button data-k=${A(() => go(null))}>${T.home}</button><b>${J.apps.find(a => a[0] === cur)[2]}</b></div><div class=ph-c>${fn()}</div>`;
    const inp = view.querySelector('#ph-q'), L = view.querySelector('#ph-l');
    if (L) { const up = () => { L.innerHTML = list(); }; up(); inp.oninput = () => { q = inp.value; up(); }; }
    const vr = view.querySelector('#ph-vol'); if (vr) vr.oninput = () => { vol = sv.vol = +vr.value; save(); if (out) out.gain.value = vol * .5; };
    if (cur === 'msg' && sv.unread) { sv.unread = 0; save(); }
  }
  function refresh() {
    if (!open || (view.contains(D.activeElement) && D.activeElement.tagName === 'INPUT')) return;
    const y = view.querySelector('.ph-c')?.scrollTop || 0; render(); const c = view.querySelector('.ph-c'); if (c) c.scrollTop = y;
  }
  const go = id => { if (!open) toggle(true); cur = id; q = ''; render(); view.classList.remove('in'); void view.offsetWidth; view.classList.add('in'); };
  view.onclick = e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) acts[+b.dataset.k]?.(); };
  root.querySelector('.ph-hb').onclick = () => go(null);

  function toggle(on = !open) {
    open = on; root.classList.toggle('on', open);
    if (open) {
      D.exitPointerLock?.();
      if (!sv.gift) G.ensureQuests().then(Q => { if (!sv.gift && Q.addWon(FA.gift)) { sv.gift = 1; msg(T.telco, T.giftMsg); } data.q = Q; refresh(); });
      else quests();
      render();
    } else if (view.contains(D.activeElement)) D.activeElement.blur();
    return open;
  }
  function close() { toggle(false); }
  G.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.('📱 스마트폰', T.help); }, () => {});
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.code === 'Escape') close();
    else if (e.code === 'Backspace' && D.activeElement?.tagName !== 'INPUT' && cur) { go(null); e.preventDefault(); }
  });

  // 0.1초마다 길안내 화살표, 1초마다 시계와 실시간 앱(도착 시간) 갱신.
  let tk = 0;
  setInterval(() => {
    if (nav) {
      const dx = nav.x - P.x, dz = nav.z - P.z, d = H(dx, dz), y = st.camYaw;
      if (d < 25) { toast(f('arrived', { n: nav.name })); setNav(null); refresh(); }
      else {
        navEl.firstChild.style.transform = `rotate(${atan2(dx * cos(y) - dz * sin(y), -dx * sin(y) - dz * cos(y))}rad)`;
        navEl.children[1].textContent = nav.name; navEl.children[2].textContent = dist(d);
      }
    }
    if (bikeM && st.mode !== 'walk') bikeM.visible = false;
    if (trip && !trip.go && performance.now() > trip.t) { trip.go = 1; ride(); }
    if (order && performance.now() > order.t) { toast(f('foodDone', { s: order.s, m: order.m })); msg(T.food, f('foodMsg', { s: order.s, m: order.m, p: won(order.p) })); order = null; refresh(); }
    if (++tk % 10) return;
    tm.textContent = kst();
    if (open && /sub|bus|bike|taxi|food/.test(cur)) refresh();
  }, 100);
  tm.textContent = kst();

  return { toggle, close, go, setNav, get open() { return open; }, get nav() { return nav; } };
}
