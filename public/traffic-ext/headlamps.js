// Paint in the same pass as the pavement beams. The two lenses of each
// active vehicle share its full banked transform, even across a detail swap.
import { farLamps } from './far-lamps.js';

// The dipped beam on the road: metres of road it lights, cut across into strips that bend with the road (one flat sheet sank into
// every rise and dip, and with the nose of a braking car, and its light then ended in a straight line).
const REACH = 26, LOW_REACH = 20, STRIPS = 8, LOW_STRIPS = 5, half = s => 1.3 + .24 * s; // half width of the lit road s metres ahead (estimate)

const vertex = `
  attribute vec4 aHead, aTail;
  uniform float uHeight, uTime, uWet;
  uniform vec2 uHaze;
  uniform vec3 uFar;
  varying vec2 v, grain;
  varying vec4 tint;
  varying vec3 wet;
  varying float cover;
  void main(){
    tint=vec4(0.);cover=0.;
    if(aHead.w==0.){
      // One strip of a beam. v = metres to the left of the middle and ahead of the car; aTail = road heights at its four corners.
      float s=mix(aHead.x,aHead.y,position.z),e=position.x/3.;
      v=vec2(e*(1.3+.24*s),s);
      wet=vec3(floor(aHead.z)*.125,fract(aHead.z)*(1.-.45*uWet),e);
      vec4 on=modelViewMatrix*instanceMatrix*vec4(v.x,mix(mix(aTail.z,aTail.w,position.z),mix(aTail.x,aTail.y,position.z),.5+.5*e),s,1.);
      // A little toward the eye, over the crown and the paint of the road between the measured corners.
      float away=length(on.xyz);
      on.xyz*=1.-min(.4,(.09+.004*away)/max(.1,away));
      gl_Position=projectionMatrix*on;
      // The drawn road lies up to a hand's breadth over the one the cars are placed on. Seen from low down the pull above cannot
      // make up for that, so only the depth is taken a little higher as well: the light itself stays where it is.
      vec4 up=gl_Position+projectionMatrix*vec4(.22*viewMatrix[1].xyz,0.);
      gl_Position.z=up.z/up.w*gl_Position.w;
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
    if(!stream&&aTail.w<0.){
      // The lamp in the wet road. A lamp at height h over a rough wet surface is mirrored not as a point but as a streak on the
      // ground, on the line from under the lamp to the viewer (the fragment shader finds where along it). The sheet lies in the
      // plane of the car, so it follows the slope of the road, and is as wide as the lens, never thinner than a pixel.
      vec3 up=normalize(instanceMatrix[1].xyz),foot=(instanceMatrix*vec4(pos.x,0.,pos.z,1.)).xyz;
      vec3 lie=cameraPosition-foot;
      float tall=dot(lie,up);
      lie-=up*tall;
      float D=length(lie),reach=min(.92*D,30.+.25*D),s=position.z*reach;
      lie/=max(.1,D);
      float w0=(head?.15:.2)+.014*s,w=max(w0,1.1*max(1.,D-s)/(.5*uHeight*projectionMatrix[1][1]));
      vec3 P=foot+lie*s+cross(up,lie)*(position.x/3.)*w+up*(.03+.0015*D);
      float show=uWet*smoothstep(side,.5,abs(facing))*(1.-smoothstep(200.,270.,d))*(1.-smoothstep(uHaze.x,uHaze.y,d))*step(.3,tall);
      // 추정 (estimate): the share of the lamp the wet road returns. A headlamp is aimed down at the road, so it returns more than a tail lamp.
      tint=vec4((head?vec3(1.,.98,.91)*2.:vec3(1.,.046,.014)*(stop?1.8:1.))*show*w0/w,-1.);
      v=vec2(position.x/3.,s);
      wet=vec3(max(.2,pos.y),tall,D);
      grain=P.xz;
      cover=1.-smoothstep(12.,40.,d);
      gl_Position=show>0.?projectionMatrix*viewMatrix*vec4(P,1.):vec4(2.,0.,0.,1.);
      return;
    }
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
    bool flash=head&&mod(floor(bits*.125),4.)==1.; // headlamp flash (manners.js), or one phase of a siren
    float energy=flash?2.6:head?1.13:stop?1.04:.61;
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
  varying vec2 v, grain;
  varying vec4 tint;
  varying vec3 wet;
  varying float cover;
  float grit(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  void main(){
    if(tint.w<0.){
      // How far the road surface must lean to mirror the lamp to the eye at s metres from under the lamp: half the difference of
      // the two elevations. Wet asphalt leans that far often near the mirror point and seldom far from it.
      // 추정 (estimate): the spread of surface slopes, about 12 degrees, and the fall of the lamp's light with distance.
      float s=v.y,lean=.5*(atan(wet.x,s)-atan(wet.y,max(.01,wet.z-s)));
      // A rough mirror seen at a low angle is brighter, by the distance to the eye over the eye height (the 1/cos of the view angle
      // in the microfacet law), which is why a far car still shows a short bright streak under it.
      float streak=exp2(-34.*lean*lean)*clamp((wet.z-s)/(11.*wet.y),.5,4.)/(1.+.022*s*s);
      float across=1.-v.x*v.x;
      // The road grain breaks it up: films of water half a metre across hold the light, the stones between them scatter it.
      vec2 c=grain*1.7,i=floor(c),f=c-i;
      f*=f*(3.-2.*f);
      float film=mix(mix(grit(i),grit(i+vec2(1.,0.)),f.x),mix(grit(i+vec2(0.,1.)),grit(i+1.),f.x),f.y);
      float stone=mix(1.,.35+1.3*grit(floor(grain*14.)),cover);
      gl_FragColor=vec4(tint.rgb*streak*across*across*(.3+1.4*film*film)*stone,0.)*uNight;
      return;
    }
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
    // 추정 (estimate): the pattern of a dipped beam for traffic on the right. Two lamps, brightest some metres ahead, spreading and
    // fading with distance, reaching further along the kerb than toward oncoming traffic.
    float s=v.y,x=v.x+.05*s;
    float w=.5+.13*s,a=(abs(x)-.62)/w,o=x/(1.1+.3*s);
    float beam=exp2(-1.6*a*a),spill=exp2(-1.8*o*o);
    float far=mix(26.,17.,smoothstep(-1.6,1.4,x));
    float fade=smoothstep(.3,4.8,s)*exp2(-.075*s)*(1.-smoothstep(.35*far,far,s));
    // The body of the car in front takes the light, and it runs out before the sides of the strip.
    fade*=(1.-smoothstep(wet.x-1.2,wet.x,s))*(1.-smoothstep(.72,1.,abs(wet.z)))*wet.y;
    gl_FragColor=vec4(vec3(.97,.98,1.)*uNight*fade*(.34*beam+.12*spill),0.);
  }`;

