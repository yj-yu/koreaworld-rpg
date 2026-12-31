// Only the installed WebGL client loads this layer. Use the live traffic
// slots and the colours and dimensions baked into this release of the fleet.
// Light falloff, wetness and range are visual approximations in metres.
function sceneLights({ THREE:T, scene, st, agents, night, dispatch, G }, enabled, limit = 4) {
  const anchors = new WeakMap(), near = [], strength = [];
  const coats = new WeakMap(), lit = [], tape = new Map();
  let cycle = 0;
  const info = { vehicles:0, lamps:0, wet:0 };
  let mesh, scan = 0, mat, geo, lens, energy, stopped = false;
  const live = a => a.active && a.condition !== 0 && (a.sr && !a.wild || a.pursuit) &&
    (a.kind === 'police' || a.kind === 'ambulance' || a.kind === 'firetruck');
  const fog = { value:new T.Vector2(950,11500) };
  // Ambulance and fire engines also carry rear lamps. Isolate the two
  // forward roof lenses. Missing or changed markings mean no extra light.
  function bulbs(a) {
    const g = a.im?.geometry, p = g?.attributes.position, col = g?.attributes.color;
    if (!p || !col) return;
    if (anchors.has(g)) return anchors.get(g);
    const fire = a.kind === 'firetruck', police = a.kind === 'police';
    const pair = [null, null];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < (fire ? 2.5 : 1.55) || (fire ? z < 2.7 : Math.abs(z) > .65) || Math.abs(x) < .03) continue;
      const r = col.getX(i), green = col.getY(i), b = col.getZ(i);
      const red = r > .57 && green < .05 && Math.abs(b) < .055;
      const blue = police && r < .04 && green > .04 && green < .19 && Math.abs(b) > .43;
      if (!(red || blue)) continue;
      const k = x > 0 ? 1 : 0;
      const q = pair[k] ||= { x0:x, x1:x, y0:y, y1:y, z0:z, z1:z, n:0, blue };
      q.n++;
      q.x0 = Math.min(q.x0,x); q.x1 = Math.max(q.x1,x);
      q.y0 = Math.min(q.y0,y); q.y1 = Math.max(q.y1,y);
      q.z0 = Math.min(q.z0,z); q.z1 = Math.max(q.z1,z);
    }
    const bars = pair.every(q => q && q.n >= 6 && q.x1 - q.x0 > .12) && pair.map(q => ({
      x:(q.x0+q.x1)/2, y:(q.y0+q.y1)/2, z:(q.z0+q.z1)/2,
      width:(q.x1-q.x0)/2, depth:(q.z1-q.z0)/2, blue:q.blue,
    }));
    anchors.set(g,bars); return bars;
  }

  // Three quads per lens, one instanced draw for all vehicles. A tight
  // source on the cover glass, a diffuse roadside patch and a narrow
  // reflection towards the camera, following the vehicle's road plane.
  function attach() {
    const count = 2 * limit, positions = [], index = [];
    for (let mode = 0; mode < 3; mode++) {
      const n = mode*4;
      positions.push(-1,-1,mode, 1,-1,mode, 1,1,mode, -1,1,mode);
      index.push(n,n+1,n+2,n,n+2,n+3);
    }
    geo = new T.BufferGeometry().setIndex(index);
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const attribute = name => {
      const attr = new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
      geo.setAttribute(name,attr); return attr;
    };
    lens = attribute('aLens'); energy = attribute('aEnergy');
    mat = new T.ShaderMaterial({
      depthTest:true, depthWrite:false, transparent:true, blending:T.AdditiveBlending,
      side:T.DoubleSide, toneMapped:false, uniforms:{ uFog:fog, uWet:{value:0} },
      vertexShader:`
        attribute vec4 aLens, aEnergy;
        uniform vec2 uFog;
        uniform float uWet;
        varying vec3 vTint, vShape, vSlope;
        varying vec2 vRoad;
        void main(){
          vec3 right=normalize(instanceMatrix[0].xyz), up=normalize(instanceMatrix[1].xyz);
          vec3 front=normalize(instanceMatrix[2].xyz);
          vec3 foot=(instanceMatrix*vec4(aLens.x,0.,aLens.z,1.)).xyz;
          vec3 eye=cameraPosition-foot;
          float height=dot(eye,up), dist=length(eye);
          float power=aEnergy.x*(1.-smoothstep(37.,62.,dist))*(1.-smoothstep(uFog.x,uFog.y,dist));
          vTint=mix(vec3(1.,.027,.012),vec3(.025,.23,1.),aEnergy.y)*power;
          vShape=position; vRoad=vec2(0.); vSlope=vec3(0.);
          if(position.z<.5){
            vec3 toEye=normalize(eye-up*aLens.y);
            // Front, side or back surface of the existing lens.
            float side=dot(toEye,right), facing=dot(toEye,front);
            float depth=abs(side)*aLens.w+abs(facing)*aEnergy.z+.075;
            vec3 relative=up*aLens.y-eye+toEye*depth;
            vec3 v=mat3(viewMatrix)*relative;
            float spread=clamp(1.+dist*.012,1.,1.6);
            v.xy+=position.xy*vec2(.74,.46)*spread;
            vSlope=vec3(max(.085,abs(facing)*aLens.w+abs(side)*aEnergy.z)/(.74*spread),spread,power);
            gl_Position=projectionMatrix*vec4(v,1.);
            return;
          }
          vec3 w;
          if(position.z<1.5){
            float signX=sign(aLens.x);
            vec2 offset=vec2(signX*(2.8+3.45*position.x),4.7*position.y);
            w=right*offset.x+front*offset.y;
            vRoad=vec2(abs(offset.x+aLens.x),offset.y+aLens.z);
            vSlope.y=.5*aEnergy.w;
          }else{
            if(uWet<.025 || height<.16){gl_Position=vec4(2.,0.,0.,1.);return;}
            vec3 flatEye=eye-up*height;
            float d=length(flatEye), s=(position.y*.5+.5)*min(.9*d,18.);
            vec3 tangent=flatEye/max(.05,d);
            w=tangent*s+cross(up,tangent)*position.x*(aLens.w+.12+.06*s);
            vShape.y=s; vSlope=vec3(aLens.y,height,d);
            vRoad=foot.xz+w.xz;
          }
          vec3 rel=w+up*(.037+.001*dist)-eye;
          if(height<.16) vTint=vec3(0.);
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
        }`,
      fragmentShader:`
        uniform float uWet;
        varying vec3 vTint, vShape, vSlope;
        varying vec2 vRoad;
        float grain(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
          q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
        }
        float film(vec2 point){
          vec2 p=floor(point), f=fract(point);
          f=f*f*(3.-2.*f);
          return mix(mix(grain(p),grain(p+vec2(1.,0.)),f.x),
                     mix(grain(p+vec2(0.,1.)),grain(p+vec2(1.)),f.x),f.y);
        }
        void main(){
          vec2 q=vShape.xy;
          float amount, glint=0.;
          if(vShape.z<.5){
            float r2=dot(q,q);
            float core=exp2(-15.*q.x*q.x-170.*q.y*q.y);
            amount=(1.45*core+.44*exp2(-6.*r2))*(1.-smoothstep(.48,1.,r2));
            // Estimate the LED cells inside the existing lens. Blend to a
            // continuous strip before they become subpixel and shimmer.
            float along=q.x/vSlope.x, cell=along*3.5;
            float detail=1.-smoothstep(.19,.47,fwidth(cell));
            float gap=fract(cell+.5)-.5;
            float diode=mix(.46,exp2(-22.*gap*gap),detail);
            float h=q.y*vSlope.y, footprint=fwidth(h);
            float width=.051+.56*footprint;
            glint=vSlope.z*diode*(1.-smoothstep(.79,1.,abs(along)))*
              exp2(-2.*h*h/(width*width))*(.054/width);
          }else if(vShape.z<1.5){
            float side=smoothstep(vSlope.y-.16,vSlope.y+.3,vRoad.x);
            float r2=dot(q,q);
            amount=.126*side*(1.-smoothstep(.05,1.,r2))/(1.+1.65*r2);
          }else{
            float h=vSlope.x, eye=vSlope.y, d=vSlope.z, s=q.y;
            float lean=.5*(atan(h,s)-atan(eye,max(.01,d-s)));
            // Continuous water films in world space, with fine aggregate
            // attenuated as the camera footprint grows. No temporal noise.
            float cover=film(vRoad*vec2(2.4,3.7));
            float fine=1.-smoothstep(.035,.135,length(fwidth(vRoad)));
            float stone=mix(.5,grain(floor(vRoad*21.)),fine);
            float road=(.27+1.4*cover*cover)*(.56+.98*stone);
            float u=q.x+(cover-.5)*.22;
            float w=max(0.,1.-u*u)*(1.-smoothstep(.75,1.,abs(q.x)));
            float end=1.-smoothstep(.76,1.,s/max(.01,min(.9*d,18.)));
            amount=uWet*road*w*w*end*exp2(-49.*lean*lean)*(.96/(1.+.023*s*s));
          }
          gl_FragColor=vec4(vTint*amount+vec3(.92,.85,.8)*glint,1.);
        }`,
    });
    mat.forceSinglePass = true;
    mesh = new T.InstancedMesh(geo,mat,count);
    mesh.name = 'desktop-emergency-light';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = mesh.visible = false;
    mesh.count = 0; scene.add(mesh);
  }

  // Each roadside kit has its own vertex-coloured material. Its pale bands
  // pick up the light from the parked patrol. Keep the original paint and
  // restore it even when a unit is hidden or the effect is switched off.
  function restore() {
    for (const color of lit) color.copy(coats.get(color));
    lit.length = 0;
  }
  // The two reflective bands are already part of the shared cone mesh.
  // Reuse its white vertices and normals, even after a cone falls over.
  // A steady light on a stationary kit needs no new buffer upload.
  function bands(o, m, height, red, blue) {
    const attrs = o.geometry?.attributes, c = attrs?.color, p = attrs?.position, n = attrs?.normal;
    if (!c || !p || !n || c.count !== p.count || c.count !== n.count || c.count > 4096 ||
        c.itemSize !== 3 || !(c.array instanceof Float32Array) || c.isInterleavedBufferAttribute) return;
    let b = tape.get(c);
    if (!b) {
      const white = [];
      for (let i=0; i<c.count; i++)
        if (Math.min(c.getX(i),c.getY(i),c.getZ(i)) > .65) white.push(i);
      b = { white, original:c.array.slice(), version:-1 };
      tape.set(c,b);
    }
    b.cycle = cycle;
    if (!b.white.length || (p.version === b.version && Math.abs(red-b.r) < .01 && Math.abs(blue-b.b) < .01)) return;
    b.version = p.version; b.r = red; b.b = blue;
    const x = m[4]-o.position.x, y = m[5]-o.position.y+height, z = m[6]-o.position.z;
    const a = c.array, base = b.original;
    for (const i of b.white) {
      const dx = x-p.getX(i), dy = y-p.getY(i), dz = z-p.getZ(i), d = dx*dx+dy*dy+dz*dz;
      const facing = Math.max(0,(n.getX(i)*dx+n.getY(i)*dy+n.getZ(i)*dz)/Math.sqrt(Math.max(d,.01)));
      const k = (3.4+9*facing)/(1+.065*d), j = i*3;
      a[j] = base[j]*(1+k*red);
      a[j+1] = base[j+1]*(1+k*(.12*red+.36*blue));
      a[j+2] = base[j+2]*(1+k*blue);
    }
    c.needsUpdate = true;
  }
  function clearBands(all) {
    for (const [c,b] of tape) {
      if (!all && b.cycle === cycle) continue;
      if (b.white.length) {
        for (const i of b.white) {
          const j = i*3;
          c.setXYZ(i,b.original[j],b.original[j+1],b.original[j+2]);
        }
        c.needsUpdate = true;
      }
      tape.delete(c);
    }
  }
  function reflect(a, bars, power, dark, eye) {
    const sites = dispatch.roadside?.sites;
    if (a.kind !== 'police' || !sites?.size || !dark) return;
    const m = a.motion;
    const gain = dark * Math.min(1,Math.max(0,(45-Math.hypot(m[4]-eye.x,m[5]-eye.y,m[6]-eye.z))/22));
    if (!gain) return;
    for (const s of sites) {
      const c = s.mat?.color;
      if (s.job?.run?.ag !== a || !s.props?.o.visible || !c) continue;
      if (!coats.has(c)) coats.set(c,c.clone());
      lit.push(c);
      let red = 0, blue = 0;
      for (let k = 0; k < 2; k++) {
        const q = gain*power[k];
        if (bars[k].blue) { blue += q; c.b *= 1+1.7*q; c.g *= 1+.38*q; }
        else { red += q; c.r *= 1+1.45*q; c.g *= 1+.08*q; }
      }
      bands(s.props.o,m,(bars[0].y+bars[1].y)*.5,red,blue);
    }
  }
  function release() {
    restore(); clearBands(true);
    if (mesh) {
      mesh.removeFromParent(); mesh.dispose(); geo.dispose(); mat.dispose();
      mesh = mat = geo = lens = energy = null;
    }
    info.vehicles = info.lamps = info.wet = 0;
    near.length = strength.length = 0;
    scan = 0;
  }
  function select(eye) {
    // Read the fleet a few times per second. Keep dispatched vehicles closest
    // to the player ahead of other traffic. Never advance a vehicle ourselves.
    const found = [];
    for (const a of agents) {
      if (!live(a)) continue;
      const m = a.motion, d = Math.hypot(m[4]-eye.x,m[5]-eye.y,m[6]-eye.z);
      if (!(d < 62)) continue;
      const score = d + (a.em || a.pursuit ? 0 : 12);
      let i = found.length;
      while (i && score < found[i-1].score) i--;
      if (i >= limit) continue;
      const old = near.indexOf(a);
      found.splice(i,0,{ a, score, state:old >= 0 && strength[old].spawn === a.spawnN ?
        strength[old] : { spawn:a.spawnN, power:[0,0] } });
      if (found.length > limit) found.pop();
    }
    near.length = strength.length = found.length;
    for (let i = 0; i < found.length; i++) { near[i] = found[i].a; strength[i] = found[i].state; }
  }
  function frame(dt) {
    if (stopped) return;
    const g = G();
    if (!g || !enabled(g)) { if (near.length || mesh) release(); return; }
    const eye = g.camera?.position || st.pos;
    if (!eye || !dt) return;
    restore(); cycle++;
    if ((scan -= dt) <= 0) { scan = .25; select(eye); }
    if (!near.length) { if (mesh) release(); return; }
    let count = 0, vehicles = 0;
    const dark = Math.min(1,Math.max(0,night?.() || 0));
    const sky = g.weather, wet = sky && sky.mode !== 'snow' ?
      Math.min(1,1.6*Math.max(sky.wet || 0,sky.wetCover || 0)) : 0;
    const f = scene.fog;
    if (f?.far > f?.near) fog.value.set(Math.max(0,f.near),f.far);
    else fog.value.set(950,11500);
    for (let i = 0; i < near.length; i++) {
      const a = near[i], im = a.im, slot = a.slot;
      if (a.spawnN !== strength[i].spawn || !live(a) || !im || slot >= im.count) continue;
      const phase = Math.floor(im.sigA?.[slot]) & 24;
      if (!phase) continue;
      let matrix = im.instanceMatrix?.array, index = slot*16;
      // The ordinary instance is hidden when the rear doors open. The van
      // drawn by ambulance-kit holds that same transform until it departs.
      if (a.veil) {
        const root = dispatch.rescue?.jobs.find(j => j.run?.ag === a)?.van?.root;
        if (!root?.visible || !root.parent) continue;
        matrix = root.matrix.elements; index = 0;
      }
      if (!matrix || !(matrix[index]**2+matrix[index+2]**2 > .1)) continue;
      const bars = bulbs(a);
      if (!bars) continue;
      if (!mesh) attach();
      vehicles++;
      for (let k = 0; k < 2; k++) {
        // Preserve the real signal phase. Let its reflection die away softly.
        const on = phase & (8 << k), power = strength[i].power;
        power[k] = on ? 1 : power[k]*Math.exp(-dt*18);
        if (power[k] < .035) continue;
        const b = bars[k];
        for (let j = 0; j < 16; j++) mesh.instanceMatrix.array[count*16+j] = matrix[index+j];
        lens.setXYZW(count,b.x,b.y,b.z,b.width);
        energy.setXYZW(count,power[k]*(.21+.79*dark),b.blue ? 1 : 0,b.depth,a.wid || 1.9);
        count++;
      }
      reflect(a,bars,strength[i].power,dark,eye);
    }
    if (tape.size) clearBands(false);
    info.vehicles = vehicles; info.lamps = count; info.wet = wet;
    if (!mesh) return;
    mesh.visible = count > 0; mesh.count = count;
    mat.uniforms.uWet.value = wet;
    mesh.instanceMatrix.needsUpdate = lens.needsUpdate = energy.needsUpdate = true;
  }
  return { info, frame, release, dispose() { stopped = true; release(); } };
}
module.exports = { sceneLights };
