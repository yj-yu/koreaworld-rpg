// The source seat is a kit of four boxes with its back on either axis.
// Share the original high-detail park bench among all the yards instead.
// Its local front is +Z (scripts/lib/park-props/furniture.mjs). Keep the
// intended 1.60 m seat width and derive the heading from the actual back.
import { footprint } from './ped-surface.mjs';
import { groundPaint } from './park-paving.mjs';
import { clearance } from './park-clearance.mjs';
import { parkSeat } from './park-seats.mjs';

function bench(seat,back,ctx,allow,rd) {
  const {x,z}=seat;
  const angle=Math.atan2(x-back.x,z-back.z);
  const model=parkSeat(ctx,{x,z,y:seat.y,yaw:angle,s:[1.6,.06,.4]});
  if(!model) return;
  const bed={x,z,yaw:angle,s:[1.6,.9,.54],y:model.location[2]/100+.45};
  if(allow('bench',[bed],rd)) return model;
}

function surface({s:[w,h,d]}) {
  if(h===.02 && d<=.3) return d===.3?'granite':'line';
  if(h===.1 && w===2.2) return 'path';
}

export function yardFittings(ctx,placed,rd,key) {
  const {accept,canPaint}=clearance(ctx);
  const items=[],paint=[],plants=[],seats=[];
  for(let i=0;i<placed.length;i++) {
    const it=placed[i],{x,y,z,s,tree}=it;
    // Run this after source placement. Changing the flood fill would
    // also move unrelated benches and trees in the rest of the block.
    const blocked=ctx.approach?.(it);
    if(blocked && s[0]===1.8 && s[2]===1.8 && placed[i+1]?.s[0]===1.5 && placed[i+2]?.tree) {
      i+=2; // keep stone planter, soil and its tree together
      continue;
    }
    if(tree) {
      const [,scale,yaw]=tree;
      if(!blocked && accept('tree',[it],rd)) plants.push({asset:'models/tree-zelkova',scale:[scale,scale,scale],
        location:[(ctx.tz*1000-z)*100,(x-ctx.tx*1000)*100,y*100],yaw:-yaw*180/Math.PI});
    } else if(surface(it)) {
      if(!blocked) paint.push(it);
    } else if(s[1]===.06 && Math.max(s[0],s[2])===1.6 &&
        placed[i+1]?.s[1]===.4 && placed[i+2]?.s[1]===.44 && placed[i+3]?.s[1]===.44) {
      const model=!(blocked || ctx.approach?.(placed[i+1])) && bench(it,placed[i+1],ctx,accept,rd);
      if(model) seats.push(model);
      i+=3;
    } else if((s[1]===6 || s[1]===6.5) && placed[i+(s[1]===6?1:2)]?.lh) {
      const n=s[1]===6?2:3,parts=placed.slice(i,i+n);
      if(!blocked && accept('lamp',parts,rd)) items.push(...parts);
      i+=n-1;
    } else {
      if(blocked) continue;
      // The thin curbs and green fencing follow the two local gradients.
      // A buried skirt extends below the surface on each slope.
      if((s[1]===.15 && (s[0]===.12 || s[2]===.12)) || s[1]===1.2) {
        const [a,b,c,d]=footprint(it).map(([u,v])=>ctx.heightAt(u,v));
        const g=(a+b+c+d)*.25,deep=Math.abs(a+c-b-d)*.25+.02;
        it.y=g+(s[1]===1.2?.6:.025)-deep*.5;
        it.s=[s[0],s[1]+deep,s[2]];
        it.rise=(b+c-a-d)*.5;
        it.cross=(c+d-a-b)*.5;
      }
      items.push(it);
    }
  }
  // A 13 m bus bay may cross several height cells. Never float the whole
  // stripe at the higher end. Split it at the exact ground triangulation.
  const lines=groundPaint(ctx,'yard-lines_'+key,tile=>{
    for(const it of paint) {
      const path=surface(it)==='path',stone=surface(it)==='granite',ring=footprint(it);
      if(!canPaint(it.x,it.z,true) || ring.some(([x,z])=>!canPaint(x,z,true))) continue;
      tile(ring,it.col,path||stone?1:0,path?.035:stone?.023:.018);
    }
  },(x,z)=>canPaint(x,z,true));
  return {items,paint,plants,seats,lines};
}
