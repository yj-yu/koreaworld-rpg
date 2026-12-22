// Share one streamed module between the landscape, collision and walking loops.
let grounds;
export async function prepareGrounds(){
  return grounds ??= await import(/* @vite-ignore */ new URL('palaces/grounds.js',document.baseURI).href);
}
export const avoidPalaceProps=p=>grounds?.avoidPalaceProps(p);
export const pavingHeight=(x,z,h)=>grounds?.pavingHeight(x,z,h)??-Infinity;
export const swap=(...args)=>grounds.swap(...args);
export const connect=(...args)=>grounds.connect(...args);
export const surround=(...args)=>grounds.surround(...args);

export function addBridgePlatforms(entries){
  // Continue Geumcheongyo's west approach down to the terrain.
  const cd=entries.find(e=>e.id==='palace-changdeokgung');
  if(cd?.plat?.length){
    const [a,b]=cd.plat[0].pts;
    const back=([x,z])=>[x-3.4,z+.352];
    cd.plat=[...cd.plat,{pts:[back(a),back(b),b,a],slope:[-8.564,-.03,-a[1],.29,-a[0]]}];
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
  if (/(^|\/)models\/khs\/(survey\/)?$/.test(parser.options.path)) grounds?.offload(parser);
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
