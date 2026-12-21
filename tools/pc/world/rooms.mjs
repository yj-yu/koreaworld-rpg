// Local PC only. Observe the game's own indoor geometry at draw time.
// Never copy textures, screen contents, labels, links, names or save fields.
export function installRooms() {
  const g = window.__game;
  if (!g?.renderer || window.__koopRoom) return;
  const state = window.__koopRoom = { scene:null, shop:null, group:null, key:'', serial:0 };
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
    }
    return draw.apply(this,arguments);
  };
}

// Executed inside the same temporary game, once on entry or on a tile change.
// Positions use the same tile-relative axes as outdoor KWM1. Batch static
// furniture. Interactions, occlusion tests and navigation stay with the game.
export function readRoom([tx,tz,known]) {
  const g = window.__game, state = window.__koopRoom;
  const home = g.home?.active && g.home.room;
  const group = home ? home.built.group : g.interact?.inside && state?.shop;
  if (!group?.parent || !state) return null;
  const { Matrix3,Matrix4,Vector3,Color } = g.THREE;
  const anchor = new Vector3(tx*1000,0,tz*1000);
  const point = v => [v.x-anchor.x,v.y,v.z-anchor.z];
  const key = tx+'_'+tz;
  const lamps = [];
  const at = new Vector3();
  (home ? home.scene : state.scene).traverseVisible(node => {
    if (!node.isPointLight || !(node.intensity > 0)) return;
    node.getWorldPosition(at);
    lamps.push([...point(at),node.color.r,node.color.g,node.color.b,node.intensity,node.distance || 8]);
  });
  const room = { lights:lamps, ambient:home ? home.lightsOn ? .6 : .18 : .84 };
  if (group === state.group && key === state.key && known === state.serial)
    return { room:{ ...room, serial:known } };

  const positions = [], indices = [], m = new Matrix4(), normal = new Matrix3();
  const n = new Vector3(), p = new Vector3(), colour = new Color(), tint = new Color();
  group.updateWorldMatrix(true,true);
  function add(mesh,geometry,material,range) {
    if (!material?.visible || material.opacity < .15) return;
    const v = geometry.attributes.position, vn = geometry.attributes.normal, col = geometry.attributes.color;
    const idx = geometry.index;
    if (v?.itemSize !== 3) return;
    const first = Math.max(geometry.drawRange.start,range.start);
    const end = Math.min(idx?.count ?? v.count,range.start+range.count,geometry.drawRange.start+geometry.drawRange.count);
    if (first >= end || (end-first)%3) return;
    const remap = new Map();
    normal.getNormalMatrix(m);
    const reverse = (m.determinant() < 0) !== (material.side === 1);
    for (let i = first; i < end; i++) {
      const j = reverse && (i-first)%3 ? i + ((i-first)%3 === 1 ? 1 : -1) : i;
      const src = idx ? idx.getX(j) : j;
      if (!remap.has(src)) {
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
        remap.set(src,positions.length/14);
        positions.push(-p.z*100,p.x*100,p.y*100,-n.z,n.x,n.y,0,0,0,0,colour.r,colour.g,colour.b,1);
      }
      indices.push(remap.get(src));
    }
    if (material.side === 2) {
      const stop = indices.length;
      for (let i = stop-end+first; i < stop; i += 3) indices.push(indices[i],indices[i+2],indices[i+1]);
    }
  }
  group.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences) return;
    const geometry = mesh.geometry;
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); ++i) {
      if (mesh.isInstancedMesh && mesh.instanceColor) mesh.getColorAt(i,tint);
      else tint.setRGB(1,1,1);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i,m);
        m.premultiply(mesh.matrixWorld);
      } else m.copy(mesh.matrixWorld);
      if (Array.isArray(mesh.material)) {
        for (const range of geometry.groups) add(mesh,geometry,mesh.material[range.materialIndex],range);
      } else add(mesh,geometry,mesh.material,geometry.drawRange);
    }
  });
  if (!indices.length || !positions.every(Number.isFinite)) return null;
  const buffer = new ArrayBuffer(16+4*(positions.length+indices.length));
  const header = new DataView(buffer);
  header.setUint32(0,0x314d574b,true);
  header.setUint32(4,positions.length/14,true);
  header.setUint32(8,indices.length,true);
  header.setUint32(12,14,true);
  new Float32Array(buffer,16,positions.length).set(positions);
  new Uint32Array(buffer,16+positions.length*4,indices.length).set(indices);
  const data = new Uint8Array(buffer);
  let result;
  if (data.toBase64) result = data.toBase64();
  else {
    const fragments = [];
    for (let i = 0; i < data.length; i += 0x4000)
      fragments.push(String.fromCharCode(...data.subarray(i,i+0x4000)));
    result = btoa(fragments.join(''));
  }
  state.key = key;
  state.group = group;
  state.serial++;
  return { room:{ ...room, serial:state.serial }, mesh:result };
}
