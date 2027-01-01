// North-up diagram of a single connected section. The line remains north-up
// when travel is reversed. Only the distance axis and start/finish swap.
import { chartHeight, chartSeek, drawProfile } from './profile-chart.js';

const navy = '#102137';
const white = '#eff8ff';
const gold = '#ffcf63';
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function fitPlan(section, width, height) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  function include(lon, lat) {
    west = Math.min(west, lon);
    south = Math.min(south, lat);
    east = Math.max(east, lon);
    north = Math.max(north, lat);
  }
  for (const [lon, lat] of section.points) include(lon, lat);
  // Keep fit stable when the player filters the visible stops.
  for (const stop of section.stops || []) include(stop.lon, stop.lat);
  const lat0 = (south + north) / 2, lon0 = (west + east) / 2;
  const ky = 111195.08, kx = ky * Math.cos(lat0 * Math.PI / 180);
  const scale = Math.min((width - 52) / Math.max(1, (east - west) * kx),
    (height - 51) / Math.max(1, (north - south) * ky));
  const project = (lon, lat) => [
    width / 2 - 9 + (lon - lon0) * kx * scale,
    height / 2 - 8 - (lat - lat0) * ky * scale,
  ];
  const line = section.points.map(([lon, lat]) => project(lon, lat));
  return { project, line, scale };
}

// Project onto segments, not just vertices. On a crossing, keep the closest
// matching position to the current cursor when the screen distance ties.
export function planSeek(line, marks, x, y, current) {
  let best = Infinity, result = null;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const dx = line[i][0] - ax, dy = line[i][1] - ay;
    const norm = dx * dx + dy * dy;
    if (!norm) continue;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / norm, 0, 1);
    const square = (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2;
    const along = marks[i - 1] + t * (marks[i] - marks[i - 1]);
    if (square < best - .01 ||
        (Math.abs(square - best) <= .01 && Math.abs(current - along) < Math.abs(current - result))) {
      best = square;
      result = along;
    }
  }
  return best <= 18 ** 2 ? result : null;
}

function scaleAndCompass(ctx, width, height, scale) {
  const target = Math.min(80, width / 4) / scale;
  const base = 10 ** Math.floor(Math.log10(target));
  const metres = [5, 2, 1].find(n => n * base <= target) * base;
  const end = 14 + metres * scale;
  ctx.fillStyle = ctx.strokeStyle = white;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, height - 15);
  ctx.lineTo(14, height - 11);
  ctx.lineTo(end, height - 11);
  ctx.lineTo(end, height - 15);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(metres >= 1000 ? metres / 1000 + ' km' : metres + ' m', end + 7, height - 13);
  const x = width - 18;
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('N', x, 15);
  ctx.beginPath();
  ctx.moveTo(x, 24);
  ctx.lineTo(x + 6, 41);
  ctx.lineTo(x, 37);
  ctx.lineTo(x - 6, 41);
  ctx.closePath();
  ctx.fill();
}

