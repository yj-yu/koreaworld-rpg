import {rod} from './north-moorings.js';
import {earth} from './north-jongphyong-paint.js';
import {source} from './north-kimchaek-kit.js';
const {sin,cos}=Math;
const wood=0x74543f,pale=0xaa8356;

function* gate(k,{ground,block}){
  const x=-25.429,z=-8.64,y=ground(x,z);
  const p=(t,h,v=0)=>[x+v,y+h,z+t];
  for(const s of [1,-1]){
    rod(k,p(s*1.76,-.23),p(s*1.736,1.271,.042*s),.065,wood);
    rod(k,p(s*1.744,.176),p(s*2.721,.944),.031,wood);
    rod(k,p(s*2.692,-.156),p(s*2.721,1.116),.043,wood);
    rod(k,p(s*1.702,.436),p(s*2.748,.399),.027,pale);
  }
  for(let i=0;i<17;i++){
    const a=i*.199-1.562;
    rod(k,p(a,.12),p(a+.088*sin(i),.983+.076*cos(i*4.8)),.019,i%3?wood:pale);
  }
  yield;
  for(const h of [.255,.865]){
    rod(k,p(-1.842,h,.04),p(1.846,h-.024,.04),.032,pale);
    for(const s of [1,-1])k.box(...p(1.747*s,h,.005),.17,.066,.073,0xb7a17d);
  }
  rod(k,p(-1.683,.227,.103),p(1.691,.911,.088),.029,wood);
  block(x,z,.292,5.579,y+1.154);
  yield;
}

// Walk down the worn middle of the gap. The irregular edges meet
// the toe of the cut without raising the ground collider.
export function* track(k,land){
  const rand=source(66425);
  const point=(v,s)=>{
    const u=-2.446+.54*cos(3.824*v)+.681*v;
    const w=.686+.17*rand()+.309*Math.abs(v-.55);
    const x=u+w*s,z=-4.61-8.229*v;
    return [x,land.ground(x,z)+(s===0?.028:.016),z];
  };
  let line=[-1,0,1].map(s=>point(0,s));
  for(let j=1;j<=15;j++){
    const next=[-1,0,1].map(s=>point(j/15,s));
    for(const i of [0,1]){
      const art=[4+rand()*72,9+rand()*44,76,59];
      k.face(line[i],line[i+1],next[i+1],next[i],0xf7ecda,art,.954);
      const a=line[i*2],b=next[i*2];
      const side=p=>[p[0]+(i?1:-1)*(.09+.261*rand()),p[1]-.032,p[2]];
      k.face(a,b,side(b),side(a),0xd8ce9f,earth);
    }
    line=next;
    if(!(j%5))yield;
  }
  yield* gate(k,land);
  yield* ascent(k,land);
}

// Turn into the bank before climbing. Sample the actual triangular
// mesh at short intervals instead of bridging the dip at the top.
function* ascent(k,{ground,rise}){
  const rand=source(77625);
  const point=(v,s)=>{
    const z=-12.814-v*5.924;
    const a=-2.198-v*.317-v**2*2.442+.289*sin(v*4.03);
    const x=a+s*(.74-.212*v+.058*rand());
    return [x,Math.max(ground(x,z),rise(x,z))+(s?.012:.023),z];
  };
  let last=[-1,0,1].map(s=>point(0,s));
  for(let j=1;j<=34;j++){
    const line=[-1,0,1].map(s=>point(j/34,s));
    const art=[5,5+((j*11)%83),86,21];
    for(const i of [0,1]){
      k.face(last[i],last[i+1],line[i+1],line[i],0xfbdaba,art);
    }
    last=line;
    if(!(j%9))yield;
  }
}
