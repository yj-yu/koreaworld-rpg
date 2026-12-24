// Canvas coordinates are relative to the centre of the radar. In a car
// the player sits below that centre. Keep the arrow's real bearing even
// when two destinations compete for the same point on the rim.
export function placePin(x, y, oy, radius, used) {
  const d = Math.hypot(x, y - oy);
  const ux = d ? x / d : 0, uz = d ? (y - oy) / d : -1;
  const limit = Math.sqrt(radius * radius - (ux * oy) ** 2) - uz * oy;
  const r = Math.min(limit, Math.max(d, 64));
  const px = ux * r, py = oy + uz * r;
  const free = (u, v) => Math.hypot(u, v - oy) >= 63 && Math.hypot(u, v) <= radius + .01 &&
    used.every(([a, b]) => Math.hypot(u - a, v - b) >= 56);
  let q = [px, py];
  if (!free(px, py)) {
    // Spread nearby markers around the player. For distant markers, and
    // when the car leaves too little space below it, use the map rim.
    for (let edge = d > limit ? 1 : 0; edge <= 1; edge++) {
      const center = edge ? 0 : oy, ring = edge ? radius : r;
      const angle = Math.atan2(py - center, px);
      const step = 2 * Math.asin(29 / ring);
      for (let i = 1; i <= 20; i++) {
        const t = angle + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step;
        const u = ring * Math.cos(t), v = center + ring * Math.sin(t);
        if (free(u, v)) { q = [u, v]; break; }
      }
      if (free(...q)) break;
    }
  }
  used.push(q);
  return { x: q[0], y: q[1], angle: Math.atan2(uz, ux), off: d > limit, tipX: px, tipY: py };
}

// The camera rotates far more often than a name changes. Keep just nearby
// measurements. A downloaded font can change both line width and wrapping.
const layouts = new Map();
globalThis.document?.fonts?.addEventListener?.('loadingdone', () => layouts.clear());
function measureName(g, r, lm, station, compact, placeText, family) {
  const { abs, max } = Math;
  const source = placeText((compact ? r.text.split(',')[0] : r.text).replace(/^★ /,''));
  const hit = layouts.get(r);
  if (hit && hit.source === source && hit.compact === compact && hit.family === family) return hit;
  const weight = lm ? '800 ' : '700 ';
  let size = compact ? 44 : 31, name = source;
  g.font = weight + size + family;
  let width = g.measureText(name).width, lines = [name];
  if (width > 344 && station) {
    name = name.replace(/ Station$/, ' Stn.');
    width = g.measureText(name).width;
    let cut = -1;
    for (let i=0; width>344 && i<name.length; i++) {
      if (name[i] === ' ' && abs(i-name.length/2) < abs(cut-name.length/2)) cut = i;
    }
    lines = cut > 0 ? [name.slice(0,cut),name.slice(cut+1)] : [name];
    width = max(...lines.map(t => g.measureText(t).width));
    if (width > 312 && lines.length > 1) {
      size = max(compact ? 33 : 26, Math.floor(size*312/width));
      g.font = weight + size + family;
      width = max(...lines.map(t => g.measureText(t).width));
    }
  }
  const w = width/2+6, leading = size+6, h = size/2+5 + (lines.length-1)*leading/2;
  const entry = {source, compact, family, w, h, leading, lines, font:weight + size + family};
  if (layouts.size >= 48) layouts.clear();
  layouts.set(r, entry);
  return entry;
}

// A label may slide along a horizontal chord of the circular map. Its
// point and connector stay on the measured location. Keep a long station
// name on at most two lines, breaking at the space nearest the middle.
export function drawNames(g, labels, { hR, oy, compact, fit, placeText, family, txt }) {
  const { abs, max, min, sqrt } = Math;
  const sides = [[0,-1],[0,1],[1,0],[-1,0]];
  for (const {r,x,y,lm,station} of labels) {
    const { w, h, leading, lines, font } = measureName(g, r, lm, station, compact, placeText, family);
    const color = lm ? '#ffdc87' : station ? '#9ce7ff' : r.kind==='peak' ? '#b9edbd' : '#f3f9ff';
    const n = lm || station ? 4 : 1;
    for (let i=0; i<n; i++) {
      const side = ((r.side || 0)+i)%n;
      const [u,v] = n===1 ? [0,0] : sides[side];
      let tx=x+u*(w+24), ty=y+v*(h+24);
      if (v) {
        if (abs(x-hR)<w+34 && abs(y-hR-oy)<60)
          ty = hR+oy + v*max((ty-hR-oy)*v,h+40);
        const span = sqrt(max(0,(hR-5)**2-(abs(ty-hR)+h)**2))-w;
        if (span < 0) continue;
        tx = max(hR-span,min(hR+span,x));
        if (abs(tx-x)>w-6) continue;
      }
      if (!fit(tx,ty,w,h)) continue;
      r.side=side;
      if (u || v) {
        g.beginPath(); g.moveTo(x+10*u,y+10*v); g.lineTo(x+u*24,ty-v*h);
        g.lineWidth=3; g.strokeStyle=color; g.stroke();
      }
      for (let j=0; j<lines.length; j++) {
        const rowY = ty + (j-(lines.length-1)/2)*leading;
        txt(g,lines[j],tx,rowY,font,compact?11:8,'#102039',color);
      }
      break;
    }
  }
}

// Keep text and exit badges clear of the next turns. Sample at a fixed
// screen spacing so a detailed path cannot fill the layout with boxes.
export function reserveTurns(boxes, pt, x, y, points, start) {
  let offset = 36, left = 10;
  for (let i = start; i < points.length && left; i++) {
    const [u, v] = pt(...points[i]), dx = u-x, dy = v-y;
    const length = Math.hypot(dx, dy);
    while (offset <= length && left) {
      boxes.push([x+dx*offset/length, y+dy*offset/length, 10, 10]);
      offset += 18;
      left--;
    }
    offset -= length;
    x = u;
    y = v;
  }
}
