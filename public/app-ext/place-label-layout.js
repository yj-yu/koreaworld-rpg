// Paths use a 24px grid. The same silhouette identifies each category in both languages.
const types = {
  landmark: ['명소', '#f4d29a', 'M12 22S4 15 4 9a8 8 0 1 1 16 0c0 6-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
  station: ['지하철', '#71e7db', 'M5 16V6Q5 3 9 3H15Q19 3 19 6V16Q19 18 17 18H7Q5 18 5 16ZM5 11H19M8 15h1M15 15h1M8 18l-3 4M16 18l3 4'],
  civic: ['공공시설', '#b4d5e0', 'M2 9L12 3 22 9ZM5 12v6M12 12v6M19 12v6M2 21H22'],
  apartment: ['아파트', '#c2cbd7', 'M3 21V4H13V21M13 9H21V21H3M7 8H9M7 12H9M7 16H9M17 13v1M17 17v1'],
  building: ['건물', '#d0d9dc', 'M4 21H20M6 21V5L18 2V21M10 9H14M10 13H14M10 17H14'],
  peak: ['산', '#a0edaf', 'M2 20L10 4 15 13 18 9 23 20ZM7 10l3 2 3-2'],
  goal: ['목적지', '#8ff0c4', 'M5 22V3M5 4H19L15 9 19 14H5'],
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

const CHUNK = 500, SETTLE = 350, FADE = 180;

// Does the outline of a building cut the line of sight from (ax, ay, az) to (bx, by, bz)?
function cuts(b, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dz = bz - az, dy = by - ay;
  let lo = 0, hi = 1;
  if (dx) {
    const t = (b.x0 - ax) / dx, u = (b.x1 - ax) / dx;
    lo = Math.max(lo, Math.min(t, u)); hi = Math.min(hi, Math.max(t, u));
  } else if (ax < b.x0 || ax > b.x1) return false;
  if (dz) {
    const t = (b.z0 - az) / dz, u = (b.z1 - az) / dz;
    lo = Math.max(lo, Math.min(t, u)); hi = Math.min(hi, Math.max(t, u));
  } else if (az < b.z0 || az > b.z1) return false;
  if (lo > hi) return false;
  if (Math.min(ay + dy * lo, ay + dy * hi) >= b.top) return false;
  const q = b.pts;
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
    const ex = q[i] - q[j], ez = q[i + 1] - q[j + 1], det = dx * ez - dz * ex;
    if (Math.abs(det) < 1e-9) continue;
    const ox = q[j] - ax, oz = q[j + 1] - az;
    const t = (ox * ez - oz * ex) / det, u = (ox * dz - oz * dx) / det;
    if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    const y = ay + dy * t;
    if (y < b.top && !(y < b.low)) return true;
  }
  return false;
}

// The place itself must not hide its own label: how far its own walls reach from the point.
const reach = p => p.kind === 'station' || p.kind === 'peak' ? 15 : p.r ? Math.min(120, p.r + 30) : 50;

export function hidden(p, eye, collider, boxes, heightAt) {
  const { x: ax, y: ay, z: az } = eye, dx = p.x - ax, dz = p.z - az, L = Math.hypot(dx, dz), own = reach(p);
  const wall = b => b.pts && !(p.x > b.x0 - own && p.x < b.x1 + own && p.z > b.z0 - own && p.z < b.z1 + own) &&
    cuts(b, ax, ay, az, p.x, p.y, p.z);
  let last = '';
  for (let s = 0, n = Math.ceil(L / 100); s <= n; s++) {
    const key = Math.floor((ax + dx * s / n) / CHUNK) + ',' + Math.floor((az + dz * s / n) / CHUNK);
    if (key === last) continue;
    last = key;
    if (collider?.byChunk.get(key)?.some(wall)) return true;
  }
  if (boxes.some(wall)) return true;
  if (L > 200) for (let t = .06; t < .95; t += .06)
    if (heightAt(ax + dx * t, az + dz * t) > ay + (p.y - ay) * t) return true;
  return false;
}

// Where the player is going: a place chosen on the map or phone, a task, or the next stop of the day.
function goalOf(G) {
  const map = G?.map, pin = G?.npc?.life?.pin;
  for (const g of [map?.dest, map?.phoneGoal, map?.mission?.(), pin?.via || pin]) {
    const name = g && (g.label || g.targetName || g.name);
    if (name && Number.isFinite(g.x + g.z)) return { x: g.x, z: g.z, name: g === pin?.via ? name.replace(/역$/, '') + '역' : name };
  }
  return null;
}

// Few labels, only for where the player is heading: the goal, and the one place straight ahead
// that can really be seen (two in flight). Turning past a place does not flash its name.
export function createLayout(labels, points, heightAt, regional, addPlace, scene, v, canvasHeight, anchor) {
  const context = document.createElement('canvas').getContext('2d');
  let regionalCount = 0;
  sized();
  globalThis.addEventListener?.('resize', sized);
  const candidates = [], events = [], picked = [], goal = { kind: 'goal' };
  let close = [], boxes = [], seen = -1, seenBoxes = -1, seenRange = 0, seenX = 0, seenZ = 0, frame = 0;
  return function update(cam, cap, fly) {
    const rows = regional();
    while (regionalCount < (rows?.length || 0)) {
      const p = rows[regionalCount++];
      addPlace({ ...p, name: p.name.split(',')[0], kind: 'landmark' });
    }
    const W = winW, H = winH, small = W < 700 || H < 500, now = performance.now();
    const G = window.__game, collider = G?.streamer?.collider, eye = cam.position;
    const E = cam.projectionMatrix.elements;
    const scale = small ? .94 : 1;
    const unit = scale * 2 / (H * E[5]);
    const range = fly ? 5200 : 1500;
    const cone = fly ? .5 : .3; // tangent of the angle off the middle of the view
    const english = !!window.__i18n?.on;
    frame++;
    // The news overlay draws above these sprites. Reserve its projected bounds first.
    events.length = 0;
    for (const marker of scene.children) {
      if (!marker.visible || marker.name !== 'news-marker') continue;
      v.copy(marker.position).project(cam);
      if (v.z < -1 || v.z > 1) continue;
      events.push({ x: (1 + v.x) * W / 2, y: (1 - v.y) * H / 2,
        w: marker.scale.x * scale / unit, h: marker.scale.y * scale / unit });
    }
    for (const z of scene.userData?.hud || []) events.push(z); // numbers of the suit's first person view
    candidates.length = picked.length = 0;
    // thousands of places, a handful in range: the list of those within 200 m more than the range holds until the camera has gone 200 m
    const extra = collider?.extra || [];
    if (seen !== points.length || seenBoxes !== extra.length || seenRange !== range || Math.abs(eye.x - seenX) + Math.abs(eye.z - seenZ) > 200) {
      seen = points.length; seenBoxes = extra.length; seenRange = range; seenX = eye.x; seenZ = eye.z;
      const far = range + 200;
      close = points.filter(p => (seenX - p.x) ** 2 + (seenZ - p.z) ** 2 < far ** 2);
      boxes = extra.filter(b => b.x1 > seenX - far && b.x0 < seenX + far && b.z1 > seenZ - far && b.z0 < seenZ + far);
    }
    // Screen position of a point. Tall places close by are named on the wall in view, not above the screen.
    const nameLine = Math.max(H * .3, small ? 136 : 146);
    function locate(p, top) {
      p.y = top;
      v.set(p.x, top, p.z).project(cam);
      if (v.z < -1 || v.z > 1) return false;
      if ((1 - v.y) * H / 2 < nameLine && p.range < 400 && p.kind !== 'peak') {
        const a = cam.matrixWorldInverse.elements, ndc = 1 - 2 * nameLine / H;
        const up = a[1] * p.x + a[9] * p.z + a[13], back = a[2] * p.x + a[10] * p.z + a[14];
        // E[5] * viewY = ndc * -viewZ
        const y = -(E[5] * up + ndc * back) / (E[5] * a[5] + ndc * a[6]);
        if (!(y > heightAt(p.x, p.z) + 3 && y < top)) return false;
        p.y = y;
        v.set(p.x, y, p.z).project(cam);
      }
      p.left = (1 + v.x) * W / 2;
      p.top = (1 - v.y) * H / 2;
      return Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
    }
    const to = goalOf(G);
    let aim = false;
    if (to) {
      if (goal.name !== to.name) { goal.name = to.name; goal.english = undefined; }
      goal.x = to.x; goal.z = to.z;
      goal.range = Math.hypot(eye.x - to.x, eye.z - to.z);
      aim = goal.range > 60 && locate(goal, heightAt(to.x, to.z) + 12);
      if (aim) candidates.push(goal);
    }
    // Most places are behind or far to the side. Drop those before the exact projection.
    const M = cam.matrixWorld.elements, fx = -M[8], fz = -M[10], steep = fx * fx + fz * fz < .1;
    for (const p of close) {
      const dx = p.x - eye.x, dz = p.z - eye.z, along = dx * fx + dz * fz;
      if (!steep && !p.active && (along < 0 || Math.abs(dx * fz - dz * fx) > along * 1.6)) continue;
      if (p.kind === 'area' && !fly) continue; // the place card already names the neighbourhood
      const d = dx * dx + dz * dz;
      if (d > range * range || to && (to.x - p.x) ** 2 + (to.z - p.z) ** 2 < 3600) continue;
      p.range = Math.sqrt(d);
      if (!locate(p, heightAt(p.x, p.z) + (p.h || 22) + 6)) continue;
      const off = Math.abs(v.x) / E[0] / cone;
      if (off > (p.active ? 1.4 : 1)) continue;
      const weight = p.kind === 'area' ? 5 : p.kind === 'building' ? 2 : p.kind === 'apartment' ? 1.4 : 1;
      p.score = (d + 10000) * weight * (1 + 2 * off * off) * (p.active ? .5 : 1);
      candidates.push(p);
    }
    goal.score = -1;
    candidates.sort((a, b) => a.score - b.score);
    cap = Math.min(cap, labels.length, (fly ? 2 : 1) + aim);
    for (const s of labels) { s.userData.active = false; s.visible = false; }
    let n = 0, looks = 0, ahead = 0, shown = 0;
    for (const p of candidates) {
      if (n >= cap) break;
      if (p !== goal && ahead >= (fly ? 2 : 1)) break;
      const x = p.left;
      let y = p.top;
      if (y < (small ? 128 : 138) || y > H - (small ? 150 : 88)) continue;
      measure(p, english, context);
      const focus = n === 0;
      p.width = focus ? Math.max(p.focus.width, p.metaWidth) + 50 : p.compact.width + 39;
      const half = p.width * scale / 2;
      const height = (focus ? 61 : 39) * scale;
      if (x < half + 6 || x > W - half - 6) continue;
      if (Math.abs(x - W / 2) < half + 33 && y > H * .44 && y - height < H * .68) {
        // Straight ahead is where the player stands: lift the name above the head,
        // unless that takes it off its place. The goal is always worth it.
        if (p !== goal && y - H * .44 > 60) continue;
        y = H * .44;
        v.set(p.x, p.y, p.z).project(cam);
        v.set(v.x, 1 - 2 * y / H, v.z).unproject(cam);
      } else v.set(p.x, p.y, p.z);
      const top = y - height;
      // Keep the minimap, speed, player and touch flight controls clear.
      if (x - half < (small ? 120 : 205) && y < (small ? 224 : 320)) continue;
      if (!small && x + half > W - 194 && top < 160) continue;
      if (small && x + half > W - 90 && y > H - 315) continue;
      if (events.some(e => Math.abs(e.x - x) < half + e.w / 2 + 6 &&
        Math.abs(e.y - y + height / 2) < height / 2 + 6 + e.h / 2)) continue;
      if (picked.some(o => o.name === p.name ||
        (top < o.top + 13 && y > o.cardTop - 13 &&
         Math.abs(o.left - x) < half + o.width * scale / 2 + 16))) continue;
      // A name on the wall of another building tells nothing. Look again a few times a second.
      if (p !== goal) {
        if (!(now - p.looked < 300)) {
          if (looks++ > 2) continue;
          p.looked = now;
          p.hidden = hidden(p, eye, collider, boxes, heightAt);
        }
        if (p.hidden) continue;
        ahead++;
      }
      if (p.frame !== frame - 1) p.since = now;
      p.frame = frame;
      p.top = y;
      p.cardTop = top;
      picked.push(p);
      n++;
      if (now - p.since < SETTLE) continue;
      const s = labels.find(a => a.userData === p) || labels.find(a => !a.visible && !candidates.includes(a.userData))
        || labels.find(a => !a.visible);
      const distance = focus ? distanceText(p.range) : '';
      if (s.userData !== p || s.painted !== p.name || s.english !== english || s.distanceText !== distance) paint(s, p, english, distance, canvasHeight, anchor);
      s.painted = p.name;
      s.material.opacity = (focus ? 1 : 1 - .21 * Math.min(1, p.range / range)) * Math.min(1, (now - p.since - SETTLE) / FADE + .2);
      s.scale.set(256 * unit, canvasHeight * unit, 1);
      s.position.copy(v);
      p.active = s.visible = true;
      shown++;
    }
    return shown;
  }
}
