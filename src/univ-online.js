// univ-rpg 허브 여권(univ.passport.v1) + univ-world WebSocket 멀티플레이어 연동 모듈
import * as THREE from './three-ns.js';
import { capsuleGeo } from './suit.js';

export const WORLD_ID = 'seoulworld-rpg';
export const HUB_URL = 'https://yj-yu.github.io/univ-rpg/';
export const DEFAULT_SERVER = import.meta.env?.VITE_UNIV_SERVER || window.UNIV_SERVER || 'wss://univ-world.youngjae4yu.workers.dev/ws';

const PKEY = 'univ.passport.v1';
const COLORS = ['#3b82f6', '#c8432b', '#0f8a7a', '#7a4fa3', '#c48a12', '#d0607a', '#3d7a3a', '#1f6f8b'];

const localPassport = (() => {
  const load = () => {
    let p;
    try { p = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch {}
    if (!p || typeof p !== 'object') p = {};
    p.id ||= Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    if (typeof p.name !== 'string') p.name = '';
    p.color ||= COLORS[Math.floor(Math.random() * COLORS.length)];
    if (!p.stamps || typeof p.stamps !== 'object') p.stamps = {};
    if (!p.xp || typeof p.xp !== 'object') p.xp = {};
    p.since ||= Date.now();
    p.total = Object.values(p.xp).reduce((a, b) => a + (+b || 0), 0);
    p.level = 1 + Math.floor(Math.sqrt(p.total / 50));
    return p;
  };
  const save = p => {
    const o = { ...p }; delete o.total; delete o.level;
    try { localStorage.setItem(PKEY, JSON.stringify(o)); } catch {}
    return load();
  };
  return {
    get: load,
    set(o) {
      const p = load();
      if (o && typeof o.name === 'string') p.name = o.name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);
      if (o && /^#[0-9a-f]{6}$/i.test(o.color || '')) p.color = o.color;
      return save(p);
    },
    stamp(id) {
      const p = load(), s = p.stamps[id] || { first: Date.now(), n: 0 };
      s.n++; s.last = Date.now(); p.stamps[id] = s; p.at = id;
      return save(p);
    },
    xp(id, n) {
      const p = load();
      return Number.isFinite(n) && (n > (p.xp[id] || 0) || !(id in p.xp)) ? (p.xp[id] = Math.floor(n), save(p)) : p;
    },
  };
})();
const PP = () => (window.Passport?.xp ? window.Passport : localPassport);

function makePeerAvatar(name, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: color || '#3b82f6', roughness: .7 });
  const body = new THREE.Mesh(capsuleGeo(.28, .56, 4, 10), mat); body.position.y = 1.1;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: .8 })); head.position.y = 1.68;
  const c = document.createElement('canvas'), ctx = c.getContext('2d'), label = String(name || '여행자').slice(0, 14);
  ctx.font = 'bold 28px Pretendard,sans-serif'; c.width = Math.ceil(ctx.measureText(label).width) + 24; c.height = 42;
  ctx.font = 'bold 28px Pretendard,sans-serif'; ctx.fillStyle = 'rgba(15,23,42,.82)';
  ctx.beginPath(); ctx.roundRect(0, 0, c.width, 42, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(label, 12, 22);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, fog: false }));
  sp.scale.set(c.width * .00036, 42 * .00036, 1); sp.position.y = 2.25;
  g.add(body, head, sp);
  g.userData = { tex, mat, target: new THREE.Vector3(), yaw: 0 };
  return g;
}
const disposePeer = m => m.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });

