// univ-rpg 허브 여권(univ.passport.v1) + univ-world WebSocket 멀티플레이어 연동 모듈
// 단독 플레이는 연결 없이 100% 동작하며, 온라인 입장 시 univ-rpg 공용 서버(seoulworld-rpg-<room>)로 합류한다.
import * as THREE from './three-ns.js';

export const WORLD_ID = 'seoulworld-rpg';
export const HUB_URL = 'https://yj-yu.github.io/univ-rpg/';
export const DEFAULT_SERVER =
  (import.meta.env?.VITE_UNIV_SERVER || window.UNIV_SERVER || 'wss://univ-world.youngjae4yu.workers.dev/ws');

const PASSPORT_KEY = 'univ.passport.v1';
const COLORS = ['#3b82f6', '#c8432b', '#0f8a7a', '#7a4fa3', '#c48a12', '#d0607a', '#3d7a3a', '#1f6f8b'];

// ── univ.passport.v1 호환 로컬 대체판 (github.io에서는 허브 passport.js 자동 로드) ──
const localPassport = (() => {
  const load = () => {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PASSPORT_KEY) || 'null'); } catch {}
    if (!p || typeof p !== 'object') p = {};
    if (!p.id) p.id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    if (typeof p.name !== 'string') p.name = '';
    if (!p.color) p.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    if (!p.stamps || typeof p.stamps !== 'object') p.stamps = {};
    if (!p.xp || typeof p.xp !== 'object') p.xp = {};
    if (!p.since) p.since = Date.now();
    p.total = Object.values(p.xp).reduce((a, b) => a + (+b || 0), 0);
    p.level = 1 + Math.floor(Math.sqrt(p.total / 50));
    return p;
  };
  const save = p => {
    const o = { ...p }; delete o.total; delete o.level;
    try { localStorage.setItem(PASSPORT_KEY, JSON.stringify(o)); } catch {}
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
      const p = load();
      const s = p.stamps[id] || { first: Date.now(), n: 0 };
      s.n++; s.last = Date.now(); p.stamps[id] = s; p.at = id;
      return save(p);
    },
    xp(id, n) {
      const p = load();
      if (Number.isFinite(n) && (n > (p.xp[id] || 0) || !(id in p.xp))) {
        p.xp[id] = Math.floor(n); return save(p);
      }
      return p;
    },
  };
})();

const PP = () => (window.Passport && window.Passport.xp ? window.Passport : localPassport);

function makePeerAvatar(name, colorHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex || '#3b82f6', roughness: 0.7 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.56, 4, 10), mat); body.position.y = 1.1;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skin); head.position.y = 1.68;
  g.add(body, head);

  // 이름표 스프라이트
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const label = String(name || '여행자').slice(0, 14);
  ctx.font = 'bold 28px Pretendard, sans-serif';
  c.width = Math.ceil(ctx.measureText(label).width) + 24;
  c.height = 42;
  ctx.font = 'bold 28px Pretendard, sans-serif';
  ctx.fillStyle = 'rgba(15,23,42,0.82)';
  ctx.beginPath(); ctx.roundRect(0, 0, c.width, c.height, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(label, 12, 22);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, fog: false }));
  sp.scale.set(c.width * 0.00036, c.height * 0.00036, 1);
  sp.position.y = 2.25;
  g.add(sp);
  g.userData = { tex, mat, target: new THREE.Vector3(), yaw: 0 };
  return g;
}

function disposePeer(mesh) {
  mesh.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { o.material.map?.dispose(); o.material.dispose(); }
  });
}