function dot(ctx, point, radius, fill, outline, stroke = 1.5) {
  ctx.beginPath();
  ctx.arc(point[0], point[1], radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = stroke;
  ctx.stroke();
}

function drawPlan(ctx, width, height, section, plan, state, reverse, color) {
  const { loM, hiM, cursorM, stops } = state;
  const { line, project, scale } = plan;
  const { lengthM, marks, at } = section;
  const start = reverse ? lengthM - hiM : loM;
  const end = reverse ? lengthM - loM : hiM;
  const a = project(...at(start)), b = project(...at(end));
  ctx.save();
  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, width, height);
  ctx.lineJoin = ctx.lineCap = 'round';

  if (start > 0 || end < lengthM) {
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(...line[0]);
    for (let i = 1; i < line.length; i++) ctx.lineTo(...line[i]);
    ctx.strokeStyle = '#8398af';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.moveTo(...a);
  for (let i = 1; i + 1 < marks.length; i++) {
    if (marks[i] > start && marks[i] < end) ctx.lineTo(...line[i]);
  }
  ctx.lineTo(...b);
  ctx.lineWidth = 7;
  ctx.strokeStyle = navy;
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = color;
  ctx.stroke();

  for (const pin of stops) {
    const mark = pin.markM ?? (reverse ? lengthM - pin.alongM : pin.alongM);
    const tint = mark >= loM && mark <= hiM ? white : '#94abc0';
    dot(ctx, project(pin.lon, pin.lat), 3.2, tint, navy);
  }

  const first = reverse ? b : a, last = reverse ? a : b;
  // A circle inside a square keeps both markers visible on closed loops.
  ctx.fillStyle = white;
  ctx.fillRect(last[0] - 6, last[1] - 6, 12, 12);
  ctx.fillStyle = navy;
  ctx.fillRect(last[0] - 3, last[1] - 3, 6, 6);
  dot(ctx, first, 4.5, color, white, 2);
  const cursor = project(...at(reverse ? lengthM - cursorM : cursorM));
  dot(ctx, cursor, 9, '#ffcf6326', gold, 1.5);
  dot(ctx, cursor, 4.5, gold, navy);
  scaleAndCompass(ctx, width, height, scale);
  ctx.restore();
}

export function createDiagram(host, section, { cycling = false, reverse = false, onSeek } = {}) {
  const canvas = host.ownerDocument.createElement('canvas');
  // An adjacent native slider supplies the equivalent keyboard interaction.
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;border-radius:12px;touch-action:pan-y pinch-zoom;cursor:crosshair';
  const ctx = canvas.getContext('2d', { alpha: false });
  const { lengthM, profile } = section;
  const color = cycling ? '#63ebc1' : '#6bcaff';
  const state = { cursorM: 0, loM: 0, hiM: lengthM, stops: [] };
  const original = m => reverse ? lengthM - m : m;
  let width, height, total, plan, frame = null, closed = false, pointer = null;
  let tap = null;

  function paint() {
    frame = null;
    if (closed || !plan) return;
    drawPlan(ctx, width, height, section, plan, state, reverse, color);
    if (profile?.length) {
      ctx.save();
      ctx.translate(0, height);
      drawProfile(ctx, width, section, state, reverse, color);
      ctx.restore();
    }
  }
  function invalidate() {
    if (frame === null && !closed) frame = requestAnimationFrame(paint);
  }
  function resize() {
    if (closed) return;
    const size = canvas.clientWidth;
    if (!size || size === width) return;
    width = Math.max(150, size);
    height = clamp(Math.round(width * .6), 205, 245);
    total = height + (profile?.length ? chartHeight : 0);
    // Cap the backing store independently of screen density and CSS width.
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75, 1100 / width);
    canvas.style.height = total + 'px';
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.max(1, Math.round(total * ratio));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / total, 0, 0);
    plan = fitPlan(section, width, height);
    invalidate();
  }

  function local(e) {
    const box = canvas.getBoundingClientRect();
    return [(e.clientX - box.left) * width / box.width, (e.clientY - box.top) * total / box.height];
  }
  function press(e) {
    if (!plan || pointer !== null || e.button !== 0 || !e.isPrimary) return;
    const [x, y] = local(e);
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    if (profile?.length && y >= height) {
      onSeek?.(chartSeek(x, width, lengthM));
      return;
    }
    // A vertical swipe on the map should scroll the panel without seeking.
    tap = [x, y];
  }
  function drag(e) {
    if (e.pointerId !== pointer || closed || tap) return;
    const [x] = local(e);
    onSeek?.(chartSeek(x, width, lengthM));
  }
  function release(e) {
    if (pointer !== e.pointerId) return;
    pointer = null;
    const start = tap;
    tap = null;
    if (!start || e.type !== 'pointerup') return;
    const [x, y] = local(e);
    if (Math.hypot(x - start[0], y - start[1]) > 8) return;
    const selected = planSeek(plan.line, section.marks, x, y, original(state.cursorM));
    if (selected !== null) onSeek?.(clamp(Math.round(original(selected)), 0, lengthM));
  }
  const events = {
    pointerdown: press, pointermove: drag, pointerup: release,
    pointercancel: release, lostpointercapture: release,
  };
  for (const [type, fn] of Object.entries(events)) canvas.addEventListener(type, fn);
  host.append(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    update({ cursorM, loM, hiM, stops }) {
      if (closed) return;
      if (Number.isFinite(cursorM)) state.cursorM = clamp(cursorM, 0, lengthM);
      if (Number.isFinite(loM)) state.loM = clamp(loM, 0, lengthM);
      if (Number.isFinite(hiM)) state.hiM = clamp(hiM, 0, lengthM);
      if (Array.isArray(stops)) state.stops = stops;
      invalidate();
    },
    destroy() {
      if (closed) return;
      closed = true;
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
      for (const [type, fn] of Object.entries(events)) canvas.removeEventListener(type, fn);
      if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      canvas.remove();
      canvas.width = canvas.height = 0;
      plan = null;
      state.stops = [];
    },
  };
}
