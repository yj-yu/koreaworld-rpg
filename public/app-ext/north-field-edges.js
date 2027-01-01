import {verges} from './north-cosmos.js';

function stone(p){
  const {x,y,z,a,w,h}=p;
  const u=Math.cos(a)*w*.121,v=Math.sin(a)*w*.121,r=Math.abs(u)+Math.abs(v);
  const pts=[x+u-v,z+v+u,x-u-v,z-v+u,x-u+v,z-v-u,x+u+v,z+v-u];
  return {x0:x-r,x1:x+r,z0:z-r,z1:z+r,top:y+.76*h,pts};
}

export function edges(T,scene){
  let art,last;
  const stones=new Map();
  function dispose(){
    if(stones.size)last.removeExtra([...stones.values()]);
    stones.clear();last=null;
    art?.dispose();art=null;
  }
  function visit(sample){
    const {x,z,collider}=sample;
    if(last&&last!==collider)dispose();
    const {signs,flowers}=margins(sample,new Set(stones.values()));
    const keep=[],added=[],gone=[],used=new Set();
    for(const row of signs){
      const id=row.x+','+row.z;
      if(!stones.has(id)){
        // Wait if this part of the shoulder loaded under the player.
        if((row.x-x)**2+(row.z-z)**2<1.45**2)continue;
        const box=stone(row);
        stones.set(id,box);
        added.push(box);
      }
      used.add(id);
      keep.push(row);
    }
    for(const [id,b]of stones){
      if(used.has(id))continue;
      gone.push(b);
      stones.delete(id);
    }
    last=collider;
    if(gone.length)collider.removeExtra(gone);
    if(added.length)collider.addExtra(added);
    if(!keep.length&&!flowers.length)return dispose();
    art??=verges(T,scene);
    art.show(keep,flowers);
  }
  return {visit,dispose};
}

// ROAD classes 1 through 4 are primary roads down to local streets.
// Walk along each whole polyline, not from the camera, so turning
// back or approaching from the other end gives the same positions.
export function margins({x,z,ways,collider,game,blocked,bloom},old){
  const {heightAt,coverAt}=game;
  const candidates=[],signs=[],flowers=[];
  // A road can overhang from another cell whose grid is still queued.
  // Leave that part empty until the streamer's own warm-up finishes.
  const inRoad=(a,b)=>!collider.roadReady(a,b,0)||collider.kindAt(a,b)>0;
  function clear(a,b,r){
    return !blocked(a,b,r)&&!inRoad(a,b)&&!collider.hits({x:a,z:b},r,undefined,old);
  }
  function edge(a,b,u,v,w,dx,dz){
    const px=a+u*w,pz=b+v*w,d=(x-px)**2+(z-pz)**2;
    if(d>52*52)return;
    const crop=coverAt(px,pz);
    if(crop!==11&&crop!==2&&crop!==12)return;
    if(coverAt(px+u*6,pz+v*6)!==11&&coverAt(px+u*12,pz+v*12)!==11)return;
    const y=heightAt(px,pz);
    if(!Number.isFinite(y)||Math.abs(y-heightAt(a,b))>1.36)return;
    candidates.push({x:px,y,z:pz,u,v,d,dx,dz});
  }
  for(const group of ways)for(const road of group){
    const {pts,c,w}=road;
    if(road.bridge||!(c>=1&&c<=4&&w>=4&&w<=15)||pts.length<2)continue;
    // Step beyond the outer edge of a paved sidewalk if present.
    const r=w*.5+(road.sidewalkRuns?.length?(c===1?4.9:3.9):1.42);
    let s=6.5;
    for(let j=1;j<pts.length;j++){
      const [a,b]=pts[j-1],[p,q]=pts[j];
      const len=Math.hypot(p-a,q-b);
      if(len<.05)continue;
      if(x+65>=Math.min(a,p)&&x-65<=Math.max(a,p)&&z+65>=Math.min(b,q)&&z-65<=Math.max(b,q)){
        const dx=(p-a)/len,dz=(q-b)/len;
        for(;s<len;s+=16.5){
          edge(a+dx*s,b+dz*s,-dz,dx,r,dx,dz);
          edge(a+dx*s,b+dz*s,dz,-dx,r,dx,dz);
        }
      }else if(s<len)s+=16.5*Math.ceil((len-s)/16.5);
      s-=len;
    }
  }
  candidates.sort((a,b)=>a.d-b.d||a.x-b.x||a.z-b.z);
  const limit=game.mobile?.lowSpecActive?18:48;
  const hues=[0xfffbf7,0xffe6df,0xf1edff,0xfff6e9];
  for(const p of candidates){
    if(signs.length>=12)break;
    const {x:a,y,z:b,u,v,d,dx,dz}=p;
    if(signs.some(q=>(a-q.x)**2+(b-q.z)**2<4.6**2))continue;
    // Reject a cut across the front of a gate, path or junction.
    if(inRoad(a+dx*1.75,b+dz*1.75)||inRoad(a-dx*1.75,b-dz*1.75)||
       inRoad(a-u*.45,b-v*.45)||!clear(a,b,1.92))continue;
    if(Math.abs(y-heightAt(a+u*.4,b+v*.4))>.19||
       Math.abs(y-heightAt(a-u*.4,b-v*.4))>.19)continue;
    let seed=Math.imul(Math.round(a*8),73856093)^Math.imul(Math.round(b*8),19349663);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const w=.94+rand()*.12, h=.95+rand()*.11;
    const marker={x:a,y,z:b,w,h,a:Math.atan2(v,u),tint:[0xfffdf2,0xf2e7d6,0xdce2e1,0xf8f2ea][seed%4]};
    // A turning lane near Nampo can clip a back corner while both
    // longitudinal probes and the centre of the base are clear.
    const {pts}=stone(marker);
    let level=true;
    for(let i=0;i<pts.length;i+=2){
      const ax=pts[i],az=pts[i+1];
      if(inRoad(ax,az)||!(Math.abs(y-heightAt(ax,az))<.217*h)){level=false;break;}
    }
    if(!level)continue;
    signs.push(marker);
    if(!bloom||d>32*32||flowers.length>=limit||rand()<.17)continue;
    const count=6+Math.floor(rand()*10),drift=rand()*1.26-.63;
    const gap=rand()>.42?.71+rand():0,part=2+Math.floor(rand()*(count-4));
    for(let j=0;j<count&&flowers.length<limit;j++){
      const along=(j-(count-1)*.5)*.303+rand()*.144+drift+(j<part?-gap*.5:gap*.5);
      const side=.48+rand()*.842;
      const px=a+dx*along+u*side,pz=b+dz*along+v*side;
      const py=heightAt(px,pz);
      if(!Number.isFinite(py)||Math.abs(py-y)>.65||coverAt(px,pz)===3||!clear(px,pz,.4))continue;
      flowers.push({x:px,y:py,z:pz,a:rand()*6.28,w:.83+rand()*.32,h:.59+rand()*.684,tint:hues[seed%4]});
    }
  }
  return {signs,flowers};
}
