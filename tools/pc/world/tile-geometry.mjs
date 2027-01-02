// One conversion for baked GLBs, national close-ups and streamed scenery.
// Keep shore depths, crossing flags and floor coordinates in the same UVs.
import { districtTags } from './district-tags.mjs';
import { cutPaint,streetChannels } from './road-surface.mjs';
import { windowCoordinates } from './windows.mjs';
import { facadeColours } from './facade-finish.mjs';
import { shopBays } from './shop-rooms.mjs';
import { terrainColours } from './landcover.mjs';

export function tileGeometry(doc,buffer,scene,anchor,national) {
  const attr = (type, array) => doc.createAccessor().setType(type).setBuffer(buffer).setArray(array);
  const materials = new Map();
  function add(name, group, part, shore = null, offset = anchor, district = null, finishRoad = null) {
    if (!part?.idx.length) return;
    if (group==='road' && part.detail) {
      part=cutPaint(part);
      if (!part.idx.length) return;
    }
    let local=part.pos.map((v,i)=>v-offset[i%3]);
    if (national && group==='road' && finishRoad) {
      const picture=finishRoad(part,local);
      if (picture!==part) { part=picture;local=part.pos.slice(); }
    }
    if (national && group==='shop' && part.rooms) {
      part=shopBays(part,local);
      local=part.pos;
    }
    const { pos, idx, col, norm, detail } = part;
    const windows=national && (part.windows || windowCoordinates(group,part.uv));
    const prim = doc.createPrimitive().setAttribute('POSITION', attr('VEC3', local)).setIndices(attr('SCALAR', idx));
    if (col && group==='road' && detail) {
      const {color,tags,uv}=streetChannels(part,national,local);
      prim.setAttribute('TEXCOORD_0',attr('VEC2',uv));
      prim.setAttribute('TEXCOORD_1',attr('VEC2',tags));
      prim.setAttribute('COLOR_0',attr(national?'VEC4':'VEC3',color));
    } else if (col && national && group==='terrain' && part.landcover) {
      prim.setAttribute('COLOR_0',attr('VEC4',terrainColours(col,part.landcover)));
    } else if (col && windows && group!=='shop' || col && national && group==='det' && detail) {
      if(part.skylineColours && (group!=='wall' || !(part.skylineColours instanceof Float32Array) ||
         part.skylineColours.length!==4*pos.length/3)) throw Error('Invalid skyline colours');
      prim.setAttribute('COLOR_0',attr('VEC4',part.skylineColours??facadeColours(part,windows?.tag,group)));
    } else if (col) {
      prim.setAttribute('COLOR_0',attr('VEC3',col.map(v=>Math.max(0,Math.min(1,v)))));
    }
    if (group==='prop' && part.uv) prim.setAttribute('TEXCOORD_0',attr('VEC2',part.uv));
    if (national && group==='prop' && district)
      prim.setAttribute('TEXCOORD_1',attr('VEC2',districtTags(district,pos.length/3)));
    if (national && group==='prop' && part.siteTags) {
      if(district) throw Error('Multiple surface owners');
      prim.setAttribute('TEXCOORD_1',attr('VEC2',part.siteTags));
    }
    if (windows) {
      prim.setAttribute('TEXCOORD_0',attr('VEC2',windows.uv));
      prim.setAttribute('TEXCOORD_1',attr('VEC2',windows.tag));
    }
    if (shore) prim.setAttribute('TEXCOORD_0', attr('VEC2', shore));
    if (group==='terrain' && part.coast) prim.setAttribute('TEXCOORD_1',attr('VEC2',part.coast));
    if (norm) prim.setAttribute('NORMAL', attr('VEC3', norm));
    if (!materials.has(group)) {
      const mat = doc.createMaterial(group).setMetallicFactor(0).setRoughnessFactor(.8);
      if (group === 'water') mat.setBaseColorFactor([.035, .16, .18, 1]).setRoughnessFactor(.19);
      materials.set(group, mat);
    }
    prim.setMaterial(materials.get(group));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
    if(national && group==='road') return {pos:local,idx};
  }
  return add;
}
