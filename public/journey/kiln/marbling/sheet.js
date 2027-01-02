// The diagram and the printable slice share the same lower-to-upper
// coordinate system as the editor, so the foot band appears at the bottom.
const colors = ['#f8e7be', '#d48657', '#4f9c99', '#273f5d'];
const ink = ['#614838', '#34231c', '#0a252c', '#ffe7c4'];
const marks = ['○', '✿', '◆', '∿'];

export function description(bands) {
  return bands.map(strip => [...strip].map(n => marks[n]).join(' ')).join(' / ');
}

export function diagram(canvas, bands, goal, paddle) {
  if (canvas.width !== 800) canvas.width = 800;
  if (canvas.height !== 360) canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#102537';
  ctx.fillRect(0, 0, 800, 360);
  ctx.font = 'bold 42px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let col = 0; col < 8; col++) {
    const x = col * 98 + 57;
    for (let row = 0; row < 3; row++) {
      const y = 295 - 94 * row;
      const value = bands[row][col];
      ctx.fillStyle = colors[value];
      ctx.beginPath();
      ctx.roundRect(x - 46, y - 44, 92, 88, 12);
      ctx.fill();
      ctx.fillStyle = ink[value];
      ctx.fillText(marks[value], x, y);
      if (goal && goal[row][col] !== value) {
        ctx.fillRect(x - 21, y + 32, 42, 5);
      }
    }
    const step = paddle?.find(([id]) => id === col);
    ctx.fillStyle = step ? '#ffda88' : '#b4c9cc';
    ctx.fillText((col + 1) + (step ? step[1] === 1 ? '↓' : '↑' : ''), x, 31);
    if (step) {
      ctx.strokeStyle = '#ffda88';
      ctx.lineWidth = 5;
      ctx.strokeRect(x - 47, 59, 94, 285);
    }
  }
}

function wave(x, y, width, height, bend) {
  const fraction = x / width;
  const arch = Math.sin(Math.PI * y / height);
  const ripple = Math.sin(fraction * Math.PI * 4 + y / 109) +
    .28 * Math.sin(fraction * Math.PI * 12 - y / 65);
  return y + arch * ripple * bend;
}

export function slice(canvas, bands, bend) {
  const width = 1200, height = 600;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#66452f';
  ctx.fillRect(0, 0, width, height);
  function stripe(lo, hi, from, to, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let x = from; x <= to; x += 3) ctx.lineTo(x, wave(x, lo, width, height, bend));
    for (let x = to; x >= from; x -= 3) ctx.lineTo(x, wave(x, hi, width, height, bend));
    ctx.closePath();
    ctx.fill();
  }
  for (let layer = 0; layer < 3; layer++) {
    const y = layer * 200;
    const strip = bands[2 - layer];
    for (let col = 0; col < 8; col++) {
      const from = col * 150;
      const base = strip[col];
      const accent = bands[layer === 0 ? 1 : 2][col];
      stripe(y, y + 201, from, from + 150, colors[base]);
      for (const offset of [10, 29, 162, 181]) {
        stripe(y + offset, y + offset + (offset === 29 ? 12 : 5), from, from + 150, colors[accent]);
      }
      for (let offset = 0; offset < 200; offset += 11) {
        stripe(y + offset, y + offset + 2, from, from + 150, '#322a2418');
      }
    }
  }
  const shade = ctx.createLinearGradient(0, 0, width, height);
  shade.addColorStop(0, '#ffedc528');
  shade.addColorStop(.6, '#f7c98800');
  shade.addColorStop(1, '#381c1442');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}
