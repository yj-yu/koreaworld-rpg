// 공유 카드 (번들 밖 모듈, 사진 모드의 공유 버튼이 읽는다). 플레이어가 지금 화면에 한 줄 후기를 얹어
// 자기 계정으로 직접 올린다. 게임은 아무 데도 대신 올리지 않고, 후기는 이 기기에만 남는다.
const URL0 = 'https://yj-yu.github.io/koreaworld-rpg/';
const REPO = 'https://github.com/yj-yu/koreaworld-rpg';
const LS = 'seoulworld-rpg.share.v1';
const TAG = '#KOOP';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const en = () => typeof window !== 'undefined' && !!window.__i18n?.on;
// 이미지에 굽는 글자와 올릴 문구는 화면 번역(DOM)을 거치지 않으므로 언어를 직접 고른다
const L = () => en()
  ? { sub: 'Korea built from open public data, in your browser' }
  : { sub: '공공데이터로 만든 대한민국 오픈월드, 브라우저에서 바로' };

export function clampStars(n) {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.max(0, Math.min(5, v)) : 0;
}

export function composeDims(sw, sh) {
  const w0 = Number.isFinite(sw) && sw > 0 ? sw : 1200;
  const h0 = Number.isFinite(sh) && sh > 0 ? sh : 675;
  const W = Math.max(1, Math.min(1600, Math.round(w0)));
  const H = Math.max(1, Math.round(h0 * W / w0));
  return { W, H };
}

export function buildShareUrl(baseUrl = URL0, { lat, lon, label } = {}) {
  const base = typeof baseUrl === 'string' && baseUrl ? baseUrl : URL0;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return base;
  const clat = Math.max(-85, Math.min(85, lat));
  const clon = Math.max(-180, Math.min(180, lon));
  try {
    const u = new URL(base);
    u.searchParams.set('lat', clat.toFixed(5));
    u.searchParams.set('lon', clon.toFixed(5));
    const clean = typeof label === 'string' ? label.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80) : '';
    if (clean) u.searchParams.set('label', clean);
    return u.toString();
  } catch {
    return base;
  }
}

let el = null;
let activeClose = null;

function css() {
  if (document.getElementById('koop-share-css')) return;
  const st = document.createElement('style'); st.id = 'koop-share-css';
  st.textContent = `
#koop-share{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(5,8,14,.62);backdrop-filter:blur(6px);font:14px/1.45 system-ui,'Noto Sans KR',sans-serif;color:#f1f5f9}
#koop-share .ks-box{width:min(560px,94vw);max-height:94vh;overflow:auto;background:#0e131c;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.5)}
#koop-share h3{margin:0 0 10px;font-size:16px}
#koop-share img{width:100%;max-height:44vh;object-fit:contain;border-radius:10px;display:block;background:#000}
#koop-share textarea{width:100%;box-sizing:border-box;margin-top:10px;min-height:58px;resize:vertical;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#151b26;color:inherit;padding:9px 11px;font:inherit}
#koop-share .ks-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:center}
#koop-share .ks-stars button{all:unset;cursor:pointer;font-size:22px;color:#475569;padding:0 2px}
#koop-share .ks-stars button.on{color:#fbbf24}
#koop-share .ks-act button{all:unset;cursor:pointer;padding:9px 13px;border-radius:999px;background:rgba(255,255,255,.08);font-weight:700;font-size:13px}
#koop-share .ks-act button:hover{background:rgba(255,255,255,.16)}
#koop-share .ks-act button.pri{background:#f8fafc;color:#0b1019}
#koop-share label{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#cbd5e1;cursor:pointer}
#koop-share .ks-n{font-size:12px;color:#94a3b8;margin-top:10px}
#koop-share .ks-x{all:unset;cursor:pointer;float:right;font-size:18px;color:#94a3b8;padding:0 4px}`;
  document.head.appendChild(st);
}

function lines(ctx, text, maxW, maxL) {
  const out = []; let cur = '';
  for (const ch of String(text)) {
    if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ''; if (out.length === maxL) break; }
    cur += ch;
  }
  if (out.length < maxL && cur) out.push(cur);
  if (out.length === maxL && [...out.join('')].length < [...String(text)].length) out[maxL - 1] = out[maxL - 1].slice(0, -1) + '...';
  return out;
}

