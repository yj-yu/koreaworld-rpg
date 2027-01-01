import { byteReader } from '../../lib/varint.js';
import { neighbours } from './neighbours.js';

export function ring(text) {
  const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
  let x = 0, y = 0;
  const reader = byteReader(bytes), coords = [];
  while (reader.at < bytes.length) {
    x += reader.z();
    y += reader.z();
    coords.push({ lon: 126.7 + x / 50000, lat: 37.4 + y / 50000 });
  }
  if (coords.length < 3) throw new Error('Incomplete district');
  return coords;
}

const width = 360, height = 244;
export function projection(points) {
  const x = points.map(p => p.lon), y = points.map(p => p.lat);
  const cx = (Math.max(...x) + Math.min(...x)) / 2;
  const cy = (Math.max(...y) + Math.min(...y)) / 2;
  const mx = 111320 * Math.cos(cy * Math.PI / 180);
  const my = 110540;
  const scale = Math.min((width - 66) / Math.max(1, mx * (Math.max(...x) - Math.min(...x))),
    (height - 68) / Math.max(1, my * (Math.max(...y) - Math.min(...y))));
  const project = p => [width / 2 + (p.lon - cx) * mx * scale, height / 2 - (p.lat - cy) * my * scale];
  return { project, scale };
}

export function geometry(boundaries, river) {
  const districts = Object.entries(boundaries).map(([name, polygons]) => ({
    name, paths: polygons.flatMap(polygon => polygon.map(ring)),
  }));
  const water = river.spine.map(([lat, lon, metres]) => ({ lat, lon, metres }));
  return { districts, water };
}

let data;
async function load(signal) {
  if (data) return data;
  const files = await Promise.all([
    fetch(new URL('../../data/seoul-district-boundaries.json', import.meta.url), { signal }),
    fetch(new URL('../../data/han-river.json', import.meta.url), { signal }),
  ]);
  if (files.some(r => !r.ok)) throw new Error('Map unavailable');
  const values = await Promise.all(files.map(r => r.json()));
  if (!signal.aborted) data = geometry(...values);
  return data;
}

function svg(parent, tag, attrs, text) {
  const child = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, value);
  if (text != null) child.textContent = text;
  parent.append(child);
  return child;
}

export function drawRoute(parent, state, tr, signal, overview = false, previous = null) {

  const points = s => [0, ...s.path.map(l => l.to)].map(i => neighbours[i].anchors.home);
  const stops = points(state);
  const old = previous ? points(previous) : [];
  drawMeetings(parent, stops, tr, signal, '마포구', overview, state.path, old);
}

export function drawMeetings(parent, stops, tr, signal, districtName, overview = false, legs = null, old = []) {
  const map = svg(parent, 'svg', { viewBox: '0 0 360 244', width: '100%',
    role: 'img', 'aria-label': tr('소개받은 순서와 위치', 'Meeting locations in order') });
  const local = projection([...stops, ...old]);

  function paint(layers) {
    map.replaceChildren();
    const wide = overview && layers;
    const { project, scale } = wide
      ? projection([...stops, ...layers.districts.filter(d => !districtName || d.name === districtName).flatMap(d => d.paths.flat())]) : local;
    // Skip off-screen geometry before building SVG strings. In the close
    // view most of Seoul would project thousands of pixels outside the card.
    const visible = (path, pad = 0) => {
      let left = true, right = true, above = true, below = true;
      for (const point of path) {
        const [x, y] = project(point);
        left &&= x < -pad;
        right &&= x > width + pad;
        above &&= y < -pad;
        below &&= y > height + pad;
        if (!left && !right && !above && !below) return true;
      }
      return false;
    };
    const coords = list => list.map(p => project(p).map(n => n.toFixed(2)).join(',')).join(' ');
    svg(map, 'rect', { width, height, rx: 12, fill: '#10232b' });
    if (layers) {
      for (const district of layers.districts) {
        const paths = district.paths.filter(path => visible(path));
        if (!paths.length) continue;
        svg(map, 'path', {
          d: paths.map(path => 'M' + coords(path) + 'Z').join(' '),
          'fill-rule': 'evenodd', fill: district.name === districtName ? '#224b4a' : '#243847',
          stroke: '#597479', 'stroke-width': 1.2, 'stroke-dasharray': '4 3',
        });
      }
      layers.water.slice(1).forEach((p, i) => {
        if (!visible([layers.water[i], p], scale * p.metres)) return;
        svg(map, 'polyline', { points: coords([layers.water[i], p]), fill: 'none',
          stroke: '#235c7e', 'stroke-width': scale * p.metres, 'stroke-linecap': 'round' });
      });
    }
    if (old.length) svg(map, 'polyline', { points: coords(old), stroke: '#f0b1a9',
      'stroke-width': 4, 'stroke-dasharray': '4 6', fill: 'none' });
    stops.slice(1).forEach((_, i) => {
      svg(map, 'polyline', { points: coords(stops.slice(i, i + 2)), fill: 'none',
        stroke: legs?.[i].ride ? '#ffd07e' : '#a6f6cc', 'stroke-width': wide ? 2 : 4 });
    });
    const label = (x, y, text) => svg(map, 'text', { x, y, 'font-size': 13,
      'font-weight': 700, 'text-anchor': 'middle', fill: '#f6fbff' }, text);
    stops.forEach((p, i) => {
      const [cx, cy] = project(p);
      svg(map, 'circle', { cx, cy, r: wide ? 3 : 11, stroke: i ? '#ceffee' : '#ffcf78',
        'stroke-width': wide ? 1 : 2, fill: '#132b37' });
      if (!wide) label(cx, cy + 4.5, i);
    });
    label(338, 21, 'N ↑');
    const distance = [20, 50, 100, 200, 500, 1000, 2000, 5000].filter(d => d * scale < 85).at(-1);
    if (distance) {
      const size = distance * scale;
      svg(map, 'line', { x1: 14, y1: 231, x2: 14 + size, y2: 231, stroke: '#c1d9df', 'stroke-width': 2 });
      label(16 + size / 2, 224, distance + ' m');
    }
  }
  paint(data);
  if (!data) load(signal).then(value => {
    if (!signal.aborted && map.isConnected) paint(value);
  }).catch(() => {
    if (!signal.aborted && map.isConnected) {
      const note = document.createElement('small');
      note.textContent = tr('배경 지도 없이 만난 장소만 표시합니다.', 'Base map unavailable. Showing meeting points only.');
      parent.append(note);
    }
  });
}
