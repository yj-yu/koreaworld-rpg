// Draw the service counter from the live order state. The top row contains
// active steamers. Each numbered box below belongs to one ticket.
const cakes = ['#fff8df', '#ffc755', '#9eb867', '#be766a', '#e8ad65'];
const toppings = ['#c74832', '#597345', '#f2d295', '#803a35', '#9b4f28'];

function oval(ctx, x, y, a, b, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, 0, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function cake(ctx, id, dressed) {
  for (let y = 0; y >= -9; y--) oval(ctx, 0, y, 21, 10, '#c49362');
  oval(ctx, 0, -10, 21, 10, cakes[id]);
  if (!dressed) return;
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4;
    oval(ctx, Math.cos(angle) * 7, Math.sin(angle) * 4 - 10, 3, 2, toppings[id]);
  }
  oval(ctx, 0, -10, 2.5, 2, '#fff0c0');
}

function vessel(ctx, ticket, progress, number, dressed) {
  oval(ctx, 0, 17, 58, 18, '#2f1e21');
  for (let i = 14; i >= -13; i--) {
    const band = (i + 13) % 12;
    oval(ctx, 0, i, 52, 18, band === 0 ? '#ffdc96' : band < 3 ? '#825332' : '#b87841');
  }
  oval(ctx, 0, -13, 47, 15, '#583724');
  for (let i = -3; i <= 3; i++) {
    const length = Math.sqrt(1 - i * i / 11) * 42;
    ctx.fillStyle = '#a56b3b';
    ctx.fillRect(-length, -14 + i * 4, 2 * length, 2);
  }
  if (!ticket) return;
  ctx.save();
  ctx.translate(0, -11);
  cake(ctx, ticket.id, dressed);
  ctx.restore();
  ctx.strokeStyle = '#fffcddab';
  ctx.lineWidth = 2.5;
  for (let i = -1; i <= 1; i++) {
    const x = i * 17;
    ctx.beginPath();
    ctx.moveTo(x, -32);
    ctx.bezierCurveTo(x + 12, -40, x - 12, -41, x, -47 - 8 * progress);
    ctx.stroke();
  }
  oval(ctx, 0, 12, 12, 12, '#123849');
  ctx.fillStyle = '#fff5db';
  ctx.fillText(String(number), 0, 18);
  const size = 96 / ticket.heat;
  for (let i = 0; i < ticket.heat; i++) {
    ctx.fillStyle = i < Math.round(ticket.heat * progress) ? '#f7c04e' : '#311f21';
    ctx.fillRect(-48 + size * i, 38, size - 3, 5);
  }
}

export function tray(canvas, kitchen, frame, t) {
  const { state } = frame;
  const { orders, capacity } = kitchen;
  const { ready, served, dressed, turn } = state;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px sans-serif';
  const wall = ctx.createLinearGradient(0, 0, 0, 135);
  wall.addColorStop(0, '#122f3f');
  wall.addColorStop(1, '#405b57');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 360, 210);
  for (let x = 10; x < 360; x += 38) {
    ctx.fillStyle = '#142d37';
    ctx.fillRect(x, 0, 4, 97);
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#744633' : '#69402f';
    ctx.fillRect(0, 95 + 12 * i, 360, 12);
  }
  const active = orders.map((_, i) => i).filter(i => ready[i] && !served[i])
    .sort((a, b) => ready[a] - ready[b] || a - b);
  const summary = [];
  for (let slot = 0; slot < capacity; slot++) {
    const i = active[slot], order = orders[i];
    const progress = order ? 1 - Math.max(0, ready[i] - turn) / order.heat : 0;
    ctx.save();
    ctx.translate(180 + (slot - (capacity - 1) / 2) * 164, 72);
    vessel(ctx, order, progress, i + 1, !!(dressed & (1 << i)));
    ctx.restore();
    if (order) summary.push((i + 1) + ' ' + t(...order.dish) + ' ' + Math.round(progress * order.heat) + '/' + order.heat);
  }
  for (const [i, ticket] of orders.entries()) {
    ctx.save();
    ctx.translate(180 + (i - (orders.length - 1) / 2) * 69, 157);
    ctx.fillStyle = '#3c241c';
    ctx.fillRect(-31, -24, 62, 50);
    ctx.fillStyle = served[i] ? '#28685d' : '#c98f52';
    ctx.fillRect(-29, -22, 58, 44);
    ctx.fillStyle = '#352720';
    ctx.fillRect(-25, -18, 50, 36);
    if (served[i]) {
      ctx.translate(0, 5);
      cake(ctx, ticket.id, true);
      ctx.translate(0, -5);
    } else if (dressed & (1 << i)) {
      oval(ctx, 0, 0, 18, 11, '#fff1ce');
      for (const x of [-7, 0, 7]) oval(ctx, x, 0, 3, 5, toppings[ticket.id]);
    }
    ctx.fillStyle = turn < ticket.opens ? '#c2ad96' : '#fff3ce';
    ctx.fillText(String(i + 1) + (served[i] ? ' ✓' : ''), 0, 44);
    ctx.restore();
  }
  canvas.setAttribute('aria-label', t('시루와 주문별 찬합', 'Steamers and numbered boxes') + ' / ' +
    (summary.join(' / ') || t('빈 시루', 'Empty steamer')));
}
