import { portrait } from '../ui/portrait.js';
const cache = new Map();
// Share the game's citizen portrait renderer. Paint faces, one at a time.

function portraits(G, root, people) {
  const pending = [...root.querySelectorAll('canvas[data-face]')];
  if (!pending.length) return;
  const draw = async () => {
    const el = pending.shift();
    if (!el?.isConnected || !root.closest('#ph.on,#ph-pf.on')) return;
    const person = people.get(el.dataset.face);
    if (person && G.renderer && G.THREE) {
      try {
        const image = cache.get(person.uuid);
        if (image) {
          el.width = image.width;
          el.height = image.height;
          el.getContext('2d').drawImage(image, 0, 0);
        } else {
          await portrait(G, el, person, true);
          if (el.width === 134 && el.isConnected) {
            const copy = document.createElement('canvas');
            copy.width = el.width;
            copy.height = el.height;
            copy.getContext('2d').drawImage(el, 0, 0);
            if (cache.size >= 36) cache.delete(cache.keys().next().value);
            cache.set(person.uuid, copy);
          }
        }
      } catch { /* The initial remains visible until the actor is available. */ }
    }
    if (pending.length) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

// North up. All coordinates, road widths and markers come from this world.
function streetMap(canvas, G, points, bikes) {
  const ctx = canvas.getContext('2d'), { x, z } = G.st.pos;
  const w = canvas.width, h = canvas.height, scale = w / 820;
  // The streamer returns a generator. Reuse its geometry for both strokes.
  const roads = Array.from(G.streamer?.roadWaysAround?.(x, z, 510) || []);
  ctx.fillStyle = '#e6ebf2';
  ctx.fillRect(0, 0, w, h);
  const px = v => (v - x) * scale + w / 2, py = v => (v - z) * scale + h / 2;
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const border of [true, false]) {
    for (const road of roads) {
      if (road.c > 5 || !road.pts?.length) continue;
      ctx.beginPath();
      for (const [a, b] of road.pts) ctx.lineTo(px(a), py(b));
      ctx.strokeStyle = border ? '#d2dae6' : road.c < 3 ? '#ffdc89' : '#fff';
      ctx.lineWidth = Math.max(4, road.w * scale || 0) + (border ? 3 : 0);
      ctx.stroke();
    }
  }
  const dot = (a,b,r,color) => {
    ctx.beginPath();
    ctx.arc(a,b,r,0,2*Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'white';
    ctx.stroke();
  };
  const placed = [];
  ctx.font = 'bold 24px system-ui';
  ctx.textAlign = 'center';
  for (const [label, p] of points) {
    const a = px(p.x), b = py(p.z);
    if (a < 28 || a > w-28 || b < 26 || b > h-64 || placed.some(([u,v]) => Math.abs(u-a)<135 && Math.abs(v-b)<68)) continue;
    placed.push([a,b]);
    dot(a,b,bikes ? 25 : 10,bikes ? '#069977' : '#4561a6');
    ctx.strokeStyle = '#fffe';
    if (!bikes) ctx.strokeText(label,Math.max(95, Math.min(w-95,a)),b+37,180);
    ctx.fillStyle = bikes ? '#fff' : '#314667';
    ctx.fillText(label,bikes ? a : Math.max(95, Math.min(w-95,a)),b+(bikes ? 8 : 37),180);
  }
  dot(w/2,h/2,31,'#3676ff38');
  dot(w/2,h/2,14,'#2972ff');
}

export { portraits, streetMap };
