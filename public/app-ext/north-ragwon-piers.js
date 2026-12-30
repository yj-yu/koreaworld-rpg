import {pebble,wood} from './north-ragwon-paint.js';
const {hypot,cos,sin,ceil}=Math;
const wide=4.361;
const moles=[
  [[-140,226,1.696],[-129,251,2.006],[-61,363,2.006]],
  [[219,143,1.241],[224,180,1.906],[185,245,2.006],[160,313,2.006],[-42,293,2.006]],
  [[148,104,1.294],[118,156,1.359]],
  [[191,109,1.215],[161,181,1.364]]
];

// A shared mitre at each bend keeps the slab and both curbs
// continuous. Let the back of each arm run into the bank.
function node(line,j){
  const [x,z,y]=line[j];
  const delta=(a,b)=>{
    const u=b[0]-a[0],v=b[1]-a[1],r=hypot(u,v);
    return [-v/r,u/r];
  };
  const [a,b]=j?delta(line[j-1],line[j]):delta(line[0],line[1]);
  const [c,d]=j<line.length-1?delta(line[j],line[j+1]):[a,b];
  const size=1+a*c+b*d;
  return {x,z,y,u:(a+c)/size,v:(b+d)/size};
}

function* stretch(k,deck,p,q,arm,outer,end,first){
  const n=ceil(hypot(p.x-q.x,p.z-q.z)/7.96);
  const r=arm?wide:3.37;
  function pt(t,w,h){
    const x=p.x+p.u*w,z=p.z+p.v*w;
    return [x+t*(q.x+q.u*w-x),p.y+(q.y-p.y)*t+h,z+t*(q.z+q.v*w-z)];
  }
  function cap(t){
    k.face(pt(t,-r,-4.2),pt(t,r,-4.2),pt(t,r,0),pt(t,-r,0),0x9e9d93,pebble,.43);
  }
  if(first)cap(0);
  if(end)cap(1);
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    function band(w,h,v,y,col,art,pass=false){
      const A=pt(a,w,h),B=pt(b,w,h),C=pt(b,v,y),D=pt(a,v,y);
      k.face(A,B,C,D,col,art,pass?.963:.817);
      if(pass)deck.top(A,B,C,D);
    }
    band(-r+.457,0,r-.457,0,i%3?0xd5cfc4:0xcdc6b8,pebble,true);
    for(const s of [-1,1]){
      const w=r*s,d=(r-.457)*s;
      band(d,0,d,.123,0x9b958b);
      band(d,.123,w,.123,i%2?0xf1e9d5:0xd5d3c2,null,true);
      band(w,-.33,w,.123,0xb9b5a8,wood);
      band(w,-4.2,w,-.33,0x757b71,pebble);
    }
    if(arm){
      // Uneven sloped armour on the exposed side.
      const edge=r*outer;
      for(let j=0;j<3;j++){
        const u=(i+j/3)/n,v=(i+(j+1)/3)/n,t=(u+v)*.5;
        const A=pt(u,edge,-.496),B=pt(v,edge,-.496);
        const C=pt(v,edge+outer*2.97,-2.567),D=pt(u,edge+outer*2.97,-2.567);
        const E=pt(t,edge+outer*(1.423+.471*cos(9*i+j)),-.716+.393*sin(i+3*j));
        const color=(i+j)%2?0x9f9d94:0x898b87;
        for(const [P,Q] of [[A,B],[B,C],[C,D],[D,A]])k.face(P,Q,E,null,color,pebble,.72);
      }
    }
    if(i%4===2)yield;
  }
}

// Rubber fenders on the two inner landings hang over the face.
// Set the low cleats on the curb along the footway.
function landing(k,line){
  const [[x,z,h],[u,v,y]]=line;
  const dx=u-x,dz=v-z,r=hypot(dx,dz),a=Math.atan2(dz,dx)*180/Math.PI;
  for(const s of [-1,1]){
    for(const t of [.673,.928]){
      k.place(x+t*dx,h+(y-h)*t,z+t*dz,a);
      k.box(0,.154,s*3.16,.581,.114,.39,0x5e5a56);
      k.box(0,.313,s*3.16,.199,.32,.204,0x44414a);
      k.box(.042,.473,s*3.16,.418,.117,.288,0x725f50);
    }
    k.place(x+.847*dx,h+(y-h)*.847,z+.847*dz,a);
    const pt=(i,d,w)=>[d*sin(i*Math.PI/5),d*cos(i*Math.PI/5)-.438,s*w];
    k.box(0,-.067,s*3.461,.075,.613,.073,0x706e57);
    for(let i=0;i<10;i++){
      const A=pt(i,.377,3.582),B=pt(i+1,.377,3.582);
      k.face(A,B,pt(i+1,.227,3.582),pt(i,.227,3.582),0x36363a);
      k.face(A,B,pt(i+1,.377,3.361),pt(i,.377,3.361),0x292933);
      k.face(pt(i,.227,3.357),pt(i+1,.227,3.357),pt(i+1,.227,3.582),pt(i,.227,3.582),0x272833);
    }
  }
  k.place(x+.928*dx,h+(y-h)*.928,z+.928*dz,a);
  for(const s of [-1,1])k.box(r*.072+.117,-.691,s*.328,.091,2.224,.094,0xbd7b42);
  for(let i=0;i<6;i++)k.box(r*.072+.121,.207-i*.331,0,.085,.078,.642,0x876743);
  k.place(0,0,0,0);
}

export function* shelter(k,deck){
  for(const [i,line] of moles.entries()){
    let p=node(line,0);
    for(let j=1;j<line.length;j++){
      const q=node(line,j);
      yield* stretch(k,deck,p,q,i<2,i===0?1:-1,j===line.length-1,j===1);
      p=q;
    }
    if(i>=2)landing(k,line);
    yield;
  }
}
