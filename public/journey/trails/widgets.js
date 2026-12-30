export function element(tag, text = '', css = '') {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (css) e.style.cssText = css;
  return e;
}
export function button(text, action, primary = false) {
  const b = element('button', text,
    'display:block;width:100%;cursor:pointer;min-height:44px;box-sizing:border-box;' +
    'border:0;border-radius:12px;padding:9px 11px;font:inherit;text-align:left;' +
    'overflow-wrap:anywhere;margin:5px 0;' +
    (primary ? 'background:#99ecd2;color:#0b3135;font-weight:700' : 'background:var(--surface);color:var(--ink)'));
  b.type = 'button';
  b.onclick = action;
  return b;
}
export const muted = text => element('div', text, 'font-size:12px;color:var(--dim);margin:6px 0');
export const title = text => element('h3', text, 'font-size:16px;line-height:1.4;margin:10px 0 4px');
export const metres = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
export const label = (r, t) => t(r.name) + ' ' + r.run + '-' + r.part;
export function summary(r, t) {
  const work = r.length + r.gain * 10;
  const difficulty = work > 7500 ? '어려움' : work > 3500 ? '보통' : '쉬움';
  const source = r.source === 'durunubi' ? ' / KTO Durunubi' : '';
  return metres(r.length) + ' / +' + r.gain + ' m / ' + t(difficulty) + source;
}
export function credits(t) {
  const box = element('details');
  box.append(element('summary', t('경로 출처와 한계'), 'cursor:pointer;padding:12px 0'));
  box.append(muted(t('게임에서만 쓰는 구간이며 실제 통행 가능 여부와 다를 수 있어요. 고도, 경사와 난이도는 추정치예요.')));
  box.append(muted('© OpenStreetMap contributors, ODbL 1.0 / Mapzen Terrain Tiles, USGS, NOAA'));
  return box;
}

// A small, self-contained strip map and altitude trace. Only markers move
// when the player walks. No map tiles, frame loop or screen-sized canvas.
export function chart(line, t, target = null) {
  const el = (tag, attrs) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const map = el('svg', { viewBox: '0 0 300 166', width: '100%', role: 'img',
    'aria-label': t('북쪽이 위인 코스 지도와 고도 변화') });
  map.style.cssText = 'display:block;background:var(--surface);border-radius:14px';
  const { points, length } = line;
  const xs = points.map(p => p.lon * Math.cos(line.row.lat * Math.PI / 180));
  const ys = points.map(p => -p.lat);
  const low = Math.min(...points.map(p => p.height));
  const range = Math.max(10, line.row.high - low);
  const west = Math.min(...xs), north = Math.min(...ys);
  const w = Math.max(...xs) - west, h = Math.max(...ys) - north;
  const scale = Math.min(264 / w, 88 / h);
  const xy = p => [
    150 + (p.lon * Math.cos(line.row.lat * Math.PI / 180) - west - w / 2) * scale,
    56 + (-p.lat - north - h / 2) * scale
  ];
  const profile = p => [12 + p.at / length * 276, 154 - (p.height - low) * 35 / range];
  for (const [project, color, width] of [[xy, '#239e86', 3], [profile, '#529cd8', 1.8]]) {
    const path = points.map(p => project(p).map(v => v.toFixed(1)).join(',')).join(' ');
    map.append(el('polyline', { points: path, stroke: color, 'stroke-width': width,
      'stroke-linejoin': 'round', fill: 'none' }));
  }
  for (const stop of line.stops.filter(m => m.kind === 'viewpoint')) {
    const [cx, cy] = xy(stop);
    map.append(el('circle', { cx, cy, r: 3, fill: '#ec9b21' }));
  }
  const [cx, cy] = xy(points.at(-1));
  map.append(el('rect', { x: cx - 4, y: cy - 4, width: 8, height: 8, fill: 'var(--ink)' }));
  if (target != null && target > 0 && target < length) {
    const p = line.point(target), [x, y] = xy(p);
    const flag = el('g', { stroke: '#f5b752', 'stroke-width': 2, fill: '#f5b752' });
    flag.append(el('path', { d: 'M' + x + ' ' + y + 'v-11l7 3-7 3' }),
      el('line', { x1: profile(p)[0], x2: profile(p)[0], y1: 115, y2: 158, 'stroke-dasharray': '3 3' }));
    map.append(flag);
  }
  const needle = el('line', { y1: 115, y2: 158, stroke: 'var(--ink)' });
  const dot = el('circle', { r: 4.5, fill: '#eb6858', stroke: 'var(--ink)', 'stroke-width': 1.5 });
  map.append(dot, needle);
  function update(at) {
    const p = line.point(at);
    const [x, y] = xy(p);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    needle.setAttribute('x1', profile(p)[0]);
    needle.setAttribute('x2', profile(p)[0]);
  }
  return { map, update };
}
