import { PONDS, floors } from '../../public/palaces/pond-plan.js';
import { offload } from './palace-live.js';
export * from './palace-live.js';

export function addBridgePlatforms(entries){
  // Banks, islands and bridges of the ponds
  for(const id of new Set(PONDS.map(p=>p.land))){
    const e=entries.find(e=>e.id===id);
    if(e)e.plat=[...(e.plat||[]),...floors(id,e.x,e.y,e.z)];
  }
  // Continue Geumcheongyo's west approach down to the terrain.
  const cd=entries.find(e=>e.id==='palace-changdeokgung');
  if(cd?.plat?.length){
    const [a,b]=cd.plat[0].pts;
    const back=([x,z])=>[x-3.4,z+.352];
    cd.plat=[...cd.plat,{pts:[back(a),back(b),b,a],slope:[-8.564,-.03,-a[1],.29,-a[0]]}];
  }
  // The terrace before Donhwamun and its stairs: x0, x1, z0, z1, height over the gate's floor (public/palaces/terrace.js)
  const don=entries.find(e=>e.id==='changdeokgung-donhwamun');
  if(cd&&don){
    const cs=Math.cos(.1819),sn=Math.sin(.1819),at=(u,v)=>[don.x-cd.x+u*cs+v*sn,don.z-cd.z-u*sn+v*cs],rows=[[-14.4,14.4,-6.2,6.2,0],[-15.4,15.4,6.2,28.2,-.15]];
    for(let i=1;i<5;i++)rows.push([-5.6,5.6,27.82+.38*i,28.2+.38*i,-.15-.162*i]);
    for(let i=1;i<4;i++)rows.push([-5.6,5.6,-6.2-.38*i,-5.82-.38*i,-.17*i]);
    cd.plat=[...(cd.plat||[]),...rows.map(([a,b,c,d,h])=>({pts:[at(a,c),at(b,c),at(b,d),at(a,d)],slope:[don.y-cd.y+h,0,0]}))];
  }
  // Okcheongyo deck and short transitions in the Honghwamun approach frame.
  const cg=entries.find(e=>e.id==='changgyeonggung');
  if(cg){
    const a=1.6388,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[u*c+v*s,-u*s+v*c];
    const stations=[[23,-.55],[33,-.88],[45,-2.68],[58,-4.2]];
    cg.plat=[...(cg.plat||[])];
    for(let i=1;i<stations.length;i++){
      const [v,y]=stations[i-1],[v1,y1]=stations[i],r=(y1-y)/(v1-v);
      cg.plat.push({pts:[point(-3,v),point(3,v),point(3,v1),point(-3,v1)],slope:[y-v*r,c*r,0,s*r]});
    }
    cg.walkSlope=true;
  }
}

// A single hall references dozens of WebPs. A rejected normal map is
// otherwise cached by GLTFParser as a missing texture for the whole visit.
export function schedulePalaceTextures(parser) {
  if (/(^|\/)models\/khs\/(survey\/)?$/.test(parser.options.path)) offload(parser);
  if (!/(^|\/)models\/khs\/$/.test(parser.options.path)) return;
  const loader = parser.textureLoader;
  const load = loader.load.bind(loader);
  const queue = [];
  let active = 0;
  function pump() {
    while (active < 8 && queue.length) {
      active++;
      queue.shift()();
    }
  }
  loader.load = (url, done, progress, fail) => {
    let retries = 0;
    function run() {
      load(url, image => {
        active--;
        done(image);
        pump();
      }, progress, error => {
        active--;
        if (retries < 2 && error?.name !== 'AbortError') {
          const delay = retries++ ? 900 : 250;
          setTimeout(() => { queue.push(run); pump(); }, delay);
        } else {
          fail(error);
        }
        pump();
      });
    }
    queue.push(run);
    pump();
  };
}
