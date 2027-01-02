import {sale} from './north-mart-exchange.js';

// The door stays open after hours. Keep the booth contacts without
// the shoppers, and never add a person on top of the player.
export function hours(site,mesh,collider,people,limits,draw){
  const [outer,stalls,summer]=limits;
  const angle=site.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const x=site.x+c*sale[0]-s*sale[1],z=site.z+s*sale[0]+c*sale[1];
  const g=mesh.geometry;
  let start,last,quiet,season,lit,full=false,active=false;
  function clear(){
    if(active)collider?.removeExtra(people);
    active=false;
    if(start!=null)draw(0);
    start=last=undefined;
  }
  function show(hour,pos){
    const time=hour??globalThis.__game?.clockH?.()??12;
    if(pos)full=(pos.x-site.x)**2+(pos.z-site.z)**2<(full?102:82)**2;
    const open=full&&time>=8&&time<18;
    if(!open){
      if(active)clear();
    }else if(!active&&pos&&!people.some(b=>pos.x>=b.x0-.51&&pos.x<=b.x1+.51&&
      pos.z>=b.z0-.51&&pos.z<=b.z1+.51)){
      collider?.addExtra(people);active=true;
    }
    if(lit!==open){
      lit=open;mesh.material.emissiveIntensity=open ? .97 : .065;
    }
    const count=!full?outer:!active?stalls:season==='bare'?g.index.count:summer;
    if(g.drawRange.count!==count)g.setDrawRange(0,count);
    return active;
  }
  function frame(ms,pos,hour){
    if(!show(hour,pos)||!pos)return;
    const d=(pos.x-x)**2+(pos.z-z)**2;
    if(d>24**2){
      if(start!=null)draw(0);
      start=last=undefined;
    }
    if(d>10**2)return;
    const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(start==null||ms<start||quiet!==still){
      start=ms;last=undefined;
    }else if(still||last-start>=6290||ms>=last&&ms-last<39)return;
    quiet=still;last=ms;
    draw(still?2.94:(ms-start)*.001);
  }
  function watch(read,hour,pos){
    season=(typeof read==='function'?read(Date.now(),site.lat,site.y):read)?.k;
    show(hour,pos);
  }
  show();
  return {watch,frame,clear};
}
