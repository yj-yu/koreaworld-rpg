// univ-rpg 허브 여권(univ.passport.v1) + 함께하기(univ-world 방 서버) 입구.
// 본체(보간, 아바타, 채팅, 패널)는 Vite 번들 밖 public/online/univ-online.js 에 있고 온라인 버튼을 처음 누를 때 받습니다(400KB JS 가드).
import { seoulHour } from './session-time.js';
import * as THREE from './three-ns.js';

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

const OKEY = 'seoulworld-rpg.online.v1';
const cleanRoom = r => String(r || 'seoul').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20) || 'seoul';

export function createUnivOnline({ scene, st, onToast, deps = {} }) {
  if (!navigator.webdriver && /github\.io$/i.test(location.hostname)) {
    const s = Object.assign(document.createElement('script'), { src: HUB_URL + 'passport.js', async: true, onload: () => PP().stamp?.(WORLD_ID) });
    document.head.append(s);
  }
  PP().stamp(WORLD_ID);
  const q = new URLSearchParams(location.search), fromW = q.get('from');
  if (fromW && fromW !== WORLD_ID) setTimeout(() => onToast?.(`🧭 ${fromW}에서 서울로 도착했어요!`), 900);
  const btn = document.getElementById('net-btn'), hubBtn = document.getElementById('hub-btn');
  let live = null, loading = null;
  const load = () => (loading ||= import(/* @vite-ignore */ new URL('online/univ-online.js', document.baseURI).href)
    .then(m => (live = m.createOnline({ THREE, scene, st, toast: onToast, PP, WORLD_ID, SERVER: DEFAULT_SERVER, COLORS, OKEY, cleanRoom, btn, ...deps })))
    .catch(e => { loading = null; console.warn('online', e); onToast?.('⚠️ 함께하기 모듈을 받지 못했어요'); throw e; }));
  const join = (room, name) => load().then(l => l.join(room, name));
  const leave = () => live?.leave();
  const status = () => live?.status() || { state: 'offline', room: 'seoul', count: 0, endpoint: DEFAULT_SERVER };
  const inviteUrl = () => { const u = new URL(location.href); u.searchParams.set('room', status().room); u.searchParams.set('autojoin', '1'); return u.toString(); };
  const openHub = () => {
    const u = new URL(HUB_URL); u.searchParams.set('from', WORLD_ID);
    if (status().state === 'online') { u.searchParams.set('room', status().room); u.searchParams.set('autojoin', '1'); }
    window.open(u.toString(), '_blank', 'noopener');
  };
  if (btn) { if (!btn.classList.contains('explore-tool')) btn.textContent = '🌐 함께하기'; btn.title = '함께하기 켜기: 누르면 바로 채널에 들어갑니다'; btn.onclick = () => { btn.blur(); if (status().state === 'offline') onToast?.('🌐 함께하기 서버에 연결 중이에요...', true); load().then(l => l.button()).catch(() => {}); }; }
  if (hubBtn) hubBtn.onclick = () => { openHub(); hubBtn.blur(); };
  // 혼자하기가 기본입니다(네트워크와 원격 아바타 비용 0). 초대 링크(?autojoin=1&room=)로 들어온 경우에만 바로 붙습니다
  const auto = q.get('autojoin') === '1' && q.get('room') ? q.get('room') : null;
  if (!navigator.webdriver && q.get('server') !== 'off' && auto) setTimeout(() => join(auto).catch(() => {}), 1200);

  return {
    join, leave, inviteUrl, openHub, status,
    get hour() { if (live && (live.inSession ?? live.status().state === 'online')) return seoulHour(); },
    update(dt) { live?.update(dt); },
    peers: () => live?.peers() || [], say: t => live?.say(t), _live: () => live,
    passport: () => PP().get(),
  };
}
