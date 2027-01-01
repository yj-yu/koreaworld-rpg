// Drawings of the palace visit: fourteen stamps, the page of the booklet, the ticket, the board of a stamp desk.
// All motifs are drawn here from simple lines, no artwork of the real stamps was looked at or copied.
const { sin, cos, PI, min } = Math, SERIF = '"Nanum Myeongjo","Apple SD Gothic Neo","Noto Serif KR",serif', SANS = 'system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
export const INK = ['#a5342a', '#1f5a52', '#2c4583'];          // one ink a page
const PAGE_OF = { gyeongbokgung: 0, changdeokgung: 0, changgyeonggung: 0, deoksugung: 0, jongmyo: 0, bukchon: 1, insadong: 1, ikseon: 1, unhyeongung: 1, jogyesa: 1, tongin: 2, gwangjang: 2, namsangol: 2, naksan: 2 };

// strokes in a square of -36..36, y down
const L = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.stroke(); };
const O = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); fill ? c.fill() : c.stroke(); };
const R = (c, x, y, w, h, fill = 1) => fill ? c.fillRect(x, y, w, h) : c.strokeRect(x, y, w, h);
/** a tiled roof seen from the front: eaves turned up at both ends, a heavy ridge */
function roof(c, x, y, w, h, k = .62) { c.beginPath(); c.moveTo(x - w / 2, y - h * .16); c.quadraticCurveTo(x - w * k / 2 - 2, y - h * .3, x - w * k / 2, y - h); c.lineTo(x + w * k / 2, y - h); c.quadraticCurveTo(x + w * k / 2 + 2, y - h * .3, x + w / 2, y - h * .16); c.quadraticCurveTo(x + w * .3, y, x, y); c.quadraticCurveTo(x - w * .3, y, x - w / 2, y - h * .16); c.fill(); R(c, x - w * k / 2 - 2, y - h - 2.4, w * k + 4, 2.4); }
const hole = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };

