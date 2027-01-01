import { sendInStrips } from '../lib/picture-strips.js';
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

// The pane shader fades to zero at 150 m. Start a complete capture early
// and allow the previous panorama to lag by the 20 m camera cut distance.
// A pending tile may still have its predecessor on screen.
// Test the distance to each covered cell, not its centre. Keep a 6 m
// lead for the first four faces. Tiles without a grid use the broad test.
const NEAR = 42, REACH = 156;
function nearPane({cells,x0,z0,nx,nz,cell}, r, x, z, frustum, box) {
  r/=cell;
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
// JUNCTION is absent only in open areas. A dense junction with no near
// pane still has enough indirect light that testing for empty kernels
// wastes four full-resolution texture reads per non-reflective pixel.
// DISTANT: the nearest pane in view is beyond 42 m. Its reflection is
// small and moves slowly, so the caller refreshes at half the rate.
const OPEN = 0, JUNCTION = 1, DISTANT = 2, CAPTURE = 4;
function panoramaCoverage(tiles, {x,y,z}, frustum, box) {
  let result=OPEN;
  // Small estimated houses in the North (north-world.js) have no glass worth another view of the town.
  const north=globalThis.__game?.streamer?.korea?.north;
  for (const tile of tiles.values()) {
    if (north?.plain?.(tile.tx,tile.tz)) continue;
    for (let t=tile; t; t=t.back) {
      for (const b of t.facades) {
        if (!b) return CAPTURE;
        if (y<b[1]-60 || y>b[4]+60) continue;
        const away=Math.max(b[0]-x,x-b[3],b[2]-z,z-b[5]);
        if (away>REACH+18) continue;
        if (away<=NEAR+18) {
          if (!t.facadeGrid) return CAPTURE;
          result|=JUNCTION;
        } else if (!t.facadeGrid) continue;
        // Each batch may have different vertical bounds even though
        // it shares the tile's combined horizontal occupancy grid.
        box.min.y=b[1]-8; box.max.y=b[4]+8;
        if (away<=NEAR+18 && nearPane(t.facadeGrid,NEAR,x,z,frustum,box)) return CAPTURE;
        if (!(result&DISTANT) && nearPane(t.facadeGrid,REACH,x,z,frustum,box)) result|=DISTANT;
      }
    }
  }
  return result;
}

// The measured sky for the environment light and the photographed facade materials. src/webgpu/light/city-scans.js uses this alone.
export function createCityScans(T, renderer, {env, cityLight: u, loadPbr, onDrop}) {
  let stopped=false, dome;
  const load = (key,apart) => loadPbr('textures/'+key+'.webp',false,1,apart);
  load('urban_light').then(map => {
    if (!map) return;
    if (stopped) return map.dispose();
    dome = measuredDay(T,map);
    env.setDaylight(dome);
  });
  const sheets = () => Promise.all([load('cladding_tint',true),load('cladding_relief',true)]).then(async ([tint,relief]) => {
    // 36 MB each. Room is made first and the picture follows a strip a frame, then the unpacked picture is let go.
    let gone = false;
    if (tint && relief) for (const sheet of [tint,relief]) {
      await globalThis.__koopWork?.turn();
      if (stopped) break;
      if (!renderer.isWebGLRenderer || !sheet.image.close) { renderer.initTexture?.(sheet); continue; }
      const image=sheet.image;
      const sent=await sendInStrips(renderer,sheet,() => stopped);
      if (sent===0) renderer.initTexture(sheet);
      sheet.image={width:image.width,height:image.height}; image.close();
      if (sent===null) { gone=true; break; } // a restored context starts over
    }
    if (stopped || gone || !tint || !relief) { tint?.dispose(); relief?.dispose(); return; }
    u.tScanTint=tint; u.tScanRelief=relief; u.uScans=1;
    u.uCladding.value=1;
  });
  function noSheets() {
    onDrop?.();
    u.tScanTint?.dispose(); u.tScanRelief?.dispose();
    delete u.tScanTint; delete u.tScanRelief; delete u.uScans;
    u.uCladding.value=0;
  }
  const canvas=renderer.isWebGLRenderer && renderer.domElement;
  if (canvas) {
    canvas.addEventListener('webglcontextlost',noSheets);
    canvas.addEventListener('webglcontextrestored',sheets);
  }
  sheets();
  return {
    dispose() {
      stopped=true;
      if (dome) { env.setDaylight(null); dome.dispose(); }
      if (canvas) {
        canvas.removeEventListener('webglcontextlost',noSheets);
        canvas.removeEventListener('webglcontextrestored',sheets);
      }
      noSheets();
    },
  };
}

// Four 90 degree perspective views for upright glazing. Render one face
// per update, never expose a partial panorama or sample the active target.
// The centre follows the character when the caller provides one, so that
// turning the orbit camera does not move it. A finished strip is blended
// into the displayed one over the next cycle instead of replacing it at once:
// the pane shader assumes a 38 m ball, and a hard swap between two centres
// makes every nearer reflection jump.
// ticks: ms per face at 512 px, Ultra and High. restMs: per face once the view is still.
// stepM: below driving speed a face waits until the centre has moved this far, up to slowMs. The strip
// then lags the same 6 m at most (four faces), but walking takes a face every 250 ms instead of every
// 100: each face is a whole extra render of the city, about a tenth of all script time on a busy street.
// paint: how another renderer draws a view and blends strips (src/webgpu/light/street-glass.js). It has nothing to hold back for the
// capture: its shadows are drawn elsewhere, and glass shows the strip on display, never the one being written.
export function createCityLight(T, renderer, camera, {scene, env, cityLight: u, loadPbr, facadeTiles, anchor, paint, ticks=[48,66,100], restMs=2000, stepM=1.5, slowMs=250}) {
  const view = new T.PerspectiveCamera(90,1,1.15,165);
  const origin = new T.Vector3(), centre = new T.Vector3(), next = new T.Vector3();
  const frustum = new T.Frustum(), clip = new T.Matrix4(), box = new T.Box3();
  let coverage=CAPTURE;
  let size = 256;
  const none = paint?.none ?? null;
  if (paint) u.uBlock.value ??= none;
  function target() {
    if (paint) return paint.target(4*size,size);
    const rt = new T.WebGLRenderTarget(4*size,size,{
      colorSpace: renderer.outputColorSpace, internalFormat: 'RGBA8',
    });
    rt.isXRRenderTarget = true;
    rt.scissorTest = true;
    return rt;
  }
  const yaw=[-Math.PI/2,Math.PI/2,Math.PI,0];
  // Materials only ever sample `show`. `write` receives faces and `done`
  // holds the last complete strip while it is blended in.
  let show=target(), done=target(), write=target(), face=0, due=0, preset, stopped=false, waited=0;
  let fading=false, fadeLast=0, fadeEnd=0, rest=true;
  // Cars, people and street furniture are a few pixels of a 256 px face and
  // move faster than a strip refreshes, while each costs a draw per face.
  // The capture keeps buildings, terrain, water, signs on walls and lamps.
  // people (the realistic citizens) and player came after this list: a body at the centre of the capture is inside the near plane or a few pixels.
  const SMALL=/^(people|player|news-closure|seoul-ai-traffic|ambient-crowd|seoul-cyclists|pedestrian-|npc|street-clutter|seoul-street-furniture|speed-|street-boxes|ground-boxes|docked-bikes|road-covers|conv-tables|alley-mirrors|exit-nosmoke|bus-stops|bus-boards|school-|recycling-bins|power-wires)/;
  const hidden=[];
  // A still view keeps its strip: the same origin, sun and time of day give the
  // same faces. Refresh slowly then, for lit windows and the moving sun.
  const stillAt=new T.Vector3(1e9,0,0);
  let stillSun='', still=0, missing=0, retries=0;
  const paceAt=new T.Vector3(1e9,0,0); let paceT=0, speed=0;
  // Where the centre was at the last update. A cut is a jump from one update to the next (a teleport, another camera), and a strip
  // whose own centre is FAR behind shows on no pane any more (px.0.1.glsl fades it out between 60 and 150 m). Until 2026-12-28 a cut
  // was 20 m between the centre and the strip's own, which a car covers before the strip is whole: from 108 km/h the mirror of the
  // street went out and came back up to once a second, and above 120 km/h it stayed out for panes further than 42 m.
  const seen=new T.Vector3(1e9,0,0), CUT=20, FAR=150;
  const blend = !paint && new T.ShaderMaterial({
    uniforms: { strip: { value: null }, weight: { value: 1 } },
    vertexShader: `
      varying vec2 at;
      void main(){
        at=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 at;
      uniform sampler2D strip;
      uniform float weight;
      void main(){
        // Views have one sample per texel: rows of far windows come out as a chequered pattern of light and dark texels. Four taps half a
        // texel aside even it out, once per strip instead of for every pixel of glass. Each view keeps to itself.
        vec2 h=.5/vec2(textureSize(strip,0));
        float face=floor(at.x*4.)*.25;
        vec2 a=at-h,b=at+h;
        a.x=max(a.x,face+h.x);b.x=min(b.x,face+.25-h.x);
        gl_FragColor=vec4((textureLod(strip,a,0.).rgb+textureLod(strip,b,0.).rgb+textureLod(strip,vec2(a.x,b.y),0.).rgb+textureLod(strip,vec2(b.x,a.y),0.).rgb)*.25,weight);
      }`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = !paint && new T.Mesh(new T.PlaneGeometry(2,2),blend);
  if (quad) quad.frustumCulled = false;
  const flat = new T.OrthographicCamera();
  let warmBlend = true;
  // Display RGB is copied as stored. The alpha written here is unused.
  function mix(weight) {
    if (paint) return paint.blend(done,show,weight);
    const previous=renderer.getRenderTarget(), clear=renderer.autoClear;
    blend.uniforms.strip.value=done.texture;
    blend.uniforms.weight.value=weight;
    try {
      renderer.autoClear=false;
      renderer.setRenderTarget(show);
      renderer.render(quad,flat);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.autoClear=clear;
    }
  }
  // Equal steps of the remaining difference give a linear blend in place.
  function settle(now) {
    const left=fadeEnd-fadeLast, weight=left>0 ? Math.min(1,(now-fadeLast)/left) : 1;
    if (weight<=0) return;
    mix(weight);
    u.uBlockEye.value.lerp(next,weight);
    fadeLast=now;
    if (weight>=1) fading=false;
  }
  const scans=createCityScans(T,renderer,{env,cityLight:u,loadPbr,onDrop:() => { warmBlend=true; }});
  function hide() {
    // globalThis.__koopReflectAll = 1 keeps everything in the capture for an A/B.
    if (!globalThis.__koopReflectAll) for (const o of scene.children) if (o.visible && (o.name==='place-label' || SMALL.test(o.name))) { o.visible=false; hidden.push(o); }
    // Per-camera detail choices (prop-levels.js) keep the main view's.
    globalThis.__koopCapture=true;
  }
  function unhide() {
    globalThis.__koopCapture=false;
    for (const o of hidden.splice(0)) o.visible=true;
  }
  function drawFace() {
    write.viewport.set(face*size,0,size,size);
    write.scissor.copy(write.viewport);
    const shadow=renderer.shadowMap, auto=shadow.autoUpdate, pending=shadow.needsUpdate;
    const previous=renderer.getRenderTarget(), weight=u.uBlockMix.value;
    try {
      // Exclude last cycle's reflections from this capture. Otherwise two
      // opposing panes repeatedly feed back into one another.
      u.uBlockMix.value=0;
      // This target has one sample per texel. Without a firm cut every faint
      // twig texel turns solid and bare crowns look leafy in the glass.
      if (u.uTwigCut) u.uTwigCut.value=.6;
      shadow.autoUpdate=shadow.needsUpdate=false;
      renderer.setRenderTarget(write);
      // The four faces are drawn on different frames. Queue their blend program
      // during the first one, with the same target format, before mix needs it.
      if (warmBlend) {
        renderer.compile?.(quad,flat);
        warmBlend = false;
      }
      hide();
      // Leave out what still waits for its shader (src/zero-hitch.js) instead of stopping the game for it.
      const draw=() => renderer.render(scene,view), z=globalThis.__game?.zeroHitch;
      missing=z?.partial ? z.partial(draw) : (draw(),0);
    } finally {
      unhide();
      u.uBlockMix.value=weight;
      if (u.uTwigCut) u.uTwigCut.value=0;
      renderer.setRenderTarget(previous);
      shadow.autoUpdate=auto; shadow.needsUpdate=pending;
    }
  }
  function update(now=performance.now()) {
    if (stopped) return;
    const nextSize = env.quality === 'cinematic' ? 512 : 256;
    if (size !== nextSize) {
      // Discard incomplete faces and detach the old image before resize.
      size = nextSize;
      face = due = 0;
      fading = false;
      u.uBlockMix.value = 0;
      u.uBlock.value = none;
      show.setSize(4*size,size);
      done.setSize(4*size,size);
      write.setSize(4*size,size);
    }
    const pos=anchor?.(centre) ? centre : camera.position;
    const jumped=pos.distanceToSquared(seen)>CUT*CUT;
    seen.copy(pos);
    if (env.cutaway || preset!==env.tod || jumped || pos.distanceToSquared(origin)>FAR*FAR) {
      face=0; due=0; preset=env.tod;
      fading=false;
      u.uBlockMix.value=0;
      if (env.cutaway) return;
    }
    if (fading) settle(now);
    if (now<due) return !(coverage&(JUNCTION|CAPTURE));
    if (facadeTiles) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      coverage=panoramaCoverage(facadeTiles,pos,frustum,box);
    }
    // One face per 100 ms (four per 0.4 s) on High; the strip lags at most 6 m at 14 m/s.
    // The frame guard (public/lib/frame-guard.js) slows captures before it lowers the preset.
    const base=ticks[size===512 ? 0 : env.quality==='ultra' ? 1 : 2];
    // Centre speed (m/s), smoothed over a few ticks. A jump (teleport, cut) counts as fast.
    const gone=Math.sqrt(pos.distanceToSquared(paceAt)), dt=(now-paceT)/1e3;
    speed=gone>20 || !(dt>0) ? 99 : speed*.5+Math.min(60,gone/dt)*.5;
    paceAt.copy(pos); paceT=now;
    const tick=Math.max(base,Math.min(slowMs,stepM*1e3/Math.max(speed,.1)))*(globalThis.__koopReflectSlow||1);
    // A face is a whole extra render of the city. When this frame also draws the sun's shadow anew (still-shadow.js anew), wait for the
    // next frame, two at most, so the two do not add up in one frame. The strip then lags at most two frames more.
    if (globalThis.__koopStill?.anew && waited < 2 && u.uBlockMix.value >= 1) { waited++; return !(coverage&(JUNCTION|CAPTURE)); }
    waited=0;
    due=now+tick;
    const sparse=!(coverage&(JUNCTION|CAPTURE));
    if (!(coverage&(DISTANT|CAPTURE))) {
      face=0;
      origin.copy(pos);
      fading=false;
      rest=true;
      u.uBlockMix.value=0;
      return sparse;
    }
    // Coverage is still tested on every tick. With only distant panes in
    // view a face is rendered on every second one.
    if (coverage&CAPTURE) rest=true;
    else if (rest=!rest) return sparse;
    const interval=coverage&CAPTURE ? tick : 2*tick;
    if (face===0) origin.copy(pos);
    view.position.copy(origin);
    // local -Z points along +X, -X, +Z and -Z in that order.
    view.rotation.y=yaw[face];
    if (paint) {
      try { hide(); if (!paint.face(view,write,face,size)) return sparse; } finally { unhide(); }
    } else drawFace();
    globalThis.__koopFaced=true; // the sky light waits a frame for it (src/environment.js sunDrift)
    // Keep the last complete strip while a reflection-only shader warms up.
    if (missing && retries++ < (u.uBlockMix.value<1 ? 60 : 3)) return sparse;
    retries=0;
    if (++face===4) {
      face=0;
      // Two complete strips from the same place in the same light: slow down.
      const sun=preset+':'+(env.sunDir?.toArray?.().map(v=>v.toFixed(2)).join() ?? '');
      still=origin.distanceToSquared(stillAt)<.09 && sun===stillSun ? still+1 : 0;
      stillAt.copy(origin); stillSun=sun;
      if (still>1 && restMs && !globalThis.__koopReflectAll) due=now+restMs;
      [done,write]=[write,done];
      next.copy(origin);
      if (u.uBlockMix.value<1) {
        // Nothing valid is on screen after a cut. Show the whole strip.
        fading=false;
        mix(1);
        u.uBlock.value=show.texture;
        u.uBlockEye.value.copy(next);
        u.uBlockMix.value=1;
      } else {
        fading=true;
        fadeLast=now;
        fadeEnd=now+4*interval;
      }
    }
    return sparse;
  }
  return {
    update,
    dispose() {
      stopped=true;
      scans.dispose();
      u.uBlock.value=null; u.uBlockMix.value=0;
      show.dispose(); done.dispose(); write.dispose();
      if (!paint) { blend.dispose(); quad.geometry.dispose(); }
    },
  };
}
