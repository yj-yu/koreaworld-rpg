// Logical dimensions stay constant while CSS scales the backing store.
const tile = 80;
const wood = ['#f2b569', '#86d5c4', '#cdb5ff'];
const ink = '#182635';

function block(ctx, x, y, width, height, color, r = 5) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, r);
  ctx.fill();
}

function circle(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(ctx, label, x, y, size, color) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + size + 'px system-ui';
  ctx.fillStyle = color;
  ctx.fillText(label, x, y);
}

function wall(ctx) {
  block(ctx, 2, 3, 76, 75, '#0d1c29');
  for (let y = 0; y < 3; y++) {
    const split = y % 2 ? 27 : 52;
    for (const [x, width] of [[3, split - 4], [split + 2, 75 - split]]) {
      block(ctx, x, 3 + 23 * y, width, 21, '#687885', 3);
      block(ctx, x + 2, 5 + 23 * y, width - 4, 3, '#8796a1', 1);
    }
  }
}

function crate(ctx, id, dock, selected) {
  block(ctx, 10, 14, 60, 55, '#121c27', 7);
  block(ctx, 10, 8, 60, 56, '#805135');
  block(ctx, 11, 6, 58, 51, wood[id]);
  block(ctx, 15, 10, 50, 43, '#654e38');
  for (let i = 0; i < 3; i++) block(ctx, 16, 11 + i * 14, 48, 13, wood[id], 1);
  for (const x of [20, 60]) {
    for (const y of [16, 47]) circle(ctx, x, y, 2, '#795338');
  }
  circle(ctx, 40, 32, 18, ink);
  text(ctx, 'ABC'[id], 40, 32, 25, wood[id]);
  if (dock === id) {
    circle(ctx, 61, 55, 13, '#184e40');
    text(ctx, '✓', 61, 55, 20, '#fff');
  }
  if (selected) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 72, 68);
  }
}

function worker(ctx) {
  circle(ctx, 40, 46, 23, '#142432');
  block(ctx, 23, 39, 34, 24, '#5ba2cc', 9);
  for (const x of [21, 59]) circle(ctx, x, 48, 6, '#ffe2bf');
  circle(ctx, 40, 31, 17, '#ffe2bf');
  block(ctx, 22, 12, 36, 15, '#f9edce', 8);
  block(ctx, 20, 22, 40, 6, '#cf6142', 2);
  for (const x of [33, 47]) circle(ctx, x, 34, 2, ink);
}

export function paint(canvas, board, state, options = {}) {
  canvas.width = tile * board.width;
  canvas.height = tile * board.rows.length;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#122131';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < board.map.length; i++) {
    const x = i % board.width;
    const y = Math.floor(i / board.width);
    ctx.save();
    ctx.translate(x * tile, y * tile);
    if (board.map[i] === '#') wall(ctx);
    else {
      const dock = board.docks.indexOf(i);
      const box = state.boxes.indexOf(i);
      const target = options.targets?.get(i);
      block(ctx, 1, 1, 78, 78, (x + y) % 2 ? '#2e4657' : '#334f62');
      if (dock >= 0) {
        ctx.strokeStyle = wood[dock];
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 4]);
        ctx.strokeRect(4, 4, 72, 72);
        ctx.setLineDash([]);
        if (box < 0 && i !== state.porter) text(ctx, 'ABC'[dock], 40, 39, 32, wood[dock]);
      }
      if (options.reachable?.has(i) && dock < 0) circle(ctx, 40, 40, 4, '#7193a1');
      if (box >= 0) crate(ctx, box, dock, box === options.selected);
      if (state.porter === i) worker(ctx);
      if (target) {
        circle(ctx, 40, 40, 21, '#e9f8ff');
        text(ctx, target, 40, 38, 33, ink);
      }
      if (dock >= 0 && (target || i === state.porter || (box >= 0 && box !== dock))) {
        block(ctx, 1, 53, 23, 26, wood[dock]);
        text(ctx, 'ABC'[dock], 13, 66, 19, ink);
      }
      if (options.hint === i) {
        ctx.strokeStyle = '#ffdf69';
        ctx.lineWidth = 5;
        ctx.strokeRect(3, 3, 74, 74);
      }
    }
    ctx.restore();
  }
}

export function hit(canvas, board, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) * board.width / rect.width);
  const y = Math.floor((event.clientY - rect.top) * board.rows.length / rect.height);
  if (x < 0 || y < 0 || x >= board.width || y >= board.rows.length) return -1;
  return y * board.width + x;
}
