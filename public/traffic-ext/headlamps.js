// Paint in the same pass as the pavement beams. The two lenses of each
// active vehicle share its full banked transform, even across a detail swap.
const vertex = `
  attribute vec4 aHead, aTail;
  uniform float uHeight;
  varying vec2 v;
  varying vec4 tint;
  void main(){
    tint=vec4(0.);
    if(aHead.w==0.){
      v=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      return;
    }
    vec3 eye=cameraPosition-instanceMatrix[3].xyz;
    float d=length(eye);
    float facing=dot(eye,instanceMatrix[2].xyz)/max(.1,d);
    if(abs(facing)<.28||d<7.||d>=280.){
      v=vec2(0.);
      gl_Position=vec4(2.,0.,0.,1.);
      return;
    }
    bool head=facing>0.;
    vec3 pos=head?aHead.xyz:aTail.xyz;
    float bits=aHead.w-1.;
    bool amber=mod(floor(bits/(pos.x>0.?1.:2.)),2.)>0.;
    bool stop=mod(floor(bits*.25),2.)>0.;
    vec4 mv=modelViewMatrix*instanceMatrix*vec4(pos,1.);
    // Put the light just in front of the cover glass. A wall, a nearer
    // vehicle or the far side of this same car still occludes it.
    mv.xyz-=normalize(mv.xyz)*.075;
    float ppm=.5*uHeight*projectionMatrix[1][1]/max(1.,-mv.z);
    float spread=clamp(.74+.068*ppm,.85,1.94);
    float halfBar=min(4.,ppm*(head?.046:.124))*aTail.w;
    vec2 q=vec2(position.x/3.,1.-2.*position.z);
    vec2 offset=q*(vec2(5.5,3.9)*spread+vec2(halfBar,0.));
    v=offset/spread;
    tint.w=1.+halfBar/spread;
    vec3 colour=amber?vec3(1.,.29,.015):head?vec3(1.,.98,.91):vec3(1.,.046,.014);
    float energy=head?1.13:stop?1.04:.61;
    if(amber)energy=.92;
    float gain=smoothstep(7.,22.,d)*(1.-smoothstep(155.,280.,d));
    gain*=smoothstep(.28,.83,abs(facing))*aTail.w;
    tint.rgb=colour*energy*gain;
    gl_Position=projectionMatrix*mv;
    gl_Position.xy+=2.*offset*gl_Position.w/uHeight*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
  }`;

const fragment = `
  uniform float uNight;
  varying vec2 v;
  varying vec4 tint;
  void main(){
    if(tint.w>0.){
      // A slim emitter under a soft veil. The dim, tapered horizontal tail
      // preserves direction signals without turning a distant lamp into a disc.
      vec2 p=vec2(max(0.,abs(v.x)-(tint.w-1.)),v.y);
      float r2=dot(p,p);
      float streak=exp2(-.20*p.x*p.x-7.*p.y*p.y);
      float core=exp2(-1.62*r2);
      float veil=exp2(-.375*r2);
      gl_FragColor=vec4(tint.rgb,uNight*(.88*core+.19*veil+.18*streak));
      return;
    }
    float t=v.y,x=v.x+.28*t;
    float dx=abs(abs(x)-.67-.24*t);
    float spread=.26+1.62*t;
    float beam=1.-smoothstep(.0,spread,dx);
    float spill=1.-smoothstep(.68,1.2+1.75*t,abs(x));
    float cutoff=mix(.82,1.,1.-smoothstep(-.5,.5,x));
    float fade=smoothstep(.0,.23,t)*(1.-smoothstep(.35,cutoff,t));
    gl_FragColor=vec4(.97,.98,1.,uNight*fade*(.24*beam+.08*spill));
  }`;

function stream(a, n) {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * a.itemSize);
  a.needsUpdate = true;
}

export function headlamps(T, root, low, uNight, lenses, Attribute) {
  const cap = low ? 4 : 12, range2 = low ? 900 : 2500;
  const near = new Array(cap), dist = new Float32Array(cap);
  const count = cap + (lenses ? Object.values(lenses).reduce((n, l) => n + 2*l[3], 0) : 0);
  const geo = new T.PlaneGeometry(6, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);
  const pair = name => {
    if (!lenses) return;
    const a = new Attribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const head = pair('aHead'), tail = pair('aTail'), uHeight = { value: 1 };
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNight, uHeight },
    vertexShader: vertex, fragmentShader: fragment,
  });
  const mesh = new T.InstancedMesh(geo, mat, count), pose = new T.Object3D();
  const size = new T.Vector2();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = mesh.visible = false;
  mesh.onBeforeRender = r => { uHeight.value = r.getRenderTarget()?.height || r.getDrawingBufferSize(size).y; };
  root.add(mesh);
  return {
    paint: paintLight(uNight),
    update(agents, x, z) {
      mesh.visible = false;
      if (uNight.value < .05) return;
      const own = globalThis.__game?.streetlights?.own;
      let n = 0, lights = 0;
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
          if (l && d < 330*330 && lights+2 <= count-cap) {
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
      stream(mesh.instanceMatrix, mesh.count);
      if (head) stream(head, mesh.count);
      if (lights) stream(tail, lights);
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
