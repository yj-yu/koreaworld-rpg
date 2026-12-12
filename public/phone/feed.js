// 폰 피드: 시뮬레이션 세계를 들여다보는 창 (phone.js가 피드 앱을 처음 열 때 불러온다, 번들 밖).
// 글은 지어낸 SNS가 아니라 지금 세계의 상태에서 나온다:
//   시민의 마음 상태(psyche.js 모형 추정)와 일과, 실제 장소 이름 / 오늘의 도시 소식(public/news) / 플레이어가 깃들어 남긴 흔적(window.__god).
// 할 수 있는 것: 따뜻한 댓글(외롭거나 고립된 시민은 오늘 외로움이 풀린다, psyche comfort), 그 사람에게 깃들기(오늘의 소원으로 이어짐).
// 10분 칸마다 새 글. 같은 시각이면 누구에게나 같은 글(해시). 타이머 없음, 앱을 그릴 때만 계산.
// 글: public/data/phone-feed.json
const D = document, U = p => new URL(p, D.baseURI).href;
const hs = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const L = s => window.__i18n?.tr?.(s) ?? s;
const fill = (s, v) => String(L(s)).replace(/\{(\w+)\}/g, (_, k) => v[k] != null && v[k] !== '' ? L(String(v[k])) : ''); // 영어 모드: 이름, 장소도 로마자로
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const KEY = 'seoulworld-rpg.feed.v1', SLOT = 6e5;
const NEED = new Set(['lonely', 'st_work', 'st_money', 'st_family', 'st_health', 'st_study', 'busy', 'low']);

