import { puppet, shapes } from '../../visit/rig.js';
import { athlete, LIMBS, KEEPERS, HIP } from '../../grounds/figures.js';
import { createBody } from '../../grounds/gait.js';
import { whistle, KICK_OFF, FULL_TIME } from '../../grounds/sound.js';
import { supporters } from './stands.js';
import { angle, local } from '../jamsil-plan.js';
import { GOAL, KICKOFF, THROW, shirts, clip } from './match.js';
import { interval, finished, attack } from './clock.js';

const uniforms = [[0xe9273d,0x740e24],[0x105ad9,0xe9effc]];
const digits = [63,6,91,79,102,109,125,7,127,111];
const segments = [[0,1,1],[1,.5,0],[1,-.5,0],[0,-1,1],[-1,-.5,0],[-1,.5,0],[0,0,1]];
function uniform(T,b,i) {
  const official = i>=22, keeper = !official && i%11===0;
  const side = +(i>=11);
  const colors = official ? [0xfcd731,0x232630] : keeper ? KEEPERS[side] : uniforms[side];
  athlete(T,b,i,colors,{sleeves:keeper});
  for (let j=0;j<2;j++) {
    const k = j ? -1 : 1;
    T.box(b,0x1f1b1a,k*.034,1.608,.096,.016,.01,.008);
    T.box(b,0xedb998,k*.073,1.6,.014,.024,.054,.032);
    T.box(b+1+j,colors[0],0,-.54,0,.094,.044,.103);
    T.box(b+3+j,keeper ? 0xf4f6fb : 0xdba57c,0,-.59,0,.068,.12,.076);
    T.box(b+3+j,0xf5f2ea,0,-.171,0,.107,.02,.107);
  }
  T.box(b,0xfffaf2,-.076,1.35,.083,.043,.052,.018);
  if (official) {
    if (i>22) T.box(b+3,0xf87b11,0,-.94,0,.32,.34,.018);
    return;
  }
  const shirt = String(shirts[i%11]);
  for (let j=0;j<shirt.length;j++) segments.forEach(([x,y,h],k)=>{
    if (!(digits[shirt[j]] >> k & 1)) return;
    T.box(b,0xffffff,(shirt.length===2 ? .051-j*.102 : 0)+x*.034,1.237+y*.079,-.117,
      h ? .08 : .019,h ? .019 : .08,.013);
  });
}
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

export function pitch(kit,entry) {
  const {THREE,scene,night} = kit;
  const stands = supporters(kit,entry);
  const T = shapes(THREE), light = {value:0}, bodies = [], ball = LIMBS*25;
  T.lit = .65;
  for (let i=0;i<25;i++) {
    uniform(T,i*LIMBS,i);
    bodies.push(createBody(i*LIMBS));
  }
  football(T,ball);
  // Soft outline at the feet, including when the sun shadow map is off.
  for (let i=0;i<=25;i++) {
    const r = i===25 ? .114 : .28;
    T.skin(ball+1+i,[[0,0,0,r,r*.73,0x305226],[0,.002,0,.01,.01,0x263f1c]],10);
  }
  const rig = puppet(THREE,T,ball+27,{name:'Jamsil football',x:entry.x+.5,y:entry.y+.36,z:entry.z+2.5,night:light,reach:70});
  rig.mesh.rotation.y = angle;
  // Use the city's shared light pools to illuminate the grass, with
  // contact shadows in the player mesh. No extra night-only mesh.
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
    rig.put(ball+1+i,a.x,.012,a.z,0,0,0,i===25 ? 1/(1+.16*y) : 1);
    return a;
  }
  function draw(game,me,dt,far,feet) {
    const s = game.s, paused = interval(s) || finished(s);
    stands.draw(s,far);
    const alpha = 1-Math.exp(-(game.authority ? 36 : 16)*dt);
    const b = smooth(25,s.ball.x,s.ball.z,s.ball.y,alpha);
    spin += dt*Math.hypot(s.ball.vx,s.ball.vz)*6;
    rig.put(ball,b.x,b.y,b.z,Math.atan2(s.ball.vx,s.ball.vz),spin);
    light.value = night();
    illuminate(light.value>.35);
    for (const p of s.players) {
      const at = p.i===me ? feet : p;
      const {x,z} = smooth(p.i,at.x,at.z,0,p.i===me ? 1 : alpha);
      const body = bodies[p.i], moving = p.kick && !paused;
      const cheer = s.restart===GOAL && attack(s,p.team)===Math.sign(b.z);
      const pose = s.restart===THROW && s.owner===p.i ? {arm:2.85} : cheer ? {arm:2.76} : !p.role && moving ? {arm:1.85,crouch:.35} : null;
      body.move(rig,x,0,z,b.x,b.z,dt,pose);
      if (moving && p.role) rig.limb(body.b+1,.09,HIP,0,-1.12*Math.sin(.32*p.kick));
      if (p.i===me) {
        // Keep the player's own boots. Head and torso would clip the eye.
        rig.hide(body.b); rig.hide(body.b+3,2);
      }
    }
    for (let i=22;i<25;i++) {
      const x = i===22 ? clip(b.x*.62-6,-28,28) : i===23 ? -35 : 35;
      const z = i===22 ? b.z*.79 : i===23 ? clip(b.z,-51,0) : clip(b.z,0,51);
      const a = smooth(i,x,z,0,1-Math.exp(-dt*1.8));
      bodies[i].move(rig,a.x,0,a.z,b.x,b.z,dt,s.restart && s.tick>=0 ? {arm:1.4} : null);
    }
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
    stands.dispose();
    rig.mesh.removeFromParent(); rig.mesh.geometry.dispose(); rig.mat.dispose(); rig.free(); illuminate(false);
  }};
}
