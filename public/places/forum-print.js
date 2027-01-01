import { sheet } from './shapes.js';

// One atlas per visit. A row holds a sign, a printed column wrap or the
// panoramic backdrop of a stand. No downloaded photographs or fonts.
export function graphics(T, place, day) {
  const { color, code } = place;
  const labels = new Map();
  function label(text, paper = color, ink = '#ffffff', printing = false) {
    const key = [text, paper, ink, printing].join('|');
    if (!labels.has(key)) labels.set(key, { text, paper, ink, printing, index: labels.size });
    const i = labels.get(key).index;
    const x = i % 4,
      y = Math.floor(i / 4);
    if (i >= 64) throw Error('Sign atlas full');
    return [(x + 0.008) / 4, 1 - (y + 0.97) / 16, (x + 0.992) / 4, 1 - (y + 0.03) / 16];
  }
  function print() {
    return sheet(T, 2048, 2048, (g) => {
      for (const { text, paper, ink, printing, index: i } of labels.values()) {
        g.save();
        g.translate((i % 4) * 512, Math.floor(i / 4) * 128);
        g.fillStyle = paper;
        g.fillRect(0, 0, 512, 128);
        g.beginPath();
        g.rect(0, 0, 512, 128);
        g.clip();
        if (printing) {
          g.globalAlpha = 0.52;
          g.fillStyle = '#f7bd59';
          g.beginPath();
          g.arc(404, 60, 48, 0, Math.PI * 2);
          g.fill();
          for (let j = 0; j < 9; j++) {
            g.lineWidth = 3;
            g.strokeStyle = j % 3 ? '#79e5de' : '#fff';
            g.beginPath();
            g.moveTo(125, 146);
            if (code === 'UECO') g.lineTo(320 + j * 11, 36 + j * 6);
            if (code === 'DCC') g.ellipse(416, 80, 118, 28 + j * 4, -0.5 + j * 0.08, 0, Math.PI * 2);
            if (code === 'BEXCO') g.bezierCurveTo(315, 140 - j * 12, 365, -16 + j * 11, 550, 43 + j * 8);
            g.stroke();
          }
          g.globalAlpha = 1;
          g.fillStyle = ink;
          g.font = '700 19px sans-serif';
          g.fillText(code + '     /     EXHIBITION', 24, 36);
        }
        g.fillStyle = ink;
        g.textAlign = printing ? 'left' : 'center';
        g.textBaseline = 'middle';
        g.font = 'bold ' + (printing ? 44 : 68) + 'px sans-serif';
        g.fillText(text, printing ? 22 : 256, printing ? 82 : 64, printing ? 380 : 470);
        g.restore();
      }
    });
  }
  // A view through the lobby glazing with reflected fins and two skylines.
  function windows() {
    return sheet(T, 1024, 512, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, 512);
      for (const [u, c] of day
        ? [
            [0, '#729cbc'],
            [0.72, '#ebf7fa'],
            [1, '#bbced1'],
          ]
        : [
            [0, '#0e1c39'],
            [0.65, '#525883'],
            [1, '#d69a7a'],
          ])
        sky.addColorStop(u, c);
      g.fillStyle = sky;
      g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 34; i++) {
        const y = 272 + 69 * Math.sin(i * 5.1) + 38 * Math.cos(i * 1.32);
        g.fillStyle = day ? (i % 2 ? '#a5bec9' : '#bfd2db') : i % 2 ? '#263753' : '#384860';
        g.fillRect(i * 31, y, 34, 512 - y);
        g.fillStyle = day ? '#e0eaed99' : '#ffdaa8';
        for (let j = y + 6; j < 433; j += 11)
          for (let k = 3; k < 30; k += 8) if (Math.sin(j * i + k) > 0.08) g.fillRect(i * 31 + k, j, 5, 4);
      }
      for (let i = 0; i < 58; i++) {
        g.fillStyle = day ? (i % 3 ? '#5f8984' : '#86a590') : '#192e3b';
        g.beginPath();
        g.arc(i * 18, 425 + 9 * Math.sin(i), 20 + 10 * Math.sin(3 * i), 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = day ? '#d1d6d6' : '#435363';
      g.fillRect(0, 432, 1024, 80);
      g.fillStyle = '#d7f1ff38';
      for (let i = -1; i < 7; i++) {
        g.beginPath();
        g.moveTo(i * 179, 0);
        g.lineTo(i * 179 + 40, 0);
        g.lineTo(i * 179 + 225, 512);
        g.lineTo(i * 179 + 185, 512);
        g.fill();
      }
    });
  }
  return { label, print, windows };
}

// Reflect the pools of light, the sill and the foot of each exhibit into
// the polished floor texture. The coordinates are those used by collision.
export function paving(T, zone, day) {
  const { x, w, front, back, solids, lobby, stage } = zone;
  const d = front - back;
  const tex = sheet(T, 1024, lobby ? 256 : 1024, (g, W, H) => {
    const proj = (v) => W * ((v - x) / w + 0.5),
      z = (v) => (H * (v - back)) / d;
    g.fillStyle = lobby ? (day ? '#d2d1ca' : '#a6a39e') : stage ? '#4a4049' : '#b6bec0';
    g.fillRect(0, 0, W, H);
    const step = lobby ? 1.5 : stage ? 2 : 3;
    for (let a = 0; a < w; a += step)
      for (let b = 0; b < d; b += step) {
        g.fillStyle = 'rgba(31,35,42,' + (0.03 + 0.032 * Math.cos(a * 3 + b)) + ')';
        g.fillRect((a * W) / w + 1, (b * H) / d + 1, (step * W) / w - 1, (step * H) / d - 1);
      }
    function wash(a, b, r, h, ink) {
      g.save();
      g.translate(proj(a), z(b));
      g.scale((W * r) / w, (H * h) / d);
      const ramp = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      ramp.addColorStop(0, ink);
      ramp.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ramp;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    for (let a = x - w / 2 + 2; a < x + w / 2; a += 4)
      for (let b = front - 1.5; b > back; b -= 6) wash(a, b, 2.4, lobby ? 6 : 3, stage ? '#f2be6422' : '#fffbeaa1');
    for (const [a, b, r, h, , kind] of solids) {
      g.shadowBlur = 10;
      g.shadowColor = '#18202d9e';
      g.fillStyle = '#18202d75';
      if (kind === 'round') {
        g.beginPath();
        g.ellipse(proj(a), z(b), (r * W) / w, (h * H) / d, 0, 0, Math.PI * 2);
        g.fill();
      } else g.fillRect(proj(a - r), z(b - h), (W * 2 * r) / w, (H * 2 * h) / d);
    }
    g.shadowBlur = 0;
    for (const top of [0, H]) {
      const v = top ? H - (2 * H) / d : (2 * H) / d,
        shadow = g.createLinearGradient(0, top, 0, v);
      shadow.addColorStop(0, '#13213877');
      shadow.addColorStop(1, '#13213800');
      g.fillStyle = shadow;
      g.fillRect(0, top, W, v - top);
    }
  });
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: lobby ? 0.32 : 0.71 });
  const floor = new T.Mesh(new T.PlaneGeometry(w, d), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(x, 0, (front + back) / 2);
  floor.name = 'paving';
  return floor;
}