// 화면 사진 아래에 띠를 붙여 장소, 별점, 후기, 게임 주소를 굽는다
function compose(src, { where, review, stars, withText }) {
  const { W, H } = composeDims(src?.width, src?.height), l = L();
  const s = W / 1200, pad = 36 * s, band = withText ? Math.round((review ? 210 : 140) * s) : Math.round(92 * s);
  const stCount = clampStars(stars);
  const c = document.createElement('canvas'); c.width = W; c.height = H + band;
  const g = c.getContext('2d');
  if (src && src.width > 0 && src.height > 0) g.drawImage(src, 0, 0, W, H);
  else { g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, H); }
  g.fillStyle = '#0b1019'; g.fillRect(0, H, W, band);
  const F = (w, px) => `${w} ${Math.round(px * s)}px system-ui, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  let y = H + pad;
  g.textBaseline = 'top';
  if (withText) {
    g.fillStyle = '#fbbf24'; g.font = F(700, 26);
    const st = stCount ? '★'.repeat(stCount) + '☆'.repeat(5 - stCount) : '';
    const place = where ? '\u{1F4CD} ' + where : '';
    g.fillText(st, pad, y); const sw = st ? g.measureText(st + '  ').width : 0;
    g.fillStyle = '#e2e8f0'; g.font = F(600, 24); g.fillText(place, pad + sw, y + 2 * s);
    y += 40 * s;
    if (review) {
      g.fillStyle = '#f8fafc'; g.font = F(600, 30);
      for (const t of lines(g, '“' + review + '”', W - pad * 2, 2)) { g.fillText(t, pad, y); y += 40 * s; }
    }
  }
  const yb = H + band - pad - 26 * s;
  g.fillStyle = '#f8fafc'; g.font = F(800, 30); g.fillText('KO-OP', pad, yb - 4 * s);
  const kw = g.measureText('KO-OP  ').width;
  g.fillStyle = '#94a3b8'; g.font = F(500, 20); g.fillText(l.sub, pad + kw, yb + 4 * s);
  g.textAlign = 'right'; g.fillStyle = '#7dd3fc'; g.fillText(URL0.replace('https://', ''), W - pad, yb + 4 * s);
  return c;
}

export function openShare({ shot, where = '', lat, lon, toast = () => {}, onClose, review = '' } = {}) {
  if (!shot) return;
  activeClose?.();
  css(); el?.remove();
  const D = document, saved = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } })();
  const shareUrl = buildShareUrl(URL0, { lat, lon, label: where });
  let stars = clampStars(saved.stars), blob = null, url = '', withText = !!review || saved.wt !== 0, busy = 0, closed = false;
  const name = 'KO-OP_' + new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '') + '.png';
  el = D.createElement('div'); el.id = 'koop-share'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '공유하기');
  el.innerHTML = `<div class="ks-box"><button class="ks-x" data-a="x" aria-label="닫기">✕</button><h3>사진 공유</h3><div class="ks-place"></div>
