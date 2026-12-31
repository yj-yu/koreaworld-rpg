// Main gate music fountain, OSM node 9039622654 (ODbL). Estimated radius,
// jets and paving. Water only. Seoul Facilities Corporation, water.jsp and
// 2026 notice 8690. Occasional cancellations and temporary hours are unknown.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { gameDay, gameWeekday } from '../lib/game-day.js';
import { holidayOf } from '../lib/kr-holidays.js';

import { entrance, fountain, wayfinding, directions } from './neungdong/entrance.js';
import { surfaces } from './neungdong/avenue.js';
import { compact, indexCorners } from './neungdong/indexed.js';
import { finish } from './neungdong/finish.js';

const X = 8842,
  Z = 1882,
  R = 16;
const { sin, floor } = Math;
const hours = [12, 14, 16, 17, 18, 19];
export function running(day, weekday, holiday, hour, wet) {
  const md = day.slice(5);
  if (wet || weekday === 2 || md < '03-15' || md > '10-31' || hour % 1 >= 0.5) return false;
  return hours.includes(floor(hour)) || ((weekday === 0 || holiday) && floor(hour) === 10);
}

export async function create(ctx) {
  const { scene, signal } = ctx,
    g = ctx.G();
  await Promise.all([8800, 9020].flatMap((x) => [1882, 2020].map((z) => g.streamer.ensureArrivalGround?.(x, z))));
  if (signal.aborted) return;
  const S = ctx.sculpt(),
    J = ctx.sculpt(),
    T = ctx.THREE,
    H = (x, z) => g.heightAt(x, z),
    base = H(X, Z) + 0.45;
  const { paint, apply } = surfaces(S);
  const spans = [];
  const walls = entrance(S, H, paint, spans);
  walls.push(fountain(S, J, H, paint, X, Z, R, base));
  const panels = wayfinding(S, H);
  const basin = ctx.mesh(S, 'children-basin'),
    jets = ctx.mesh(J, 'children-jets');
  apply(basin.geometry.attributes.color.array);
  const map = directions(T, basin.geometry, panels);
  compact(T, basin, 8820, 1920);
  const time = { value: 0 };
  basin.material = new T.MeshLambertMaterial({ map, vertexColors: true });
  finish(basin.material, false, time);
  indexCorners(T, jets.geometry);
  jets.position.set(X, base, Z);
  jets.castShadow = false;
  const coll = g.streamer.collider;
  const poll = () => {
    jets.visible = running(gameDay(), gameWeekday(), !!holidayOf(), ctx.hour, ['rain', 'storm', 'snow'].includes(g.weather?.mode));
  };
  let t = 0;
  poll();
  const registry = solidsOf(coll);
  const boards = spans.map(({ parts, x, z, fx, fz }) => {
    const deck = registry.add(parts);
    registry.move(deck, x, 0, z, fx, fz);
    return deck;
  });
  coll.addExtra(walls);
  scene.add(basin, jets);
  return {
    poll,
    tick(dt) {
      time.value = (time.value + dt) % 4096;
      if (jets.visible) {
        t += dt;
        jets.scale.y = 0.73 + 0.19 * sin(t * 1.54) + 0.08 * sin(t * 3.47);
      }
    },
    dispose() {
      coll.removeExtra(walls);
      for (const deck of boards) registry.remove(deck);
      scene.remove(basin, jets);
      basin.geometry.dispose();
      basin.material.dispose();
      map.dispose();
      jets.geometry.dispose();
    },
  };
}