// Read by the new renderer (src/webgpu/ports/water-glsl.js): the bright part of a lens moves by itself, a beam on the road does not.
const lone = `
  varying vec2 v;
  varying vec4 tint;
  void main(){ gl_FragColor=vec4(tint.w>0.&&dot(tint.rgb,vec3(1.))>.05&&dot(v,v)<1.5+tint.w*tint.w?1.:0.); }`;

export function headlamps(T, root, low, uNight, lenses, Attribute, road) {
  const cap = low ? 4 : 12, range = low ? 36 : 65, range2 = range * range, strips = low ? LOW_STRIPS : STRIPS, reach = low ? LOW_REACH : REACH, beamCap = cap * strips;
  const near = new Array(cap), dist = new Float32Array(cap);
  const farCap = lenses && road ? low ? 500 : 1800 : 0; let far0 = 0, sent = true; // the far lights lie before all others
  // On a wet road the lamps of the cars near by are also drawn in the road: two more instances of the same draw for a car.
  const lensCap = lenses ? Math.max(low ? 560 : 1000, Object.values(lenses).reduce((n, l) => n + 2*l[3], 0)) : 0, wetCap = low ? 80 : 640, wetOf = new Uint16Array(wetCap >> 1);
  const count = farCap + beamCap + wetCap + lensCap, ground = road?.surfY && roadHeights(road.surfY);
  const geo = new T.PlaneGeometry(6, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);
  const pair = name => {
    if (!lenses) return;
    const a = new Attribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const head = pair('aHead'), tail = pair('aTail'), uHeight = { value: 1 }, uTime = { value: 0 }, uHaze = { value: new T.Vector2(950, 11500) }, uFar = { value: new T.Vector3() }, uWet = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uNight, uHeight, uTime, uHaze, uFar, uWet },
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
      // Rain, and the hours after it while the road dries (weather.js). Snow covers the road instead.
      const sky = globalThis.__game?.weather, damp = sky && sky.mode !== 'snow' ? Math.min(1, 1.6 * Math.max(sky.wet || 0, sky.wetCover || 0)) : 0;
      uWet.value = damp;
      let n = 0, lights = far0, pairs = 0;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i], m = a.motion;
        if (!a.active || a.condition === 0) continue; // burnt out
        const d = (m[4] - x) ** 2 + (m[6] - z) ** 2;
        const im = a.im, j = a.slot;
        if (lenses && im) {
          // The source array is common to both LODs. It also holds parked and hidden slots, which must never contribute glare or
          // spill: only cars that drive are asked here, the extra cars of a busy street too, whose slots lie after the parked ones.
          const l = lenses[im.name], lit = l?.[7] > 0; // none on machines without lamps
          if (j >= im.count) continue;
          const M = im.instanceMatrix.array, at = j*16;
          if (M[at]*M[at] + M[at+2]*M[at+2] < 1e-6) continue;
          if (lit && d < 1200*1200 && lights+2 <= count-beamCap) {
            pose.matrix.fromArray(M, at);
            const sig = Math.floor(im.sigA[j]) + 1;
            if (damp > .03 && d < 270*270 && pairs < wetOf.length) wetOf[pairs++] = lights;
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
      const M = mesh.instanceMatrix.array, H = head?.array, L = tail?.array;
      for (let i = 0; i < pairs; i++) for (let k = wetOf[i], e = k + 2; k < e && lights < count - beamCap; k++, lights++) {
        M.copyWithin(lights*16, k*16, k*16 + 16);
        H.copyWithin(lights*4, k*4, k*4 + 4);
        L.copyWithin(lights*4, k*4, k*4 + 4);
        L[lights*4 + 3] *= -1; // the sign tells the shader this one lies in the road
      }
      mesh.count = lights + n * strips;
      ground?.next();
      // A beam comes up and goes out by distance, never at once: at the end of the range, or where the next nearest car takes its place.
      const last = n === cap ? Math.min(range, Math.sqrt(dist[n - 1])) : range;
      for (let i = 0, at = lights; i < n; i++) {
        const a = near[i], m = a.motion, o = a._who === 0 && a._wr, fx = m[7], fz = m[8], nose = a.len * .5, X = m[4] + fx * nose, Z = m[6] + fz * nose;
        let stop = reach;
        const block = q => {
          const p = q.motion, dx = p[4] - X, dz = p[6] - Z, ahead = dx * fx + dz * fz;
          if (ahead > 0 && ahead - q.len * .5 < stop && Math.abs(dx * fz - dz * fx) < (a.wid + q.wid) * .4 && Math.abs(p[5] - m[5]) < 3) stop = Math.max(.1, ahead - q.len * .5);
        };
        if (o?.active) block(o);
        for (let j = 0; j < agents.length; j++) if (agents[j].active && agents[j] !== a) block(agents[j]);
        const gain = Math.min(.99, Math.max(0, (last * 1.02 - Math.sqrt(dist[i])) / (last * .25))), k = Math.floor(stop * 8) + gain;
        // Road heights at half the width left and right, carried on to the edges: the bright middle lies on the road, crown or not.
        const side = (s, e) => { const w = half(s) * .5 * e, x = X + fx * s + fz * w, z = Z + fz * s - fx * w; return (ground?.at(x, z, a.edge, m, s) ?? m[5] - Math.tan(m[10]) * s) - m[5]; };
        let l0 = side(0, 1), r0 = side(0, -1);
        for (let j = 0; j < strips; j++) {
          const s0 = reach * j / strips, s1 = reach * (j + 1) / strips, l1 = side(s1, 1), r1 = side(s1, -1);
          pose.matrix.set(fz, 0, fx, X, 0, 1, 0, m[5] + .06, -fx, 0, fz, Z, 0, 0, 0, 1);
          head?.setXYZW(at, s0, s1, k, 0);
          tail?.setXYZW(at, 1.5 * l0 - .5 * r0, 1.5 * l1 - .5 * r1, 1.5 * r0 - .5 * l0, 1.5 * r1 - .5 * l1);
          mesh.setMatrixAt(at++, pose.matrix); l0 = l1; r0 = r1;
        }
      }
      if (!mesh.count) return;
      send(mesh.instanceMatrix, mesh.count);
      if (head) { send(head, mesh.count); send(tail, mesh.count); }
      mesh.visible = true;
    },
    dispose() { root.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); }
  };
}