export async function create(G) {
  const [J, PY] = await Promise.all([fetch(U('data/phone-feed.json')).then(r => r.json()), import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null)]);
  let sv = {}; try { sv = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
  sv.c ||= {}; sv.l ||= {};
  const save = () => { for (const k of ['c', 'l']) { const ks = Object.keys(sv[k]); if (ks.length > 300) for (const x of ks.slice(0, ks.length - 300)) delete sv[k][x]; } try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
  let tab = 'all', cache = null, cT = 0;
  const yo = new Set(); // 글을 누르면 그 사람이 왜 힘든지(마음 모형)를 펼친다. 피드 자체는 사람 글만 보이게
  const god = () => window.__god?.s || {};
  const vars = c => { const a = c.anchors || {}; return { n: c.displayName, o: c.occupation || '', g: c.districtShort || c.district || '', h: a.home?.label || '', w: a.work?.label || a.home?.label || '', l: a.leisure?.label || a.home?.label || '' }; };
  const sitOf = c => { if (!PY) return 'ok'; const s = PY.state(c); return s.r.relief && s.p.lonely ? 'relief' : s.t.sit; };

  function build() {
    const npc = G.npc, cs = (npc?.citizens || []).filter(c => c && +c.age >= 19 && c.anchors), out = [], now = Date.now(), b = Math.floor(now / SLOT);
    if (!cs.length) return out;
    // 같은 글이 한 화면에 두 번 나오지 않게: 이미 쓴 글이면 다음 것을 고른다
    const used = new Set(), pick = (a, k) => { const o = hs(k); for (let i = 0; i < a.length; i++) { const x = a[(o + i) % a.length]; if (!used.has(x)) { used.add(x); return x; } } return a[o % a.length]; };
    // 1) 시민의 오늘: 마음 상태와 일과, 장소
    for (let i = 0; i < 10; i++) {
      const k = b - i, c = cs[hs('fd' + k) % cs.length], sit = sitOf(c), pool = J.s[sit] || J.s.ok;
      out.push({ id: 's' + k, c, sit, at: Math.min(now - 3e4, k * SLOT + hs('t' + k) % SLOT), t: fill(pick(pool, 'p' + k), vars(c)), tag: hs('g' + k) % 2 ? c.anchors.leisure?.label : '' });
    }
    // 1-1) 날씨와 철: 지금 기온(실황 또는 평년 추정), 비, 눈, 이번 달에 맞는 시민 글 두 개 (public/data/phone-feed.json sz)
    { const W = G.weather, t = W?.liveData?.tempC, md = W?.mode, mo = new Date(now + 9 * 36e5).getUTCMonth() + 1, Z = J.sz || {};
      const ks = [md === 'snow' && 'snow', md === 'rain' && 'rain', t < 0 && 'freeze', t < 5 && 'cold', t > 30 && 'hot', 'm' + mo, mo === 8 && 'm7', mo === 11 && 'm10'].filter(k => k && Z[k]?.length);
      for (let i = 0; i < Math.min(2, ks.length); i++) { const k = ks[i], j = b - i * 7, c = cs[hs('z' + j + k) % cs.length]; out.push({ id: 'z' + k + j, c, sit: sitOf(c), at: Math.min(now - 2e4, j * SLOT + hs('zt' + j) % SLOT), t: fill(pick(Z[k], 'z' + k + j), vars(c)), tag: '' }); } }
    // 2) 오늘의 도시 소식에 대한 시민 글
    for (const e of (G.news?.active || []).filter(e => e?.n && !e.minor).slice(0, 3)) {
      const c = cs[hs('n' + e.id) % cs.length], pool = J.n[e.k] || J.n.def;
      out.push({ id: 'n' + e.id, c, sit: sitOf(c), at: Math.min(now - 6e4, e.s || now - 6e5), t: fill(pick(pool, e.id), { ...vars(c), e: e.n }), tag: e.n });
    }
    // 3) 당신이 깃들어 남긴 것: 오늘 깃들었던 사람이 그날을 돌아본다
    const tr = god().t || {};
    for (const [u, v] of Object.entries(tr)) if (v?.[0] === day()) {
      const c = npc.who?.(u); if (!c) continue;
      const fp = god().fp?.[u];
      out.push({ id: 'a' + u, c, sit: sitOf(c), at: now - 9e4 - hs(u) % 9e5, t: fp?.[0] === day() ? fp[1] : fill(pick(J.a, u + day()), vars(c)), was: 1, tag: c.districtShort });
    }
    // 4) 그 뒤 이야기: 전에 소원을 들어준 사람(인연, s.b)이 며칠 뒤 근황을 올린다. 다시 힘들어졌으면 그렇게 쓴다 (다시 도울 이유)
    const old = Object.entries(god().b || {}).filter(([u, v]) => v?.[1] && v[1] !== day() && !tr[u]).sort((x, y) => (y[1][1] > x[1][1]) - (y[1][1] < x[1][1])).slice(0, 3);
    for (const [u, v] of old) {
      const c = npc.who?.(u); if (!c) continue;
      const sit = sitOf(c), pool = NEED.has(sit) ? J.b.again : J.b[Math.min(v[0], 3)];
      out.push({ id: 'b' + u + day(), c, sit, at: now - 3e5 - hs(u + day()) % 72e5, t: fill(pick(pool, u + day()), vars(c)), was: 2 });
    }
    const seen = new Set();
    return out.filter(p => !seen.has(p.id) && seen.add(p.id)).sort((a, b) => b.at - a.at);
  }

  function warm(p, ui) {
    if (sv.c[p.id]) return; sv.c[p.id] = 1; save();
    const eased = PY && NEED.has(p.sit) ? PY.comfort(p.c) : 0;
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', u: p.c.uuid, n: p.c.displayName } })); // 나의 생활 사회 욕구, 오늘의 소원(누구하고라도 이야기)
    if (eased) ui.toast?.(fill(J.ui.toastE, { n: p.c.displayName }));
    ui.refresh();
  }
  function possess(p, ui) { ui.close(); G.npc?.liveAs?.(p.c); }

  return {
    render(ui, X) {
      if (!cache || Date.now() - cT > 3e4) { cache = build(); cT = Date.now(); }
      const { A, esc, note } = ui, mine = new Set([...Object.keys(god().t || {}), ...Object.keys(god().b || {})]), bonds = Object.values(god().b || {}).filter(v => v?.[0] >= 3).length;
      const list = cache.filter(p => tab === 'all' || (tab === 'need' ? NEED.has(p.sit) : mine.has(p.c.uuid)));
      const tb = (k, l) => `<button class="fd-t${tab === k ? ' on' : ''}" data-k=${A(() => { tab = k; ui.refresh(); })}>${esc(L(l))}</button>`;
      const hp = god().wd?.[day()] || 0;
      let h = `<div class=fd-tabs>${tb('all', J.ui.all)}${tb('need', J.ui.need)}${tb('mine', J.ui.mine)}</div>`
        + `<div class=fd-hp>🙏 ${esc(fill(J.ui.helped, { c: hp }))}${god().ws?.n && god().ws.d >= new Date(Date.now() + 9 * 36e5 - 864e5).toISOString().slice(0, 10) ? `<br>🔥 ${esc(fill(J.ui.streak, { s: god().ws.n }))}` : ''}${bonds ? `<br>🤝 ${esc(L(J.ui.bond.replace('{b}', bonds)))}` : ''}${hp ? "" : `<small>${esc(L(J.ui.hint))}</small>`}</div>`;
      if (!list.length) return h + note(L(J.ui.empty));
      h += list.map(p => {
        const c = p.c, m = Math.round((Date.now() - p.at) / 6e4), lk = !!sv.l[p.id], cm = !!sv.c[p.id], need = NEED.has(p.sit), r = hs('lk' + p.id) % 100;
        // 좋아요는 대부분 적게, 가끔 많이 (실제 동네 계정처럼)
        const likes = (r < 45 ? 0 : r < 75 ? 1 + r % 3 : r < 93 ? 3 + r % 9 : 12 + r % 40) + (lk ? 1 : 0);
        const tm = m < 1 ? L(J.ui.now) : m < 60 ? fill(J.ui.ago, { m }) : fill(J.ui.hr, { h: Math.floor(m / 60) });
        const tag = p.tag && !p.t.includes(p.tag) && !p.t.includes(L(p.tag)) ? p.tag : '';
        const myC = J.c[p.sit] || J.c.x, rep = J.r[need ? 'need' : 'x'];
        return `<div class=fd><div class=fd-h><button class=fd-au data-k=${A(() => X.profile(c.uuid))}><i>${X.face(c)}</i><b translate="no">${esc(L(c.displayName))}</b></button>`
          + `<small>${esc(tm)}</small></div>`
          + (p.was ? `<div class=fd-was>${esc(L(p.was === 2 ? J.ui.since : J.ui.was))}</div>` : tag ? `<div class=fd-tag translate="no">📍 ${esc(L(tag))}</div>` : '')
          + `<p translate="no"${need ? ` class=fd-tap data-k=${A(() => { yo.has(p.id) ? yo.delete(p.id) : yo.add(p.id); ui.refresh(); })}` : ''}>${esc(p.t)}</p>`
          + (need && yo.has(p.id) && PY?.why ? ((y) => y.length ? `<div class=fd-why><span>${esc(L(J.ui.why))}</span> <span translate="no">${esc(y.map(L).join(', '))}</span></div>` : '')(PY.why(c)) : '')
          + `<div class=fd-a><button data-k=${A(() => { lk ? delete sv.l[p.id] : (sv.l[p.id] = 1); save(); ui.refresh(); })}>${lk ? '❤️' : '🤍'}${likes ? ' ' + likes : ''}</button>`
          + `<button${cm ? ' disabled' : ''} data-k=${A(() => warm(p, ui))}>💬 ${esc(L(J.ui.warm))}${cm ? ' 1' : ''}</button>`
          + `<button class=fd-p data-k=${A(() => possess(p, ui))}>👤 ${esc(L(J.ui.possess))}</button></div>`
          + (cm ? `<div class=fd-r><b>${esc(L(J.ui.me))}</b> <span translate="no">${esc(L(myC[hs('c' + p.id) % myC.length]))}</span><br><b translate="no">${esc(L(c.displayName))}</b> <span translate="no">${esc(L(rep[hs('r' + p.id) % rep.length]))}</span></div>` : '') + '</div>';
      }).join('');
      return h + note(L(J.ui.fic));
    },
  };
}
