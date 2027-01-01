// A local illustrated panorama. All coordinates are drawing units.
function blend(a, b, f) {
  const values = [16, 8, 0].map(i => Math.round(((a >> i) & 255) * (1 - f) + ((b >> i) & 255) * f));
  return 'rgb(' + values.join(',') + ')';
}
const clamp = n => Math.min(1, Math.max(0, n));

function brush(canvas) {
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.setTransform(2, 0, 0, 2, 0, 0);
  function disk(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function path(points, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,167,98,0)');
    disk(x, y, r, g);
  }
  return { c, disk, box, path, glow };
}

function skyline(p, amount) {
  const { c, box, disk, glow, path } = p;
  const sky = c.createLinearGradient(0, 0, 0, 175);
  sky.addColorStop(0, blend(0x071533, 0x727fbe, amount));
  sky.addColorStop(.62, blend(0x243665, 0xf6a798, amount));
  sky.addColorStop(1, blend(0x936173, 0xffe29b, amount));
  box(0, 0, 600, 270, sky);
  c.globalAlpha = 1 - amount;
  for (let i = 0; i < 102; i++) disk(i * 173 % 600, (i * i * 17 + 11) % 126, i % 5 ? .55 : 1.15, '#fff1e6');
  c.globalAlpha = 1;
  const y = 194 - amount * 89;
  if (amount > .2) {
    glow(405, y, 128, '#ffc660c9');
    disk(405, y, 25, '#fff9bb');
    disk(405, y, 22, '#fffce1');
  }
  for (let i = 0; i < 3; i++) {
    const ridge = [[0, 270]];
    for (let x = 0; x <= 600; x += 4) {
      const z = Math.sin(x / 40 + i * 2) * 8 + Math.cos(x / 89 + i) * 9 + Math.sin(x / 8) * 2;
      ridge.push([x, 161 + i * 10 + z]);
    }
    ridge.push([600, 270]);
    path(ridge, blend([0x37355a, 0x232c49, 0x192b42][i], [0xbf8084, 0x935f76, 0x675473][i], amount));
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 60; i++) {
    const x = i * 11 - j * 8, top = 164 + j * 25 + (i * 33 + j * 41) % 37;
    const shade = blend(j ? 0x0d1a31 : 0x193049, j ? 0x333656 : 0x544f70, amount);
    box(x, top, 10 + i % 6, 108, shade);
    if (i % 3) box(x + 2, top - 3, 4, 3, shade);
    for (let k = 0; k < 8; k++) {
      if ((i * k + k * 9 + 2) % 5 > 1 + amount * 3) box(x + 2, top + k * 6 + 3, 5, 2, '#ffcb8b');
    }
  }
}

export function landscape(canvas, amount, friend, stage) {
  const p = brush(canvas);
  if (!p) return;
  skyline(p, clamp(amount));
  const { box, disk, path, glow } = p;
  const near = '#112236';
  path([[0, 201], [145, 226], [390, 232], [600, 197], [600, 270], [0, 270]], near);
  for (const x of [9, 40, 66, 106, 510, 548, 582]) {
    const top = (x * 43) % 88 + 93;
    box(x - 3, top + 20, 6, 163, near);
    for (let i = 0; i < 5; i++) {
      const r = 13 + i * 5;
      path([[x, top + i * 14], [x - r, top + i * 14 + 42], [x + r, top + i * 14 + 42]], near);
    }
  }
  for (let x = 95; x < 518; x += 55) box(x, 198, 4, 40, near);
  box(80, 198, 462, 5, near);
  for (const x of [235, 274]) {
    const coat = x === 235 ? '#296361' : ['#bb6645', '#3f4f89', '#9d4761'][friend];
    box(x - 12, 203, 10, 38, '#080e1b');
    box(x + 2, 203, 10, 38, '#080e1b');
    path([[x - 11, 179], [x + 10, 179], [x + 17, 220], [x - 17, 220]], coat);
    disk(x, 172, 13, '#152039');
    box(x - 14, 165, 28, 6, coat);
    disk(x, 158, 4, '#f7e1ba');
    box(x - 12, 181, 24, 6, '#e4ae67');
  }
  if (stage < 7) {
    for (let i = 0; i < 7; i++) {
      if (i < stage) glow(368 + i * 18, 248, 12, '#f5aa72b0');
      disk(368 + i * 18, 248, 4, i < stage ? '#ffca7a' : '#577285');
    }
  }
}

