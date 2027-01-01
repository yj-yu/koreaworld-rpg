// Both the helper and the page read the same survey points. Only metres and
// arrays travel between them. Do not send a live mesh, scene or terrain tile.
import { give } from '../lib/aside.js';

function model(id) {
  if (id === 'gagwonsa') return import('./gagwonsa.js');
  if (id === 'udo-light') return import('./udo-light.js');
  if (id === 'silo') return import('./silo.js');
  if (id === 'line') return import('./wolmi-line.js');
  if (id === 'wolmi') return import('./wolmi.js');
  if (id === 'nodeul-hall') return import('./nodeul-hall.js');
  if (id === 'shrimp') return import('./shrimp.js');
  if (id === 'nodeul-east') return import('./nodeul-east.js');
  if (id === 'yangnim') return import('./yangnim.js');
  if (id === 'sapgyo-deck') return import('./sapgyo-deck.js');
  if (id === 'windmills') return import('./sorae-windmills.js');
  if (id === 'jangtae') return import('./jangtae.js');
  if (id === 'darang') return import('./darang.js');
  if (id === 'sorae') return import('./sorae.js');
  if (id === 'jangsa') return import('./jangsa.js');
  if (id === 'oido') return import('./oido.js');
  if (id === 'oryukdo') return import('./oryukdo.js');
  if (id === 'seuldo') return import('./seuldo.js');
  if (id === 'oasis') return import('./oasis.js');
  if (id === 'naksansa-gwaneum') return import('./naksansa-gwaneum.js');
  if (id === 'gohado') return import('./gohado.js');
  if (id === 'museum') return import('./oido-museum.js');
  if (id === 'yeonhwajeong') return import('./yeonhwajeong.js');
  if (id === 'sihwa') return import('./sihwa.js');
  throw new Error('unknown shore site');
}

function context({ id, section, x, z, origin: { lon, lat, kx, kz } }) {
  return { id, section, x, z, xz: (a, b) => [(b - lon) * kx, (lat - a) * kz] };
}
function sampleList(module, site) {
  return module.samples?.(context(site)) ?? [[site.x, site.z]];
}
export async function survey(site) {
  const spec = await model(site.id);
  return { points: sampleList(spec, site), ready: spec.ready, bindRock: spec.bindRock, shore: spec.shore };
}

// Normals are signed unit vectors, colours linear in [0,1]. Leave all
// positions in metres, especially where the rail meets the next section.
function bytes(attribute, signed) {
  const Type = signed ? Int8Array : Uint8Array, scale = signed ? 127 : 255;
  if (attribute.normalized && attribute.array instanceof Type) return attribute.array;
  return Type.from(attribute.array, value => Math.round(value * scale));
}

export function surfaces(site, solids, axis) {
  const { x, z } = site, walls = [], floors = [];
  // The moving-solids ramp runs along local +z. Keep the plates in
  // their own frame so both ends of an oblique threshold meet at once.
  const [fx, fz] = axis || [0, 1];
  const local = ([u, v]) => [(u - x) * fz - (v - z) * fx, (u - x) * fx + (v - z) * fz];
  for (const part of solids) {
    const { pts, bottom, top } = part;
    if (part.walkableRoof) {
      const floor = { low: bottom, top, rise: part.rise, pts: pts.map(local) };
      if (part.thickness) floor.thickness = part.thickness;
      floors.push(floor);
    } else {
      walls.push({ ...part, low: bottom, pts: pts.flat() });
    }
  }
  return { walls, floors, axis };
}

// Only worker output which will never be installed or re-used. The mesh and any instance
// buffers crossed together and belong exclusively to this packet.
export function retire(data) {
  for (const a of [data.pos, data.normals, data.colors, data.indices, data.finish, data.rock?.bins, data.grove?.mats]) {
    if (a?.byteLength && a.buffer.byteLength === a.byteLength) a.buffer.transfer?.(0);
  }
}

export async function assemble(kit, site, heights) {
  const [THREE, module] = await Promise.all([import(/* @vite-ignore */ kit), model(site.id)]);
  const readings = new Map(sampleList(module, site).map((p, i) => [String(p), heights[i]]));
  function height(u, v) {
    const h = readings.get(u + ',' + v);
    if (!Number.isFinite(h)) throw new Error('missing shore height');
    return h;
  }
  const feature = module.build({ ...context(site), THREE, height });
  const { mesh, solids, axis, fill, datum, grove, paving } = feature;
  const { geometry, material, position } = mesh;
  try {
    const finish = feature.url ? await (await import('./placed-model.js')).place(THREE, feature) : undefined;
    const { attributes: a, index, boundingSphere } = geometry;
    const data = {
      y: position.y, rock: feature.rock, finish, datum, fill, roughness: material.roughness, side: material.side,
      center: boundingSphere.center.toArray(), radius: boundingSphere.radius, ...surfaces(site, solids, axis),
      pos: a.position.array, normals: bytes(a.normal, true), colors: bytes(a.color, false), indices: index.array,
    };
    const buffers = [data.pos.buffer, data.normals.buffer, data.colors.buffer, data.indices.buffer];
    if (finish) buffers.push(finish.buffer);
    if (feature.rock) buffers.push(feature.rock.bins.buffer);
    if (paving) data.paving = paving;
    if (grove) {
      data.grove = grove;
      buffers.push(grove.mats.buffer);
    }
    return give(data, buffers);
  } finally {
    geometry.dispose();
    material.dispose();
  }
}
