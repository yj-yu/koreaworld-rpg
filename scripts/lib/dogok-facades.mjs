// Limestone mullions, the recessed transfer floor on I, and the
// narrow windows and tall uninterrupted stone panels on II.
import { windows } from './dogok-glass.mjs';

const steel=0x65717c,gold=0xdfc4a6,ivory=0xddd5bc,cream=0xeae0c6;
const { max,min,round }=Math;

function curtain(kit,w,lo,hi,n,seed,two,high){
  const l=w.length,stone=two?ivory:gold;
  const frame=(x,width,d,color=stone)=>{
    // The transfer beams and parapets close the ends of these rails.
    const a=x-width/2,b=x+width/2;
    w.surface(a,b,lo,hi,d,color);
    w.end(a,lo,hi,-.042,d,color);
    w.end(b,lo,hi,d,-.042,color);
  };
  if(l<2.28){
    w.surface(0,l,lo,hi,0,stone);
    return;
  }
  const broad=l>=15,mid=l*.5;
  if(!two&&broad){
    // The warm stone ribs continue past the teal central living rooms.
    const s=mid-min(l*.194,5.9);
    windows(kit,w,0,s,lo,hi,n,seed);
    windows(kit,w,s,l-s,lo,hi,n,seed+4,'central');
    windows(kit,w,l-s,l,lo,hi,n,seed+11);
    for(const x of [s,l-s])frame(x,.46,.24,0xc19b86);
    for(const x of [s*.48,l-s*.48]){
      frame(x,.23,.14,0xb99886);
      w.surface(x-.04,x+.04,lo,hi,.151,steel);
    }
    frame(mid,.24,.14);
  }else if(two&&broad&&!high){
    const front=w.p(mid,0);
    const inside=Math.min(Math.abs(front[0]),Math.abs(front[2]))<3;
    if(inside){
      const offset=l*.27;
      windows(kit,w,0,offset,lo,hi,n,seed,'service');
      windows(kit,w,offset,l-offset,lo,hi,n,seed+2,'normal');
      windows(kit,w,l-offset,l,lo,hi,n,seed+4,'service');
      for(const x of [offset,l-offset])frame(x,.79,.27,cream);
    }else{
      const side=2.71;
      windows(kit,w,0,side,lo,hi,n,seed,'service');
      windows(kit,w,side,l-side,lo,hi,n,seed+9);
      windows(kit,w,l-side,l,lo,hi,n,seed+2,'service');
      for(const x of [side,l-side])frame(x,.4,.2);
      for(const x of [l*.33,l*.67])frame(x,.18,.14,0xb1ae9f);
    }
  }else{
    const kind=l<5?'service':l<10?'central':'normal';
    windows(kit,w,0,l,lo,hi,n,seed,kind);
    if(l>10)frame(mid,.41,.17);
  }

  const edge=two?.56:high?.49:.39;
  for(const x of [edge*.5,l-edge*.5])frame(x,edge,.21);
  // Thin returns between floors read as a shadow cast on the windows
  // when looking almost parallel to the facade from the river.
  for(let i=1;i<n;i++){
    const y=lo+(hi-lo)*i/n;
    if(two){
      // The lighter face and dark return are paint on II. A sloping
      // sill meets the face between the two raised jambs.
      const p=w.p;
      kit.face([p(edge,y-.06,.096),p(edge,y+.061,.016),
        p(l-edge,y+.061,.016),p(l-edge,y-.06,.096)],stone);
      continue;
    }
    w.surface(edge,l-edge,y-.083,y+.056,.134,stone);
    w.cap(edge,l-edge,y+.056,.01,.134,cream);
    w.cap(edge,l-edge,y-.083,.134,.01,steel);
  }
}

function belt(kit,w,y,Y,two){
  const {length:l,surface,extrusion}=w;
  const stone=two?ivory:gold,inner=two?.43:.64;
  surface(0,l,y,Y,0,stone);
  if(l>4.9){
    const a=l*.282,b=l-a;
    surface(.27,l-.27,y+inner,Y-inner,.035,kit.uv('vent'));
    surface(a,b,y+inner,Y-inner,.086,kit.uv('lobby',.18,.59,.44,.14));
    const n=max(1,round(l/5));
    for(let i=1;i<n;i++){
      const x=i*l/n;
      surface(x-.14,x+.14,y+.2,Y-.21,.28,stone);
      w.end(x-.14,y+.2,Y-.21,.04,.28,steel);
      w.end(x+.14,y+.2,Y-.21,.28,.04,steel);
    }
    for(const x of [a,b])extrusion(x-.41,x+.41,y,Y,.07,.35,stone);
    extrusion(0,l,y,y+inner,.02,.49,stone,cream,steel);
    extrusion(0,l,Y-inner,Y,.02,.49,stone,cream,steel);
  }
}

export function elevation(kit,w,site,tier,i,level){
  const {low,high,rows,band}=tier;
  const two=site.phase===2,l=w.length;
  const seed=site.wing.charCodeAt(0)+i*11;
  if(band&&l>=2.28){
    const step=(high-low)/rows;
    const y=low+band*step;
    curtain(kit,w,low,y,band,seed,two,false);
    belt(kit,w,y,y+step,two);
    curtain(kit,w,y+step,high,rows-band-1,seed+23,two,false);
  }else curtain(kit,w,low,high,rows,seed,two,level>0);
  if(l>1.92){
    w.extrusion(0,l,low,low+.36,-.06,.33,two?ivory:gold,cream,steel);
    if(two&&level&&l>10){
      for(const x of [.32,l-.32])
        w.extrusion(x-.34,x+.34,high-.12,high+1.14,-.31,.41,ivory,cream);
    }
  }
}

export function parapets(kit,coll,plan,y,phase){
  for(const w of kit.sides(plan)){
    const {length:l,p}=w;
    const crown=phase===1?0xc8aa91:ivory;
    w.extrusion(0,l,y-.41,y+.81,-.29,.08,crown,cream,steel);
    w.surface(l,0,y,y+.81,-.29,steel);
    if(l>4.8){
      w.surface(.34,l-.34,y+.13,y+.49,.098,kit.uv('vent'));
      for(let i=1.42;i<l-.75;i+=2.96)
        w.surface(i-.159,i+.159,y+.08,y+.56,.116,crown);
    }
    const pts=[[0,-.29],[l,-.29],[l,.08],[0,.08]].map(([s,d])=>{
      const [x,,z]=p(s,0,d);
      return [+x.toFixed(3),+z.toFixed(3)];
    });
    coll.push({pts,h:+(y+.81).toFixed(3),low:+(y-.41).toFixed(3)});
  }
}