export function createUnivOnline({ scene, st, onToast }) {
  if (!navigator.webdriver && /github\.io$/i.test(location.hostname)) {
    const s = Object.assign(document.createElement('script'), { src: HUB_URL + 'passport.js', async: true, onload: () => PP().stamp?.(WORLD_ID) });
    document.head.append(s);
  }
  PP().stamp(WORLD_ID);
  const q = new URLSearchParams(location.search), fromW = q.get('from'), cleanRoom = r => String(r || 'seoul').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || 'seoul';
  if (fromW && fromW !== WORLD_ID) setTimeout(() => onToast?.(`🧭 ${fromW}에서 서울로 도착했어요!`), 900);

  let socket = null, state = 'offline', myId = null, roomKey = cleanRoom(q.get('room')), lastPose = '', poseT = 0, retry = 0, retryT = null;
  const peers = new Map(), peerGroup = new THREE.Group(); peerGroup.name = 'univ-peers'; scene.add(peerGroup);
  const btn = document.getElementById('net-btn'), hubBtn = document.getElementById('hub-btn');

  const updateUi = () => {
    if (!btn) return;
    const online = state === 'online', conn = state === 'connecting';
    btn.textContent = online ? `🟢 온라인 (${peers.size + 1}명 · ${roomKey})` : conn ? '🟡 연결 중…' : '🌐 온라인 연결';
    btn.style.background = online ? 'rgba(22,163,74,.85)' : conn ? 'rgba(202,138,4,.85)' : '';
  };
  const clearPeers = () => { for (const p of peers.values()) { peerGroup.remove(p.mesh); disposePeer(p.mesh); } peers.clear(); };
  const syncPeers = list => {
    const alive = new Set();
    for (const o of list || []) if (o && o.id !== myId) {
      alive.add(o.id);
      let e = peers.get(o.id);
      if (!e) {
        const mesh = makePeerAvatar(o.name || '서울 여행자', COLORS[Math.abs(String(o.id).charCodeAt(0)) % COLORS.length]);
        mesh.position.set(o.x || 0, o.y || 0, o.z || 0); mesh.userData.target.copy(mesh.position);
        peerGroup.add(mesh); peers.set(o.id, e = { id: o.id, mesh });
      }
      e.mesh.userData.target.set(o.x || 0, o.y || 0, o.z || 0); e.mesh.userData.yaw = o.yaw || 0;
    }
    for (const [id, e] of peers) if (!alive.has(id)) { peerGroup.remove(e.mesh); disposePeer(e.mesh); peers.delete(id); }
    updateUi();
  };
  const leave = () => {
    clearTimeout(retryT);
    if (socket) { socket.onclose = socket.onopen = socket.onmessage = socket.onerror = null; if (socket.readyState < WebSocket.CLOSING) socket.close(); }
    socket = myId = null; lastPose = ''; retry = 0; state = 'offline'; clearPeers(); updateUi();
  };
  const r2 = v => Math.round(v * 100) / 100;
  const publishPose = (force = false) => {
    if (state !== 'online' || socket?.readyState !== WebSocket.OPEN) return;
    const msg = JSON.stringify({ t: 'pose', x: r2(st.pos.x), y: r2(st.pos.y), z: r2(st.pos.z), yaw: r2(st.yaw), speed: st.mode === 'drive' ? Math.round(st.car.speed * 10) / 10 : 0, vehicle: st.mode === 'drive' ? 'car' : st.mode === 'fly' ? 'suit' : null, vehicleId: null });
    if (force || msg !== lastPose) { socket.send(msg); lastPose = msg; }
  };
  function join(room = roomKey, customName = '') {
    leave(); roomKey = cleanRoom(room);
    const p = PP().get(), name = (customName || p.name || '서울여행자').slice(0, 12);
    if (customName) PP().set({ name });
    const u = new URL(DEFAULT_SERVER, location.href); u.searchParams.set('room', WORLD_ID + '-' + roomKey); u.searchParams.set('name', name);
    state = 'connecting'; updateUi();
    try { socket = new WebSocket(u); } catch { state = 'error'; updateUi(); onToast?.('⚠️ 온라인 서버에 연결할 수 없어요'); return; }
    socket.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'welcome') { myId = m.id; retry = 0; state = 'online'; syncPeers(m.players); publishPose(true); onToast?.(`🌐 univ-rpg 서버 연결 완료 (방: ${roomKey})`); updateUi(); }
      else if (m.t === 'state' && state === 'online') syncPeers(m.players);
    };
    socket.onerror = () => {};
    socket.onclose = ev => {
      const was = state === 'online'; clearPeers();
      if (ev.code === 4004 || retry >= 4) { state = 'offline'; updateUi(); if (was) onToast?.('🔌 온라인 연결이 종료되었어요'); return; }
      if (state !== 'offline') { state = 'connecting'; updateUi(); retryT = setTimeout(() => join(roomKey, name), Math.min(8000, 1000 * 2 ** retry++)); }
    };
  }
  const inviteUrl = () => { const u = new URL(location.href); u.searchParams.set('room', roomKey); u.searchParams.set('autojoin', '1'); return u.toString(); };
  const openHub = () => {
    const u = new URL(HUB_URL); u.searchParams.set('from', WORLD_ID);
    if (state === 'online') { u.searchParams.set('room', roomKey); u.searchParams.set('autojoin', '1'); }
    window.open(u.toString(), '_blank', 'noopener');
  };
  if (btn) btn.onclick = () => {
    if (state === 'online' || state === 'connecting') {
      if (confirm(`현재 온라인 방 '${roomKey}' (${peers.size + 1}명)입니다.\n[확인] 친구 초대 링크 복사 · [취소] 연결 해제`))
        navigator.clipboard?.writeText(inviteUrl()).then(() => onToast?.('🔗 친구 초대 링크를 복사했어요!'), () => onToast?.('🔗 ' + inviteUrl()));
      else { leave(); onToast?.('🔌 오프라인(혼자 놀기)으로 전환했어요'); }
    } else {
      const p = PP().get(), r = prompt(`univ-rpg 공용 서버에 입장할 방 코드 (여권: ${p.name || '서울여행자'})`, roomKey);
      if (r != null) join(r, p.name);
    }
    btn.blur();
  };
  if (hubBtn) hubBtn.onclick = () => { openHub(); hubBtn.blur(); };
  addEventListener('pagehide', () => { if (state !== 'offline') leave(); });
  if (!navigator.webdriver && q.get('autojoin') === '1' && q.get('room')) join(q.get('room'));
  updateUi();

  return {
    join, leave, inviteUrl, openHub,
    update(dt) {
      if (state !== 'online') return;
      if ((poseT += dt) >= .08) { poseT = 0; publishPose(false); }
      const a = Math.min(1, dt * 10);
      for (const e of peers.values()) { e.mesh.position.lerp(e.mesh.userData.target, a); e.mesh.rotation.y = e.mesh.userData.yaw; }
    },
    passport: () => PP().get(),
    status: () => ({ state, room: roomKey, count: state === 'online' ? peers.size + 1 : 0, endpoint: DEFAULT_SERVER }),
  };
}
