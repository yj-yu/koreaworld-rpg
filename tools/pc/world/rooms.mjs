import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';

const inflate = promisify(gunzip);
export async function roomParts({mesh,compressed,room},serving=false) {
  const maxOutputLength = (serving ? 16 : 256)*1024*1024;
  const count = room?.sections?.count ?? 1;
  if ((serving && count!==1) || !Number.isInteger(count) || count < 1 || count > 32 ||
      typeof mesh !== 'string' || mesh.length > maxOutputLength*1.5) throw Error('Invalid room upload');
  const payload = Buffer.from(mesh,'base64');
  const bytes = compressed ? await inflate(payload,{ maxOutputLength }) : payload;
  const parts = [];
  let at = 0;
  for (let i = 0; i < count; i++) {
    if (bytes.length-at < 16 || bytes.length > maxOutputLength || bytes.toString('latin1',at,at+4) !== 'KWM1' ||
        bytes.readUInt32LE(at+12) !== 14) throw Error('Invalid room geometry');
    const vertices = bytes.readUInt32LE(at+4), indices = bytes.readUInt32LE(at+8);
    const end = at+16+56*vertices+4*indices;
    if (!vertices || !indices || indices%3 || end > bytes.length) throw Error('Invalid room indices');
    parts.push({ kind:'prop',bytes:bytes.subarray(at,end) });
    at = end;
  }
  if (at !== bytes.length) throw Error('Unexpected room data');
  return parts;
}

// Local PC only. Observe the game's own indoor geometry at draw time.
// Never copy textures, screen contents, labels, links, names or save fields.
export function installRooms() {
  const g = window.__game;
  if (!g?.renderer || window.__koopRoom) return;
  const state = window.__koopRoom = { scene:null, shop:null, group:null, key:'', serial:0, lastServing:0 };
  const draw = g.renderer.render;
  g.renderer.render = function(scene,camera) {
    if (camera === g.camera && scene !== g.scene && g.interact?.inside) {
      // The interior builder puts its furniture group before temporary
      // meshes such as the current character or nearby shop visitors.
      const group = scene.children?.find(c => c.isGroup);
      if (group) {
        state.shop = group;
        state.scene = scene;
      }
    } else if (!g.interact?.inside) {
      state.shop = state.scene = null;
      if (!g.home?.active) state.group = null;
    }
    return draw.apply(this,arguments);
  };
}

