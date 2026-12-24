// The shade under nearby vehicles, in one batch. The people bring their own (people/ground.js).
const QUADS = 112;
// Sprite cells, half a texel inside so that neighbours never bleed.
const cell = (a,b) => [a,0,b,0,b,1,a,1], CAR = cell(1.1/128,63/128), PLATE = cell(65/128,127/128);
export function footShade(T, scene) {
  const sun = scene.children.find(o => o.isDirectionalLight);
  // Left half: the soft surround. Right half: an even plate with a soft rim,
  // the shade below a car body.
  const size = 32, rgba = new Uint8Array(size * size * 8).fill(255);
  for (let i = 0; i < size * size * 2; i++) {
    const c = i % (size*2), x = ((c % size) + .5) / size * 2 - 1, z = (Math.floor(i / size / 2) + .5) / size * 2 - 1;
    const e = Math.max(0,Math.min(1,(1 - Math.hypot(Math.max(0,Math.abs(x)-.45),Math.max(0,Math.abs(z)-.7)*1.8)/.55)));
    // Darkest where the four tyres touch the ground, by eye.
    const tyre = Math.max(0,1 - ((Math.abs(x)-.71)/.3)**2 - ((Math.abs(z)-.52)/.17)**2);
    rgba[i*4 + 3] = Math.round(255 * (c < size ? Math.max(0,1 - x*x - z*z) ** 2 : Math.max(.78*e*e*(3-2*e),Math.sqrt(tyre))));
  }
  const map = new T.DataTexture(rgba,size*2,size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const geo = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(QUADS*12),3).setUsage(T.DynamicDrawUsage);
  const tint = new T.BufferAttribute(new Uint8Array(QUADS*16),4,true).setUsage(T.DynamicDrawUsage);
  const uv = new Float32Array(QUADS*8), indices = [];
  for (let i = 0; i < QUADS; i++) {
    const j = 4*i;
    uv.set(CAR,i*8);
    // A neutral shade.
    for (let k = i*16; k < i*16+16; k += 4) { tint.array[k] = 255; tint.array[k+1] = 185; tint.array[k+2] = 97; }
    indices.push(j,j+2,j+1, j,j+3,j+2);
  }
  geo.setIndex(indices);
  geo.setAttribute('position',xyz);
  geo.setAttribute('color',tint);
  geo.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));
  const mat = new T.MeshBasicMaterial({map,color:0x10162a,vertexColors:true,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false});
  mat.userData.shade = true; // src/webgpu/light/display.js
  const mesh = new T.Mesh(geo,mat);
  mesh.name = 'vehicle-contact';
  mesh.visible = mesh.frustumCulled = false;
  scene.add(mesh);
  let count;
  // Shadows cast by street lamps are a separate night batch (lamp-shade.js), fetched once lamps are lit.
  // Low quality, which runs without shadow maps, goes without it.
  let lamp, lampP, gone = false;
  // A quad changes its picture only when it changes its job.
  function dress(i,cell) {
    if (uv[i*8] === Math.fround(cell[0])) return;
    uv.set(cell,i*8);
    geo.attributes.uv.needsUpdate = true;
  }
  // Reuse the visible vehicle transform, including bank and pitch. Never
  // project through a bridge or attach an ellipse to an airborne car.
  // Two layers: the soft surround, and close up a darker core that fills the
  // space between the tyres, where a car hides nearly the whole sky.
  function chassis(m,k,wid,len,player) {
    const d = (m[k+12]-player.x)**2 + (m[k+14]-player.z)**2;
    if (!(d < 36*36 && Math.abs(m[k+13]-player.y)<9) || m[k+5] < .85) return;
    patch(m,k,wid*.76,len*.7,215*Math.min(1,(1296-d)/620),CAR);
    if (d < 24*24 && count < QUADS) patch(m,k,wid*.62,len*.56,240*Math.min(1,(576-d)/300),PLATE);
  }
  function patch(m,k,w,l,alpha,cell) {
    dress(count,cell);
    const x = m[k+12], y = m[k+13], z = m[k+14], i = count*4;
    for (let j=0; j<4; j++) {
      const a = (j===0 || j===3) ? -w : w, b = j<2 ? -l : l;
      xyz.setXYZ(i+j,x+a*m[k]+b*m[k+8],y+.032+a*m[k+1]+b*m[k+9],z+a*m[k+2]+b*m[k+10]);
      tint.array[(i+j)*4+3] = Math.round(alpha);
    }
    count++;
  }
  function vehicles(list,player) {
    if (!list) return;
    for (const car of list) {
      if (count >= QUADS) break;
      if (!(car.active || car.parked) || car.skid?.height || car.skid?.tip || !car.im || !(car.wid > 0 && car.len > 0)) continue;
      chassis(car.im.instanceMatrix.array,car.slot*16,car.wid,car.len,player);
    }
  }
  // who: for the lamp shadows of the people: { people (people/levels.js), crowd, onFoot (the player is on their feet in the street) }.
  function update(player, night, game, who) {
    count = 0;
    if (!sun) return hide();
    const lights = sun.castShadow && game?.streetlights;
    if (lights?.glow > .01) {
      lampP ||= import('./lamp-shade.js').then(m => { if (!gone) lamp = m.lampShade(T,scene); }, () => {});
      lamp?.update(lights,player,who?.onFoot,night,game,who?.crowd,who?.people);
    } else lamp?.hide();
    const fleet = game?.fleet, car = game?.st?.car, body = fleet?.root;
    if (body?.visible && !fleet.isAircraft && car && !car.impactAir && !car.vy && fleet.currentSpec) {
      body.updateMatrix();
      chassis(body.matrix.elements,0,fleet.currentSpec.width,fleet.currentSpec.length,player);
    }
    vehicles(game?.traffic?.parked,player);
    vehicles(game?.traffic?.agents,player);
    if (!count) return hide();
    // Shadow maps already carry the broad penumbra.
    mat.opacity = sun.castShadow ? .76 : 1;
    geo.setDrawRange(0,count*6);
    xyz.needsUpdate = tint.needsUpdate = true;
    mesh.visible = true;
  }
  function hide() { mesh.visible = false; }
  function dispose() { gone = true; lamp?.dispose(); scene.remove(mesh); geo.dispose(); map.dispose(); mat.dispose(); }
  return {update,hide() { hide(); lamp?.hide(); },dispose};
}
