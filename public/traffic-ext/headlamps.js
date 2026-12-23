// Paint in the same pass as the pavement beams. The two lenses of each
// active vehicle share its full banked transform, even across a detail swap.
import { farLamps } from './far-lamps.js';

const vertex = `
  attribute vec4 aHead, aTail;
  uniform float uHeight, uTime;
  uniform vec2 uHaze;
  uniform vec3 uFar;
  varying vec2 v;
  varying vec4 tint;
  varying float cover;
  void main(){
    tint=vec4(0.);cover=0.;
    if(aHead.w==0.){
      v=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      return;
    }
    // A light of the far traffic (far-lamps.js) runs from one point to another: the first two columns.
    bool stream=aHead.w<0.;
    vec3 from=instanceMatrix[0].xyz,way=instanceMatrix[1].xyz-from;
    // Before a signal the last column holds its cycle, offset and green: aHead.x lights cross in one green, and at red all wait
    // halfway in time, where the exponent aHead.z puts the car in the queue.
    vec3 sig=instanceMatrix[3].xyz;
    float go=fract(uTime/aHead.x+aHead.y);
    if(stream&&sig.x>0.){
      float u=min(1.,fract((uTime+sig.y)/sig.x)*sig.x/sig.z);
      go=pow(max(1e-4,fract(.5+aHead.x*mix(u,u*u*(3.-2.*u),.6))),aHead.z);
    }
    vec3 at=stream?from+way*go:instanceMatrix[3].xyz;
    vec3 ahead=stream?way/max(.1,length(way)):instanceMatrix[2].xyz;
    vec3 eye=cameraPosition-at;
    float d=length(eye);
    // Far off and from the air a lamp shows by its glow, seen from any side but straight across. Near by it is a lens in the body.
    float far=stream?1.:max(smoothstep(110.,240.,d),smoothstep(.22,.45,eye.y/max(.1,d))*smoothstep(25.,70.,d));
    float facing=mix(dot(eye,ahead)/max(.1,d),dot(eye.xz,ahead.xz)/max(.1,length(eye.xz)),far);
    float side=mix(.28,.06,far);
    // It starts where the simulated cars end. From high up, where a car body is a speck, it fills in between them as well.
    float ring=stream?length(at.xz-uFar.xy):0.,inner=mix(390.,-130.,smoothstep(70.,170.,eye.y));
    if(abs(facing)<side||d<7.||d>=2600.||stream&&(ring<inner||ring>1500.||d<150.)){
      v=vec2(0.);
      gl_Position=vec4(2.,0.,0.,1.);
      return;
    }
    bool head=facing>0.;
    vec3 pos=stream?vec3(0.):head?aHead.xyz:aTail.xyz;
    float bits=stream?0.:aHead.w-1.;
    bool amber=mod(floor(bits/(pos.x>0.?1.:2.)),2.)>0.;
    bool stop=mod(floor(bits*.25),2.)>0.;
    vec4 mv=modelViewMatrix*(stream?vec4(at,1.):instanceMatrix*vec4(pos,1.));
    // Put the light just in front of the cover glass. A wall, a nearer
    // vehicle or the far side of this same car still occludes it.
    // From afar it comes further forward, past the bonnet that hides the lens from above.
    mv.xyz-=normalize(mv.xyz)*(.075+far*(.9+.012*d));
    float ppm=.5*uHeight*projectionMatrix[1][1]/max(1.,-mv.z);
    float spread=max(clamp(.74+.068*ppm,.85,1.94),far*min(1.15,uHeight/900.));
    float halfBar=min(4.,ppm*(stream?.6:(head?.046:.124)*aTail.w));
    vec2 q=vec2(position.x/3.,1.-2.*position.z);
    vec2 offset=q*(vec2(5.5,3.9)*spread+vec2(halfBar,0.));
    v=offset/spread;
    tint.w=1.+halfBar/spread;
    vec3 colour=amber?vec3(1.,.29,.015):head?vec3(1.,.98,.91):vec3(1.,.046,.014);
    float energy=head?1.13:stop?1.04:.61;
    if(amber)energy=.92;
    energy=mix(energy,max(energy,1.05),far); // the brightest thing on a lit road
    float gain=smoothstep(7.,22.,d)*mix(1.,.8,smoothstep(300.,1500.,d))*(1.-smoothstep(uHaze.x,uHaze.y,d));
    gain*=smoothstep(side,mix(.83,.4,far),abs(facing));
    gain*=stream?smoothstep(inner,inner+130.,ring)*smoothstep(150.,240.,d)*(1.-smoothstep(1300.,1500.,ring)):aTail.w;
    tint.rgb=colour*energy*gain;
    cover=far*min(1.,gain);
    gl_Position=projectionMatrix*mv;
    gl_Position.xy+=2.*offset*gl_Position.w/uHeight*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
  }`;

