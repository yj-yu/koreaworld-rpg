// Feed the telescope's own painter a canonical (lunar north up) view.
// Its output depends on the two selenographic angles and the illumination,
// not the player's location. Roll and cloud cover stay on the live frame.
import { Worker } from 'node:worker_threads';
import { join } from 'node:path';
import { moonAt,place,RAD } from '../../../public/skywatch/almanac.js';
import { MOON_D,MOON_DEG } from '../../../src/moon-disc.js';

// Self-contained in the local page. The ordinary renderer still owns the
// time, position, angular size and the direction of the bright limb.
export function installMoon() {
  let mesh;
  globalThis.__koopMoon=(scene,orbit,lat,lon)=>{
    if (!scene || !orbit?.up || !Number.isFinite(orbit.at)) return;
    if (mesh?.parent!==scene) mesh=scene.children.find(item=>item.name==='moon-disc');
    if (!mesh?.visible) return;
    const uniforms=mesh.material?.uniforms,light=uniforms?.uL?.value;
    if (!light) return;
    return [orbit.at,lat,lon,uniforms.uK?.value,light.x,light.y,light.z];
  };
}

export function orientation(row) {
  if (!Array.isArray(row) || row.length!==7 || !row.every(Number.isFinite)) return;
  const [at,lat,lon,amount,x,y,z]=row;
  if (!(at>0 && at<1e13 && Math.abs(lat)<=90 && Math.abs(lon)<=180 &&
      amount>=0 && amount<=1 && Math.abs(Math.hypot(x,y,z)-1)<.001)) return;
  const m=moonAt(at);
  const roll=(place(m.v,at,lat,lon).zenith-m.axis)*RAD;
  const cos=Math.cos(roll),sin=Math.sin(roll);
  // Transform the actual street light from the screen basis to the
  // lunar east, north and facing basis of drawMoon. Retain libration.
  const u=cos*x-sin*y,v=sin*x+cos*y,b=m.seenLat*RAD;
  const a=z*Math.cos(b)-v*Math.sin(b),c=z*Math.sin(b)+v*Math.cos(b);
  const surface={seenLat:m.seenLat,seenLon:m.seenLon,dist:m.dist,axis:0,
    sunLat:Math.atan2(c,Math.hypot(u,a))/RAD,sunLon:m.seenLon+Math.atan2(u,a)/RAD};
  return {cos,sin,surface};
}

// At this resolution a small change in phase or libration moves less
// than one texel. Roll around the disc can change much faster near zenith.
function difference(a,b) {
  if (!a || !b) return Infinity;
  const delta=(x,y)=>Math.abs(((x-y+900)%360)-180);
  return delta(a.seenLon,b.seenLon)+Math.abs(a.seenLat-b.seenLat)+
    delta(a.sunLon,b.sunLon)+Math.abs(a.sunLat-b.sunLat);
}

export function moonSession(folder,session) {
  let worker,last,pose,current,serial=0,busy=false,closed=false;
  const fail=error=>{
    if (!closed) console.warn('거리의 달 유지 / Keeping the original moon disc',error.message);
    closed=true;
    worker?.terminate().catch(()=>{});
  };
  function request(surface) {
    if (closed || busy) return;
    try {
      if (!worker) {
        worker=new Worker(new URL('./moon-worker.mjs',import.meta.url),{
          workerData:{session,file:join(folder,'Moon.kml')}
        });
        worker.on('error',fail);
        worker.on('message',message=>{current=message;busy=false;});
        worker.on('exit',code=>{if (!closed) fail(Error('Moon worker exited '+code));});
        worker.unref();
      }
      busy=true;
      serial=(serial+1)>>>0 || 1;
      worker.postMessage({surface,serial});
    } catch (error) { fail(error); }
  }

  return {
    block(row) {
      if (!Array.isArray(row) || row.length!==7) return;
      if (!last || !row.every((v,i)=>v===last[i])) {
        pose=orientation(row);
        last=row.slice();
      }
      if (!pose) return;
      const diff=difference(current?.surface,pose.surface);
      if (row[3]>0 && diff>.35) request(pose.surface);
      const payload=Buffer.alloc(36);
      payload.writeUInt32LE(diff<=.7 ? current.serial : 0);
      const body=[MOON_D,MOON_D*Math.tan(.5*MOON_DEG*RAD),row[3],row[4],row[5],row[6],pose.cos,pose.sin];
      body.forEach((v,i)=>payload.writeFloatLE(v,4+4*i));
      return payload;
    },
    async close() {
      closed=true;
      if (worker) await worker.terminate();
    }
  };
}
