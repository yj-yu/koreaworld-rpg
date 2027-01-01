import { puppet, shapes } from '../../visit/rig.js';
import { squad } from './squad.js';
import { whistle, KICK_OFF, FULL_TIME } from '../../grounds/sound.js';
import { supporters } from './stands.js';
import { angle, local } from '../jamsil-plan.js';
import { GOAL, KICKOFF, THROW, clip } from './match.js';
import { interval, finished } from './clock.js';

function football(T,b) {
  const rings = [];
  for (let i=0;i<=10;i++) {
    const a = i*Math.PI/10;
    rings.push([0,-.11*Math.cos(a),0,Math.max(.001,.11*Math.sin(a)),undefined,0xfffdf8]);
  }
  T.skin(b,rings,16);
  for (let j=0;j<12;j++) {
    const a = j*2.4, y = (j+.5)/6-1, w = Math.sqrt(1-y*y);
    const x = w*Math.sin(a), z = w*Math.cos(a);
    T.box(b,0x141b39,.108*x,.108*y,.108*z,.052,.052,.006,{ry:a,rx:-Math.asin(y)});
  }
}

export function pitch(kit,entry,world) {
  const {THREE,scene,night} = kit;
  const stands = supporters(kit,entry);
  const team = squad(kit,entry,world);
  const T = shapes(THREE), light = {value:0}, ball = 0;
  T.lit = .65;
  football(T,ball);
  T.skin(1,[[0,0,0,.114,.082,0x305226],[0,.002,0,.01,.01,0x263f1c]],10);
  for (let i=2;i<4;i++) {
    T.box(i,0x232530,0,-.18,0,.019,.46,.019);
    T.box(i,0xff780f,.134,-.30,0,.27,.22,.012);
    T.box(i,0xffeb32,.070,-.245,0,.13,.11,.014);
    T.box(i,0xffeb32,.202,-.355,0,.13,.11,.014);
  }
  const wrist = new THREE.Vector3(), other = new THREE.Vector3();
  const rig = puppet(THREE,T,4,{name:'Jamsil football',x:entry.x+.5,y:entry.y+.36,z:entry.z+2.5,night:light,reach:70});
  rig.mesh.rotation.y = angle;
  // Citizens already cast their own shadows. Only the ball needs one here.
  const lights = [];
  for (const x of [-21,0,21]) for (const z of [-42,-21,0,21,42]) {
    const at = local(x,z);
    lights.push({x:entry.x+at.x,y:entry.y+5,z:entry.z+at.z,r:26,k:1.4});
  }
  const illuminate = kit.spill(lights);
  rig.mesh.castShadow = false;
  scene.add(rig.mesh);
  const spots = Array.from({length:26},()=>({x:0,z:0,y:0}));
  let previous, last, spin = 0;
  function smooth(i,x,z,y,alpha) {
    const a = spots[i];
    if (!previous || Math.abs(x-a.x)+Math.abs(z-a.z)>6) alpha = 1;
    a.x += (x-a.x)*alpha; a.z += (z-a.z)*alpha; a.y += (y-a.y)*alpha;
    if (i===25) rig.put(1,a.x,.012,a.z,0,0,0,1/(1+.16*y));
    return a;
  }
  function draw(game,me,dt,far,feet) {
    const s = game.s, paused = interval(s) || finished(s);
    stands.draw(s,far);
    const alpha = 1-Math.exp(-(game.authority ? 36 : 16)*dt);
    const b = smooth(25,s.ball.x,s.ball.z,s.ball.y,alpha);
    spin += dt*Math.hypot(s.ball.vx,s.ball.vz)*6;
    const throwing = s.restart===THROW;
    rig.put(ball,b.x,throwing ? 1.96 : b.y,b.z,Math.atan2(s.ball.vx,s.ball.vz),spin);
    light.value = night();
    illuminate(light.value>.35);
    for (const p of s.players) {
      const at = p.i===me ? feet : p;
      const {x,z} = smooth(p.i,at.x,at.z,0,p.i===me ? 1 : alpha);
      const player = team.player(p,x,z,b,s,dt,paused,p.i===me);
      if (throwing && s.owner===p.i && player?.body?.row>=0) {
        // Follow both palms while the thrower is holding the ball. The
        // simulation keeps the restart on the touchline until release.
        player.obj.getObjectByName('WristR').getWorldPosition(wrist);
        player.obj.getObjectByName('WristL').getWorldPosition(other);
        rig.mesh.worldToLocal(wrist.lerp(other,.5));
        rig.put(ball,wrist.x,wrist.y+.055,wrist.z);
      }
    }
    for (let i=22;i<25;i++) {
      const x = i===22 ? clip(b.x*.62-6,-28,28) : i===23 ? -35 : 35;
      const z = i===22 ? b.z*.79 : i===23 ? clip(b.z,-51,0) : clip(b.z,0,51);
      const a = smooth(i,x,z,0,1-Math.exp(-dt*1.8));
      const ref = team.official(i,a,b,s,dt);
      if (i===22) continue;
      const hand = ref?.obj.getObjectByName('WristR');
      if (hand && ref.body?.row>=0) {
        hand.getWorldPosition(wrist);
        rig.mesh.worldToLocal(wrist);
        rig.put(i-21,wrist.x,wrist.y,wrist.z,ref.obj.rotation.y);
      } else if (ref) {
        const yaw = ref.obj.rotation.y;
        rig.put(i-21,a.x-.34*Math.cos(yaw),.81,a.z+.34*Math.sin(yaw),yaw);
      } else rig.hide(i-21);
    }
    team.update(dt);
    rig.flush();
    const event = paused ? 'pause' : s.tick<0 ? 'ready' : s.restart;
    if (previous && last!==event) {
      if (paused || event===GOAL) whistle(far,FULL_TIME);
      else if (event===KICKOFF || event>=5) whistle(far,KICK_OFF);
    }
    last = event;
    previous = true;
  }
  return {draw,dispose() {
    team.dispose(); stands.dispose();
    rig.mesh.removeFromParent(); rig.mesh.geometry.dispose(); rig.mat.dispose(); rig.free(); illuminate(false);
  }};
}