export function bellPicture(canvas, strokes, swing) {
  const p = brush(canvas);
  if (!p) return;
  const { c, box, path, disk, glow } = p;
  skyline(p, 0);
  for (let i = 0; i < 8; i++) {
    const x = 87 + i * 61;
    box(x - 8, 85, 16, 147, '#702e29');
    box(x - 5, 85, 4, 147, '#ad4b36');
    box(x - 10, 212, 20, 16, '#9f887b');
  }
  for (const [y, r] of [[18, 192], [65, 259]]) {
    path([[300 - r, y + 17], [300 - r * .73, y + 24], [300 - r * .47, y],
      [300 + r * .47, y], [300 + r * .73, y + 24], [300 + r, y + 17], [300 + r - 24, y + 43],
      [300 - r + 24, y + 43]], '#101e32');
    box(300 - r + 26, y + 40, 2 * r - 52, 12, '#27504a');
    box(300 - r + 30, y + 52, 2 * r - 60, 6, '#ad4836');
    for (let i = 48; i < 2 * r - 30; i += 16) disk(300 - r + i, y + 46, 3, '#e8ab62');
  }
  box(224, 123, 152, 104, '#2f2b36');
  glow(300, 176, 89, '#ffc36499');
  path([[273, 136], [327, 136], [334, 198], [266, 198]], '#926637');
  box(276, 140, 8, 55, '#c89c53');
  for (const y of [137, 147, 185, 197]) box(265, y, 70, 4, '#e5ba77');
  disk(301, 165, 10, '#d59e56');
  box(345 - swing * 13, 171, 74, 13, '#944629');
  for (const x of [119, 180, 421, 482]) {
    glow(x, 144, 31, '#ff9849b8');
    disk(x, 144, 9, '#ffbb5f');
  }
  if (swing > 0) {
    c.strokeStyle = 'rgba(255,237,172,' + swing + ')';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(300, 171, 58 + 125 * (1 - swing), 23 + 47 * (1 - swing), 0, 0, 2 * Math.PI);
    c.stroke();
  }
  box(0, 224, 600, 46, '#101d32');
  for (let i = 0; i < 33; i++) disk(44 + i * 16, 245, 5, i < strokes ? '#fbc57e' : '#38556d');
}

// One struck bronze sound, no recorded track. Only create an audio
// context on an explicit sound gesture. Stop it when the panel closes.
export function bellSound(signal) {
  let audio;
  function close() {
    const old = audio;
    audio = null;
    if (old && old.state !== 'closed') old.close().catch(() => {});
  }
  signal.addEventListener('abort', close, { once: true });
  return {
    async enable() {
      if (signal.aborted) return false;
      try {
        audio ||= new AudioContext();
        await audio.resume();
        return !!audio && audio.state === 'running';
      } catch { close(); return false; }
    },
    strike() {
      if (audio?.state !== 'running') return;
      const at = audio.currentTime;
      for (const [hz, strength, seconds] of [[109, .055, 2.8], [164, .028, 2.1], [247.3, .019, 2], [466, .012, 1.3], [714, .006, .6]]) {
        const tone = audio.createOscillator(), gain = audio.createGain();
        tone.frequency.value = hz;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(strength, at + .018);
        gain.gain.exponentialRampToValueAtTime(.00001, at + seconds);
        tone.connect(gain).connect(audio.destination);
        tone.start(at);
        tone.stop(at + seconds);
      }
    },
    close,
  };
}
