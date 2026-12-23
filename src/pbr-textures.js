import { DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import { restPixels } from '../public/lib/geometry-rest.js';

// Match the old Image upload's vertical flip. The inputs are opaque, so
// reading RGBA bytes does not lose colour to premultiplied alpha.
function readPixels(image, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, -1, 0, size);
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, size, size).data;
}

// Preserve the source pixels and mip chains across context restores. Each
// loaded pair can be used immediately, even if another request never returns.
function facadeLayers(u, register, read) {
  function store(slot, size, depth, srgb = false) {
    return (source, layer) => {
      let pixels;
      try {
        if (source.image.width !== size || source.image.height !== size) return false;
        pixels = read(source.image, size);
      } catch {
        return false; // Keep the procedural fallback on a denied canvas read.
      } finally {
        source.dispose();
      }
      let tex = slot.value;
      const first = !tex;
      if (first) {
        const data = new Uint8Array(size * size * 4 * depth);
        tex = slot.value = depth === 1 ? new DataTexture(data, size, size) : new DataArrayTexture(data, size, size, depth);
        tex.wrapS = tex.wrapT = RepeatWrapping;
        tex.generateMipmaps = true;
        tex.minFilter = LinearMipmapLinearFilter;
        tex.magFilter = LinearFilter;
        tex.anisotropy = 8;
        if (srgb) tex.colorSpace = SRGBColorSpace;
      }
      const data = tex.image.data;
      if (depth > 1) {
        data.set(pixels, layer * pixels.length);
      } else {
        // Independent 1024px linear atlases: finish RG, detail R in B.
        if (layer === 0) {
          for (let i = 0; i < data.length; i += 4) {
            data[i] = pixels[i];
            data[i + 1] = pixels[i + 1];
          }
        } else {
          for (let i = 0; i < data.length; i += 4) data[i + 2] = pixels[i];
        }
      }
      tex.needsUpdate = true;
      if (first) register(tex);
      return true;
    };
  }
  return {
    colour: store(u.tR01Colour, 512, 2, true),
    relief: store(u.tR01Data, 512, 3),
    finish: store(u.tR01At, 1024, 1),
  };
}

// Bound the startup wait, never the lifetime of an image request. Commit each dependent
// pair together so a slow layer cannot suppress an unrelated wall, shop or road map.
export function installPbrTextures({ ui, load, mats, uniforms, street, normalMap, register, read = readPixels }, timeout = 4000) {
  const maps = ui.pbr.map(name => load('textures/' + name + '.webp', name.endsWith('o'), name.startsWith('b') ? 2.5 : 1));
  const bind = (material, slot, tex) => {
    if (!tex) return;
    material[slot] = tex;
    material.needsUpdate = true;
    register(tex);
  };
  const pair = (i, j, apply) => Promise.all([maps[i], maps[j]]).then(([a, b]) => {
    if (a && b) apply(a, b);
    else { a?.dispose(); b?.dispose(); }
  });
  const jobs = ui.pbrM.map(([key, slot, i]) => maps[i].then(tex => bind(mats[key], slot, tex)));
  for (const [id, name] of [['StreetGrain', 'street_grain'], ['StreetWear', 'street_wear'], ['Turf', 'turf'], ['RoadAge', 'road_age']]) {
    // A browser may still hold the previous shader file, which does not list a newer map.
    jobs.push(maps[ui.pbr.indexOf(name)]?.then(tex => {
      if (id === 'RoadAge') {
        if (globalThis.location?.search.includes('roadage=0')) tex = null;
        else if (tex) tex.anisotropy = 4;
      }
      street['t' + id].value = tex;
      street['u' + id].value = tex ? 1 : 0;
      if (tex && id !== 'StreetGrain') register(tex); // Grain already belongs to the road material.
    }));
  }
  const wall = uniforms[0], layers = facadeLayers(wall, register, read);
  const index = name => ui.pbr.indexOf(name);
  for (const [layer, name, flag] of [[0, 'hanok_giwa', 'uR01Giwa'], [1, 'granite_wall', 'uR01Granite']]) {
    jobs.push(pair(index(name + '_albedo'), index(name + '_normal'), (colour, normal) => {
      const ok = layers.colour(colour, layer);
      if (layers.relief(normal, layer) && ok) wall[flag].value = 1;
    }));
  }
  jobs.push(maps[index('wall_rough')].then(tex => {
    if (tex && layers.relief(tex, 2)) wall.uWallRough.value = 1;
  }));
  jobs.push(maps[index('exterior_finishes')].then(tex => {
    street.uExterior.value = tex && layers.finish(tex, 0) ? 1 : 0;
  }));
  jobs.push(pair(index('villa_brick_albedo'), index('facade_detail_atlas'), (brick, detail) => {
    if (!layers.finish(detail, 1)) return brick.dispose();
    wall.tR01BrickA.value = brick;
    wall.uR01Fac.value = 1;
    register(brick);
  }));
  // Keep the original procedural materials until both halves have arrived.
  jobs.push(pair(ui.pbr.indexOf('scan_tint'), ui.pbr.indexOf('scan_relief'), (tint, relief) => {
    street.tScanTint.value = tint;
    street.tScanRelief.value = relief;
    street.uScans.value = 1;
    register(tint);
    register(relief);
  }));
  for (const [set, flag, color, relief, i, j] of ui.pbrB) {
    jobs.push(pair(i, j, (a, b) => {
      const u = uniforms[set];
      u[color].value = a;
      u[relief].value = b;
      u[flag].value = 1;
      register(a);
      register(b);
    }));
  }
  jobs.push(pair(11, 12, (a, b) => {
    mats.trunk.color.setRGB(1.06, 1.16, 1.23);
    mats.trunk.normalScale.set(.74, .74);
    bind(mats.trunk, 'map', a);
    bind(mats.trunk, normalMap, b);
  }));

  return new Promise(resolve => {
    const timer = setTimeout(resolve, timeout);
    Promise.allSettled(jobs).then(() => {
      clearTimeout(timer); resolve();
      for (const slot of [wall.tR01Colour, wall.tR01Data, wall.tR01At]) restPixels(slot.value); // no layer is written any more
    });
  });
}
