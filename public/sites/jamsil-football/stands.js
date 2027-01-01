import { shapes } from '../../visit/rig.js';
import { spectator } from '../../grounds/figures.js';
import { createVoice } from '../../grounds/sound.js';
import { HZ, interval, finished } from './clock.js';

// Estimated audience. Sample real runs of five chairs on the opposite
// stand. Leave the east approaches and the player's seats unobstructed.
// One instanced mesh, built a few rows at a time, only for a live match.
const GROUPS = 1900;
export function supporters({THREE,scene,st},entry) {
  const voice = createVoice();
  let crowd, groups, count = 0, last = 0;
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  function build() {
    if (!entry.seating?.supporters || count===GROUPS) return;
    if (!crowd) {
      const T = shapes(THREE);
      for (let i=0;i<5;i++) spectator(T,0,[(i-2)*.5,0,0],0,i,false);
      const geometry = T.finish(false);
      geometry.deleteAttribute('skinIndex');
      geometry.deleteAttribute('skinWeight');
      geometry.deleteAttribute('aWave');
      const material = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
      crowd = new THREE.InstancedMesh(geometry,material,GROUPS);
      crowd.name = 'Jamsil supporters';
      crowd.position.set(entry.x,entry.y,entry.z);
      crowd.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,16,0),153);
      crowd.count = 0; crowd.raycast = ()=>{};
      groups = entry.seating.supporters();
      scene.add(crowd);
    }
    for (let n=0;n<110 && count<GROUPS;n++) {
      const seat = groups.next().value;
      if (!seat) { count = GROUPS; break; }
      const i = count++;
      matrix.makeRotationY(seat.yaw);
      matrix.setPosition(seat.x,seat.y+.08,seat.z);
      crowd.setMatrixAt(i,matrix);
      const tint = (i*13)%11;
      color.setHex(tint<4 ? 0xfefdf9 : seat.z>0 ? 0xfb9693 : 0x83beff);
      crowd.setColorAt(i,color);
      crowd.count = count;
    }
    crowd.instanceMatrix.needsUpdate = true;
    if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  }
  return {
    draw(s,far) {
      const live = s.tick>=0 && far<165;
      if (live) build();
      const age = s.goalTick<0 ? Infinity : (s.tick-s.goalTick)/HZ;
      const cheer = Math.max(0,1-age/8);
      if (crowd) {
        crowd.visible = live && st.pos.x>entry.x-13;
        crowd.position.y = entry.y+cheer*.27*Math.abs(Math.sin(age<8 ? age*6 : 0));
      }
      if (live ? Math.abs(s.tick-last)>=4 : last!==-1) {
        voice.set(live && !finished(s) ? interval(s) ? .1 : .38 : 0,cheer,far);
        last = live ? s.tick : -1;
      }
    },
    dispose() {
      voice.stop();
      if (crowd) {
        crowd.removeFromParent();
        crowd.dispose(); crowd.geometry.dispose(); crowd.material.dispose();
      }
    }
  };
}
