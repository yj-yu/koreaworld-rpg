// Temporary bodies are only allocated after an impact. Shared vehicle and
// scenery geometry belongs to the original layer, never dispose it here.
export function roadEffects({ THREE, scene, riderGeo }, surface, blocked) {
  const { sin, cos, min, max, abs, hypot } = Math;
  const bodies = [], jets = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), angles = new THREE.Euler();
  const scale = new THREE.Vector3(), pos = new THREE.Vector3();
  let particles, fabric;
  function material() {
    return fabric ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  }

  function spray(p) {
    const water = p.kind === 'hydrant';
    if (!particles) {
      particles = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial(), 384);
      particles.name = 'road-impact-spray';
      particles.frustumCulled = false;
      particles.count = 0;
      scene.add(particles);
    }
    if (jets.length === 6) jets.shift();
    jets.push({ x: p.x, y: p.y, z: p.z, water, age: 0, life: water ? 6 : .68 });
  }
  function sprayStep(dt) {
    if (!particles || (!jets.length && !particles.count)) return;
    let n = 0;
    const color = particles.userData.tint ||= new THREE.Color();
    for (let j = jets.length-1; j >= 0; j--) {
      const p = jets[j], t = p.age += dt;
      if (t >= p.life) { jets.splice(j, 1); continue; }
      const count = p.water ? 64 : 32;
      for (let i = 0; i < count; i++) {
        const a = i*2.4, h = p.water ? (t + i*.0275) % 1.76 : t;
        const r = h * (p.water ? .04 + (i%3 ? .08 : .18*(i%6)) : 2 + i%6);
        const y = p.water ? h*(8.7 - 4.9*h)*min(1, t*5, (6-t)*2) : .85+h*(i%5-7*h);
        if (y < 0) continue;
        pos.set(p.x + cos(a)*r, p.y+y, p.z + sin(a)*r);
        if (p.water) scale.set(.065, .085 + .33*abs(h-.88), .065); else scale.set(.035, .035, .24);
        q.setFromEuler(angles.set(p.water ? .14*sin(a) : h - .4, Math.PI/2-a, 0));
        particles.setMatrixAt(n, m.compose(pos, q, scale));
        particles.setColorAt(n++, color.setHex(p.water ? (i%2 ? 0xb4eeff : 0x76caff) : (i%2 ? 0xffbd35 : 0xfff0a6)));
      }
    }
    particles.count = n;
    if (n) particles.instanceMatrix.needsUpdate = particles.instanceColor.needsUpdate = true;
  }

  function remove(i) {
    const { mesh, done } = bodies[i];
    scene.remove(mesh);
    if (mesh.isInstancedMesh) mesh.dispose();
    done?.();
    bodies.splice(i, 1);
  }
  function toss(mesh, p, v, yaw, rider = false, done) {
    if (bodies.length >= 24) remove(0);
    const center = new THREE.Vector3(0,1,-.1), geo = mesh.geometry; // a seated citizen turns about the waist
    if (geo) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      geo.boundingBox.getCenter(center);
    }
    const radius = rider ? .22 : .18;
    mesh.name = rider ? 'ejected-rider' : 'road-impact-debris';
    scene.add(mesh);
    mesh.position.set(p.x, p.y, p.z);
    bodies.push({ mesh, center, radius, yaw, x: p.x, y: p.y+center.y, z: p.z,
      vx: v.vx, vy: v.vy, vz: v.vz, spin: v.spin, t: 0, floor: p.y, rider, done });
  }
  function hydrant(p, hit) {
    const mesh = new THREE.InstancedMesh(p.mesh.geometry, p.mesh.material, 1);
    mesh.setMatrixAt(0, m.identity());
    const u = min(12, .55*hit.speed);
    toss(mesh, p, { vx: hit.nx*u, vz: hit.nz*u, vy: min(6,u), spin: 6 }, 0);
    spray(p);
  }
  function bicycle(p, motion, before) {
    const { mesh, slot, yaw } = p, r = mesh.cyclists[slot], n = r.person;
    r.on = false; r.down = 5;
    mesh.setMatrixAt(slot, m.makeScale(0,0,0));
    mesh.instanceMatrix.needsUpdate = true;
    // The same bicycle in its own colour. The wheels keep the turn they had at the impact.
    const geo = new THREE.BufferGeometry(), src = (mesh.near || mesh).geometry, turn = mesh.geometry.attributes.aTurn, own = new THREE.InstancedMesh(geo, mesh.material, 1);
    for (const [name, attr] of Object.entries(src.attributes)) geo.setAttribute(name, name === 'aTurn'
      ? new turn.constructor(turn.array.slice(2*slot,2*slot+2).map(a => a % 100),2) : attr);
    geo.setIndex(src.index);
    own.setMatrixAt(0, m.identity());
    if (mesh.instanceColor) {
      const color = new THREE.Color();
      mesh.getColorAt(slot, color); own.setColorAt(0, color);
    }
    toss(own, p, motion, yaw);
    // The citizen who rode it is thrown and returns to the saddle with the next ride.
    if (!n?.o.visible) return;
    n.thrown = true;
    toss(n.o, p, {
      vx: motion.vx*.58 + before.vx*.42, vz: motion.vz*.58 + before.vz*.42,
      vy: motion.vy*1.2, spin: -motion.spin*.6 }, yaw, true, () => {
      n.o.visible = n.thrown = false;
      if (!n.closed) scene.add(n.o);
    });
  }
  function scooter(ag, b, dv) {
    if (!riderGeo || ag.parked || ag.unseated) return;
    const person = ag.im.people?.(ag.slot); // a realistic rider (scooter-people.js) is thrown in person
    ag.unseated = true;
    (ag.im.unseated ||= new Set()).add(ag.slot);
    toss(person?.o || new THREE.Mesh(riderGeo, material()), b, {
      vx: b.vx*.6 + b.fz*1.7, vz: b.vz*.6 - b.fx*1.7,
      vy: min(6, 2 + dv*.23), spin: -4 }, ag.motion[9], true, person?.back);
  }
  function update(dt) {
    sprayStep(dt);
    for (let i = bodies.length-1; i >= 0; i--) {
      const b = bodies[i], t = b.t += dt;
      if (t >= 5) { remove(i); continue; }
      const x = b.x+b.vx*dt, z = b.z+b.vz*dt;
      if (blocked(x,z,b.floor+.55,.18)) { b.vx = b.vz = 0; }
      else { b.x = x; b.z = z; }
      b.floor = surface(b.x,b.z,b.floor);
      b.vy -= 9.81*dt;
      b.y += b.vy*dt;
      const rest = b.floor+b.radius;
      if (b.y <= rest) {
        b.y = rest; b.vy = 0;
        const k = max(0,1-7*dt/(hypot(b.vx,b.vz)||1));
        b.vx *= k; b.vz *= k;
        b.landed ??= t;
      }
      const spin = b.spin*min(t,b.landed ?? Infinity);
      const lean = Math.sign(b.spin)*Math.PI*.5;
      const angle = b.landed ? lean + Math.atan2(sin(spin-lean),cos(spin-lean))*max(0,1-(t-b.landed)*6) : spin;
      b.mesh.rotation.set(b.rider ? angle : 0,b.yaw,b.rider ? 0 : angle,'YXZ');
      b.mesh.position.set(b.x,b.y,b.z).sub(pos.copy(b.center).applyQuaternion(b.mesh.quaternion));
      if (t > 4.5) b.mesh.position.y -= (t-4.5)*3;
    }
  }
  function dispose() {
    while (bodies.length) remove(0);
    fabric?.dispose();
    if (particles) { scene.remove(particles); particles.geometry.dispose(); particles.material.dispose(); }
  }
  return { update, dispose, spray, hydrant, bicycle, scooter };
}
