// Labels on a small map can overlap in the same city block. Retain the
// exact projected stops and move only their labels, with leader lines.
export function project(stops) {
  const x = stops.map(p => p.x), z = stops.map(p => p.z);
  const west = Math.min(...x), east = Math.max(...x);
  const north = Math.min(...z), south = Math.max(...z);
  const scale = Math.min(282 / (east - west), 134 / (south - north));
  const pins = [];
  for (const p of stops) {
    const px = 160 + (p.x - (east + west) / 2) * scale;
    const py = 86 + (p.z - (north + south) / 2) * scale;
    let label, distance = Infinity;
    for (let a = 16; a < 314; a += 8) {
      for (let b = 16; b < 160; b += 8) {
        const d = (px - a) ** 2 + (py - b) ** 2;
        if (d >= distance || pins.some(q => Math.hypot(q.a - a, q.b - b) < 31)) continue;
        distance = d;
        label = {a,b};
      }
    }
    pins.push({px, py, ...label});
  }
  return pins;
}

export function drawMap(parent, job, run, code) {
  const svg = 'http://www.w3.org/2000/svg';
  const map = parent.ownerDocument.createElementNS(svg, 'svg');
  map.setAttribute('aria-hidden', 'true'); // equivalent route and leg list in DOM
  map.setAttribute('viewBox', '0 0 320 172');
  map.style.cssText = 'display:block;width:100%;max-height:190px;background:#122837;border-radius:12px';
  parent.append(map);
  function add(tag, attrs, text = '') {
    const shape = parent.ownerDocument.createElementNS(svg, tag);
    for (const [name,value] of Object.entries(attrs)) shape.setAttribute(name, value);
    shape.textContent = text;
    map.append(shape);
  }
  const pins = project(job.stops);
  for (const entry of run.log) {
    const p = pins[entry.from], q = pins[entry.id];
    add('line', {x1:p.px, y1:p.py, x2:q.px, y2:q.py, stroke:'#82eac0', 'stroke-width':3});
  }
  for (const {px,py,a,b} of pins) {
    add('line', {x1:px, y1:py, x2:a, y2:b, stroke:'#c3d9ee'});
    add('circle', {cx:px, cy:py, r:3, fill:'#fff'});
  }
  pins.forEach(({a,b}, id) => {
    const fill = id === (run.log.at(-1)?.id ?? 0) ? '#ffce7a' :
      run.order.includes(id) || !id ? '#82eac0' : '#d2e4fe';
    add('circle', {cx:a, cy:b, r:12, fill});
    add('text', {x:a, y:b + 5, fill:'#122837', 'font-size':15, 'font-weight':700, 'text-anchor':'middle'}, code(id));
  });
}
