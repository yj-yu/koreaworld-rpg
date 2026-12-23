// Wheel spray on a wet road: tyres lift the water film and the air behind the car carries it as a low mist that trails
// back, spreads and settles. One transparent instanced batch, nearest moving cars only, a few puffs behind each rear wheel.
// Nothing is drawn on a dry road or for slow traffic. Vehicle local forward is +Z.
//
// Estimates: spray is barely visible at walking and crawling speeds and grows quickly with speed (SPEED, about 14 to
// 58 km/h), a bus or a lorry lifts more than a car (BIG), the mist hangs for about LIFE seconds, and the
// puff sizes. Rain rate, tread depth, ruts and crosswind are not modelled: the amount follows the road wetness alone.
export const SPEED = [4, 16], LIFE = .55, BIG = 1.5, CARS = 12, PUFFS = 4;
// spray strength 0..1 from the road wetness (0 dry, 1 raining) and the speed in m/s
export const sprayK = (wet, v) => {
  const s = (Math.abs(v) - SPEED[0]) / (SPEED[1] - SPEED[0]);
  return wet > 0 && s > 0 ? Math.min(1, wet) * Math.min(1, s) : 0;
};
// how far the mist trails behind the wheel before it has settled, in metres
export const trail = v => Math.max(1.5, Math.min(9, Math.abs(v) * LIFE));

export function wheelSpray(T, root, low, uNight) {
  const cars = low ? 0 : CARS, cap = cars * PUFFS * 2, range2 = 3600;
  const near = new Array(cars), dist = new Float32Array(cars);
  const geo = new T.SphereGeometry(.5, 8, 6), col = new T.Color();
  const uTime = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uNight },
    vertexShader: `
      varying vec2 vA;
      varying vec3 vN;
      void main(){
        vA=instanceColor.rg;
        // the puff is stretched along the road: a true normal keeps its rim soft from every side
        mat3 m=mat3(instanceMatrix);
        vN=normalize(normalMatrix*(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    // age in .r, strength in .g: thin at the tyre, thickest a little behind it, gone by the end of the trail
    fragmentShader: `
      uniform float uNight;
      varying vec2 vA;
      varying vec3 vN;
      void main(){
        float soft=pow(abs(vN.z),2.2);
        float a=min(1.,vA.y*1.5)*(1.-vA.x)*smoothstep(0.,.12,vA.x)*soft;
        gl_FragColor=vec4(vec3(mix(.8,.36,uNight)),a);
      }`
  });
  const mesh = new T.InstancedMesh(geo, mat, Math.max(1, cap)), pose = new T.Object3D();
  mesh.name = 'traffic-spray'; mesh.frustumCulled = mesh.visible = false; mesh.count = 0; mesh.renderOrder = 2;
  for (let i = 0; i < cap; i++) mesh.setColorAt(i, col.setRGB(0, 0, 0));
  root.add(mesh);
  const st = { cars: 0, wet: 0 };
  return {
    stats: st,
    update(dt, agents, x, z, wet) {
      mesh.visible = false; st.cars = 0; st.wet = wet > 0 ? Math.min(1, wet) : 0;
      if (!cap || !(wet > 0)) return;
      uTime.value += dt;
      let n = 0;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i], m = a.motion;
        if (!a.active || !(Math.abs(m[1]) > SPEED[0])) continue;
        const d = (m[4] - x) ** 2 + (m[6] - z) ** 2;
        if (d >= range2 || n === cars && d >= dist[n - 1]) continue;
        let j = Math.min(n, cars - 1);
        while (j && dist[j - 1] > d) { near[j] = near[j - 1]; dist[j] = dist[j - 1]; j--; }
        near[j] = a; dist[j] = d;
        if (n < cars) n++;
      }
      let c = 0;
      for (let i = 0; i < n; i++) {
        const a = near[i], m = a.motion, v = Math.abs(m[1]), bike = a.wid < 1, big = a.isBus || a.len > 6 ? BIG : bike ? .6 : 1;
        const k = sprayK(wet, v) * Math.min(1, (range2 - dist[i]) / 1100), back = trail(v), axle = -a.len * .3 - .25;
        for (let side = bike ? 0 : -1; side <= 1; side += 2) for (let p = 0; p < PUFFS; p++) {
          // each puff cycles 0..1: thrown up behind the tyre, left behind by the car, spreading and sinking out of sight
          const ph = (uTime.value / LIFE + p / PUFFS + a.slot * .37 + side * .21) % 1;
          pose.position.set(m[4], m[5] + .14, m[6]);
          pose.rotation.set(m[10], m[9], 0, 'YXZ');
          pose.translateZ(axle - ph * back);
          pose.translateX(side * (a.wid * .42 + ph * .3));
          pose.position.y += Math.sin(ph * 2.6) * (.32 + .03 * v) * big;
          const s = (.35 + ph * (1.1 + .05 * v)) * big;
          pose.scale.set(s, s * .7, s * 2.1);
          pose.updateMatrix();
          mesh.setMatrixAt(c, pose.matrix); mesh.setColorAt(c++, col.setRGB(ph, k, 0)); // age and strength ride in instanceColor
        }
      }
      st.cars = n; mesh.count = c;
      if (c) mesh.visible = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    dispose() { root.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); }
  };
}