export function createUnivOnline({ scene, st, onToast }) {
  // 허브 passport.js 로드 (github.io 실배포 환경에서만)
  if (!navigator.webdriver && /github\.io$/i.test(location.hostname)) {
    const s = document.createElement('script');
    s.src = HUB_URL + 'passport.js';
    s.async = true;
    s.onload = () => { PP().stamp?.(WORLD_ID); };
    document.head.append(s);
  }
  PP().stamp(WORLD_ID);

  const q = new URLSearchParams(location.search);
  const fromWorld = q.get('from');
  if (fromWorld && fromWorld !== WORLD_ID) {
    setTimeout(() => onToast?.(`🧭 ${fromWorld}에서 서울로 도착했어요!`), 900);
  }

  let socket = null;
  let state = 'offline'; // offline | connecting | online | error
  let myId = null;
  let roomKey = (q.get('room') || 'seoul').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || 'seoul';
  let lastPose = '';
  let poseTimer = 0;
  let retry = 0;
  let retryTimer = null;
  const peers = new Map();
  const peerGroup = new THREE.Group();
  peerGroup.name = 'univ-peers';
  scene.add(peerGroup);

  const statusBtn = document.getElementById('net-btn');
  const updateUi = () => {
    if (!statusBtn) return;
    if (state === 'online') {
      statusBtn.textContent = `🟢 온라인 (${peers.size + 1}명 · ${roomKey})`;
      statusBtn.style.background = 'rgba(22, 163, 74, 0.85)';
    } else if (state === 'connecting') {
      statusBtn.textContent = '🟡 연결 중…';
      statusBtn.style.background = 'rgba(202, 138, 4, 0.85)';
    } else {
      statusBtn.textContent = '🌐 온라인 연결';
      statusBtn.style.background = '';
    }
  };

  function clearPeers() {
    for (const p of peers.values()) { peerGroup.remove(p.mesh); disposePeer(p.mesh); }
    peers.clear();
  }

  function syncPeers(list) {
    const alive = new Set();
    for (const info of list || []) {
      if (!info || info.id === myId) continue;
      alive.add(info.id);
      let entry = peers.get(info.id);
      if (!entry) {
        const col = COLORS[Math.abs(String(info.id).charCodeAt(0)) % COLORS.length];
        const mesh = makePeerAvatar(info.name || '서울 여행자', col);
        mesh.position.set(info.x || 0, info.y || 0, info.z || 0);
        mesh.userData.target.copy(mesh.position);
        peerGroup.add(mesh);
        entry = { id: info.id, mesh };
        peers.set(info.id, entry);
      }
      entry.mesh.userData.target.set(info.x || 0, info.y || 0, info.z || 0);
      entry.mesh.userData.yaw = info.yaw || 0;
    }
    for (const [pid, entry] of peers) {
      if (!alive.has(pid)) {
        peerGroup.remove(entry.mesh);
        disposePeer(entry.mesh);
        peers.delete(pid);
      }
    }
    updateUi();
  }

  function leave() {
    clearTimeout(retryTimer);
    if (socket) {
      socket.onclose = socket.onopen = socket.onmessage = socket.onerror = null;
      if (socket.readyState < WebSocket.CLOSING) socket.close();
    }
    socket = null; myId = null; lastPose = ''; retry = 0; state = 'offline';
    clearPeers();
    updateUi();
  }

  function join(room = roomKey, customName = '') {
    leave();
    roomKey = String(room || 'seoul').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || 'seoul';
    const p = PP().get();
    const name = (customName || p.name || '서울여행자').slice(0, 12);
    if (customName) PP().set({ name });

    const url = new URL(DEFAULT_SERVER, location.href);
    url.searchParams.set('room', WORLD_ID + '-' + roomKey);
    url.searchParams.set('name', name);

    state = 'connecting';
    updateUi();
    try {
      socket = new WebSocket(url);
    } catch {
      state = 'error'; updateUi();
      onToast?.('⚠️ 온라인 서버에 연결할 수 없어요');
      return;
    }

    socket.onmessage = ev => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.t === 'welcome') {
        myId = msg.id; retry = 0; state = 'online';
        syncPeers(msg.players);
        publishPose(true);
        onToast?.(`🌐 univ-rpg 서버 연결 완료 (방: ${roomKey})`);
        updateUi();
      } else if (msg.t === 'state' && state === 'online') {
        syncPeers(msg.players);
      }
    };
    socket.onerror = () => {};
    socket.onclose = ev => {
      const wasOnline = state === 'online';
      clearPeers();
      if (ev.code === 4004 || retry >= 4) {
        state = 'offline'; updateUi();
        if (wasOnline) onToast?.('🔌 온라인 연결이 종료되었어요');
        return;
      }
      if (state !== 'offline') {
        state = 'connecting'; updateUi();
        retryTimer = setTimeout(() => join(roomKey, name), Math.min(8000, 1000 * 2 ** retry++));
      }
    };
  }

  function publishPose(force = false) {
    if (state !== 'online' || socket?.readyState !== WebSocket.OPEN) return;
    const msg = JSON.stringify({
      t: 'pose',
      x: Math.round(st.pos.x * 100) / 100,
      y: Math.round(st.pos.y * 100) / 100,
      z: Math.round(st.pos.z * 100) / 100,
      yaw: Math.round(st.yaw * 100) / 100,
      speed: st.mode === 'drive' ? Math.round(st.car.speed * 10) / 10 : 0,
      vehicle: st.mode === 'drive' ? 'car' : st.mode === 'fly' ? 'suit' : null,
      vehicleId: null,
    });
    if (force || msg !== lastPose) {
      socket.send(msg);
      lastPose = msg;
    }
  }

  function update(dt) {
    if (state === 'online') {
      poseTimer += dt;
      if (poseTimer >= 0.08) { poseTimer = 0; publishPose(false); }
      const alpha = Math.min(1, dt * 10);
      for (const entry of peers.values()) {
        entry.mesh.position.lerp(entry.mesh.userData.target, alpha);
        entry.mesh.rotation.y = entry.mesh.userData.yaw;
      }
    }
  }

  function inviteUrl() {
    const u = new URL(location.href);
    u.searchParams.set('room', roomKey);
    u.searchParams.set('autojoin', '1');
    return u.toString();
  }

  function openHub() {
    const u = new URL(HUB_URL);
    u.searchParams.set('from', WORLD_ID);
    if (state === 'online') {
      u.searchParams.set('room', roomKey);
      u.searchParams.set('autojoin', '1');
    }
    window.open(u.toString(), '_blank', 'noopener');
  }

  // UI 바인딩
  if (statusBtn) {
    statusBtn.onclick = () => {
      if (state === 'online' || state === 'connecting') {
        const wantShare = confirm(`현재 온라인 방 '${roomKey}' (${peers.size + 1}명)입니다.\n[확인] 친구 초대 링크 복사 · [취소] 연결 해제`);
        if (wantShare) {
          navigator.clipboard?.writeText(inviteUrl()).then(
            () => onToast?.('🔗 친구 초대 링크를 복사했어요!'),
            () => onToast?.('🔗 ' + inviteUrl())
          );
        } else {
          leave();
          onToast?.('🔌 오프라인(혼자 놀기)으로 전환했어요');
        }
      } else {
        const p = PP().get();
        const r = prompt(`univ-rpg 공용 서버에 입장할 방 코드 (여권: ${p.name || '서울여행자'})`, roomKey);
        if (r != null) join(r, p.name);
      }
      statusBtn.blur();
    };
  }
  const hubBtn = document.getElementById('hub-btn');
  if (hubBtn) {
    hubBtn.onclick = () => { openHub(); hubBtn.blur(); };
  }

  addEventListener('pagehide', () => { if (state !== 'offline') leave(); });

  // ?room=...&autojoin=1 로 들어온 경우 자동 합류 (자동 테스트 환경 제외)
  if (!navigator.webdriver && q.get('autojoin') === '1' && q.get('room')) {
    join(q.get('room'));
  }

  updateUi();
  return {
    join, leave, update, inviteUrl, openHub,
    passport: () => PP().get(),
    status: () => ({ state, room: roomKey, count: state === 'online' ? peers.size + 1 : 0, endpoint: DEFAULT_SERVER }),
  };
}