<img alt="공유할 사진 미리보기">
<textarea maxlength="120" placeholder="한 줄 후기를 남겨 보세요 (선택, 120자)"></textarea>
<div class="ks-row ks-stars" aria-label="별점">${[1, 2, 3, 4, 5].map(i => `<button data-s="${i}" aria-label="${i}" aria-pressed="false">★</button>`).join('')}
<label style="margin-left:auto"><input type="checkbox" data-a="wt"${withText ? ' checked' : ''}> 사진에 후기와 장소 넣기</label></div>
<div class="ks-target">공유할 곳</div><div class="ks-row ks-act">
<button class="pri" data-a="share">\u{1F4E4} 공유하기</button><button data-a="xcom">X에 올리기</button><button data-a="threads">Threads에 올리기</button>
<button data-a="save">\u{1F4BE} 사진 저장</button><button data-a="copy">\u{1F4CB} 문구 복사</button><button data-a="dev">\u{1F4AC} 만든 사람에게 후기 보내기</button></div>
<div class="ks-n">X와 Threads는 사진을 저장한 뒤 작성 창을 열어요. 저장된 사진을 첨부해 직접 올려 주세요. 후기는 이 기기에만 저장돼요.</div></div>`;
  D.body.appendChild(el);
  const img = el.querySelector('img'), ta = el.querySelector('textarea');
  el.querySelector('.ks-place').textContent = where;
  ta.setAttribute('aria-label','사진 후기');
  ta.value = review || saved.last || '';
  const paintStars = () => el.querySelectorAll('[data-s]').forEach(b => {
    const on = +b.dataset.s <= stars;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const text = () => {
    const r = ta.value.trim(), st = stars ? '★'.repeat(stars) + ' ' : '';
    const head = r ? st + r : (en() ? st + 'Walking around Korea rebuilt from open public data' : st + '공공데이터로 다시 만든 대한민국을 걸어 다니는 중');
    return head + (where ? '\n\u{1F4CD} ' + where : '') + '\n' + TAG;
  };
  const render = () => new Promise(res => {
    const c = compose(shot, { where, review: ta.value.trim(), stars, withText });
    c.toBlob(b => {
      if (closed) { c.width = c.height = 0; res(null); return; }
      blob = b; if (url) URL.revokeObjectURL(url); url = b ? URL.createObjectURL(b) : ''; img.src = url;
      c.width = c.height = 0; res(b);
    }, 'image/png');
  });
  let tm = 0; const later = () => { clearTimeout(tm); tm = setTimeout(render, 250); };
  const remember = () => { try { localStorage.setItem(LS, JSON.stringify({ stars, wt: withText ? 1 : 0, last: ta.value.trim(), n: (saved.n || 0) + 1 })); } catch {} };
  const download = () => { const a = D.createElement('a'); a.href = url; a.download = name; a.click(); };
  const copy = async () => { try { await navigator.clipboard.writeText(text() + '\n' + shareUrl); return 1; } catch { return 0; } };
  const close = () => {
    if (closed) return;
    closed = true;
    if (activeClose === close) activeClose = null;
    clearTimeout(tm); el?.remove(); el = null;
    const oldUrl = url; url = '';
    if (oldUrl) setTimeout(() => URL.revokeObjectURL(oldUrl), 4e3);
    D.removeEventListener('keydown', onKey, true); onClose?.();
  };
  activeClose = close;
  const onKey = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.target === ta) e.stopPropagation(); };
  D.addEventListener('keydown', onKey, true);
  ta.addEventListener('keydown', e => e.stopPropagation());
  ta.addEventListener('input', later);
  el.addEventListener('click', async e => {
    if (e.target === el) return close();
    const sb = e.target.closest('[data-s]'); if (sb) { stars = +sb.dataset.s === stars ? 0 : clampStars(sb.dataset.s); paintStars(); return later(); }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a || busy) return;
    if (a === 'x') return close();
    if (a === 'wt') { withText = e.target.checked; return later(); }
    busy = 1;
    try {
      await render(); remember();
      if (!blob) return toast('사진을 만들지 못했습니다');
      if (a === 'share') {
        const f = new File([blob], name, { type: 'image/png' });
        if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text: text() + '\n' + shareUrl }).catch(() => {}); return; }
        download(); toast(await copy() ? '사진을 저장하고 문구를 복사했습니다. 올릴 곳에 붙여 넣으세요' : '사진을 저장했습니다');
      } else if (a === 'xcom' || a === 'threads') {
        download(); await copy();
        const q = encodeURIComponent(text());
        open(a === 'xcom' ? `https://x.com/intent/post?text=${q}&url=${encodeURIComponent(shareUrl)}` : `https://www.threads.net/intent/post?text=${encodeURIComponent(text() + '\n' + shareUrl)}`, '_blank', 'noopener');
        toast('사진을 저장했습니다. 새 창의 글에 사진을 붙여 올리세요');
      } else if (a === 'save') { download(); toast('\u{1F4F8} ' + name + ' 저장'); }
      else if (a === 'copy') toast(await copy() ? '문구를 복사했습니다' : '복사하지 못했습니다');
      else if (a === 'dev') {
        const body = `${stars ? '★'.repeat(stars) + '\n' : ''}${ta.value.trim() || '(후기를 적어 주세요)'}\n\n${where ? 'Place: ' + where + '\n' : ''}UA: ${navigator.userAgent.slice(0, 120)}`;
        open(`${REPO}/issues/new?labels=feedback&title=${encodeURIComponent(en() ? 'Player review' : '플레이 후기')}&body=${encodeURIComponent(body)}`, '_blank', 'noopener');
      }
    } finally { busy = 0; }
  });
  paintStars(); render();
  return { close, text, url: shareUrl, compose: () => compose(shot, { where, review: ta.value.trim(), stars, withText }) };
}
