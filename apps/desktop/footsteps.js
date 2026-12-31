// Local presentation only. A step is a transition in the original foot
// lock, never a timer or a second walk cycle. Lengths and decay are estimates.
function footMarks(g, tier) {
  const T = g.THREE, capacity = [0,24,48,96][tier];
  const clock = { value:0 }, cover = { value:0 }, life = { value:1 };
  let contacts = new WeakMap(), body, own, mesh, stamps;
  let fits, snow, at = -1, last = -1, index = 0, alive = 0, x0, y0, z0;
  function create() {
    const geometry = new T.PlaneGeometry(2,2);
    stamps = new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('aStep', stamps);
    const material = new T.ShaderMaterial({
      transparent:true, depthWrite:false, depthTest:true, toneMapped:false,
      polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
      uniforms:{ uNow:clock, uCover:cover, uLife:life },
      vertexShader:`
        attribute vec4 aStep;
        uniform float uNow, uCover, uLife;
        varying vec2 vPoint;
        varying vec3 vStep;
        void main() {
          float t = (uNow - aStep.x) / uLife;
          vec4 view = modelViewMatrix * instanceMatrix * vec4(position,1.);
          float gain = min(uCover,aStep.z) * (1.-smoothstep(8.,16.,length(view.xyz)));
          vPoint = vec2(position.x*aStep.y,-position.y);
          vStep = vec3(t,gain,aStep.w);
          gl_Position = t<0. || t>=1. || gain<=0. ? vec4(2.,0.,0.,1.) : projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec2 vPoint;
        varying vec3 vStep;
        float rubber(vec2 p,vec2 r,float k) {
          vec2 q=abs(p)-r+k;
          return length(max(q,0.))+min(max(q.x,q.y),0.)-k;
        }
        void main() {
          vec2 p=vPoint;
          float age=vStep.x, gain=vStep.y;
          if(vStep.z>.5) {
            // Reuse the weather channel for the sole shape at touchdown.
            // Thick soles spread the pressure. A raised heel leaves a gap.
            float block=step(2.5,vStep.z), slim=step(3.5,vStep.z);
            float boot=step(1.5,vStep.z)-block;
            p.x=p.x*(1.-.10*boot+.05*block+.09*slim)+.095*p.y;
            float arch=(.105-.054*boot+.035*block)*exp2(-26.*(p.y+.13)*(p.y+.13));
            float toe=rubber(vec2(p.x+arch,p.y-.30-.08*block),vec2(.63-arch,.51-.07*block),.39);
            float heel=rubber(vec2(p.x-.02,p.y+.55+.07*block),vec2(.49-.08*slim,.297-.08*block),.21);
            float d=min(toe,heel), aa=clamp(fwidth(d),.012,.6);
            float edge=1.-smoothstep(.0,.11+aa,abs(d));
            float pressed=1.-smoothstep(-aa,.04+aa,d);
            // Blend the grooves to solid pressure below pixel scale.
            float row=(p.y+.13*abs(p.x))*(6.-1.6*boot);
            float detail=1.-smoothstep(.14,.48,fwidth(row));
            float lug=mix(.77,smoothstep(.055,.18,abs(fract(row)-.5)),detail*(1.-.7*block));
            // A compacted heel, a shallower forefoot and a raised lip
            // in fresh snow. Keep the relief in foot space as the view turns.
            float pressure=mix(.94,.76,smoothstep(-.35,.55,p.y));
            float hollow=pressed*(pressure*(.68+.32*lug)+.15*edge);
            float rim=.52*edge*(1.-pressed);
            float ink=hollow+rim;
            vec3 colour=mix(vec3(.32,.40,.50),vec3(.91,.96,1.),rim/max(.001,ink));
            float fade=1.-smoothstep(.18,1.,age);
            gl_FragColor=vec4(colour,clamp(ink*gain*fade*.49,0.,.55));
          } else {
            // The toe disturbs the water slightly ahead of the heel.
            // Let the two small rings overlap as the shoe rolls forward.
            float r=length(p*vec2(1.,.86));
            float toe=length(p-vec2(-.04,.23));
            float w=.031+min(.2,fwidth(r))*.6;
            vec2 a=(vec2(r,toe)-vec2(.12+.78*age,.78*age-.05))/w;
            vec2 b=a-vec2(1.12);
            vec2 bands=vec2(.91,.56*smoothstep(.12,.3,age));
            float crest=dot(exp2(-a*a),bands);
            float trough=dot(exp2(-b*b),bands)*.62;
            float light=clamp(.6+.38*p.y+.2*abs(p.x),.2,1.);
            float fade=(1.-smoothstep(.2,1.,age))*(1.-smoothstep(.83,1.,length(p)));
            vec3 colour=mix(vec3(.024,.042,.065),vec3(.72,.87,1.),crest/max(.001,crest+trough));
            gl_FragColor=vec4(colour,min(.65,(crest+trough)*gain*fade*light*.027/w));
          }
        }`
    });
    mesh = new T.InstancedMesh(geometry,material,capacity);
    mesh.name = 'desktop-foot-marks';
    mesh.frustumCulled = mesh.visible = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    g.scene.add(mesh);
  }
  function clear() {
    if (mesh) { mesh.count = 0; mesh.visible = false; }
    body = own = undefined;
    contacts = new WeakMap();
    index = alive = 0;
    last = -1;
  }
  function release() {
    clear();
    if (!mesh) return;
    mesh.removeFromParent();
    mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose();
    mesh = stamps = null;
  }
  // Estimated contact patches from the shared wardrobe. Match the thick
  // soles and block heels in scripts/people/shoes.py without new assets.
  function sole(name) {
    switch (name) {
      case 'winter-boots': case 'work-boots': case 'fur-boots': case 'biker-boots': return 2;
      case 'derby': case 'loafers': case 'ankle-boots': case 'long-boots': return 3;
      case 'flats': case 'pumps': case 'mary-janes': return 4;
      default: return 1;
    }
  }
  function mark(x,y,z,yaw,grade,size,side,look) {
    if (!Number.isFinite(x+y+z+yaw+grade+size) || Math.abs(grade) > .35 || size < .35 || size > 2) return;
    const eye = g.camera?.position || g.st.pos;
    const range = (eye.x-x)**2 + (eye.y-y)**2 + (eye.z-z)**2;
    if (range > 16*16) return;
    const s = Math.sin(yaw), c = Math.cos(yaw), back = .064*size;
    const w = size * (snow ? .092 : .31), h = size * (snow ? .16 : .34);
    const cx = x-s*back, cz = z-c*back;
    let centre = y-grade*back, across = 0;
    // The foot lock tracks the walking direction only. At touchdown,
    // sample opposite sides of this sole on the same walkable surface.
    // Use both slopes only if the two midpoints agree. A kerb should
    // interrupt the mark instead of projecting a wet disc across levels.
    if (fits > 0 && range < 6*6 && typeof g.surfaceAt === 'function') {
      fits--;
      const right = g.surfaceAt(cx+c*w,cz-s*w,y,.4);
      const left = g.surfaceAt(cx-c*w,cz+s*w,y,.4);
      const front = g.surfaceAt(cx+s*h,cz+c*h,y,.4);
      const rear = g.surfaceAt(cx-s*h,cz-c*h,y,.4);
      if (Number.isFinite(right) && Number.isFinite(left) && Number.isFinite(front) && Number.isFinite(rear)) {
        const a = (right+left)*.5, b = (front+rear)*.5;
        const slope = (front-rear)/(2*h), bank = (right-left)/(2*w);
        if (Math.abs(a-b) > .014 || slope*slope+bank*bank > .35*.35) return;
        // The pavement under a citizen can sit above the road reported
        // by an older pack. Keep the original lock there.
        const height = (a+b)*.5;
        if (Math.abs(height+slope*back-y) <= .065) {
          centre = height; grade = slope; across = bank;
        }
      }
    }
    if (!mesh) create();
    // A nearby origin preserves centimetre detail far from Seoul.
    if (!mesh.count) { x0 = x; y0 = y; z0 = z; mesh.position.set(x0,y0,z0); }
    const m = mesh.instanceMatrix.array, k = 16*index;
    m[k] = c*w; m[k+1] = across*w; m[k+2] = -s*w; m[k+3] = 0;
    m[k+4] = -s*h; m[k+5] = -grade*h; m[k+6] = -c*h; m[k+7] = 0;
    m[k+8] = 0; m[k+9] = 1; m[k+10] = 0; m[k+11] = 0;
    m[k+12] = cx-x0; m[k+13] = centre-y0+.009; m[k+14] = cz-z0; m[k+15] = 1;
    stamps.setXYZW(index,at,side,cover.value,snow ? sole(look?.shoes?.name) : 0);
    mesh.count = Math.min(capacity,mesh.count+1);
    mesh.visible = true;
    index = (index+1)%capacity;
    alive = Math.min(capacity,alive+1);
    last = at;
  }
  function contact(pair,i,down,x,y,z,yaw,grade,size,look) {
    const was = pair[i];
    const hit = !was.down && down;
    was.down = down;
    if (!hit || at-was.at < .2 || (x-was.x)**2+(z-was.z)**2 < .0324) return;
    was.at = at; was.x = x; was.z = z;
    mark(x,y,z,yaw,grade,size,i ? -1 : 1,look);
  }
  const lock = (down,x,z) => ({ down,x,z,at:-1 });
  function pedestrian(ref) {
    const p = ref.p;
    const legs = p.feet?.legs;
    if (!p.visible || !p.seen || !p.grounded || p.row < 0 || !p.footing?.on ||
        !legs || legs.length !== 2 || p.distance >= 16) { contacts.delete(ref); return; }
    // A culled resident can come back with the same rig. Only a continuous
    // binding may turn an airborne foot into a confirmed new step.
    let pair = contacts.get(ref);
    if (!pair) {
      pair = legs.map(f=>lock(f.down,f.x,f.z));
      contacts.set(ref,pair);
      return;
    }
    for (let i=0;i<2;i++) {
      const f = legs[i];
      const planted = f.down && f.held && !f.step && Math.abs(f.tread || 0) < .01;
      contact(pair,i,planted,f.x,f.base,f.z,f.yaw,f.tilt || 0,p.size,p.look);
    }
  }
  function player() {
    // The player's solo figure exposes the actual toe and ankle matrices
    // from the last draw. The foot solver of the crowd is private to it.
    const st = g.st, host = g.getPerson?.();
    if (!host?.visible || st.mode !== 'walk' || !st.onGround || st.inCar || st.bike || st.seat ||
        st.mud || g.traffic?.riding) { own = null; return; }
    if (body?.parent !== host || !body?.visible) {
      body = host.children.find(o=>o.visible && o.userData?.person?.bones);
      own = null;
    }
    const bones = body?.userData?.person?.bones;
    if (!bones) return;
    const size = body.scale.y*host.scale.y, root = host.matrixWorld.elements;
    for (let i=0;i<2;i++) {
      const toe = bones[i?'Toe.R':'Toe.L']?.matrixWorld?.elements;
      const foot = bones[i?'Foot.R':'Foot.L']?.matrixWorld?.elements;
      if (!toe || !foot) { own = null; return; }
      const x = toe[12], z = toe[14], y = root[13];
      const down = Math.abs(toe[13]-y) < .084*size && Math.abs(foot[13]-y) < .16*size &&
        (x-st.pos.x)**2 + (z-st.pos.z)**2 < 1.45;
      if (!own) own = [];
      if (!own[i]) { own[i] = lock(down,x,z); continue; }
      if (!down || own[i].down) { own[i].down = down; continue; }
      const yaw = Math.atan2(x-foot[12],z-foot[14]);
      const floor = g.surfaceAt?.(x,z,y,1.2) ?? y;
      if (Math.abs(floor-y) < .1) contact(own,i,true,x,floor,z,yaw,0,size,body.userData.look);
      else own[i].down = true;
    }
  }
  function frame(time, actors) {
    const w = g.weather, feet = g.st.pos;
    const white = w?.lying ?? w?.snowCover ?? 0, wet = w?.groundWet ?? w?.wetCover ?? w?.wet ?? 0;
    const powder = white > .18;
    if (!Number.isFinite(time) || !(powder || wet > .42) || !feet || g.st.mode !== 'walk') {
      if (mesh || at >= 0) { release(); at = -1; }
      return 0;
    }
    if (time === at) return alive;
    if (snow !== powder || at > time || time-at > .5 || mesh && (feet.x-x0)**2 + (feet.z-z0)**2 > 48*48) clear();
    snow = powder; clock.value = at = time;
    cover.value = Math.min(1,snow ? (white-.18)*2.2 : (wet-.42)*2.4);
    life.value = snow ? 9 : .68;
    // Once all marks have faded the next draw starts at instance zero.
    // A retained cursor would write the first new splash outside mesh.count.
    if (mesh && last >= 0 && at-last >= life.value) {
      mesh.count = alive = index = 0; mesh.visible = false; last = -1;
    }
    const old = index;
    // Spend at most four or eight extra height reads per rendered frame.
    // Prefer the player's feet. Distant or additional walkers keep their lock.
    fits = tier-1;
    player();
    for (const ref of actors.values()) pedestrian(ref);
    if (mesh && old !== index) mesh.instanceMatrix.needsUpdate = stamps.needsUpdate = true;
    while (alive && at-stamps.array[4*((index+capacity-alive)%capacity)] >= life.value) alive--;
    return alive;
  }
  return { frame, release };
}
module.exports = { footMarks };
