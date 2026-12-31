// Wall coordinates run along the facade and out from its face. The
// same frame sets the opening, glass, lower rails and camera limit.
import {addBox,addStrut} from './heritage-park-kit.mjs';
import {farBox,outward,prism,rect,rib,wallFrame} from './modern-kit.mjs';
import {signText} from './hangul-mesh.mjs';

export function conventionKit({b,lit},ry,skirt){
  const coll=[],viewColl=[],far=[];
  const box=(...args)=>addBox(b,...args);
  const bar=(...args)=>addStrut(b,...args);
  const quad=(p,c)=>b.pushQuad(0,...p,c);
  const panel=(f,a,d,y,h,t=0)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
  const up=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
  const front=(a,d,v)=>wallFrame([d,v],[a,v]);
  const back=(a,d,v)=>wallFrame([a,v],[d,v]);
  const right=(v,w,u)=>wallFrame([u,v],[u,w]);
  const left=(v,w,u)=>wallFrame([u,w],[u,v]);
  function wall(P,h,low){
    viewColl.push(coll.length);
    coll.push({pts:outward(P),h,...(low==null?{}:{low})});
  }
  function body(P,y,h,c,cap=c){
    prism(b,P,y,h,c,{bottom:y>skirt,roofHex:cap});
    wall(P,h,y===skirt?undefined:y);
  }
  function block(a,d,v,w,y,h,c,cap){
    body(rect(a,d,v,w),y,h,c,cap);
  }
  function distant(a,d,v,w,y,h,c){
    far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,'#'+c.toString(16).padStart(6,'0'),ry));
  }
  function lampText(text,at,centre,height,size,tint='white'){
    const letters={pushQuad(_bucket,A,B,C,D){lit([A,B,C,D],tint);return true;}};
    signText(letters,at,text,centre,height,size,{w:.112,d:.043,gap:.194});
  }

  // Give each four-leaf bank a separate patch of the building's
  // own texture. The threshold, handle and jamb depths are in metres.
  function doorBanks(doors,{iron,rim,pearl,silver}){
    return function bank(frame,u,width,y,slot,offset=0,low){
      const f={at:(p,q,t=0)=>frame.at(p,q,t+offset)};
      const a=u-width/2,d=u+width/2;
      rib(b,f,a-.137,d+.137,y-.037,y+3.243,.004,.174,iron);
      // The camera approaches the projecting frame before it reaches
      // the wall behind it. Carry that reveal through to the collision.
      // Upper galleries leave space under the frame for pedestrians.
      const jamb=(s,t)=>{const [u,,v]=f.at(s,0,t);return [u,v];};
      wall([jamb(a-.137,-.269),jamb(d+.137,-.269),
        jamb(d+.137,.174),jamb(a-.137,.174)],y+3.245,low);
      for(let i=0;i<4;i++){
        const p=a+width*(3-i)/4,q=p+width/4;
        doors[slot](panel(f,p+.028,q-.028,y+.084,y+2.967,.191),i);
        quad(panel(f,p,q,y+.083,y+.231,.204),rim);
        quad(panel(f,p,q,y+1.325,y+1.371,.216),pearl);
        const t=i%2===0?p+.129:q-.129;
        rib(b,f,t-.023,t+.023,y+.867,y+1.694,.211,.296,silver);
      }
      lit(panel(f,a+.078,d-.078,y+3.082,y+3.138,.187),'white');
      const toe=(s,t)=>f.at(s,y+.024,t);
      quad([toe(d,.617),toe(a,.617),toe(a,.144),toe(d,.144)],rim);
    };
  }
  return {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
    front,back,right,left,lampText,doorBanks};
}