const fragment = `
  uniform float uNight;
  varying vec2 v;
  varying vec4 tint;
  varying float cover;
  void main(){
    if(tint.w>0.){
      // A slim emitter under a soft veil. The dim, tapered horizontal tail
      // preserves direction signals without turning a distant lamp into a disc.
      vec2 p=vec2(max(0.,abs(v.x)-(tint.w-1.)),v.y);
      float r2=dot(p,p);
      float streak=exp2(-.20*p.x*p.x-7.*p.y*p.y);
      float core=exp2(-1.62*r2);
      float veil=exp2(-.375*r2);
      // Light is added to what lies behind. A far lamp also covers it, or a red one drowns in the glow of a lit road.
      gl_FragColor=vec4(tint.rgb*(.88*core+.19*veil+.18*streak),.9*core*cover)*uNight;
      return;
    }
    float t=v.y,x=v.x+.28*t;
    float dx=abs(abs(x)-.67-.24*t);
    float spread=.26+1.62*t;
    float beam=1.-smoothstep(.0,spread,dx);
    float spill=1.-smoothstep(.68,1.2+1.75*t,abs(x));
    float cutoff=mix(.82,1.,1.-smoothstep(-.5,.5,x));
    float fade=smoothstep(.0,.23,t)*(1.-smoothstep(.35,cutoff,t));
    gl_FragColor=vec4(vec3(.97,.98,1.)*uNight*fade*(.24*beam+.08*spill),0.);
  }`;

// Read by the new renderer (src/webgpu/ports/water-glsl.js): the bright part of a lens moves by itself, a beam on the road does not.
const lone = `
  varying vec2 v;
  varying vec4 tint;
  void main(){ gl_FragColor=vec4(tint.w>0.&&dot(tint.rgb,vec3(1.))>.05&&dot(v,v)<1.5+tint.w*tint.w?1.:0.); }`;

export function headlamps(T, root, low, uNight, lenses, Attribute, road) {
  const cap = low ? 4 : 12, range2 = low ? 900 : 2500;
  const near = new Array(cap), dist = new Float32Array(cap);
  const farCap = lenses && road ? low ? 500 : 1800 : 0; let far0 = 0, sent = true; // the far lights lie before all others
  const count = farCap + cap + (lenses ? Object.values(lenses).reduce((n, l) => n + 2*l[3], 0) : 0);
  const geo = new T.PlaneGeometry(6, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);
  const pair = name => {
    if (!lenses) return;
    const a = new Attribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const head = pair('aHead'), tail = pair('aTail'), uHeight = { value: 1 }, uTime = { value: 0 }, uHaze = { value: new T.Vector2(950, 11500) }, uFar = { value: new T.Vector3() };
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uNight, uHeight, uTime, uHaze, uFar },
    vertexShader: vertex, fragmentShader: fragment, userData: { lone },
  });
  const mesh = new T.InstancedMesh(geo, mat, count), pose = new T.Object3D();
  const size = new T.Vector2();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = mesh.visible = false;
  mesh.onBeforeRender = (r, scene) => {
    uHeight.value = r.getRenderTarget()?.height || r.getDrawingBufferSize(size).y; sent = true;
    const f = scene?.fog; if (f) uHaze.value.set(Math.max(0, f.near), f.far); // a near below 0 is fog that starts at the eye (weather.js)
  };
  const far = farCap && farLamps(road, farCap, (n, M, H) => { far0 = n; mesh.instanceMatrix.array.set(M.subarray(0, n * 16)); head.array.set(H.subarray(0, n * 4)); sent = false; });
  // Only what changes is sent every frame. The far lights go once, and again until a picture was drawn with them.
  const send = (a, n) => { const s = sent ? far0 : 0; a.clearUpdateRanges(); a.addUpdateRange(s * a.itemSize, (n - s) * a.itemSize); a.needsUpdate = true; };
  root.add(mesh);
  return {
    paint: paintLight(uNight),
    update(agents, x, z, dt = 0, share = 0) {
      mesh.visible = false;
      if (uNight.value < .05) return;
      const own = globalThis.__game?.streetlights?.own;
      if (far) { uTime.value = road.clock?.() ?? uTime.value + dt; uFar.value.set(x, z, 0); far.step(x, z, share); }
      let n = 0, lights = far0;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i], m = a.motion;
        if (!a.active || a.condition === 0) continue; // burnt out
        const d = (m[4] - x) ** 2 + (m[6] - z) ** 2;
        const im = a.im, j = a.slot;
        if (lenses && im) {
          // The source array is common to both LODs. It also contains parked
          // and hidden slots, which must never contribute glare or spill.
          const l = lenses[im.name];
          if (j >= im.count || l && j >= l[3]) continue;
          const M = im.instanceMatrix.array, at = j*16;
          if (M[at]*M[at] + M[at+2]*M[at+2] < 1e-6) continue;
          if (l && d < 1200*1200 && lights+2 <= count-cap) {
            pose.matrix.fromArray(M, at);
            const sig = Math.floor(im.sigA[j]) + 1;
            for (let side = -1; side <= 1; side += 2) {
              head.setXYZW(lights, l[0]*side, l[1], l[2], sig);
              tail.setXYZW(lights, l[4]*side, l[5], l[6], l[7]);
              mesh.setMatrixAt(lights++, pose.matrix);
            }
          }
        }
        // The WebGPU renderer lights the road from the lamps themselves.
        if (own || a.wid < 1 || d >= range2 || n === cap && d >= dist[n - 1]) continue;
        let k = Math.min(n, cap - 1);
        while (k && dist[k - 1] > d) {
          near[k] = near[k - 1]; dist[k] = dist[k - 1]; k--;
        }
        near[k] = a; dist[k] = d;
        if (n < cap) n++;
      }
      mesh.count = lights + n;
      for (let i = 0; i < n; i++) {
        const a = near[i], m = a.motion, o = a._who === 0 && a._wr;
        let reach = 12;
        if (o?.active) {
          const q = o.motion;
          reach = Math.min(reach, Math.max(.1, (q[4]-m[4])*m[7] + (q[6]-m[6])*m[8] - (o.len+a.len)*.5));
        }
        pose.position.set(m[4], m[5] + .045, m[6]);
        pose.rotation.set(m[10], m[9], 0, 'YXZ');
        pose.translateZ(a.len * .5);
        pose.scale.set(Math.min(1.35, a.wid * .55), 1, reach);
        pose.updateMatrix();
        head?.setW(lights + i, 0);
        mesh.setMatrixAt(lights + i, pose.matrix);
      }
      if (!mesh.count) return;
      send(mesh.instanceMatrix, mesh.count);
      if (head) send(head, mesh.count);
      if (lights > far0) send(tail, lights);
      mesh.visible = true;
    },
    dispose() { root.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); }
  };
}

