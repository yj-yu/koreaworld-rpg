import { createVoice } from '../../grounds/sound.js';
import { canDraw } from '../../people/switch.js';
import { HZ, interval, finished } from './clock.js';

// The west stand is across the track from every playable position.
// Its estimated attendance uses 32 poses of seated citizens rendered by
// scripts/jamsil-supporters.mjs. The east gate, aisles and seats stay free.
const FANS = 9500, scale = 200;
export function supporters({THREE,scene,st,night},entry) {
  const voice = createVoice();
  let crowd, seats, count = 0, last = 0, image;
  function begin() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Int16Array(FANS*12),3));
    geometry.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(FANS*8),2,true));
    const indices = new Uint16Array(FANS*6);
    for (let i=0,j=0;i<FANS;i++,j+=4) {
      const n = i*6;
      indices[n] = indices[n+3] = j; indices[n+1] = j+1;
      indices[n+2] = indices[n+4] = j+2; indices[n+5] = j+3;
    }
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,16*scale,0),153*scale);
    const map = new THREE.Texture();
    image = new Image();
    image.onload = ()=>{ map.image = image; map.needsUpdate = true; };
    image.src = new URL('./supporters.webp',import.meta.url).href;
    map.colorSpace = THREE.SRGBColorSpace;
    crowd = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map,alphaTest:.36,side:THREE.DoubleSide}));
    crowd.name = 'Jamsil supporters';
    crowd.scale.setScalar(1/scale);
    crowd.position.set(entry.x,entry.y,entry.z);
    crowd.raycast = ()=>{};
    seats = entry.seating.supporters(FANS);
    scene.add(crowd);
  }
  function build() {
    if (!entry.seating?.supporters || count===FANS || (crowd && !seats)) return;
    if (!crowd) begin();
    const {position,uv} = crowd.geometry.attributes, start = count;
    for (let n=0;n<500 && count<FANS;n++) {
      const q = seats.next().value;
      if (!q) { seats = null; break; }
      const h = Math.imul(count+1,0x9e3779b1)>>>0;
      const neutral = (h>>>26)<28;
      const id = (h>>>20&3)+(neutral ? 8+(h>>>17&4) : q.z>0 ? 0 : 4)+(h>>>8&16);
      const u = (id%8)/8, v = 1-((id>>3)+1)/4;
      const c = Math.cos(q.yaw), s = Math.sin(q.yaw), height = 1.54+(h>>>9&15)*.013;
      for (let j=0;j<4;j++) {
        const right = j===1 || j===2, top = j>=2, x = right ? .54 : -.54, i = count*4+j;
        position.setXYZ(i,Math.round((q.x+c*x+s*.08)*scale),Math.round((q.y+(top ? height : .015))*scale),
          Math.round((q.z-s*x+c*.08)*scale));
        uv.setXY(i,u+(right ? 63 : 1)/512,v+(top ? 127 : 1)/512);
      }
      count++;
    }
    for (const a of [position,uv]) {
      a.addUpdateRange(start*4*a.itemSize,(count-start)*4*a.itemSize);
      a.needsUpdate = true;
    }
    crowd.geometry.setDrawRange(0,count*6);
  }
  return {
    draw(s,far) {
      const live = s.tick>=0 && far<165;
      const shown = live && st.pos.x>entry.x-43 && canDraw();
      if (shown) build();
      const age = s.goalTick<0 ? Infinity : (s.tick-s.goalTick)/HZ;
      const cheer = Math.max(0,1-age/8);
      if (crowd) {
        crowd.visible = !!(shown && crowd.material.map.image);
        crowd.material.color.setScalar(.96-.44*night());
      }
      if (live ? Math.abs(s.tick-last)>=4 : last!==-1) {
        voice.set(live && !finished(s) ? interval(s) ? .1 : .38 : 0,cheer,far);
        last = live ? s.tick : -1;
      }
    },
    dispose() {
      if (image) { image.onload = null; image.removeAttribute('src'); }
      voice.stop();
      if (crowd) {
        crowd.removeFromParent();
        crowd.geometry.dispose(); crowd.material.map.dispose(); crowd.material.dispose();
      }
    }
  };
}
