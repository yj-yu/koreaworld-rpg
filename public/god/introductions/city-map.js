// Use the same world-to-map convention as ripple.js. A completed
// sequence is a single optional layer, never a target pin or a route
// for the movement controller. No names or UUIDs are stored here.
export function routeLayer(world = globalThis) {
  let trail = null;
  const layers = () => world.__mapLayers;
  function draw(ctx, X, Z) {
    const origin = world.__game?.manifest?.origin;
    if (!trail || !origin || ![origin.lat, origin.lon, origin.kx, origin.kz].every(Number.isFinite)) return;
    const points = trail.map(p => [X((p.lon - origin.lon) * origin.kx), Z(-(p.lat - origin.lat) * origin.kz)]);
    if (points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) return;
    const scale = Math.max(1, ctx.canvas.width / (ctx.canvas.getBoundingClientRect?.().width || ctx.canvas.width || 1));
    ctx.save();
    try {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      for (const [color, size] of [['#10232b', 6], ['#7af3ce', 3]]) {
        ctx.lineWidth = size * scale;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd47e';
      for (const [x, y] of points) {
        ctx.beginPath();
        ctx.arc(x, y, 3 * scale, 0, 2 * Math.PI);
        ctx.fill();
      }
    } finally {
      ctx.restore();
    }
  }
  function show(points) {
    if (!Array.isArray(points) || points.length < 4 || points.length > 7 ||
        !points.every(p => Number.isFinite(p?.lat) && Number.isFinite(p?.lon))) return false;
    const list = world.__mapLayers ??= [];
    if (!Array.isArray(list)) return false;
    if (!list.includes(draw)) list.push(draw);
    trail = points.map(({ lat, lon }) => ({ lat, lon }));
    return true;
  }
  function hide() {
    trail = null;
    const list = layers();
    if (!Array.isArray(list)) return;
    const i = list.indexOf(draw);
    if (i >= 0) list.splice(i, 1);
  }
  return { show, hide, visible: () => !!trail && Array.isArray(layers()) && layers().includes(draw) };
}
