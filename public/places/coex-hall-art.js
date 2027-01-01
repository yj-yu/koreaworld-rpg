// Pictures of the winter makers fair in the COEX hall: one sheet of 1024 by 512. The fair, its makers and all lettering are invented.
import { build, words, FONT } from './seongsu-popups-art.js';
const { PI, cos, sin } = Math;
export const INK = '#1f2a33', RED = '#c2452f', CREAM = '#f3ead9', PINE = '#2f5a4a', GOLD = '#d9a441', SKY = '#4f7f9b';
export const PRIZE = ['스티커', '양말', '장갑', '컵', '꽝', '목도리', '배지', '한 번 더'];
const sign = (t, back, ink = CREAM) => (g, w, h) => { g.fillStyle = back; g.fillRect(0, 0, w, h); words(g, t, w / 2, h * .54, h * .56, ink, { w: 900, max: w * .9 }); };
const flake = (g, x, y, r, c, l = 3) => { g.strokeStyle = c; g.lineWidth = l; for (let i = 0; i < 6; i++) { const a = i * PI / 3, u = cos(a), v = sin(a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * r, y + v * r); for (const s of [-1, 1]) { g.moveTo(x + u * r * .6, y + v * r * .6); g.lineTo(x + u * r * .6 + cos(a + s) * r * .3, y + v * r * .6 + sin(a + s) * r * .3); } g.stroke(); } };
export const fairSheet = THREE => build(THREE, 1024, 512, [
  ['hero', 0, 0, 640, 200, (g, w, h) => { g.fillStyle = PINE; g.fillRect(0, 0, w, h); for (const [x, y, r] of [[560, 60, 46], [500, 150, 26], [604, 150, 18], [40, 170, 20]]) flake(g, x, y, r, 'rgba(243,234,217,.55)'); words(g, '겨울 만들기 박람회', w * .05, h * .38, h * .27, CREAM, { w: 900, align: 'left' }); words(g, '만들고, 맛보고, 굴려 보세요', w * .05, h * .72, h * .12, '#d8cda9', { w: 600, align: 'left' }); }],
  ['desk', 640, 0, 256, 64, sign('등록대', INK)], ['stamp', 640, 64, 256, 64, sign('도장 공방', RED)], ['coffee', 640, 128, 256, 64, sign('겨울 원두', '#5b3a28')],
  ['robot', 640, 192, 256, 64, sign('로봇 화가', SKY)], ['chair', 640, 256, 256, 64, sign('앉는 연구소', GOLD, INK)], ['car', 640, 320, 256, 64, sign('태엽 경주', PINE)], ['cafe', 640, 384, 256, 64, sign('호떡과 어묵', '#8a4a22')], ['draw', 640, 448, 256, 64, sign('추첨', RED)],
  ['wheel', 0, 204, 300, 300, (g, w) => {
    const r = w / 2; g.fillStyle = CREAM; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.fillStyle = [RED, CREAM, PINE, GOLD][i % 4]; g.beginPath(); g.moveTo(r, r); g.arc(r, r, r, a - PI / 8 - PI / 2, a + PI / 8 - PI / 2); g.fill(); g.save(); g.translate(r, r); g.rotate(a); g.font = `800 27px ${FONT}`; g.textAlign = 'center'; g.fillStyle = i % 4 === 1 || i % 4 === 3 ? INK : CREAM; g.fillText(PRIZE[i], 0, -r * .70, r * .62); g.restore(); }
  }],
  ['card', 304, 204, 128, 176, (g, w, h) => { g.fillStyle = CREAM; g.fillRect(0, 0, w, h); words(g, '도장 카드', w / 2, 24, 19, INK, { w: 900 }); g.strokeStyle = RED; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(34 + i % 2 * 60, 62 + (i >> 1) * 44, 17, 0, 7); g.stroke(); } }],
  ['paper', 436, 204, 200, 140, (g, w, h) => { g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, w, h); flake(g, 60, 70, 34, SKY); g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.arc(140, 84, 26, 0, 7); g.arc(140, 44, 17, 0, 7); g.stroke(); }],
  ['lane', 304, 384, 332, 52, (g, w, h) => { g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, w, h); for (let i = 1; i < 12; i++) { g.fillStyle = 'rgba(31,42,51,.35)'; g.fillRect(w * i / 12, 0, 2, h); } g.fillStyle = RED; g.fillRect(w * .70, 0, w * .10, h); words(g, '★', w * .75, h * .54, 34, CREAM); }],
  ['map', 304, 440, 332, 68, (g, w, h) => { g.fillStyle = '#e6e2d8'; g.fillRect(0, 0, w, h); words(g, '도장 셋이면 추첨 한 번', w / 2, h * .53, h * .40, INK, { w: 900, max: w * .92 }); }],
  ['white', 900, 0, 32, 32, '#ffffff'],
]);
