import { neutral } from './rig.js';
import { players } from './players.js';
import { prepare, silhouette } from './screen.js';
import { lookup } from './venues.js';
import { checkMarch } from './parade-log.js';
import { paradeDrawing } from './parade-art.js';
import { replayParade } from './procession.js';
import { readSampler } from './loom-register.js';
import { fabricSample } from './loom-view.js';
import { curtainOf } from './cloth-book.js';
import { hangCloth } from './cloth-art.js';
import { exhibits } from './gallery-calls.js';
import { floorDrawing } from './gallery-floor.js';
import { retrace } from './exhibition.js';

export function filmTimeline(work) {
  const shots = [];
  let duration = 0;
  function append(type, length, clip = null) {
    shots.push({ type, start: duration, length, clip });
    duration += length;
  }
  append('title', 1800);
  for (const clip of work.review.rows) {
    const row = clip.row;
    const march = checkMarch(row.textile?.slip);
    if (march) append('march', 1200 + 420 * march.state.beat, clip);
    else if (row.gallery) append('gallery', 3600, clip);
    else if (row.to) append('travel', 2400 * row.days, clip);
    else if (row.letter) append('mail', 2800, clip);
    else if (row.action === 'mend') append('quiet', 2200, clip);
    else append('stage', 3400, clip);
  }
  append('end', 3600);
  function sample(time) {
    const tick = Number.isFinite(time) ? Math.max(0, Math.min(time, duration)) : 0;
    const index = tick === duration ? shots.length - 1 : shots.findIndex(s => tick < s.start + s.length);
    const shot = shots[index];
    const local = tick - shot.start;
    const u = local / shot.length;
    const fade = Math.min(1, local / 220, index + 1 === shots.length ? 1 : (shot.length - local) / 220);
    return { ...shot, index, local, u, tick, fade };
  }
  return { shots, duration, sample };
}

function scenery(id) {
  if (['pier', 'island', 'cliff', 'bay'].includes(id)) return 'wharf';
  if (['loom', 'paper', 'tiles'].includes(id)) return 'loom';
  if (['pine', 'ridge', 'pass'].includes(id)) return 'forest';
  if (['sun', 'arch'].includes(id)) return 'moon';
  return 'river';
}

export function stagePose(frame, second = false) {
  const wave = Math.sin(frame.u * Math.PI * 4);
  const bow = Math.sin(frame.u * Math.PI);
  const active = frame.type !== 'quiet';
  const angle = second ? -1 : 1;
  const cast = frame.clip.row.crew?.cast;
  return {
    ...neutral,
    x: -4 + 2.6 * bow,
    y: active ? -.45 * Math.abs(wave) : .5,
    depth: second ? 0 : 1,
    lean: active ? angle * wave : 2 * bow,
    light: 2 * wave,
    neck: active ? 2 * Math.cos(frame.u * Math.PI * 4) : -bow,
    wing: cast ? 3 * angle * bow : 1.8 * wave,
    tip: -2 * wave * angle,
    tail: 2 * bow,
    step: active ? wave * 2.5 : 0,
  };
}

