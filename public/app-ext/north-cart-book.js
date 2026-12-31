import { quarters } from './north-cart-grids.js';

// Four kilometres only gate the first request. The actual paint key is
// the exact page digest, cell, class 5 ordinal and width in decimetres.
const path=new URL('./north-cart-traces.js',import.meta.url).href;
const quarter=(tx,tz)=>((tz&31)>>3)*4+((tx&31)>>3);
const group=(tx,tz)=>(tx>>5)+'_'+(tz>>5);
const slot=(tx,tz)=>(tz&31)*32+(tx&31);

// Delta encoded cells arrive in map order. Keep one compact array per
// road page entry. Even after walking the country there is no per-tile
// cache of marker lists or road meshes.
function tables(buf){
  const rows=JSON.parse(new TextDecoder().decode(buf));
  const book=new Map();
  for(const [k,row] of Object.entries(rows)){
    if(!Array.isArray(row)||row.length<2)continue;
    const packed=new Uint32Array(row.length-1);
    let slot=0,last=-1;
    for(let j=1;j<row.length;j++){
      const q=row[j];
      if(!Number.isInteger(q)||q<0||q>=1<<27||!(q&3))return new Map();
      slot+=q>>>17;
      const value=(slot<<17)|(q&131071);
      if(slot>=1024||value<=last)return new Map();
      packed[j-1]=last=value;
    }
    book.set(k,{name:row[0],packed});
  }
  return book;
}

export function cartRoads(file){
  let loading;
  const active=new Map();
  function prepare(tx,tz,name){
    const k=group(tx,tz);
    if(!((quarters[k]||0)&(1<<quarter(tx,tz)))||active.has(k))return;
    loading??=file('cart-roads').then(tables)
      .catch(err=>{if(err?.name==='AbortError')throw err;return new Map();});
    return loading.then(book=>{
      const row=book.get(k);
      active.set(k,row?.name===name?row.packed:null);
    });
  }
  function paint(tx,tz){
    const a=active.get(group(tx,tz));
    if(!a)return;
    const k=slot(tx,tz);
    let i=0,b=a.length;
    while(i<b){
      const j=(i+b)>>>1;
      if((a[j]>>>17)<k)i=j+1;
      else b=j;
    }
    if(i===a.length||(a[i]>>>17)!==k)return;
    const list=[];
    while(i<a.length&&(a[i]>>>17)===k)list.push(a[i++]&131071);
    return {path,list};
  }
  return {prepare,paint};
}

// Only a road already held by the near collider can request the model.
// Check at walking intervals, and notice a tile arriving under a still
// camera. The observer never retains the buffers of the road surface.
export function cartVerge(load,scene,signal){
  let art,view,job,last,day,due=0,px=Infinity,pz=Infinity;
  const seen=[];
  function release(){
    view?.dispose();
    view=null;
    last=null;
    seen.length=0;
    due=0;
  }
  function update(pos,collider,season){
    if(!scene||!load||signal.aborted||!collider?.hasRoad)return;
    const {x,z}=pos,now=Date.now(),d=Math.floor((now+32400000)/86400000);
    const moved=(x-px)**2+(z-pz)**2>=64;
    if(!moved&&d===day&&now<due&&now>due-1000)return;
    due=now+340;
    const list=[];
    for(let j=Math.floor((z-92)/500);j<=Math.floor((z+92)/500);j++){
      for(let i=Math.floor((x-92)/500);i<=Math.floor((x+92)/500);i++){
        const box=collider.hasRoad(i,j);
        if(box?.verge?.length)list.push(box);
      }
    }
    if(!moved&&d===day&&seen.length===list.length&&list.every((r,i)=>seen[i]===r.verge))return;
    day=d;px=x;pz=z;
    seen.length=0;
    let near=false;
    for(const {pos:p,verge} of list){
      seen.push(verge);
      if(near)continue;
      for(let h=0;h<verge.length;h+=2){
        const i=(verge[h]&1048575)*3;
        if((p[i]-x)**2+(p[i+2]-z)**2<84**2){near=true;break;}
      }
    }
    if(!near){
      view?.dispose();
      view=null;
      last=null;
      return;
    }
    if(!art){
      last={x,z,collider,season};
      job??=load('north-cart-verge.js').then(m=>{
        art=m;
        if(!signal.aborted&&last){
          const at=last;
          last=null;
          px=Infinity;
          update(at,at.collider,at.season);
        }
      }).catch(e=>{if(!signal.aborted)console.warn('farm road',e);}).finally(()=>{job=null;});
      return;
    }
    view??=art.createVerge(globalThis.__game.THREE,scene);
    view.paint(x,z,list,season);
  }
  return {update,release};
}