// Executed inside the same temporary game, once per room, floor or tile.
// Positions use the same tile-relative axes as outdoor KWM1. Batch static
// furniture. Interactions, occlusion tests and navigation stay with the game.
export async function readRoom([tx,tz,known,partitions,servings]) {
  const g = window.__game, state = window.__koopRoom;
  const home = g.home?.active && g.home.room;
  const group = home ? home.built.group : g.interact?.inside && state?.shop;
  if (!group?.parent || !state) return null;
  const { Matrix3,Matrix4,Vector3,Color } = g.THREE;
  const anchor = new Vector3(tx*1000,0,tz*1000);
  const point = v => [v.x-anchor.x,v.y,v.z-anchor.z];
  // The forum builder keeps the root for the whole visit. Its existing
  // foyer and room groups are siblings. Follow show() even at a doorway
  // where several rooms can be visible. Never infer a floor from height.
  const floors = home?.built?.layout?.floors;
  let key = tx+'_'+tz;
  let deck;
  if (Array.isArray(floors)) {
    // Only stage a whole floor for a renderer which can mask its rooms
    // independently. Unknown siblings must stay on the visible-only path.
    if (partitions && group.visible && floors.length && floors.every(f=>
      f?.group?.parent === group && Array.isArray(f.rooms) && f.rooms.length > 0 &&
      f.rooms.length < 32 && f.rooms.every(r=>r.group?.parent === group)) &&
      floors.reduce((n,f)=>n+1+f.rooms.length,0) === group.children.length) {
      const active = floors.filter(f=>f.group.visible);
      if (active.length === 1 && floors.every(f=>f === active[0] || !f.rooms.some(r=>r.group.visible))) {
        const floor = active[0];
        deck = [floor.group,...floor.rooms.map(r=>r.group)];
        key += ':floor:'+floor.group.id;
      }
    }
    if (!deck) for (const floor of floors) {
      if (!floor?.group || !Array.isArray(floor.rooms)) continue;
      key += floor.group.visible ? ':1' : ':0';
      for (const r of floor.rooms) key += r.group?.visible ? '1' : '0';
    }
  }
  // Actual trays are children of the shop. The shader prewarm sample
  // (userData.nextTray) is never attached and must never appear on a table.
  // Only split out food when the viewer can keep furniture resident.
  const separate = !!servings && !home;
  const tables = [];
  let stamp = '';
  if (separate && group.visible) {
    key += ':servings';
    for (const node of group.children) {
      if (!node.visible || !node.isInstancedMesh || !node.count || !node.userData.serving) continue;
      tables.push(node);
      stamp += ':'+node.id+'/'+node.count+'/'+node.userData.serving;
    }
  }
  const lamps = [];
  const at = new Vector3();
  (home ? home.scene : state.scene).traverseVisible(node => {
    if (!node.isPointLight || !(node.intensity > 0)) return;
    node.getWorldPosition(at);
    lamps.push([...point(at),node.color.r,node.color.g,node.color.b,node.intensity,node.distance || 8]);
  });
  const room = { lights:lamps, ambient:home ? home.lightsOn ? .6 : .18 : .84 };
  if (deck) room.sections = { count:deck.length,
    visible:deck.reduce((mask,r,i)=>mask+(r.visible ? 2**i : 0),0) };
  const resident = group === state.group && key === state.key && known === state.serial;
  if (resident && stamp === state.stamp) {
    if (state.serving) room.serving = state.serving;
    return { room:{ ...room, serial:known } };
  }

  if (!resident) group.updateWorldMatrix(true,true);
  function pack(layer,budget,food=false) {
    // Size the buffers before transforming vertices. A forum floor can
    // contain a million vertices even when it has only a few draw calls.
    const draws = [];
    let capacity = 0, count = 0, largest = 0;
    function collect(mesh) {
      if (!food && separate && mesh.parent===group && mesh.userData?.serving && mesh.isInstancedMesh) return;
      if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences) return;
      const geometry = mesh.geometry, size = geometry.attributes.position;
      const copies = mesh.isInstancedMesh ? mesh.count : 1;
      if (size?.itemSize !== 3 || !copies) return;
      const ranges = [], draw = geometry.drawRange;
      function include(material,range) {
        if (!material?.visible || material.opacity < .15) return;
        const first = Math.max(draw.start,range.start);
        const end = Math.min(geometry.index?.count ?? size.count,range.start+range.count,draw.start+draw.count);
        if (first >= end || (end-first)%3) return;
        capacity += copies*Math.min(end-first,size.count);
        count += copies*(end-first)*(material.side === 2 ? 2 : 1);
        largest = Math.max(largest,size.count);
        ranges.push({ material,first,end });
      }
      if (Array.isArray(mesh.material)) {
        for (const range of geometry.groups) include(mesh.material[range.materialIndex],range);
      } else include(mesh.material,draw);
      if (ranges.length) draws.push({ mesh,geometry,ranges,copies });
    }
    if (food) {
      for (const mesh of tables) {
        if (resident) mesh.updateWorldMatrix(true,false);
        collect(mesh);
      }
    } else if (deck) {
      // Skip the zone visibility itself. Its mask can change while this
      // immutable geometry is on its way to the native reader.
      for (const child of layer.children) child.traverseVisible(collect);
    } else layer.traverseVisible(collect);
    const bytes = 16+56*capacity+4*count;
    if (!count || !(bytes <= budget) || largest > 4194304) return null;
    const buffer = new ArrayBuffer(bytes);
    const positions = new Float32Array(buffer,16,14*capacity);
    const indices = new Uint32Array(buffer,16+56*capacity,count);
    const remap = new Uint32Array(largest);
    const m = new Matrix4(), normal = new Matrix3();
    const n = new Vector3(), p = new Vector3(), colour = new Color(), tint = new Color();
    let vertices = 0, written = 0;
    function add(geometry,{material,first,end}) {
      const v = geometry.attributes.position, vn = geometry.attributes.normal, col = geometry.attributes.color;
      const idx = geometry.index;
      // Store output indices plus one. All earlier ranges (including
      // other materials and instances) are below this range's first ID.
      const start = vertices;
      normal.getNormalMatrix(m);
      const reverse = (m.determinant() < 0) !== (material.side === 1);
      for (let i = first; i < end; i++) {
        const j = reverse && (i-first)%3 ? i + ((i-first)%3 === 1 ? 1 : -1) : i;
        const src = idx ? idx.getX(j) : j;
        if (!Number.isInteger(src) || src < 0 || src >= v.count) return false;
        if (remap[src] <= start) {
          p.fromBufferAttribute(v,src).applyMatrix4(m).sub(anchor);
          if (vn) n.fromBufferAttribute(vn,src).applyNormalMatrix(normal);
          else n.set(0,1,0);
          if (material.side === 1) n.negate();
          colour.copy(material.color ?? { r:1,g:1,b:1 }).multiply(tint);
          if (material.vertexColors && col) {
            colour.r *= col.getX(src);
            colour.g *= col.getY(src);
            colour.b *= col.getZ(src);
          }
          const at = vertices*14;
          positions[at] = -p.z*100; positions[at+1] = p.x*100; positions[at+2] = p.y*100;
          positions[at+3] = -n.z; positions[at+4] = n.x; positions[at+5] = n.y;
          positions[at+10] = colour.r; positions[at+11] = colour.g; positions[at+12] = colour.b;
          positions[at+13] = 1;
          remap[src] = ++vertices;
        }
        indices[written++] = remap[src]-1;
      }
      if (material.side === 2) {
        const stop = written;
        for (let i = stop-end+first; i < stop; i += 3) {
          indices[written++] = indices[i]; indices[written++] = indices[i+2]; indices[written++] = indices[i+1];
        }
      }
      return true;
    }
    for (const { mesh,geometry,ranges,copies } of draws) {
      for (let i = 0; i < copies; ++i) {
        if (mesh.isInstancedMesh && mesh.instanceColor) mesh.getColorAt(i,tint);
        else tint.setRGB(1,1,1);
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(i,m);
          m.premultiply(mesh.matrixWorld);
        } else m.copy(mesh.matrixWorld);
        for (const range of ranges) if (!add(geometry,range)) return null;
      }
    }
    if (written !== count) return null;
    for (let i = 0; i < vertices*14; ++i) if (!Number.isFinite(positions[i])) return null;
    const header = new DataView(buffer);
    header.setUint32(0,0x314d574b,true);
    header.setUint32(4,vertices,true);
    header.setUint32(8,count,true);
    header.setUint32(12,14,true);
    if (vertices !== capacity) new Uint32Array(buffer,16+56*vertices,count).set(indices);
    return new Uint8Array(buffer,0,16+56*vertices+4*count);
  }
  async function transfer(parts,length) {
    const compressed = length > 1024*1024 && typeof CompressionStream === 'function';
    let data = parts[0];
    if (compressed) {
      const stream = new Blob(parts).stream().pipeThrough(new CompressionStream('gzip'));
      data = new Uint8Array(await new Response(stream).arrayBuffer());
    } else if (parts.length > 1) data = new Uint8Array(await new Blob(parts).arrayBuffer());
    let result;
    if (data.toBase64) result = data.toBase64();
    else {
      const fragments = [];
      for (let i = 0; i < data.length; i += 0x4000)
        fragments.push(String.fromCharCode(...data.subarray(i,i+0x4000)));
      result = btoa(fragments.join(''));
    }
    return { mesh:result,compressed };
  }
  const parts = [];
  let length = 0;
  if (!resident) for (const layer of deck ?? [group]) {
    const part = pack(layer,256*1024*1024-length);
    if (!part) return null;
    parts.push(part);
    length += part.length;
  }
  // Snapshot both arrays before awaiting compression. A plate can finish
  // loading during the first room transfer and dispose the original bowls.
  const served = tables.length ? pack(group,16*1024*1024,true) : null;
  const data = resident ? {} : await transfer(parts,length);
  if (served) {
    data.trays = await transfer([served],served.length);
    room.serving = ++state.lastServing;
  }
  state.serving = room.serving;
  state.stamp = stamp;
  state.key = key;
  state.group = group;
  if (!resident) state.serial++;
  return { room:{ ...room, serial:state.serial }, ...data };
}
