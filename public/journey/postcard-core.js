// 엽서 (DOM 없음, 2D 캔버스 문맥만 받음, node 테스트 가능). 사진 명소나 정상 전망에서 지금 화면을 크림색 종이 틀에 넣고
// 아래 띠에 장소 이름, 도시, 날짜(KST), 오른쪽 위에 우표 자리와 날짜 소인(원 두 개와 글자, 로고나 상표 없음)을 그림
export const MAX_W = 1600;
const p2 = n => String(n).padStart(2, '0');
// KST 날짜 'YYYY.MM.DD' 와 파일 이름용 'YYYYMMDD-HHMM'
export function kstStamp(now = Date.now()) {
  const ts = Number.isFinite(now) ? now : Date.now();
  const d = new Date(ts + 9 * 36e5);
  const day = `${d.getUTCFullYear()}.${p2(d.getUTCMonth() + 1)}.${p2(d.getUTCDate())}`;
  return { day, file: `${day.replace(/\./g, '')}-${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}` };
}
// 화면 크기(sw, sh)에서 엽서 크기와 칸: 가로 MAX_W 를 넘지 않게 줄이고, 둘레 여백 m, 아래 띠 band
export function layout(sw, sh) {
  const w0 = Number.isFinite(sw) && sw > 0 ? sw : 1280;
  const h0 = Number.isFinite(sh) && sh > 0 ? sh : 720;
  const s = Math.min(1, MAX_W / w0), iw = Math.max(1, Math.round(w0 * s)), ih = Math.max(1, Math.round(h0 * s));
  const m = Math.round(iw * 0.035), band = Math.round(iw * 0.11);
  return { s, W: iw + m * 2, H: ih + m * 2 + band, m, band, img: { x: m, y: m, w: iw, h: ih } };
}
// 파일 이름에 쓸 수 없는 글자를 뺀 장소 이름
export const safeName = s => (s == null ? '' : String(s)).replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'postcard';

// g: 2D 문맥(엽서 크기 W x H 캔버스), src: 화면 캔버스(drawImage 가능), info: { place, city, kind('📸' 또는 '🏔️'), now, tr(번역) }
export function drawPostcard(g, src, sw, sh, info) {
  const L = layout(sw, sh), { W, H, m, band, img } = L, tr = info.tr || (s => s), st = kstStamp(info.now);
  // 종이
  g.fillStyle = '#f7f1e3'; g.fillRect(0, 0, W, H);
  // 사진과 얇은 흰 테두리, 옅은 그림자
  g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = Math.round(m * .5); g.fillStyle = '#ffffff';
  g.fillRect(img.x - 4, img.y - 4, img.w + 8, img.h + 8); g.restore();
  g.drawImage(src, 0, 0, sw, sh, img.x, img.y, img.w, img.h);
  // 아래 띠: 장소 이름(크게), 도시와 날짜(작게)
  const by = img.y + img.h + m * .5, fz = Math.round(band * .36), sz = Math.round(band * .2);
  g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = '#3b2f2a';
  g.font = `700 ${fz}px "Noto Serif KR", Georgia, serif`;
  // 글자 폭은 소인 왼쪽까지
  const maxW = Math.max(10, W - m * 3 - band * 1.9);
  g.fillText(`${info.kind || '📮'} ${tr(info.place)}`, m, by, maxW);
  g.font = `500 ${sz}px "Noto Sans KR", system-ui, sans-serif`; g.fillStyle = '#6b5a4e';
  g.fillText(info.city ? `${tr(info.city)}  |  ${st.day}` : st.day, m, by + fz * 1.25, maxW);
  // 오른쪽 아래: 우표 자리(점선 네모)와 날짜 소인(원 두 개, 안에 날짜)
  const ps = Math.round(band * .8), px = W - m - ps, py = by;
  g.save(); g.strokeStyle = '#b4533a'; g.lineWidth = Math.max(2, ps * .03); g.setLineDash?.([ps * .06, ps * .05]);
  g.strokeRect(px, py, ps, ps * .9); g.restore();
  const cx = px - ps * .55, cy = py + ps * .45, r = ps * .42;
  g.save(); g.strokeStyle = 'rgba(80,60,140,.75)'; g.lineWidth = Math.max(2, r * .07);
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(cx, cy, r * .72, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(80,60,140,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${Math.round(r * .3)}px ui-monospace, monospace`; g.fillText(st.day, cx, cy);
  g.restore();
  return L;
}