// One light vector per visible car. Derive it from the installed street lamps,
// never from the camera. Fold paired arms down to their shared pool centre.
// The weighted direction crosses the midline without switching poles in one tick.
export function paintLight(uNight) {
  const grid = new Map(), lit = new WeakSet(), cell = 36;
  let source, revision;
  function refresh(lights) {
    grid.clear();
    source = lights;
    revision = lights?.version;
    if (!lights?.lamps) return;
    for (const p of lights.lamps) {
      const x = p.tee ? p.x : p.hx, z = p.tee ? p.z : p.hz;
      const power = p.dim ?? 1;
      if (!(power > 0 && Number.isFinite(x + z + p.y + power))) continue;
      const k = Math.floor(x/cell)*65536 + Math.floor(z/cell);
      let bucket = grid.get(k);
      if (!bucket) grid.set(k, bucket = []);
      bucket.push(x, p.y, z, power);
    }
  }
  return function paint(mesh, count, upload, lights = globalThis.__game?.streetlights) {
    if (!count || uNight.value < .05) return;
    const a = mesh.geometry.attributes.aPool;
    if (!a) return;
    // Headlamps also run in fog or rain. The street lamps have their own
    // switch. On power-off clear hidden slots too, in case the batch grows.
    const power = Math.min(1, (lights?.glow || 0) / uNight.value);
    const m = mesh.instanceMatrix.array, out = a.array;
    if (!(power > 0) || !lights?.lamps?.length) {
      if (lit.delete(a)) {
        out.fill(0);
        upload(a, a.count);
      }
      return;
    }
    if (lights !== source || lights.version !== revision) refresh(lights);
    let changed = false;
    for (let i = 0; i < count; i++) {
      const j = i*16, pos = i*4;
      const x = m[j+12], y = m[j+13], z = m[j+14];
      const k = Math.floor(x/cell)*65536 + Math.floor(z/cell);
      let sx = 0, sy = 0, sz = 0, sum = 0, net = 0;
      // Near the viewer the WebGPU renderer shades cars from each lamp.
      const own = lights.own && Math.hypot(x - lights.own.x, z - lights.own.z) < lights.own.r;
      if (!own) for (let dx = -65536; dx <= 65536; dx += 65536) for (let dz = -1; dz <= 1; dz++) {
        const b = grid.get(k + dx + dz);
        if (!b) continue;
        for (let t = 0; t < b.length; t += 4) {
          const X = b[t]-x, Z = b[t+2]-z, Y = b[t+1]-y;
          // A road underneath the lamp's deck must remain dark.
          const d = X*X + Z*Z;
          if (d >= cell*cell || Y*Y >= 12.25) continue;
          const edge = 1 - d/(cell*cell);
          const w = b[t+3] * edge*edge * (1 - Y*Y/12.25)/(1 + d*.0028);
          const f = w*w;
          sum += f;
          sx += f*X; sy += f*Y; sz += f*Z;
          net += w;
        }
      }
      net = Math.round(512 * power * Math.min(net, 1.3));
      if (net) {
        sx = Math.round(sx/sum*512);
        sy = Math.round((9.91+sy/sum)*512);
        sz = Math.round(sz/sum*512);
      } else sx = sy = sz = 0;
      if (out[pos] !== sx || out[pos+1] !== sy || out[pos+2] !== sz || out[pos+3] !== net) {
        changed = true;
        out[pos] = sx; out[pos+1] = sy; out[pos+2] = sz; out[pos+3] = net;
      }
    }
    if (changed) { lit.add(a); upload(a, count); }
  };
}
