// The island stretches share one draw. The Incheon approach and nearby
// port share a second. Terrain, loading and walls stay independent.
import { retire } from './assemble.js';

const island = new WeakMap(), port = new WeakMap();

function packet(THREE, parts, view) {
  const { x, z, data: ref } = view ?? parts[0];
  if (parts.length === 1 && parts[0].data) return parts[0];
  let length = 0, count = 0;
  for (const p of parts) { length += p.length; count += p.count; }
  if (length / 3 > 65535) throw new RangeError('Wolmi line vertex budget');
  const pos = new Float32Array(length), normals = new Int8Array(length), colors = new Uint8Array(length);
  const indices = new Uint16Array(count);
  const bounds = new THREE.Sphere(), part = new THREE.Sphere();
  let at = 0, k = 0;
  for (const p of parts) {
    // Keep a small, fixed local frame even if its first stretch has left.
    // Each new position is translated only once. Later joins are exact copies.
    const dx = p.x - x, dy = p.y - ref.y, dz = p.z - z;
    part.center.set(p.center[0] + dx, p.center[1] + dy, p.center[2] + dz);
    part.radius = p.radius;
    bounds.union(part);
    const d = p.data ?? ref, end = p.at + p.length;
    normals.set(d.normals.subarray(p.at, end), at);
    colors.set(d.colors.subarray(p.at, end), at);
    const shift = (at - p.at) / 3;
    for (let j = p.start; j < p.start + p.count; ++j) indices[k++] = d.indices[j] + shift;
    if (p.data) for (let j = 0; j < p.length; j += 3) {
      pos[at+j] = d.pos[j] + dx;
      pos[at+j+1] = d.pos[j+1] + dy;
      pos[at+j+2] = d.pos[j+2] + dz;
    }
    else pos.set(d.pos.subarray(p.at, end), at);
    at += p.length;
  }
  return { x, z, data: { pos, normals, colors, indices, y: ref.y, side: ref.side,
    roughness: ref.roughness, center: bounds.center.toArray(), radius: bounds.radius } };
}

function line(THREE, scene, draw, lines) {
  const parts = new Map();
  let view;
  function redraw() {
    const group = [...parts.values()];
    let next;
    if (group.length) {
      const { x, z, data } = packet(THREE, group, view);
      const site = { id: 'line', x, z };
      const clear = draw(THREE, scene, site, data, [...parts.keys()]);
      next = { x, z, data, clear };
      // Retain offsets in the displayed arrays. No duplicate worker packets.
      let at = 0, start = 0;
      for (const p of group) {
        if (p.data && p.data !== data) retire(p.data);
        p.data = null;
        p.at = at; at += p.length;
        p.start = start; start += p.count;
      }
    }
    if (view) { view.clear(); retire(view.data); }
    view = next;
    if (!view) lines.delete(scene);
  }
  return {parts, redraw};
}

export function joinLine(THREE, scene, {section, x, z}, data, draw) {
  const lines = section === 0 || section === 'silo' ? port : island;
  const track = lines.get(scene) ?? line(THREE, scene, draw, lines);
  const current = { x, z, data, y:data.y, center:data.center, radius:data.radius,
    at:0, start:0, length:data.pos.length, count:data.indices.length };
  const last = track.parts.get(section);
  track.parts.set(section, current);
  try { track.redraw(); }
  catch (e) {
    if (last) track.parts.set(section, last);
    else track.parts.delete(section);
    retire(data);
    throw e;
  }
  lines.set(scene, track);
  return leaving => {
    // A better terrain reading can replace this stretch before its old visit retires.
    if (track.parts.get(section) !== current) return;
    track.parts.delete(section);
    if (leaving) leaving.redraw.add(track.redraw);
    else track.redraw();
  };
}
