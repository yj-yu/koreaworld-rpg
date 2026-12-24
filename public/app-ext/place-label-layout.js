// Paths use a 24px grid. The same silhouette identifies each category in both languages.
const types = {
  landmark: ['명소', '#f4d29a', 'M12 22S4 15 4 9a8 8 0 1 1 16 0c0 6-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
  station: ['지하철', '#71e7db', 'M5 16V6Q5 3 9 3H15Q19 3 19 6V16Q19 18 17 18H7Q5 18 5 16ZM5 11H19M8 15h1M15 15h1M8 18l-3 4M16 18l3 4'],
  civic: ['공공시설', '#b4d5e0', 'M2 9L12 3 22 9ZM5 12v6M12 12v6M19 12v6M2 21H22'],
  apartment: ['아파트', '#c2cbd7', 'M3 21V4H13V21M13 9H21V21H3M7 8H9M7 12H9M7 16H9M17 13v1M17 17v1'],
  building: ['건물', '#d0d9dc', 'M4 21H20M6 21V5L18 2V21M10 9H14M10 13H14M10 17H14'],
  peak: ['산', '#a0edaf', 'M2 20L10 4 15 13 18 9 23 20ZM7 10l3 2 3-2'],
  area: ['동네', '#dde7f5', 'M3 11L12 3 21 11M5 10V21H19V10M10 21V15H14V21'],
};

const compactFont = '600 13px "Pretendard Variable", sans-serif';
const focusFont = '700 15px "Pretendard Variable", sans-serif';
const metaFont = '600 11px "Pretendard Variable", sans-serif';

function measure(p, english, g) {
  if (p.english === english) return;
  p.english = english;
  const title = english ? window.__i18n.place(p.name) : p.name;
  p.category = english ? window.__i18n.en(types[p.kind][0]) : types[p.kind][0];
  function fit(font, available) {
    g.font = font;
    let text = title;
    if (g.measureText(text).width > available) {
      while (text && g.measureText(text + '…').width > available) text = text.slice(0, -1);
      text = text.trimEnd() + '…';
    }
    return { text, width: Math.ceil(g.measureText(text).width) };
  }
  p.compact = fit(compactFont, 199);
  p.focus = fit(focusFont, 190);
  g.font = metaFont;
  p.metaWidth = Math.ceil(g.measureText(p.category).width) + 54;
}

// Distances are ground ranges. Keep the readout steady as the camera follows the suit.
function distanceText(m) {
  return m < 995 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km';
}

function paint(sprite, point, english, distance, canvasHeight, anchor) {
  const [, accent, path] = types[point.kind];
  const focus = !!distance, w = point.width, h = focus ? 44 : 27;
  const g = sprite.material.map.image.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 256, canvasHeight);
  g.save();
  g.translate(128, anchor);
  const paper = '#fffdf5', ink = '#142329';
  const stem = focus ? 17 : 12;
  g.fillStyle = focus ? paper : 'rgba(17,30,36,.87)';
  g.shadowColor = 'rgba(0,12,20,.4)';
  g.shadowBlur = 5;
  g.shadowOffsetY = 2;
  g.beginPath();
  g.roundRect(-w / 2, -stem - h, w, h, focus ? 7 : 5);
  g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = paper;
  g.fillRect(-.5, -stem, 1, stem);
  g.beginPath();
  g.arc(0, 0, focus ? 3.5 : 2.5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 1;
  g.stroke();

  g.translate(-w / 2, -stem - h);
  const x = focus ? 38 : 29;
  if (focus) {
    g.fillStyle = '#496164';
    g.font = metaFont;
    g.fillText(point.category, x, 16);
    g.textAlign = 'right';
    g.fillText(distance, w - 11, 16);
    g.textAlign = 'left';
  }
  g.fillStyle = focus ? ink : '#fff';
  g.font = focus ? focusFont : compactFont;
  g.fillText((focus ? point.focus : point.compact).text, x, focus ? 34 : 18);
  const size = focus ? 21 : 15;
  g.translate(focus ? 9 : 8, (h - size) / 2);
  g.scale(size / 24, size / 24);
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = focus ? 1.8 : 2;
  g.strokeStyle = focus ? '#24585a' : accent;
  g.stroke(new Path2D(path));
  g.restore();
  sprite.material.map.needsUpdate = true;
  sprite.userData = point;
  sprite.english = english;
  sprite.distanceText = distance;
}

// Reading the window size makes the browser lay out the page. It changes only with a resize.
let winW = 0, winH = 0;
const sized = () => { winW = innerWidth; winH = innerHeight; };

export function createLayout(labels, points, heightAt, regional, addPlace, scene, v, canvasHeight, anchor) {
  const context = document.createElement('canvas').getContext('2d');
  let regionalCount = 0;
  sized();
  globalThis.addEventListener?.('resize', sized);
  const candidates = [], events = [];
  let close = [], seen = -1, seenRange = 0, seenX = 0, seenZ = 0;
  return function update(cam, cap, fly) {
    const rows = regional();
    while (regionalCount < (rows?.length || 0)) {
      const p = rows[regionalCount++];
      addPlace({ ...p, name: p.name.split(',')[0], kind: 'landmark' });
    }
    const W = winW, H = winH, small = W < 700 || H < 500;
    cap = Math.min(cap, labels.length, small ? 4 : fly ? 8 : 6);
    const scale = small ? .94 : 1;
    const unit = scale * 2 / (H * cam.projectionMatrix.elements[5]);
    const range = fly ? 5200 : 1500;
    const english = !!window.__i18n?.on;
    // The news overlay draws above these sprites. Reserve its projected bounds first.
    events.length = 0;
    for (const marker of scene.children) {
      if (!marker.visible || marker.name !== 'news-marker') continue;
      v.copy(marker.position).project(cam);
      if (v.z < -1 || v.z > 1) continue;
      events.push({ x: (1 + v.x) * W / 2, y: (1 - v.y) * H / 2,
        w: marker.scale.x * scale / unit, h: marker.scale.y * scale / unit });
    }
    candidates.length = 0;
    // thousands of places, a handful in range: the list of those within 200 m more than the range holds until the camera has gone 200 m
    if (seen !== points.length || seenRange !== range || Math.abs(cam.position.x - seenX) + Math.abs(cam.position.z - seenZ) > 200) {
      seen = points.length; seenRange = range; seenX = cam.position.x; seenZ = cam.position.z;
      close = points.filter(p => (seenX - p.x) ** 2 + (seenZ - p.z) ** 2 < (range + 200) ** 2);
    }
    for (const p of close) {
      const d = (cam.position.x - p.x) ** 2 + (cam.position.z - p.z) ** 2;
      if (d > range * range) continue;
      const y = heightAt(p.x, p.z) + (p.h || 22) + 6;
      v.set(p.x, y, p.z).project(cam);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
      p.left = (1 + v.x) * W / 2;
      p.top = (1 - v.y) * H / 2;
      p.y = y;
      p.range = Math.sqrt(d);
      const weight = p.kind === 'area' ? 5 : p.kind === 'building' ? 2 : p.kind === 'apartment' ? 1.4 : 1;
      p.score = (d + 10000) * weight * (p.active ? .73 : 1);
      candidates.push(p);
    }
    candidates.sort((a, b) => a.score - b.score);
    for (const s of labels) { s.userData.active = false; s.visible = false; }
    let n = 0;
    for (const p of candidates) {
      if (n >= cap) break;
      const x = p.left, y = p.top;
      if (y < (small ? 128 : 138) || y > H - (small ? 150 : 88)) continue;
      measure(p, english, context);
      const focus = n === 0;
      p.width = focus ? Math.max(p.focus.width, p.metaWidth) + 50 : p.compact.width + 39;
      const half = p.width * scale / 2;
      const height = (focus ? 61 : 39) * scale;
      const top = y - height;
      if (x < half + 6 || x > W - half - 6) continue;
      // Keep the minimap, speed, player and touch flight controls clear.
      if (x - half < (small ? 120 : 205) && y < (small ? 224 : 320)) continue;
      if (!small && x + half > W - 194 && top < 160) continue;
      if (small && x + half > W - 90 && y > H - 315) continue;
      if (Math.abs(x - W / 2) < half + 33 && y > H * .44 && top < H * .68) continue;
      if (events.some(e => Math.abs(e.x - x) < half + e.w / 2 + 6 &&
        Math.abs(e.y - y + height / 2) < height / 2 + 6 + e.h / 2)) continue;
      if (labels.some(s => s.visible && (s.userData.name === p.name ||
        (top < s.userData.top + 13 && y > s.userData.cardTop - 13 &&
         Math.abs(s.userData.left - x) < half + s.userData.width * scale / 2 + 16)))) continue;
      const s = labels.find(a => a.userData === p) || labels.find(a => !a.visible && !candidates.includes(a.userData))
        || labels.find(a => !a.visible);
      p.cardTop = top;
      const distance = focus ? distanceText(p.range) : '';
      if (s.userData !== p || s.english !== english || s.distanceText !== distance) paint(s, p, english, distance, canvasHeight, anchor);
      s.material.opacity = focus ? 1 : 1 - .21 * p.range / range;
      s.scale.set(256 * unit, canvasHeight * unit, 1);
      s.position.set(p.x, p.y, p.z);
      p.active = s.visible = true;
      n++;
    }
    return n;
  }
}
