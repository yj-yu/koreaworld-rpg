import './community.css';
import { parseExternalMapInput } from './search/index.js';

const REPO = 'https://github.com/yj-yu/seoulworld-rpg';
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 44) || 'my-korea-spot';

export function createCommunityManager({ manifest, st, streamer, map, teleport, onToast }) {
  const O = manifest.origin, D = document, $ = id => D.getElementById(id);
  const modal = $('oss-modal'), p0 = $('oss-p0'), p1 = $('oss-p1'), t0 = $('oss-t0'), t1 = $('oss-t1'), pre = $('oss-pre');
  let open = false, lat = O.lat, lon = O.lon;
  const ll = () => [+(O.lat - st.pos.z / O.kz).toFixed(6), +(O.lon + st.pos.x / O.kx).toFixed(6)];
  const xz = (a, o) => [(o - O.lon) * O.kx, -(a - O.lat) * O.kz];

  const curDoc = () => {
    const tp = $('oss-type').value, id = slug($('oss-id').value), nm = $('oss-name').value.trim() || '우리 동네 명소';
    const reg = $('oss-reg').value.trim() || $('where')?.textContent || '서울 중구';
    const wall = $('oss-wall').value, style = $('oss-style').value, sign = $('oss-sign').value.trim().slice(0, 16);
    const by = ($('oss-by').value.trim().replace(/^@/, '') || 'community').replace(/[^a-zA-Z0-9-]/g, '');
    const detail = [...modal.querySelectorAll('.oss-dt:checked')].map(c => c.value);
    const desc = $('oss-desc').value.trim().slice(0, 120);
    if (tp === 'zone') return { type: 'zone', id, name: nm, region: reg, origin: [lon, lat], files: [`${id}.glb`], loadRadius: 1800, contributor: by, license: 'CC0-1.0' };
    if (tp === 'building') return { type: 'building', id, name: nm, region: reg, lat, lon, r: 20, wall, style, detail, ...(sign ? { sign } : {}), contributor: by, license: 'CC0-1.0' };
    return {
      type: 'place', id, name: nm, region: reg, category: 'landmark', lat, lon,
      ...(sign ? { sign } : {}),
      building: { r: 20, wall, style, detail },
      ...(desc ? { description: desc } : {}),
      contributor: by, license: 'CC0-1.0',
    };
  };

  const syncPre = () => {
    const d = curDoc(), folder = d.type === 'building' ? 'buildings' : d.type === 'zone' ? 'zones' : 'places';
    $('oss-path').textContent = `contributions/${folder}/${d.id}.json`;
    pre.textContent = JSON.stringify(d, null, 2);
    return d;
  };

  const syncHere = () => {
    [lat, lon] = ll();
    $('oss-ll').value = `${lat}, ${lon}`;
    $('oss-reg').value = ($('where')?.textContent || '대한민국').trim();
    syncPre();
  };

  const renderShowcase = () => {
    const cm = streamer.getCommunity?.() || { places: [], stats: {} }, s = cm.stats || {};
    $('oss-stat').textContent = `명소 ${cm.places?.length || 0} · 건물색 ${s.buildings || 0} · 특화구역 ${s.zones || 4}`;
    $('oss-list').innerHTML = (cm.places || []).map((p, i) => (
      `<div class="ocard"><b><i style="background:${p.wall || '#60a5fa'}"></i>${p.n}</b>` +
      `<small>${p.reg} · 🤝 @${p.by}</small><p>${p.desc || (p.sign ? `3D 간판: ${p.sign}` : '')}</p>` +
      `<button type="button" class="obtn" data-go="${i}">📍 3D 이동</button></div>`
    )).join('');
  };

  const setTab = i => {
    t0.classList.toggle('on', !i); t1.classList.toggle('on', !!i);
    p0.style.display = i ? 'none' : 'flex'; p1.style.display = i ? 'flex' : 'none';
    if (i) renderShowcase(); else syncPre();
  };

  const setOpen = v => {
    open = !!v; modal.classList.toggle('open', open);
    if (!open) return;
    D.exitPointerLock?.();
    syncHere(); renderShowcase();
  };

  modal.oninput = e => {
    if (e.target.id === 'oss-ll') {
      const p = parseExternalMapInput(e.target.value);
      if (p?.ok) { lat = +p.lat.toFixed(6); lon = +p.lon.toFixed(6); if (p.label && !$('oss-name').value) $('oss-name').value = p.label; }
    }
    syncPre();
  };

  modal.onclick = e => {
    const b = e.target.closest('button'), id = b?.id;
    if (e.target === modal || id === 'oss-x') return setOpen(false);
    if (id === 'oss-t0') return setTab(0);
    if (id === 'oss-t1') return setTab(1);
    if (id === 'oss-here') { syncHere(); onToast?.('📍 현재 캐릭터 좌표를 불러왔어요'); return; }
    if (b?.dataset?.go !== undefined) {
      const p = streamer.getCommunity?.()?.places?.[+b.dataset.go];
      if (p) { setOpen(false); const [x, z] = xz(p.lat, p.lon); teleport(x, z, p.n, p.lat, p.lon); }
      return;
    }
    const d = syncPre(), txt = JSON.stringify(d, null, 2);
    if (id === 'oss-copy') {
      navigator.clipboard?.writeText(txt);
      onToast?.(`📋 ${$('oss-path').textContent} 복사 완료! PR로 추가해 주세요`);
    } else if (id === 'oss-prev') {
      streamer.addLiveCommunityPlace?.({ id: d.id, n: d.name, reg: d.region, cat: 'l', lat: d.lat ?? d.origin?.[1], lon: d.lon ?? d.origin?.[0], sign: d.sign, wall: d.building?.wall || d.wall, desc: d.description, by: d.contributor });
      map.syncCommunity?.();
      const [x, z] = xz(d.lat ?? d.origin[1], d.lon ?? d.origin[0]);
      setOpen(false); teleport(x, z, `🤝 ${d.name}`, d.lat, d.lon);
    } else if (id === 'oss-gh') {
      const u = new URL(`${REPO}/issues/new`);
      u.searchParams.set('template', 'world_contribution.yml');
      u.searchParams.set('title', `[월드기여] ${d.region} — ${d.name}`);
      u.searchParams.set('region', d.region);
      u.searchParams.set('coords', `${lat}, ${lon}`);
      u.searchParams.set('payload', txt);
      window.open(u.toString(), '_blank', 'noopener');
    }
  };

  return { get open() { return open; }, openModal: (tab = 0) => { setOpen(true); setTab(tab); }, close: () => setOpen(false), toggle: () => setOpen(!open), buildPayload: curDoc };
}
