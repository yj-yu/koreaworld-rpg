function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// Common time axis: compare progress at equal distance, not at equal
// frame count. Missing future splits remain empty, including after a break.
export function chart(canvas, road, data, focus) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const total = road.stops.length;
  const max = Math.max(data.reference.state.ticks, data.analysis.at(-1).frame.ticks);
  const top = Math.ceil(max / 10) * 10;
  const x = i => 31 + i * 272 / total;
  const y = ticks => 124 - 104 * ticks / top;
  ctx.fillStyle = '#10202d';
  ctx.fillRect(0, 0, 320, 186);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '11px sans-serif';
  for (let n = 0; n <= top; n += top > 50 ? 20 : 10) {
    ctx.fillStyle = '#304452';
    ctx.fillRect(30, y(n), 274, 1);
    ctx.fillStyle = '#c9dddf';
    ctx.fillText(n, 23, y(n));
  }
  ctx.textAlign = 'center';
  for (let i = 0; i <= total; i++) {
    ctx.fillStyle = i === focus ? '#ffdc8f' : '#d1e6e9';
    ctx.fillText(i, x(i), 174);
  }
  ctx.fillStyle = '#fbcc6518';
  ctx.fillRect(x(focus) - 9, 10, 18, 152);
  ctx.fillStyle = '#f5bf66';
  ctx.fillRect(x(focus) - .5, 12, 1, 149);
  function series(states, color, dashed) {
    ctx.beginPath();
    for (const frame of states) ctx.lineTo(x(frame.at), y(frame.ticks));
    ctx.setLineDash(dashed ? [4, 4] : []);
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 2.5 : 2;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const frame of states) {
      dot(ctx, x(frame.at), y(frame.ticks), dashed ? 4 : 2.5, color);
    }
  }
  series(data.reference.frames, '#96aafc', true);
  series(data.analysis.map(entry => entry.frame), '#fcdf95', false);
  for (const { frame } of data.analysis) {
    const left = x(frame.at) - 6;
    const limit = road.setting.limit;
    const height = 22 * Math.min(1, frame.stress / limit);
    ctx.fillStyle = '#304452';
    ctx.fillRect(left, 137, 12, 22);
    ctx.fillStyle = frame.stress > limit ? '#f87b78' : '#62cab8';
    ctx.fillRect(left, 159 - height, 12, height);
  }
}
