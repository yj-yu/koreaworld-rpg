// A measured sky contributes to the environment convolution only. Retain the
// game's visible clouds, directional sun, night sky and time-of-day exposure.
function measuredDay(T, map) {
  const gain = { value: 0 }, tint = { value: new T.Color() };
  map.wrapT = T.ClampToEdgeWrapping;
  const material = new T.ShaderMaterial({
    uniforms: { map: { value: map }, gain, tint },
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform sampler2D map;
      uniform float gain;
      uniform vec3 tint;
      void main(){
        vec3 v=normalize(direction);
        vec2 p=vec2(atan(v.z,v.x)*.159154943+.5,asin(clamp(v.y,-1.,1.))*.318309886+.5);
        vec3 linear=(exp2(textureLod(map,p,0.).rgb*10.)-1.)*.01;
        gl_FragColor=vec4(linear*tint,gain);
      }`,
    transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(1.6,32,16),material);
  return {
    mesh,
    update(tod, cloud, dust) {
      mesh.visible = tod !== 'night';
      gain.value = (tod === 'noon' ? .34 + .22*cloud : .19) * (1-.55*dust);
      if (tod === 'sunset') tint.value.setRGB(.64,.32,.19);
      else tint.value.setRGB(.76,.81,.87).multiplyScalar(1-.48*cloud);
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); map.dispose(); },
  };
}

// The pane shader fades to zero at 36 m. Start a complete capture early
// and allow the previous panorama to lag by the 20 m camera cut distance.
// A pending tile may still have its predecessor on screen.
// Test the distance to each covered cell, not its centre. Keep a 6 m
// lead for the first four faces. Tiles without a grid use the broad test.
function nearPane({cells,x0,z0,nx,nz,cell}, x, z, frustum, box) {
  const r=42/cell;
  x=x/cell-x0;
  z=z/cell-z0;
  for(let j=Math.max(0,Math.floor(z-r));j<nz && j<=z+r;j++){
    const dz=Math.max(j-z,z-j-1,0);
    for(let i=Math.max(0,Math.floor(x-r));i<nx && i<=x+r;i++){
      if(!cells[j*nx+i])continue;
      const dx=Math.max(i-x,x-i-1,0);
      if(dx*dx+dz*dz>r*r)continue;
      // The entire facade height is retained. Expand by one cell so a
      // side street starts refreshing before a window enters the frame.
      box.min.x=(x0+i-1)*cell; box.min.z=(z0+j-1)*cell;
      box.max.x=(x0+i+2)*cell; box.max.z=(z0+j+2)*cell;
      if(frustum.intersectsBox(box))return true;
    }
  }
  return false;
}
// Return 0 only in open areas. A dense junction with no near pane still
// has enough indirect light that testing for empty kernels wastes four
// full-resolution texture reads per non-reflective pixel.
const OPEN = 0, JUNCTION = 1, CAPTURE = 2;
function panoramaCoverage(tiles, {x,y,z}, frustum, box) {
  let result=OPEN;
  for (const tile of tiles.values()) {
    for (let t=tile; t; t=t.back) {
      for (const b of t.facades) {
        if (!b) return CAPTURE;
        if (x>=b[0]-60 && x<=b[3]+60 && y>=b[1]-60 && y<=b[4]+60 && z>=b[2]-60 && z<=b[5]+60) {
          if (!t.facadeGrid) return CAPTURE;
          // Each batch may have different vertical bounds even though
          // it shares the tile's combined horizontal occupancy grid.
          box.min.y=b[1]-8; box.max.y=b[4]+8;
          if (nearPane(t.facadeGrid,x,z,frustum,box)) return CAPTURE;
          result=JUNCTION;
        }
      }
    }
  }
  return result;
}

// Four 90 degree perspective views for upright glazing. Render one face
// per update, never expose a partial panorama or sample the active target.
export function createCityLight(T, renderer, camera, {scene, env, cityLight: u, loadPbr, facadeTiles}) {
  const view = new T.PerspectiveCamera(90,1,1.15,165);
  const origin = new T.Vector3();
  const frustum = new T.Frustum(), clip = new T.Matrix4(), box = new T.Box3();
  let coverage=CAPTURE;
  let size = 256;
  function target() {
    const rt = new T.WebGLRenderTarget(4*size,size,{
      colorSpace: renderer.outputColorSpace, internalFormat: 'RGBA8',
    });
    rt.isXRRenderTarget = true;
    rt.scissorTest = true;
    return rt;
  }
  const yaw=[-Math.PI/2,Math.PI/2,Math.PI,0];
  let read=target(), write=target(), face=0, due=0, preset, stopped=false, dome;
  const load = key => loadPbr('textures/'+key+'.webp',false,1);
  load('urban_light').then(map => {
    if (!map) return;
    if (stopped) return map.dispose();
    dome = measuredDay(T,map);
    env.setDaylight(dome);
  });
  Promise.all([load('cladding_tint'),load('cladding_relief')]).then(([tint,relief]) => {
    if (stopped || !tint || !relief) { tint?.dispose(); relief?.dispose(); return; }
    u.tScanTint=tint; u.tScanRelief=relief; u.uScans=1;
    u.uCladding.value=1;
  });
  function update(now=performance.now()) {
    if (stopped) return;
    const nextSize = env.quality === 'cinematic' ? 512 : 256;
    if (size !== nextSize) {
      // Discard incomplete faces and detach the old image before resize.
      size = nextSize;
      face = due = 0;
      u.uBlockMix.value = 0;
      u.uBlock.value = null;
      read.setSize(4*size,size);
      write.setSize(4*size,size);
    }
    const pos=camera.position;
    if (env.cutaway || preset!==env.tod || pos.distanceToSquared(origin)>400) {
      face=0; due=0; preset=env.tod;
      u.uBlockMix.value=0;
      if (env.cutaway) return;
    }
    if (now<due) return coverage===OPEN;
    due=now+(size===512 ? 24 : env.quality==='ultra' ? 32 : 49);
    if (facadeTiles) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      coverage=panoramaCoverage(facadeTiles,pos,frustum,box);
    }
    if (coverage !== CAPTURE) {
      face=0;
      origin.copy(pos);
      u.uBlockMix.value=0;
      return coverage === OPEN;
    }
    if (face===0) origin.copy(pos);
    view.position.copy(origin);
    // local -Z points along +X, -X, +Z and -Z in that order.
    view.rotation.y=yaw[face];
    write.viewport.set(face*size,0,size,size);
    write.scissor.copy(write.viewport);
    const shadow=renderer.shadowMap, auto=shadow.autoUpdate, pending=shadow.needsUpdate;
    const previous=renderer.getRenderTarget(), weight=u.uBlockMix.value;
    try {
      // Exclude last cycle's reflections from this capture. Otherwise two
      // opposing panes repeatedly feed back into one another.
      u.uBlockMix.value=0;
      shadow.autoUpdate=shadow.needsUpdate=false;
      renderer.setRenderTarget(write);
      renderer.render(scene,view);
    } finally {
      u.uBlockMix.value=weight;
      renderer.setRenderTarget(previous);
      shadow.autoUpdate=auto; shadow.needsUpdate=pending;
    }
    if (++face===4) {
      face=0;
      [read,write]=[write,read];
      u.uBlock.value=read.texture;
      u.uBlockEye.value.copy(origin);
      u.uBlockMix.value=1;
    }
  }
  return {
    update,
    dispose() {
      stopped=true;
      if (dome) { env.setDaylight(null); dome.dispose(); }
      u.uBlock.value=null; u.uBlockMix.value=0;
      read.dispose(); write.dispose();
      u.tScanTint?.dispose(); u.tScanRelief?.dispose();
      delete u.tScanTint; delete u.tScanRelief; delete u.uScans;
      u.uCladding.value=0;
    },
  };
}