const MOTIF = {
  gyeongbokgung(c) {          // the main gate: two roofs over three arches
    roof(c, 0, -16, 52, 12); R(c, -19, -16, 38, 5); hole(c, () => { for (let i = -3; i < 4; i++) R(c, i * 5.2 - 1.4, -15, 2.8, 3.6); }); roof(c, 0, 1, 64, 12, .7);
    R(c, -31, 3, 62, 25); hole(c, () => { for (const [x, r] of [[0, 6], [-18, 4.6], [18, 4.6]]) { O(c, x, 15, r, 1); R(c, x - r, 15, 2 * r, 14); } R(c, -31, 7.4, 62, 1); }); R(c, -34, 28, 68, 2.4);
  },
  changdeokgung(c) {          // a pavilion with its feet in the pond
    c.beginPath(); c.moveTo(-28, -8); c.quadraticCurveTo(-8, -12, 0, -30); c.quadraticCurveTo(8, -12, 28, -8); c.quadraticCurveTo(14, -4, 0, -4); c.quadraticCurveTo(-14, -4, -28, -8); c.fill(); O(c, 0, -31, 2.4, 1);
    for (const x of [-18, -7, 7, 18]) R(c, x - 1.2, -5, 2.4, 16); R(c, -23, 5, 46, 2.2); R(c, -21, -1, 42, 1); for (const x of [-14, 14]) R(c, x - 2, 10, 4, 9); c.lineWidth = 1.8;
    for (const [y, w] of [[19, 32], [24, 24], [29, 14]]) { c.beginPath(); for (let x = -w; x <= w; x += 2) c[x > -w ? 'lineTo' : 'moveTo'](x, y + sin(x * .5) * 1.1); c.stroke(); } O(c, 27, 14, 3, 1); O(c, -28, 26, 2.4, 1);
  },
  changgyeonggung(c) {          // the glass house of 1909
    c.lineWidth = 2; L(c, -32, 26, -32, 4, -14, -8, -14, -18, 0, -29, 14, -18, 14, -8, 32, 4, 32, 26, -32, 26); c.lineWidth = 1.2; for (let i = -7; i < 8; i++) L(c, i * 4.4, 26, i * 4.4, Math.abs(i) < 4 ? -14 : 6); L(c, -32, 4, 32, 4); L(c, -32, 15, 32, 15); L(c, -14, -8, 14, -8); L(c, -14, -18, 14, -18);
    R(c, -6, 6, 12, 20); hole(c, () => { R(c, -4.6, 8, 4, 18); R(c, .6, 8, 4, 18); }); R(c, -35, 26, 70, 3); L(c, 0, -29, 0, -35);
  },
  deoksugung(c) {          // the stone hall: pediment, columns, steps
    c.beginPath(); c.moveTo(-17, -15); c.lineTo(0, -27); c.lineTo(17, -15); c.fill(); hole(c, () => O(c, 0, -19, 2.6, 1)); R(c, -33, -14, 66, 4); for (let i = 0; i < 9; i++) R(c, -31 + i * 7.35, -9, 3.2, 26); R(c, -33, 17, 66, 3); for (let i = 0; i < 3; i++) R(c, -14 - i * 4, 21 + i * 3.4, 28 + i * 8, 2.3);
  },
  jongmyo(c) {          // the long hall, one roof over many equal bays
    c.beginPath(); c.moveTo(-37, -4); c.quadraticCurveTo(-32, -8, -30, -16); c.lineTo(30, -16); c.quadraticCurveTo(32, -8, 37, -4); c.fill(); R(c, -32, -19, 64, 3); for (let i = 0; i < 15; i++) R(c, -33 + i * 4.62, -3, 1.9, 15); R(c, -37, 13, 74, 2.6); R(c, -37, 18, 74, 2.6); c.lineWidth = 1; for (let i = -4; i < 5; i++) L(c, i * 2, 22, i * 3.6, 31); O(c, 0, -28, 3, 1);
  },
  bukchon(c) {          // roofs stepping up the hill
    for (const [x, y, w] of [[15, -19, 34], [-13, -8, 38], [14, 4, 40]]) { hole(c, () => R(c, x - w / 2, y - 12, w, 14)); roof(c, x, y, w, 9.5, .72); } roof(c, -11, 19, 48, 12, .74); R(c, -31, 19, 40, 11); hole(c, () => { R(c, -25, 22, 7, 5); R(c, -11, 21, 8, 9); }); L(c, 14, 30, 22, 20, 21, 12, 29, 6); L(c, 26, 30, 32, 20, 29, 13, 34, 8);
  },
  insadong(c) {          // a brush and the stroke it has just made
    c.save(); c.rotate(.6); R(c, -2.6, -38, 5.2, 36); R(c, -4, -4, 8, 5); c.beginPath(); c.moveTo(-5, 1); c.quadraticCurveTo(-7, 11, 0, 22); c.quadraticCurveTo(7, 11, 5, 1); c.fill(); c.restore();
    c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = i / 25; c.lineWidth = 1.5 + 6 * sin(PI * a) ** .7; L(c, -31 + 38 * a, 14 + 13 * sin(a * 2.6), -30.5 + 38 * (a + .03), 14 + 13 * sin((a + .03) * 2.6)); } R(c, 20, 22, 9, 9); hole(c, () => R(c, 22, 24, 5, 1.6)); hole(c, () => R(c, 22, 27.4, 5, 1.6));
  },
  ikseon(c) {          // two eaves almost touching over a lane, a lamp between
    c.beginPath(); c.moveTo(-36, -24); c.lineTo(-10, -13); c.lineTo(-5, -16); c.lineTo(-6, -8); c.lineTo(-36, -12); c.fill(); c.beginPath(); c.moveTo(36, -30); c.lineTo(10, -17); c.lineTo(5, -20); c.lineTo(6, -11); c.lineTo(36, -17); c.fill(); R(c, -30, -11, 14, 36); R(c, 16, -14, 14, 39);
    hole(c, () => { for (const x of [-27, 19]) for (let i = 0; i < 4; i++) R(c, x, -5 + i * 6, 8, 4.4); }); c.lineWidth = 1.4; L(c, 0, -14, 0, -4); c.beginPath(); c.ellipse(0, 2, 5, 6.6, 0, 0, 2 * PI); c.fill(); for (let i = 0; i < 4; i++) c.beginPath(), c.ellipse((i % 2 ? 4 : -4), 12 + i * 5.6, 4 + i, 1.8, 0, 0, 2 * PI), c.stroke();
  },
  unhyeongung(c) {          // an ink orchid
    c.lineCap = 'round'; for (const [x, y, u, v, w] of [[-34, -14, -10, -26, 2.6], [-24, -30, -8, -14, 2.2], [30, -20, 12, -34, 2.8], [35, 2, 20, -16, 2.2], [-30, 8, -16, -6, 1.8], [8, -34, 2, -12, 1.8]]) { c.beginPath(); c.moveTo(0, 25); c.quadraticCurveTo(u, v, x, y); c.lineWidth = w; c.stroke(); }
    for (const [x, y] of [[14, -8], [-13, -16]]) { for (let i = 0; i < 5; i++) { c.save(); c.translate(x, y); c.rotate(-1.9 + i * .82); c.beginPath(); c.ellipse(6, 0, 6, 1.9, 0, 0, 2 * PI); c.fill(); c.restore(); } O(c, x, y + 1.5, 1.8, 1); } c.beginPath(); c.moveTo(-20, 29); c.quadraticCurveTo(-4, 21, 5, 27); c.quadraticCurveTo(14, 22, 22, 30); c.closePath(); c.fill();
  },
  jogyesa(c) {          // a lotus lantern
    c.lineWidth = 1.6; L(c, 0, -36, 0, -23); const petal = (x, y, a, w, h) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-w, -h * .55, 0, -h); c.quadraticCurveTo(w, -h * .55, 0, 0); c.fill(); hole(c, () => { c.lineWidth = 1.3; c.stroke(); }); c.restore(); };
    for (const a of [-1.25, 1.25, -.95, .95]) petal(0, 14, a, 11, 32); for (const a of [-.6, .6, -.3, .3]) petal(0, 15, a, 11, 35); petal(0, 16, 0, 12, 36); R(c, -11, 15, 22, 3); for (let i = -2; i < 3; i++) L(c, i * 4, 18, i * 4.4, 31 - Math.abs(i) * 2); O(c, 0, -23, 2, 1);
  },
  tongin(c) {          // brass coins with a square hole, and a lunch box
    for (const [x, y, r] of [[-14, -14, 15], [14, -10, 13]]) { hole(c, () => O(c, x, y, r + 1.6, 1)); O(c, x, y, r, 1); hole(c, () => { c.lineWidth = 1.4; O(c, x, y, r - 2.6); R(c, x - 4, y - 4, 8, 8); for (const [a, b] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) R(c, x + a * 7.6 - 1.3, y + b * 7.6 - 1.3, 2.6, 2.6); }); }
    c.lineWidth = 2.2; R(c, -28, 8, 56, 21, 0); c.lineWidth = 1.5; L(c, 0, 8, 0, 29); L(c, 0, 18, 28, 18); for (let i = 0; i < 3; i++) O(c, -21 + i * 7, 18, 2.8, 1); for (let i = 0; i < 4; i++) L(c, 5 + i * 5.6, 12, 8 + i * 5.6, 15); O(c, 9, 23.5, 2.6, 1); O(c, 18, 23.5, 2.6, 1);
  },
  gwangjang(c) {          // a millstone pancake on the griddle, steam
    c.beginPath(); c.ellipse(0, 14, 34, 11, 0, 0, 2 * PI); c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.ellipse(0, 11, 25, 8, 0, 0, 2 * PI); c.fill(); hole(c, () => { for (const [x, y, a] of [[-14, 9, .4], [-5, 13, -.3], [4, 8, .2], [13, 12, -.5], [17, 8, .3], [-3, 6, .1]]) { c.save(); c.translate(x, y); c.rotate(a); R(c, -3.4, -.8, 6.8, 1.6); c.restore(); } });
    c.lineWidth = 2.6; c.lineCap = 'round'; for (const x of [-13, 0, 13]) { c.beginPath(); c.moveTo(x, -4); c.bezierCurveTo(x - 9, -13, x + 9, -20, x, -31); c.stroke(); } L(c, -30, 22, -26, 31); L(c, 30, 22, 26, 31);
  },
  namsangol(c) {          // the hill with its tower over a pavilion
    c.lineWidth = 2; c.beginPath(); c.moveTo(-36, 2); c.quadraticCurveTo(-18, -8, -6, -14); c.quadraticCurveTo(4, -20, 14, -12); c.quadraticCurveTo(24, -4, 36, 0); c.stroke(); R(c, 3.2, -36, 1.6, 12); R(c, .6, -28, 6.8, 4); R(c, 2.6, -24, 2.8, 8);
    roof(c, -5, 9, 46, 13, .58); for (const x of [-21, -10, 0, 11]) R(c, x - 1.2, 8, 2.4, 17); R(c, -25, 20, 40, 2); R(c, -29, 26, 48, 3); O(c, 26, 18, 6, 1); R(c, 25, 20, 2, 9);
  },
  naksan(c) {          // the city wall climbing under the moon
    O(c, 19, -23, 8, 1); hole(c, () => O(c, 23, -25, 7, 1)); for (let i = 0; i < 8; i++) { const x = -36 + i * 9, y = 14 - i * 3.6; R(c, x, y, 8.2, 34 - y); R(c, x + .4, y - 6, 7.4, 5); } hole(c, () => { for (let i = 0; i < 8; i++) { const y = 14 - i * 3.6; R(c, -33 + i * 9, y - 4.6, 1.8, 2.4); for (let k = 0; k < 7; k++) { if (y + 4 + k * 5 > 31) break; R(c, -36 + i * 9, y + 4 + k * 5, 8.2, .9); R(c, -33 + i * 9 + (k % 2) * 3, y + k * 5, .9, 4.6); } } R(c, -37, 30, 75, 6); }); R(c, -34, 31.4, 68, 1.6);
  },
};

