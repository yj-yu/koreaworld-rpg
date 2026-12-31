// Cold-weather exhaust plumes: when the air is cold, the water vapour in exhaust condenses into a white plume behind each car
// (it shows clearly below about 5 C and grows as it gets colder, 추정 curve COLD). One transparent instanced batch, nearest cars only,
// a few puffs per car drifting back, rising and fading. Battery electric vehicles give none: the 'ev' kind (traffic-meta agentSpec,
// about 3% of cars, near the registered EV share) and police (police_ev model), and city buses at EV_BUS (전기 시내버스 비중, 추정).
// Vehicle local forward is +Z.
export const COLD = [6, -6];
export const EV_BUS = .35, EV_KINDS = new Set(['ev', 'police']);
// plume strength 0..1 from air temperature (C): 0 at COLD[0] and warmer, 1 at COLD[1] and colder
export const plumeK = t => !(t < COLD[0]) ? 0 : Math.min(1, (COLD[0] - t) / (COLD[0] - COLD[1]));
// battery electric (no plume): by kind, and for buses a fixed hash of the slot so the same bus stays electric
export const electric = a => EV_KINDS.has(a.kind) || !!a.isBus && ((a.slot * .7548776662 + .137) % 1) < EV_BUS;

export function exhaust(T, root, low, uNight) {
  const cars = low ? 0 : 18, P = 3, cap = cars * P, range2 = 3600;
  const near = new Array(cars), dist = new Float32Array(cars);
  const geo = new T.SphereGeometry(.32, 8, 6), col = new T.Color();
  const uK = { value: 0 };
  // How far each car's first puff is on its way, 0 to 1, by the car's slot. It only ever moves on, at the pace of the car's speed.
  // Until 2026-12-28 it was the time since the game began times that pace: a car that changed its speed by 0.05 m/s moved every puff by
  // 0.002 of its way for each second played, so after a minute the puffs of a braking car ran back into the pipe and those of
  // any car shook to and fro (in the game at 2 C: 27 % of all steps backwards, 41 % more than 2.5 times too far).
  let phase = new Float32Array(256);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uK, uNight },
    vertexShader: `
      varying float vA;
      varying vec3 vN;
      void main(){
        vA=instanceColor.r;
        vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float uK,uNight;
      varying float vA;
      varying vec3 vN;
      void main(){
        float soft=pow(abs(vN.z),1.5);
        float a=uK*(1.-vA)*smoothstep(0.,.15,vA)*soft*.55;
        gl_FragColor=vec4(vec3(mix(.92,.55,uNight)),a);
      }`
  });
  const mesh = new T.InstancedMesh(geo, mat, Math.max(1, cap)), pose = new T.Object3D();
  mesh.name = 'traffic-exhaust'; mesh.frustumCulled = mesh.visible = false; mesh.count = 0; mesh.renderOrder = 2;
  for (let i = 0; i < cap; i++) mesh.setColorAt(i, col.setRGB(0, 0, 0));
  root.add(mesh);
  const st = { cars: 0, k: 0 };
  return {
    stats: st,
    update(dt, agents, x, z, tempC) {
      mesh.visible = false; st.cars = 0;
      const k = st.k = plumeK(tempC);
      if (!cap || k <= 0) return;
      uK.value = k;
      let n = 0;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i], m = a.motion;
        if (!a.active || a.condition === 0 || a.wid < .6 || electric(a)) continue; // 125cc 스쿠터(폭 .74)도
        const d = (m[4] - x) ** 2 + (m[6] - z) ** 2;
        if (d >= range2 || n === cars && d >= dist[n - 1]) continue;
        let j = Math.min(n, cars - 1);
        while (j && dist[j - 1] > d) { near[j] = near[j - 1]; dist[j] = dist[j - 1]; j--; }
        near[j] = a; dist[j] = d;
        if (n < cars) n++;
      }
      const wind=globalThis.__game?.weather?.liveData;
      const drift=Math.min(1.8,(wind?.windSpeedMs||0)*.18);
      const heading=(wind?.windDirDeg||0)*Math.PI/180;
      let c = 0;
      for (let i = 0; i < n; i++) {
        const a = near[i], m = a.motion, v = Math.abs(m[1]) || 0, bike = a.wid < 1, side = a.isBus || bike ? 0 : -.38 * a.wid * .5, sz = bike ? .6 : 1;
        if (a.slot >= phase.length) { const more = new Float32Array(Math.max(a.slot + 1, phase.length * 2)); more.set(phase); phase = more; }
        const on = phase[a.slot] = (phase[a.slot] + dt * (.9 + .04 * v)) % 1;
        for (let p = 0; p < P; p++) {
          // each puff cycles 0..1: leaves the pipe, drifts back (further when moving), rises and swells, then fades
          const ph = (on + p / P + a.slot * .37) % 1;
          pose.position.set(m[4], m[5] + (a.isBus ? .5 : bike ? .3 : .32), m[6]);
          pose.rotation.set(m[10], m[9], 0, 'YXZ');
          pose.translateZ(-a.len * .5 - .15 - ph * (.8 + .35 * Math.min(v, 12)));
          pose.translateX(side);
          pose.position.y += ph * (.7+.26*k);
          pose.position.x-=drift*Math.sin(heading)*ph*ph;
          pose.position.z+=drift*Math.cos(heading)*ph*ph;
          pose.scale.setScalar((.35 + ph * (1.2 + .6 * k)) * sz);
          pose.updateMatrix();
          mesh.setMatrixAt(c, pose.matrix); mesh.setColorAt(c++, col.setRGB(ph, 0, 0)); // phase rides in instanceColor.r
        }
      }
      st.cars = n; mesh.count = c;
      if (c) mesh.visible = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    dispose() { root.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); }
  };
}