function rain(ctx, sky, time) {
  if (!['rain','wind','frost'].includes(sky)) return;
  ctx.save();
  ctx.lineWidth = sky === 'frost' ? 4 : 2;
  ctx.strokeStyle = sky === 'wind' ? '#ffdd8b70' : '#f2ffff9e';
  const dx = sky === 'wind' ? 28 : sky === 'rain' ? -4 : 1;
  const dy = sky === 'rain' ? 14 : 2;
  for (let i = 0; i < 52; i++) {
    const x = (i * 173 + 900 + dx * time / 60) % 880 - 40;
    const y = (i * 57 + dy * time / 50) % 470 - 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.restore();
}

function travel(ctx, frame) {
  const { from, to, mode } = frame.clip.row;
  const start = lookup.get(from), end = lookup.get(to);
  const point = house => [120 + house.x * .88, 32 + house.y * .47];
  const [x, y] = point(start), [u, v] = point(end);
  const phase = frame.u * frame.u * (3 - 2 * frame.u);
  ctx.fillStyle = '#17172bde';
  ctx.fillRect(45, 25, 710, 382);
  for (const town of lookup.values()) {
    const [a, b] = point(town);
    ctx.fillStyle = town === start || town === end ? '#ffc773' : '#625569';
    ctx.beginPath();
    ctx.arc(a, b, town === start || town === end ? 9 : 5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = '#ffd7a1';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(x + (u - x) * phase, y + (v - y) * phase);
  if (x > u) ctx.scale(-1, 1);
  const ferry = mode === 'ship';
  const train = mode === 'train';
  ctx.fillStyle = ferry ? '#6ae2d1' : train ? '#c4bbef' : '#f39175';
  ctx.fillRect(-26, -24, 52, 22);
  ctx.fillStyle = '#402e46';
  for (let i = -22; i < 22; i += 12) ctx.fillRect(i, -20, 8, 8);
  if (ferry) {
    ctx.fillStyle = '#fff1b8';
    ctx.beginPath();
    ctx.moveTo(-38, -6);
    ctx.lineTo(40, -6);
    ctx.lineTo(25, 7);
    ctx.lineTo(-22, 7);
    ctx.closePath();
    ctx.fill();
  } else {
    if (train) {
      ctx.fillStyle = '#c4bbef';
      ctx.fillRect(-61, -24, 30, 22);
    }
    ctx.fillStyle = '#ffe1a7';
    for (const i of [-16, 16]) {
      ctx.beginPath();
      ctx.arc(i, -1, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}

function envelope(ctx, u) {
  const phase = Math.sin(u * Math.PI);
  ctx.save();
  ctx.translate(400, 242);
  ctx.rotate(-.1 * phase);
  ctx.fillStyle = '#91412f';
  ctx.fillRect(-110, -50, 220, 115);
  ctx.fillStyle = '#fff1bc';
  ctx.fillRect(-94, -46 - 88 * phase, 188, 100);
  ctx.fillStyle = '#81584a';
  for (let i = 0; i < 4; i++) ctx.fillRect(-76, -25 - 88 * phase + 16 * i, 144 - i * 12, 2);
  ctx.fillStyle = '#e0a75f';
  ctx.beginPath();
  ctx.moveTo(-110, -50);
  ctx.lineTo(0, 14);
  ctx.lineTo(110, -50);
  ctx.lineTo(110, 65);
  ctx.lineTo(-110, 65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function projector(canvas, work, t) {
  const ctx = canvas.getContext('2d');
  const aux = document.createElement('canvas');
  const assets = work.review.rows.map(({ row }) => ({
    march: checkMarch(row.textile?.slip),
    quilt: curtainOf(row.textile?.quilt),
    strip: readSampler(row.textile?.weave),
  }));
  function title(frame) {
    const last = frame.type === 'end';
    ctx.fillStyle = '#271c34e0';
    ctx.fillRect(65, 90, 670, 270);
    ctx.strokeStyle = '#edc682';
    ctx.strokeRect(73, 98, 654, 254);
    ctx.fillStyle = '#ffe2ad';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 40px serif';
    ctx.fillText(t(...work.call.title), 400, 175, 602);
    ctx.font = '24px sans-serif';
    ctx.fillText(last ? '★'.repeat(work.review.stars) : t('순회 그림자극단', 'Touring shadow theatre'), 400, 242);
    const places = [...work.review.places].map(id => t(...lookup.get(id).city));
    ctx.fillText(places.join(' / '), 400, 300, 590);
  }
  function onStage(frame, set, media) {
    if (media.quilt) hangCloth(ctx, media.quilt, frame.local);
    if (media.strip) {
      const { order, state } = media.strip;
      const side = Math.min(240 / order.spec.warp.length, 130 / order.spec.rows.length);
      fabricSample(ctx, 400 - order.spec.warp.length * side / 2, 34, side, order.spec, state);
    }
    for (const second of [false, true]) {
      if (second && !frame.clip.row.crew && !frame.clip.row.show) break;
      ctx.save();
      if (second) {
        ctx.translate(800, 0);
        ctx.scale(-1, 1);
      }
      const model = players[(frame.clip.index + Number(second)) % players.length];
      silhouette(ctx, stagePose(frame, second), model, set, false);
      ctx.restore();
    }
  }
  return frame => {
    const set = scenery(frame.clip?.town || work.state.origin);
    const media = assets[frame.index - 1];
    ctx.setTransform(canvas.width / 800, 0, 0, canvas.height / 450, 0, 0);
    ctx.drawImage(prepare(canvas, set), 0, 0, 800, 450);
    ctx.save();
    if (!frame.clip) title(frame);
    else if (frame.type === 'travel') travel(ctx, frame);
    else if (frame.type === 'mail') envelope(ctx, frame.u);
    else if (frame.type === 'march') {
      const { scene, state } = media.march;
      if (aux.width !== 760) { aux.width = 760; aux.height = 562; }
      const n = Math.max(0, Math.min(state.beat, Math.floor((frame.local - 300) / 420)));
      const beat = replayParade(scene.map, state.code.slice(0, n));
      paradeDrawing(aux, scene.map, beat, 0, null, -1);
      ctx.drawImage(aux, 140, 26, 520, 384);
    } else if (frame.type === 'gallery') {
      const { house } = frame.clip.row.gallery;
      const path = frame.clip.row.action.split('~')[1];
      if (aux.width !== 800) { aux.width = 800; aux.height = 450; }
      const plan = exhibits.get(house).plan;
      const walk = retrace(plan, path.slice(0, Math.floor(frame.u * (path.length + 2))));
      floorDrawing(aux, plan, walk);
      ctx.drawImage(aux, 82, 40, 636, 358);
    } else onStage(frame, set, media);
    if (frame.clip) rain(ctx, frame.clip.sky, frame.local);
    ctx.fillStyle = 'rgba(15,12,28,' + (1 - frame.fade) + ')';
    ctx.fillRect(0, 0, 800, 450);
    ctx.restore();
  };
}