/** One print, 100 across, its middle at 0, 0. S: [date, tilt, ink] */
export function drawStamp(ctx, id, [date, tilt = 0, ink = 1] = [], { size = 3 } = {}) {
  const page = PAGE_OF[id], N = 100 * size, el = document.createElement('canvas'); el.width = el.height = N; const c = el.getContext('2d'); c.translate(N / 2, N / 2); c.scale(size, size); c.fillStyle = c.strokeStyle = INK[page]; c.lineJoin = 'round';
  const ring = r => { c.beginPath(); if (page === 0) c.arc(0, 0, r, 0, 2 * PI); else { const n = page === 1 ? 8 : 4, q = page === 1 ? r * 1.05 : r * 1.27; for (let i = 0; i < n; i++) { const a = PI / n + i * 2 * PI / n; c[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } c.closePath(); } c.stroke(); };
  c.lineWidth = 2.6; ring(47); c.lineWidth = 1; ring(43); c.save(); const k = page === 2 ? .98 : .88; c.scale(k, k); c.lineWidth = 2; MOTIF[id](c); c.restore();
  // where the ink did not take: the same specks for the same print
  let q = 7 + (Math.abs(tilt) * 1000 | 0) * 31 + id.length * 97; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; hole(c, () => { for (let i = 0; i < 70 * (1.35 - ink); i++) { O(c, rnd() * 96 - 48, rnd() * 96 - 48, .4 + rnd() * 1.1, 1); } });
  ctx.save(); ctx.rotate(tilt); ctx.globalAlpha *= min(1, .35 + ink * .6); ctx.drawImage(el, -50, -50, 100, 100); ctx.restore();
}

function paper(c, w, h, tone = '#f3ebd9') { c.fillStyle = tone; c.fillRect(0, 0, w, h); let q = 11; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; c.strokeStyle = '#b79f7a2c'; c.lineWidth = .7; for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * 7, y + sin(a) * 7); c.stroke(); } }
/** A page of the booklet, 330 x 262. words: { title, names, done, of } in the language of the player */
export function drawPage(c, page, S, full, words) {
  const n = PAGE_OF[page.of[0]], ink = INK[n]; paper(c, 330, 262); const g = c.createLinearGradient(0, 0, 26, 0); g.addColorStop(0, '#6b533455'); g.addColorStop(1, '#6b533400'); c.fillStyle = g; c.fillRect(0, 0, 26, 262);
  c.fillStyle = '#3b2c1e'; c.textAlign = 'left'; c.font = `700 15px ${SERIF}`; c.fillText(words.title, 18, 24, 210); c.textAlign = 'right'; c.font = `600 11px ${SANS}`; c.fillStyle = '#7b6448'; c.fillText(`${words.of}  ${page.of.filter(q => S[q]).length} / ${page.of.length}`, 314, 23, 100); c.fillStyle = ink; c.fillRect(18, 31, 296, 1.4);
  const cols = page.of.length === 4 ? [[62, 86], [152, 86], [62, 189], [152, 189]] : [[62, 86], [165, 86], [268, 86], [62, 189], [165, 189]];
  page.of.forEach((id, i) => {
    const [x, y] = cols[i]; c.textAlign = 'center'; if (S[id]) { c.save(); c.translate(x, y); c.scale(.8, .8); drawStamp(c, id, S[id]); c.restore(); } else { c.save(); c.setLineDash([4, 4]); c.strokeStyle = '#a8906c'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 34, 0, 2 * PI); c.stroke(); c.restore(); }
    c.fillStyle = S[id] ? '#3b2c1e' : '#8a7456'; c.font = `600 10.5px ${SANS}`; c.fillText(words.names[i], x, y + 52, 100); if (S[id]) { c.font = `9px ${SANS}`; c.fillStyle = '#8a7456'; c.fillText(S[id][0].replaceAll('-', '.'), x, y + 62); }
  });
  if (full) { c.save(); c.translate(268, 192); c.rotate(-.14); c.strokeStyle = c.fillStyle = '#b3261e'; c.lineWidth = 3; c.strokeRect(-30, -30, 60, 60); c.lineWidth = 1; c.strokeRect(-26, -26, 52, 52); c.textAlign = 'center'; c.font = `800 ${/[가-힣]/.test(words.done) ? 21 : 13}px ${SERIF}`; c.fillText(words.done, 0, 6, 48); c.restore(); }
}
/** A ticket, 300 x 128, the stub from 222 on */
export function drawTicket(c, id, w) {
  paper(c, 300, 128, '#f7f1e2'); const ink = INK[PAGE_OF[id]]; c.fillStyle = ink; c.fillRect(0, 0, 300, 9); c.fillRect(0, 119, 300, 9); c.save(); c.translate(52, 64); c.scale(.8, .8); drawStamp(c, id, [w.day, 0, 1]); c.restore();
  c.textAlign = 'left'; c.fillStyle = '#7b6448'; c.font = `600 11px ${SANS}`; c.fillText(w.kind, 102, 34, 112); c.fillStyle = '#2f2318'; c.font = `800 21px ${SERIF}`; c.fillText(w.name, 101, 60, 114); c.font = `700 14px ${SANS}`; c.fillStyle = ink; c.fillText(w.won, 102, 82, 112); c.fillStyle = '#7b6448'; c.font = `11px ${SANS}`; c.fillText(w.day.replaceAll('-', '.'), 102, 102);
  c.save(); c.setLineDash([3, 4]); c.strokeStyle = '#9b8562'; c.beginPath(); c.moveTo(222, 10); c.lineTo(222, 118); c.stroke(); c.restore(); c.save(); c.translate(262, 64); c.rotate(-PI / 2); c.textAlign = 'center'; c.fillStyle = '#2f2318'; c.font = `700 13px ${SERIF}`; c.fillText(w.name, 0, -6, 96); c.font = `11px ${SANS}`; c.fillStyle = '#7b6448'; c.fillText(w.kind, 0, 13, 96); c.restore();
}
/** The board of a desk in the left 352 of a 512 square. Signs in the street stay Korean */
export function drawSign(c, id, name) {
  const ink = INK[PAGE_OF[id]]; paper(c, 352, 512, '#efe4cc'); c.strokeStyle = ink; c.lineWidth = 7; c.strokeRect(12, 12, 328, 488); c.lineWidth = 2; c.strokeRect(22, 22, 308, 468); c.save(); c.translate(176, 190); c.scale(2.75, 2.75); drawStamp(c, id, ['', 0, 1]); c.restore();
  c.textAlign = 'center'; c.fillStyle = '#2d2117'; c.font = `800 50px ${SERIF}`; c.fillText(name, 176, 392, 290); c.fillStyle = ink; c.fillRect(56, 412, 240, 3); c.font = `700 32px ${SANS}`; c.fillText('기념 도장', 176, 453, 280); c.font = `600 18px ${SANS}`; c.fillStyle = '#6b573f'; c.fillText('STAMP', 176, 478);
}
