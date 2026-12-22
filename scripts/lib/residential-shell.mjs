import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './heritage-park-kit.mjs';

export function edges(b,shape,visit){
  const path=ShapeUtils.isClockWise(shape.map(v=>new Vector2(...v)))?[...shape].reverse():shape;
  for(let i=0;i<path.length;i++){
    const [a,c]=path[i],[e,f]=path[(i+1)%path.length],len=Math.hypot(e-a,f-c);
    const p=(s,h,dist=0)=>[a+s*(e-a)+dist*(f-c)/len,h,c+s*(f-c)-dist*(e-a)/len];
    const band=(l,r,y,h,dist,color,m=0)=>addQuad(b,p(l,y,dist),p(l,h,dist),p(r,h,dist),p(r,y,dist),color,m);
    visit(i,len,p,band);
  }
}
export function roof(b,shape,h){
  for(const tri of ShapeUtils.triangulateShape(shape.map(v=>new Vector2(...v)),[])){
    b.pushTri(0,...tri.reverse().map(i=>[shape[i][0],h,shape[i][1]]),shadow);
  }
}

export const shadow=0x212e40,stone=0xd9d8d1,glass=0x324862,silver=0x94a5ac;
// Keep window UVs in the same order as the glass quads.
export function residentialShell({x,plan,rows,peak,deck,entries,bayWidth=2,rowPixels=9,dimLobby=false,trimRGB=[115,104,87]},detail){
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.29,metal:.24}});
  const beam=(a,c,r=.16,color=silver)=>addStrut(b,a,c,r,color);
  const box=(...args)=>addBox(b,...args);
  const uv=[],day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  const random=mulberry32(x);
  // The upper atlas margin holds beacons, lobby glazing and indirect light.
  for(let i=0;i<512*70;i++)night.data.set(i%512<256?[255,18,5,255]:[243,173,88,255],i*4);
  const swatch=rows>49?48:61;
  if(rows*rowPixels+swatch+4>512)throw Error('Window atlas too tall');
  const [start,end]=rows>49?[44,52]:[54,69];
  for(let v=start;v<end;v++)for(let u=0;u<512;u++){
    const i=(v*512+u)*4;
    day.data.set([170,169,160,255],i);
    night.data.set(u<256?[253,192,84,255]:[...trimRGB,255],i);
  }
  function trim(band,l,r,y,h,d,gold=false){
    band(l,r,y,h,d,0xffffff,BUCKET.WATER);
    for(let j=0;j<4;j++)uv.push(gold?.25:.75,swatch/512);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<128;k+=4){
    const active=random()<(.15),warm=random()<(.68);
    const light=warm?[244,203,144]:[178,218,241];
    for(let col=k;col<k+4;col++){
      const lit=active&&random()<(.58),tint=random()*19+j*.45;
      for(let u=0;u<4;u++)for(let v=0;v<rowPixels;v++){
        const i=((511-j*rowPixels-v)*512+col*4+u)*4;
        const frame=!u||v<2;
        day.data.set(frame?[207,209,207,255]:[99+tint,124+tint,144+tint,255],i);
        night.data.set(lit&&!frame?[...light.map(a=>a*(v>rowPixels-3?.97:.48)),255]:[3,7,11,255],i);
      }
    }
  }
  let column=0;
  const rise=(peak-deck)/rows;
  edges(b,plan,(i,len,p,band)=>{
    const bays=Math.max(2,Math.round(len/bayWidth));
    band(0,1,-7,deck,0,shadow);
    for(let k=0;k<bays;k++){
      const l=k/bays,r=(k+1)/bays,lit=random()<(dimLobby?.24:.48);
      band(l,r,.4,6.9,.06,lit?(dimLobby?0x8c8274:0xbba78a):glass,lit?BUCKET.GLOW:0);
      band(l,r,3.45,3.62,.11,shadow);
      beam(p(l,0,.16),p(l,7,.16),.13);
    }
    band(0,1,7,deck,.15,stone);
    const entrance=entries.includes(i);
    if(entrance){
      const a=.5-Math.min(.45,8/len),c=1-a;
      const at=t=>a+(c-a)*t;
      band(a,c,0,6.9,.32,shadow);
      for(let k=0;k<6;k++){
        const l=at(k/6),r=at((k+1)/6);
        if(k===2||k===3){
          band(l,r,.16,3.45,.47,glass);
          band(l+.018,r-.018,.32,3.27,.49,0x897d68,BUCKET.GLOW);
          const t=k===2?r-.024:l+.024;
          beam(p(t,1,.59),p(t,1.74,.59),.045,shadow);
        }
        band(l,r,.22,5.2,.38,0xa09373,BUCKET.GLOW);
        beam(p(l,0,.52),p(l,5.6,.52),.1);
        band(l,r,3.45,3.66,.55,shadow);
      }
      addQuad(b,p(a,5.6),p(c,5.6),p(c,5.6,3.8),p(a,5.6,3.8),silver);
      addQuad(b,p(a,5.45),p(a,5.45,3.8),p(c,5.45,3.8),p(c,5.45),shadow);
      band(a,c,5.42,5.83,3.8,silver);
      band(a,c,5.46,5.59,3.83,0xedc189,BUCKET.GLOW);
      for(let j=0;j<=6;j++){
        const s=at(j/6);
        beam(p(s,5.68),p(s,5.68,3.8),.12);
        if(j%2===0)beam(p(s,7.83,.19),p(s,5.7,3.55),.06);
      }
    }
    const l=column/128,r=(column+bays)/128,t=1-(rows*rowPixels-.5)/512;
    band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    uv.push(l,1-.5/512,l,t,r,t,r,1-.5/512);
    column+=bays;

    detail({b,i,len,p,band,bays,beam,rise});
  });
  if(column>128)throw Error('Window atlas overflow');
  return {b,beam,box,trim,uv,day,night};
}
