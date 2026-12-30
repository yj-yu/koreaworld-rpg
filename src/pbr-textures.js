import { DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import { restPixels } from '../public/lib/geometry-rest.js';

// Match the old Image upload's vertical flip. The inputs are opaque, so
// reading RGBA bytes does not lose colour to premultiplied alpha.
function readPixels(image, width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, -1, 0, height);
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, width, height).data;
}

// The ground scans as they look two mip levels down (scripts/textures/build-scan-start.mjs): 0.3 MB instead of 4.2 before the start.
// Six grey 512 px planes: tint left, relief right, red to blue downwards. Resolves with [tint, relief] or null.
const SCAN = 512;
export async function startScans(load, read = readPixels) {
  const sheet = await load('textures/scan_start.webp', false, 1);
  if (!sheet) return null;
  let d;
  try {
    if (sheet.image.width !== SCAN * 2 || sheet.image.height !== SCAN * 3) return null;
    d = read(sheet.image, SCAN * 2, SCAN * 3);
  } catch { return null; } finally { sheet.dispose(); }
  return [0, SCAN].map(x0 => {
    const data = new Uint8Array(SCAN * SCAN * 4).fill(255);
    // The picture is upside down here, so blue comes first.
    for (let c = 0; c < 3; c++) for (let y = 0, i = c; y < SCAN; y++) for (let x = 0, j = (((2 - c) * SCAN + y) * SCAN * 2 + x0) * 4; x < SCAN; x++, i += 4, j += 4) data[i] = d[j];
    const t = new DataTexture(data, SCAN, SCAN);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  });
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
  const whole = !!globalThis.__koopRenderer; // the WebGPU page has no way to bring in the finer levels softly
  // lite.js makes these samplers unreachable. Keep the table indices and the shared road colour and age maps.
  const plain = globalThis.__koopLite?.plain && !whole;
  const maps = ui.pbr.map(name => {
    if (!whole && name.startsWith('scan_')) return null;
    if (plain && (name === 'street_wear' || name === 'turf' || name === 'exterior_finishes')) return Promise.resolve(null);
    return load('textures/' + name + '.webp', name.endsWith('o'), name.startsWith('b') ? 2.5 : 1);
  });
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
  const scans = (tint, relief) => {
    street.tScanTint.value = tint;
    street.tScanRelief.value = relief;
    street.uScans.value = 1;
    register(tint);
    register(relief);
  };
  // The full pair follows once play has begun (public/lib/ground-scans.js).
  if (!plain) jobs.push(whole ? pair(index('scan_tint'), index('scan_relief'), scans) : startScans(load, read).then(both => both && scans(...both)));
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