// Heights of the road, kept on a grid of 2 m, so that beams that pass over the same road ask for them once. A point that is not known
// yet is on the plane of the car; 80 points are looked up a frame.
export function roadHeights(surfY, cell = 2, budget = 80, most = 6000) {
  let now = new Map(), old = new Map(), left = budget;
  function node(i, j, edge, m) {
    const k = ((i & 0xffff) * 65536 + (j & 0xffff)) * 64 + (Math.round(m[5] / 4) & 63); // roads above each other are kept apart
    let y = now.get(k);
    if (y === undefined) {
      if (left <= 0) return old.get(k);
      left--;
      y = surfY(edge, i * cell, j * cell, m[5]);
      now.set(k, y = Math.abs(y - m[5]) < 4 ? y : null);
      if (now.size >= most) { old = now; now = new Map(); }
    }
    return y;
  }
  return {
    next() { left = budget; },
    at(x, z, edge, m, s) {
      const i = Math.floor(x / cell), j = Math.floor(z / cell), u = x / cell - i, v = z / cell - j, flat = m[5] - Math.tan(m[10] || 0) * s;
      const a = node(i, j, edge, m) ?? flat, b = node(i + 1, j, edge, m) ?? flat, c = node(i, j + 1, edge, m) ?? flat, d = node(i + 1, j + 1, edge, m) ?? flat;
      return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    },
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
