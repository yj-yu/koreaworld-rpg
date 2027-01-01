import { pigments, patterns } from '../ornament.js';

// A small paper stage at the top of the file. Paint the player's draft
// assignments only, so the illustration cannot disclose an unheard clue.
export function theatre(canvas, file, page, mode, t) {
  canvas.width = 720;
  canvas.height = 330;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const disc = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  function paper(points, fill) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, ['#38576c', '#101a34', '#321e4c'][mode]);
  sky.addColorStop(1, ['#b5dbce', '#a24537', '#cc7c79'][mode]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 360, 165);
  if (mode === 0) {
    ctx.strokeStyle = '#dcebee89';
    for (let i = 0; i < 58; i++) {
      const x = i * 83 % 380, y = i * 53 % 105;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 8, y + 16);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#9c493e' : '#e6ba8d';
      ctx.fillRect(i * 30, 0, 30, 14);
      disc(i * 30 + 15, 14, 15, 9, ctx.fillStyle);
    }
    for (const x of [70, 175, 276]) {
      paper([[x - 26, 61], [x + 26, 61], [x + 12, 70], [x - 13, 70]], '#e5c597');
      paper([[x - 15, 61], [x + 7, 42], [x + 6, 64]], '#ffebc7');
      paper([[x + 14, 61], [x - 2, 49], [x - 3, 66]], '#ba8061');
    }
  } else if (mode === 1) {
    for (let i = 0; i < 28; i++) disc((i * 93) % 360, (i * 17) % 58, 1, 1, '#f9d699');
    for (const x of [80, 180, 280]) {
      ctx.fillStyle = '#321f24';
      ctx.fillRect(x + 12, 20, 13, 58);
      disc(x, 85, 53, 50, '#543536');
      disc(x, 88, 38, 39, '#261d28');
      disc(x, 95, 34, 39, '#eb6140');
      paper([[x - 15, 93], [x - 13, 63], [x, 77], [x + 9, 57], [x + 22, 94]], '#ffc55e');
    }
  } else {
    disc(180, 52, 37, 37, '#ffe3ac');
    if (!page.closed) disc(166, 46, 36, 36, '#624066');
    for (const x of [0, 360]) {
      disc(x, 0, 126, 59, '#722943');
      disc(x, 0, 106, 49, '#b0484a');
      disc(x, 60, 36, 95, '#682343');
    }
    paper([[191, 49], [207, 34], [205, 45], [227, 39], [211, 53], [184, 57]], '#261d38');
  }
  ctx.fillStyle = '#172837';
  ctx.fillRect(0, 109, 360, 56);
  ctx.fillStyle = '#c49265';
  ctx.fillRect(0, 109, 360, 4);
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'center';
  const desc = [];
  file.story.names.forEach((name, i) => {
    const width = 360 / file.size;
    const x = width * (i + .5);
    const color = file.labels[1][page.marks[0][i]];
    const pattern = file.labels[2][page.marks[1][i]];
    const pigment = pigments.find(p => p.name === color);
    const design = patterns.find(p => p.name === pattern);
    const tint = pigment?.base ?? [107, 119, 128];
    const glaze = ctx.createLinearGradient(x - 27, 0, x + 27, 0);
    glaze.addColorStop(0, 'rgb(' + tint.map(v => Math.round(v * .54)).join(',') + ')');
    glaze.addColorStop(.65, 'rgb(' + tint.join(',') + ')');
    glaze.addColorStop(1, 'rgb(' + tint.map(v => Math.round(v * .7)).join(',') + ')');
    disc(x, 110, 25, 3, '#100f1c');
    ctx.beginPath();
    ctx.moveTo(x - 30, 79);
    ctx.quadraticCurveTo(x - 25, 107, x - 11, 109);
    ctx.lineTo(x + 11, 109);
    ctx.quadraticCurveTo(x + 25, 107, x + 30, 79);
    ctx.fillStyle = glaze;
    ctx.fill();
    disc(x, 79, 30, 6, '#f0d9ae');
    disc(x, 79, 28, 5, pigment ? 'rgb(' + pigment.ink.join(',') + ')' : '#384355');
    if (design) {
      [...design.bands[0]].forEach((symbol, j) => {
        if (symbol !== '0') disc(x - 17.5 + j * 5, 93, 2, Number(symbol) + 1, '#ffe7af');
      });
    }
    ctx.fillStyle = '#ffdfa9';
    ctx.fillText(t(...name), x, 132, width - 6);
    ctx.fillStyle = '#e2edf3';
    ctx.fillText(pattern ? t(...pattern) : '?', x, 151, width - 6);
    desc.push([t(...name), color ? t(...color) : '?', pattern ? t(...pattern) : '?'].join(' / '));
  });
  canvas.setAttribute('aria-label', desc.join(', '));
}
