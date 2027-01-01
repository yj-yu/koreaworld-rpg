// Cut stubble, shallow raised borders and a gap between two fields.
// Only their orientation is estimated from the valley imagery. Fence
// posts stop beside the access lane, leaving the approach clear.
import {silt,slab} from './north-kilju-cement.js';
const {sin,cos}=Math;
const clay=0xb49b72,dry=0xc0a16a;

function* rows(k,land){
  for(let i=0;i<26;i++){
    const z=-54.3+i*1.408+(i>=13?1.11:0);
    const side=i===0||i===12||i===13||i===25;
    const h=side?.141:.076;
    for(let j=0;j<8;j++){
      function at(d,t,a){
        const x=-56+4*(j+d),v=z+.052*x+t;
        return [x,land(x,v)+a,v];
      }
      const f=at(0,0,h),p=at(1,0,h);
      k.face(at(0,-.314,-.041),at(1,-.314,-.041),p,f,side?dry:clay,silt,.68);
      k.face(at(0,.467,-.024),at(1,.467,-.024),p,f,side?dry:0xab8a60,silt,.77);
    }
    if(i%6===5)yield;
  }
}

function fence(k,land,block){
  // Boards fan out on the lower side of the slope.
  for(const [x0,n] of [[-53,6],[-38.36,5]]){
    for(let i=0;i<=n;i++){
      const x=x0+i*1.96,z=21.46-.041*x,y=land(x,z);
      k.box(x,y+.781,z,.173,1.877,.174,0xf8ebd0,slab);
      k.box(x,y+1.734,z,.225,.118,.221,0xb9ac9b,slab);
      if(i===n)break;
      for(let j=0;j<13;j++){
        const t=x+.157+j*.138,v=21.46-.041*t;
        // The buried ends and the 11 mm gaps sit in permanent shade.
        const a=t-.064,b=t+.064,h=y+1.51,m=v-.033,p=v+.033;
        const col=j%5===1?0xbab49f:0xd8d0b5;
        for(const d of [m,p]){
          k.face([a,y-.07,d],[b,y-.07,d],[b,h,d],[a,h,d],col,slab,.84);
        }
        k.face([a,h,m],[b,h,m],[b,h,p],[a,h,p],col);
      }
      for(const h of [.345,1.259])k.box(x+.98,y+h,z+.047,1.94,.089,.079,0x807665);
      block(x+.98,z-.038,2.117,.23,y+1.74,y-.2,-2.348);
    }
    const end=x0+n*1.96,z=21.46-.041*end,y=land(end,z);
    block(end,z,.19,.19,y+1.8,y-.19);
  }
}

export function* fields(k,land,block){
  fence(k,land,block);
  yield;
  yield* rows(k,land);
  let seed=89117;
  const rnd=()=>((seed=Math.imul(48271,seed)>>>0)>>>8)/16777216;
  return function* grain(){
    for(let i=0;i<26;i++){
      const z=-54.14+i*1.408+(i>=13?1.11:0);
      for(let j=0;j<33;j++){
        const x=-55.994+.954*j+.312*rnd(),v=z+.052*x+.13*rnd();
        const y=land(x,v),tip=.127+rnd()*.218;
        const tint=rnd()<.5?0x8a9f4c:0x738a45;
        for(let a=0;a<(j%3?2:3);a++){
          const b=a*2.1+sin(j),u=x+.071*cos(b),w=v+.071*sin(b);
          k.face([u-.043,y,w-.056],[u+.043,y,w+.051],
            [u+.124*cos(b),y+tip*(.826+rnd()*.26),w+.12*sin(b)],null,tint,null,.49);
        }
      }
      if(i%3===2)yield;
    }
  };
}
