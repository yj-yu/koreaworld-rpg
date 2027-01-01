// The two small stone pagodas on Mount Myohyang stand on natural outcrops.
// The surviving reliefs and the fractured marble require different profiles.
import {TEX,PI,sin,cos,hypot,mix,tint} from './model-kit.mjs';

const south=TEX.screen,west=TEX.ryomyong;
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const sample=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const guardian=sample(4,4,112,53),standing=sample(122,4,67,82),vow=sample(196,4,55,82);
const pair=sample(4,63,112,55),single=sample(122,91,67,59),dragon=sample(196,91,55,59);
const petal=sample(4,124,112,27),granite=sample(4,158,119,93),pine=sample(130,190,85,61);
const coffer=sample(130,158,121,26);
const year=sample(5,5,85,126),marble=sample(98,5,83,87),ochre=sample(98,99,83,33);
const door=sample(188,4,63,130),sash=sample(4,138,73,113),clay=sample(82,138,81,113);
const soil=sample(169,140,82,111);
const signs=[-1,1];
const around=(m,draw)=>{
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>draw(i));
};
function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function panel(m,x,z,w,y,t,shade,cell,patch) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],shade,cell,patch);
}

// The blue tower. Four separate pairs of shallow brackets carry the
// upturned roofs. The carving on the top stone projects above the hip.
function blue(m,Y) {
  const stone=0x676e79,light=0x949593;
  const skirt=(a,w,b,v,color,ink,reverse=false)=>around(m,i=>{
    const picture=typeof ink==='function'?ink(i):ink||granite;
    m.face([-w,Y+a,w],[w,Y+a,w],[v,Y+b,v],[-v,Y+b,v],color,south,
      reverse?[...picture].reverse():picture);
  });
  const lotus=(a,w,b,v)=>{
    skirt(a,w,b,v,0xc0c1bf,petal,v>w);
    if(!m.near)return;
    around(m,()=>{
      for(let j=0;j<4;j++){
        // Four separate reliefs meet on each face. The outer edge of
        // each leaf follows the slope instead of forming a row of studs.
        const leaf=(u,t,d=0)=>{
          const l=v>w?1-t:t,r=w+(v-w)*l;
          const p=[((j-1.5)/2+u)*r,Y+a+(b-a)*l,r+d];
          return [p,uv(4+28*(j+.5+u*2),124+t*27)];
        };
        const ring=[[-.14,.015],[.14,.015],[.22,.33],[.18,.65],
          [0,1],[-.18,.65],[-.22,.33]].map(([u,t])=>leaf(u,t,.007));
        const [center,tc]=leaf(0,.46,.034);
        for(let i=0;i<7;i++){
          const [p,tp]=ring[i],[q,tq]=ring[(i+1)%7];
          m.tri(p,q,center,i<3?0xafb3bd:0xc1c4c6,south,[tp,tq,tc]);
        }
      }
    });
  };
  skirt(0,.33,.08,.34,0x969493);
  skirt(.08,.34,.08,.30,light);
  lotus(.08,.30,.16,.25);
  skirt(.16,.25,.18,.24,stone);
  skirt(.18,.24,.32,.24,0xc6cbc9,guardian);
  lotus(.32,.24,.38,.29);
  skirt(.38,.29,.4,.29,light);
  lotus(.40,.29,.46,.20);
  for(const [k,[a,b,c,w,r,u]] of [
    [.46,.64,.80,.17,.30,.14],
    [.80,.94,1.06,.14,.26,.12],
    [1.06,1.16,1.28,.12,.22,.10],
    [1.28,1.36,1.46,.10,.18,.04]
  ].entries()){
    if(!k)skirt(a,.20,a,w,light);
    skirt(a,w,b,w,0xe0dcda,i=>k===0?i?standing:vow:k===1?pair:single);
    if(m.near){
      around(m,()=>{
        // Rounded corner shafts with a short relief band, one per corner.
        m.ring(w-.013,w-.013,.033,.033,Y+a,.029,.029,Y+b,0x585f6e,6,null,PI/6);
        if(k<2)m.ring(w-.013,w-.013,.039,.039,Y+a+.02,.039,.039,Y+a+.04,0x707178,6,null,PI/6);
      });
      skirt(b,w,b+.02,w+.032,light);
      skirt(b+.02,w+.032,b+.04,w+.066,0x62616a);
    }
    const cuts=m.near?[-1,-.84,-.58,0,.58,.84,1]:[-1,0,1];
    around(m,()=>{
      const sec=t=>{
        const lift=(k<2?.061:.041)*t**4;
        const top=k===3?.10:u;
        const point=(w,h)=>[w*t,Y+h,w];
        return [
          point(w+(m.near?.066:0),b+(m.near?.04:0)),
          point(r,b+.04+lift),point(r+.012,b+.06+lift),point(r+.012,b+.08+lift),
          point((top+r)*.5,b+.04+(c-b)*.44+.33*lift),
          point(top,c)
        ];
      };
      for(let j=1;j<cuts.length;j++){
        const A=sec(cuts[j-1]),B=sec(cuts[j]);
        m.face(A[0],B[0],B[1],A[1],0x3d4452);
        if(m.near){
          m.face(A[1],B[1],B[2],A[2],0x434c5c);
          m.face(A[2],B[2],B[3],A[3],0x757a87);
          m.face(A[3],B[3],B[4],A[4],0x788795,south,granite);
          m.face(A[4],B[4],B[5],A[5],0x677784,south,granite);
        }else{
          m.face(A[1],B[1],B[3],A[3],0x858783,south,granite);
          m.face(A[3],B[3],B[5],A[5],0x7d8796,south,granite);
        }
      }
      if(m.near){
        const [,,,p,bend,q]=sec(1);
        // Share cross sections where the slope turns. Both ends are
        // closed since the corner stones are visible from underneath.
        const rib=([x,y,z])=>[[x-.023,y-.018,z+.023],[x,y+.022,z],[x+.023,y-.018,z-.023]];
        const path=[q,bend,p].map(rib);
        for(let j=0;j<2;j++){
          const [l,t,r]=path[j],[a,u,b]=path[j+1];
          m.face(l,a,u,t,0x767c83);m.face(t,u,b,r,0x515962);
          m.face(r,b,a,l,0x444c53);
        }
        m.tri(...path[0],0x686e75);m.tri(...path[2],0x727783);
        if(k===3){
          // The dragon's eyes face outwards on the final runoff stone.
          const h=Y+1.42;
          const head=s=>[[s*.064,h,.196],[s*.058,h+.08,.175],
                         [s*.029,h+.054,.072],[s*.041,h,.088]];
          const [a,d,f,g]=head(-1),[b,c,e,i]=head(1);
          m.face(a,b,c,d,0xc5c4bc,south,dragon);
          m.face(d,c,e,f,0x6f7884,south,granite);
          m.face(a,d,f,g,0x565e6a);m.face(c,b,i,e,0x656b76);
          m.face(g,i,b,a,0x404854);
        }
      }
    });
  }
  around(m,()=>m.tri([-.1,Y+1.46,.1],[.1,Y+1.46,.1],[0,Y+1.48,0],0x6c7179));
  m.ring(0,0,.07,.07,Y+1.44,.046,.046,Y+1.50,0x727883,6,stone);
}

// A broken slab has a separate outline at each end. A single randomly
// scaled stack would lose the sheared corners of the western pagoda.
function white(m,Y) {
  const levels=[
    [0,.33,0,0,0],[.06,.34,.01,0,1],[.14,.30,.01,.01,2],
    [.16,.22,0,0,0],[.29,.23,0,0,2],[.35,.32,.01,0,0],
    [.42,.30,.01,0,1],[.46,.205,0,.01,2],[.63,.193,0,.01,0],
    [.69,.26,.005,0,1],[.74,.18,.021,.009,2],[.88,.17,.021,.01,1],
    [.92,.224,.01,0,2],[.98,.122,.03,.006,1],[1.08,.127,.052,0,2],
    [1.11,.16,.042,0,0],[1.15,.121,.03,.004,2],[1.19,.065,.05,-.01,0]
  ];
  const corners=[[-.83,1],[.72,1],[1,.64],[1,-.71],[.68,-1],[-.9,-1],[-1,-.69],[-1,.63]];
  const shade=[0xdadadb,0xc4c3bb,0xeae6dc,0xefeadd,0xbab6b3,0xdbd3c6];
  const outline=([y,w,x,z,k],i)=>corners.map(([u,v],j)=>{
    const bite=k===j%3?.85:1;
    const slip=i<=2||i===7||i===8?0:j===0||j===7?-.023:j===4?.017:0;
    return [x+w*u*(Math.abs(u)===1?1:bite),Y+y+slip,z+w*v*(Math.abs(v)===1?1:bite)];
  });
  if(!m.near){
    const ids=[0,2,3,4,5,7,8,9,10,11,12,13,16,17];
    around(m,i=>{
      for(let j=1;j<ids.length;j++){
        const A=levels[ids[j-1]],B=levels[ids[j]],d=i===0?1:i===2?-1:0;
        const v=(r,s)=>[r[1]*s+d*r[2],Y+r[0],r[1]+(i===1?-r[2]:i===3?r[2]:0)];
        m.face(v(A,-1),v(A,1),v(B,1),v(B,-1),shade[(ids[j]+i)%6],west,ids[j]===8&&i===0?year:marble);
      }
    });
    return;
  }
  let last=outline(levels[0],0);
  for(let i=1;i<levels.length;i++){
    const row=outline(levels[i],i);
    for(let j=0;j<8;j++){
      const n=(j+1)%8;
      const worn=marble.map((_,n)=>marble[(n+j+i)%4]);
      const patch=i===8&&!j?year:(i===4||i===11)&&j%2===0?ochre:worn;
      const color=i===8&&!j?0xffffff:shade[(5*i+j)%6];
      m.face(last[j],last[n],row[n],row[j],color,west,patch);
    }
    last=row;
  }
  for(let i=0;i<8;i++)m.tri(last[i],last[(i+1)%8],[.05,Y+1.22,0],0xcfbeaa);
  // Flaking, stepped breaks in the fascia and the missing upper cornice.
  for(const [x,z,y,w,d,c] of [[-.152,.254,.676,.16,.067,0x93897a],
      [.07,.198,.72,.21,.089,0xb7ae9d],[-.17,-.005,.916,.073,.19,0xa49a91],
      [.055,.134,1.1,.15,.064,0xc9b697],[-.034,.316,.366,.193,.046,0xe4dbca]]) {
    m.face([x-w*.47,Y+y-.06,z],[x+w*.49,Y+y-.03,z],[x+.4*w,Y+y+.02,z+d*.5],[x-w*.37,Y+y,z+d*.5],c,west,marble);
    m.face([x-w*.37,Y+y,z+d*.5],[x+.4*w,Y+y+.02,z+d*.5],[x+.36*w,Y+y+.02,z-d],[x-w*.45,Y+y+.03,z-d],0xe9ddd1,west,marble);
  }
}

function boulder(m,x,z,rx,rz,b,t,c,seed,level=false) {
  const rnd=random(seed),n=m.near?8:5,rot=rnd()*PI;
  const low=[],mid=[],cap=[];
  for(let j=0;j<n;j++){
    const a=rot+2*PI*j/n,h=.88+rnd()*.16;
    const p=(y,r)=>[x+rx*r*h*cos(a),y,z+rz*r*h*sin(a)];
    low.push(p(b,.84));mid.push(p(b+(t-b)*(.24+rnd()*.34),1));
    cap.push(p(t-(level?0:rnd()*(t-b)*.18),level?.85:.63+rnd()*.23));
  }
  for(let i=0;i<n;i++){
    const k=(i+1)%n,u=m.near?mid:low;
    const col=tint(c,.78+.37*rnd());
    if(m.near)m.face(low[k],low[i],mid[i],mid[k],tint(col,.88),south,granite);
    m.face(u[k],u[i],cap[i],cap[k],col,south,granite);
    m.tri(cap[i],[x,t,z],cap[k],tint(col,1.08),south,granite);
  }
}

function outcrop(m,east,x,z) {
  m.frame(x,z,0,()=>{
    // A high flat seat surrounded by a loose apron of smaller stones.
    const top=east?1.08:.98;
    boulder(m,0,0,.88,.84,-.08,top,0xd2cebd,133,true);
    const ring=[];
    for(let i=0;i<8;i++)ring.push([.82*cos(i*PI/4),.806*sin(i*PI/4)]);
    m.block(ring,top+(east?1.5:1.22));
    for(const [i,[u,v,r,t]]of [
      [-.65,.15,.37,.62],[.29,.66,.33,.52],[.73,.15,.34,.78],
      [-.24,.71,.29,.42],[-.48,-.59,.37,.55],[.4,-.63,.25,.32]
    ].entries()){
      boulder(m,u,v,r,r*.93,-.05,t,i%2?0xa9a89e:0xc4bcaa,805+i);
      m.rect(u,v,r*1.77,r*1.69,Math.max(t,.53));
    }
    if(m.near){
      const rnd=random(east?54:87);
      for(let i=0;i<17;i++){
        const a=i*2*PI/17,r=1+rnd()*.21,s=.12+rnd()*.16;
        boulder(m,r*cos(a),r*sin(a),s,s*.9,-.04,.07+rnd()*.127,
          i%2?0xb2a289:0xb5b3a8,590+i);
      }
    }
    if(east)blue(m,top);else white(m,top);
  });
}

// Uncoursed granite at the front of the raised hall. Vary the beds as
// well as the joints so that each row bears against its neighbour.
function retaining(m,width,z,seed) {
  if(!m.near){
    panel(m,0,z+.025,width,0,.8,0xb2a78e,south,granite);
    return;
  }
  const rnd=random(seed);
  for(let j=0;j<3;j++){
    const n=Math.max(3,Math.round(width/(.43+.18*rnd())));
    const y=j*.26,h=y+.26;
    let a=-width/2;
    for(let i=0;i<n;i++){
      const b=i===n-1?width/2:-width/2+width/n*(i+1+(rnd()-.5)*.30);
      const k=.057+rnd()*.074,w=.02+rnd()*.04,l=.01+rnd()*.05;
      const d=z+.027+.059*rnd();
      const p=[a+.011,y+.011,z],q=[b-.015,y+.011,z],r=[b-.009,h-.005,z],s=[a+.014,h-.005,z];
      const u=[a+k,y+w,d],v=[b-l,y+.025+rnd()*.018,d],f=[b-k,h-l,d],g=[a+w,h-.025,d];
      const c=tint([0xd0bea7,0xb6af97,0xa09d96,0xc5b6a0][(i+3*j)%4],.89+rnd()*.26);
      const east=[b-.014,y+.079+rnd()*.104,d+.03];
      const west=[a+.024,y+.081+rnd()*.11,d+.028];
      const middle=[a+(b-a)*(.4+rnd()*.23),y+.094+rnd()*.073,d+.065];
      const frame=[u,v,east,f,g,west];
      const points=[[19,231],[111,243],[121,201],[89,178],[24,172],[9,193]];
      for(let k=0;k<6;k++){
        const n=(k+1)%6;
        m.tri(frame[k],frame[n],middle,tint(c,.95+rnd()*.17),south,[uv(...points[k]),uv(...points[n]),uv(58,206)]);
      }
      m.face(p,q,v,u,tint(c,.54));m.tri(q,east,v,tint(c,.69));
      m.tri(q,r,east,tint(c,.64));m.tri(r,f,east,tint(c,.91));
      m.face(r,s,g,f,tint(c,.86));m.tri(s,west,g,tint(c,.88));
      m.tri(s,p,west,tint(c,.58));m.tri(p,u,west,tint(c,.68));
      a=b;
    }
  }
}

function terrace(m,east) {
  const side=east?1:-1;
  const w=9.6,d=6.88,z=1.42-d/2,col=0xa4977d;
  m.box(0,z,w,d,-.12,.8,0x635b52,0,1,1,col);
  m.tread(0,z,w,d,.8);
  m.frame(0,z,0,()=>around(m,i=>retaining(m,i%2?d:w,i%2?w/2:d/2,538+i)));
  const x=3.9*side;
  for(let i=1;i<=4;i++){
    const rise=.16*i,u=1.42+.39*(4.5-i),width=1.54;
    m.box(x,u,width,.39,-.06,rise,0x777164,0,1,1,i%2?0xb1a898:0xaea291);
    m.tread(x,u,width,.39,rise);
    if(m.near){
      m.face([x-.76,rise+.012,u+.178],[x+.76,rise+.012,u+.178],
        [x+.76,rise+.012,u-.171],[x-.76,rise+.012,u-.171],0xe0d7c6,south,granite);
      panel(m,x,u+.21,1.54,rise-.108,rise-.032,0xd8ccba,south,granite);
    }
  }
  // Cut stones that retain the step ends are distinct from the open treads.
  for(const s of signs){
    const X=x+s*.9;
    for(let i=0;i<4;i++){
      const a=1.42+.39*(i+.5),h=1.36-.158*i;
      m.box(X,a,.265,.39,-.04,h,0x90836d);
      m.rect(X,a,.28,.39,h);
      if(m.near){
        m.box(X,a,.316,.36,h-.126,h+.02,0xa79980);
        const p=a+.216;
        panel(m,X,p,.264,h-.138,h-.017,0xc7beac,south,granite);
        if(i===3){
          for(let j=0;j<3;j++)panel(m,X,p,.255,.011+.241*j,.239+.241*j,
            j%2?0xb6a895:0xc4b8a8,south,granite);
        }
        for(const dir of signs)m.frame(X,a,dir*PI/2,()=>{
          panel(m,0,.156,.34,h-.376,h-.145,0xb4aa95,south,granite);
          panel(m,0,.163,.36,h-.624,h-.398,0xd6cdb8,south,granite);
        });
      }
    }
  }
  if(!east)return;
  // The white rectangles in the winter photograph are unreadable.
  for(const [u,v,b,h]of [[.48,1.75,1.41,1.07],[1.68,1.94,.72,.61],[-.69,1.68,.24,1.01]]){
    m.box(u,v,b,.128,.11,h,0xc1bcad,0,1,1,0xe3dfd3);
    panel(m,u,v+.086,b-.048,.157,h-.031,0xe3e1d8,west,soil);
    m.box(u,v,b+.12,.32,.004,.158,0x999486);
    m.rect(u,v,b+.077,.23,h);
    if(m.near&&b>.5){
      for(let j=0;j<6;j++)panel(m,u,v+.102,b*(j===0?.37:.74),h*(.8-.082*j),h*(.8-.082*j)+.022,0xbac0be,west,soil);
    }
  }
}

// The end grain closes the actual section of each sloping beam.
function endBeam(m,p,q,d,c,n,end,row=0){
  m.beam(p,q,d,c,n);
  const a=q[0]-p[0],b=q[1]-p[1],z=q[2]-p[2];
  const u=hypot(a,z),w=hypot(u,b),r=d*.5/cos(PI/n);
  const point=i=>{
    const t=(i+.5)*2*PI/n,x=r*cos(t),y=r*sin(t);
    return [p[0]-x*z/u+y*a*b/(u*w),p[1]-y*u/w,p[2]+x*a/u+y*z*b/(u*w)];
  };
  const radius=row===208?14:11;
  const detail=i=>uv(235+radius*cos(i*2*PI/n),row+radius*sin(i*2*PI/n));
  for(let j=0;j<n;j++){
    if(row)m.tri(p,point(j),point(j+1),0xe8dacb,south,[uv(235,row),detail(j),detail(j+1)]);
    else m.tri(p,point(j),point(j+1),end);
  }
}

function eaves(m,east) {
  const sx=east?5.16:4.70,sz=east?3.91:3.74;
  const y=east?3.75:3.58,rise=east?1.72:1.48;
  const hipX=sx-1.85,hipZ=sz-2.05;
  const dark=0x454245,clayGrey=0x77797c;
  // Each side of the roof curves upward at its corners. Joins share
  // endpoints between the long pitch, lower hip and timber gable.
  function surface(side,t,q){
    const edge=(side?sz:sx)*t;
    const toe=side?sx:sz,top=side?hipX:hipZ;
    const a=[edge,y+.63*t**4,toe],b=[(side?hipZ:hipX)*t,y+rise*.395+.19*t**4,top];
    if(q<=1){
      const p=mix(a,b,q);
      p[1]-=.119*Math.sin(q*PI);return p;
    }
    const p=mix(b,[(hipX+.2)*t,y+rise+.24*t**4,0],q-1);
    p[1]-=.085*Math.sin((q-1)*PI);return p;
  }
  const lift=(p,h)=>[p[0],p[1]+h,p[2]];
  around(m,i=>{
    const side=i%2,n=m.near?(side?8:10):(side?4:6);
    const at=(t,q)=>surface(side,t,q);
    const layers=m.near?side?[0,.5,1]:[0,.5,1,1.5,2]:side?[0,1]:[0,1,2];
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1;
      for(let k=1;k<layers.length;k++){
        const p=at(a,layers[k-1]),q=at(b,layers[k-1]);
        const r=at(b,layers[k]),s=at(a,layers[k]);
        m.face(p,q,r,s,(j+k)%5===0?0xd1d0ce:0xe7e7e5,west,clay);
        if(m.near)m.face(lift(q,-.144),lift(p,-.144),lift(s,-.144),lift(r,-.144),0x5b4839);
      }
      const p=at(a,0),q=at(b,0);
      m.face(lift(p,-.136),lift(q,-.136),q,p,dark);
      m.face(lift(p,-.239),lift(q,-.239),lift(q,-.136),lift(p,-.136),0x795c46);
      if(m.near){
        if(east){
          const lip=a=>[a[0],a[1],a[2]+.02];
          m.face(lip(lift(p,-.241)),lip(lift(q,-.241)),lip(lift(q,-.142)),lip(lift(p,-.142)),0xd2c9b9,south,coffer);
        }
        m.beam(lift(p,-.152),lift(q,-.152),.06,0xc19c71);
        m.beam(lift(p,-.245),lift(q,-.245),.067,0x554136);
      }
    }
    if(!side){
      for(const s of signs){
        const a=at(s,0),b=at(s,1),c=at(s,2);
        const path=m.near?[a,at(s,.5),b,at(s,1.5),c]:[a,b,c];
        for(let j=1;j<path.length;j++){
          m.beam(lift(path[j-1],.044),lift(path[j],.044),.155,0x666563);
          if(m.near)m.beam(lift(path[j-1],.116),lift(path[j],.116),.09,0x8d8a81);
        }
        if(m.near){
          const end=[a[0]+s*.18,a[1]+.20,a[2]+.16];
          m.beam(lift(a,.05),end,.18,clayGrey);
          m.beam(lift(a,-.24),[b[0],b[1]-.34,b[2]],.277,0x674d36,6);
        }
      }
    }
    if(!m.near)return;
    // Rafters fan out from a narrower inner frame. Each has a cut face
    // and a thinner second timber under the courses of hand-laid tiles.
    const count=side?24:34;
    for(let j=0;j<count;j++){
      const t=(j+.5)*2/count-1,p=at(t,0),q=at(t*.98,1);
      const a=[p[0],p[1]-.355,p[2]+.04],b=[q[0],q[1]-.58,q[2]-.28];
      const shade=j%3===1?0x816755:0x785841;
      endBeam(m,a,b,.132,shade,6,j%3?0xa77f5f:0x7d614a,east&&j%2===0?208:0);
      const r=at(t,.54);
      m.beam(lift(p,-.271),lift(r,-.343),.094,0x987657);
      const rib=k=>lift(at(t,k),.02);
      const cap=[p[0],p[1]+.009,p[2]+.034];
      endBeam(m,cap,rib(.5),.096,0x7b7d7d,5,j%4===0?0x777775:0x545659,j%2===0?239:0);
      m.beam(rib(.5),rib(1),.064,clayGrey);
      if(!side)m.beam(rib(1),rib(2),.072,clayGrey);
    }
  });
  const n=m.near?14:6;
  for(let j=0;j<n;j++){
    const p=surface(0,j*2/n-1,2),q=surface(0,(j+1)*2/n-1,2);
    m.beam(lift(p,.058),lift(q,.058),.228,clayGrey);
    if(m.near)m.beam(lift(p,.187),lift(q,.187),.115,0x908f8b,6);
  }
  for(const dir of signs)m.frame(0,0,dir*PI/2,()=>{
    const a=surface(1,-1,1),b=surface(1,1,1),c=[0,y+rise+.24,hipX+.2];
    m.tri(a,b,c,0x725a45,south,pine);
    for(let i=0;i<4;i++){
      const p=surface(1,i*.5-1,1),q=surface(1,(i+1)*.5-1,1);
      m.face(lift(p,-.08),lift(q,-.08),[q[0],a[1],q[2]],[p[0],a[1],p[2]],0x715543);
    }
    m.beam(a,b,.174,0x624832);
    m.beam(a,c,.13,0x584437);m.beam(b,c,.13,0x584437);
    if(!m.near)return;
    m.beam([0,a[1]-.15,hipX+.05],c,.169,0xa68461);
    for(const s of signs){
      const A=s===1?a:b;
      m.beam([A[0],A[1]-.11,A[2]+.08],[0,c[1]-.10,c[2]+.06],.092,0xae8a62);
      m.beam([A[0],A[1]+.09,A[2]+.097],[0,c[1]+.068,c[2]+.083],.105,dark);
    }
    m.box(0,hipX+.19,.24,.23,c[1]-.123,c[1]+.33,clayGrey);
    m.beam([0,c[1]+.17,hipX-.13],[0,c[1]+.44,hipX+.30],.146,dark);
    // A narrow triangular vent with a small plain bargeboard.
    for(let i=0;i<6;i++){
      const d=.42-i*.052;
      panel(m,0,hipX+.125+.014*i,2*d,a[1]+.092*i,a[1]+.092*i+.047,0x3f3027,south,granite);
    }
  });
}

function column(m,x,z,H){
  // Lower timber is weathered. Only the sheltered end retains much red.
  const n=9,p=(i,t)=>{
    const r=.151-.035*t;
    return [x+r*cos(i*2*PI/n),1.23+(H-1.15)*t,z+r*sin(i*2*PI/n)];
  };
  const strip=(k,c)=>{
    const a=k?.6:0,b=k?1:.6;
    for(let j=0;j<n;j++){
      const A=p(j,a),B=p(j+1,a),C=p(j+1,b),D=p(j,b);
      for(const [q,color] of [[A,c[0]],[B,c[0]],[C,c[1]],[A,c[0]],[C,c[1]],[D,c[1]]])
        m.vertex(q,tint(color,.932+.069*sin(j*3.2)),0,[.5,.5]);
    }
  };
  strip(0,[0x795545,0xa38874]);
  strip(1,[0xa38874,0x983e36]);
}

function hermitage(m,east) {
  const w=east?6.18:5.62,d=east?4:3.78,H=east?3.43:3.26;
  const wood=east?0x80564a:0x77553a,brown=0x593e2e,reed=0x997657;
  const center=-.35-d/2;
  m.frame(0,center,0,()=>{
    m.rect(0,0,w+.31,d+.31,H+1.34);
    m.box(0,0,w+.37,d+.37,.784,1.227,0x96775b);
    m.box(0,0,w+.37,d+.37,1.205,1.344,brown);
    m.box(0,0,w-.12,d-.12,1.315,H,0x796e60);
    around(m,i=>{
      const side=i%2,r=(side?d:w)/2,z=(side?w:d)/2;
      for(const s of signs){
        const x=s*r*.5;
        panel(m,x,z-.038,r,1.34,H,east?0xd9e8f1:0xe6ddd0,south,pine);
        if(!east&&(side||s>0||i===2))panel(m,x,z-.017,r,1.48,H-.25,0xcfcab9,west,soil);
        if(i===0||side&&s===1){
          const entrance=!i&&s<0;
          const w=entrance?1.24:side?.71:east?.64:.85;
          const y=entrance?1.4:east?1.51:1.66,t=entrance?2.99:2.51;
          const u=x+(!side&&east&&s<0?.22:0);
          m.box(u,z+.008,w+.21,.12,y-.11,t+.108,brown);
          if(entrance){
            for(const n of signs)panel(m,u+n*w*.25,z+.087,w*.5,y,t,0xe4e2db,west,door);
            if(m.near)for(const n of signs){
              m.beam([u+n*.066,1.83,z+.127],[u+n*.066,1.965,z+.132],.041,0xae966f);
              for(const l of [1.58,2.78])panel(m,u+n*(w*.5-.044),z+.129,.131,l,l+.05,0x878378,south,granite);
            }
          } else panel(m,u,z+.088,w,y,t,0xd0ccbe,west,sash);
          if(m.near){
            for(const n of signs)m.box(u+n*(w*.5+.04),z+.094,.081,.114,y-.067,t+.062,wood);
            m.box(u,z+.088,w+.29,.215,y-.113,y,0x654431);
            m.box(u,z+.088,w+.234,.144,t,t+.093,reed);
          }
        }
      }
      if(m.near){
        panel(m,0,z+.20,r*2+.26,.845,1.188,0xba9477,south,granite);
        panel(m,0,z+.20,r*2+.30,1.227,1.317,0x866342,south,granite);
        m.box(0,z+.062,r*2+.18,.127,H-.237,H-.152,wood);
        for(const x of [-r,-r*.5,0,r*.5,r]){
          m.box(x,z+.141,.134,.166,.809,1.225,0x7b614b);
          m.box(x,z+.158,.183,.178,.811,.879,0x766a5a);
        }
        for(let k=0;k<14;k++){
          const u=r*(2*k/14-1)+r/14;
          m.box(u,z+.103,.064,.29,H-.07,H+.133,k%2?0x785642:0x573727);
        }
      }
      for(const x of [-r,0]){
        if(m.near&&east)column(m,x,z,H);
        else m.ring(x,z,.152,.152,1.228,.115,.115,H+.08,wood,m.near?9:5);
        if(m.near){
          m.ring(x,z,.165,.165,1.277,.15,.15,1.403,0x7b725f,9);
          m.box(x,z,.391,.34,H-.132,H+.043,0x513a2b);
          m.box(x,z,.29,.56,H-.061,H+.117,0x8b694d);
          m.box(x,z,.53,.66,H+.092,H+.199,0x6d523d);
        }
      }
      m.box(0,z,r*2+.68,.227,H-.11,H+.039,brown);
      m.box(0,z,r*2+.51,.20,H+.061,H+.213,0x8f7252);
    });
    eaves(m,east);
  });
}

function crown(m,rnd,x,y,z,r,h,c,n) {
  const ring=[];
  const a=rnd()*PI;
  for(let j=0;j<n;j++){
    const t=a+2*PI*j/n,v=r*(.79+rnd()*.36);
    ring.push([x+cos(t)*v,y+h*(rnd()-.4)*.29,z+sin(t)*v]);
  }
  const top=[x+r*.27,y+h,z-.13*r],bottom=[x-r*.13,y-h*.22,z];
  for(let j=0;j<n;j++){
    const p=ring[j],q=ring[(j+1)%n];
    m.tri(q,p,top,tint(c,.87+rnd()*.26));
    m.tri(p,q,bottom,tint(c,.66+rnd()*.13));
  }
}

// The snow photograph shows a mix of conifers and bare deciduous limbs.
// Only the broadleaf crowns enter the seasonal draw range.
function tree(m,x,z,y,h,seed,deciduous=false,steep=false) {
  const rnd=random(seed),bark=deciduous?0x796355:0x534636;
  const r=h*.021;
  m.ring(x,z,r,r,y-.45,r*.42,r*.42,y+h*.90,bark,m.near?7:4,null);
  m.rect(x,z,2*r,2*r,y+h*.94);
  const branch=(j,n,a,u,tilt)=>{
    const b=y+h*a,v=(j+seed*.027)*2.4,w=h*u;
    const tip=[x+w*cos(v),b+h*tilt,z+w*sin(v)];
    m.beam([x,b,z],tip,n,bark);
    return tip;
  };
  if(deciduous){
    for(let j=0;j<5;j++){
      const p=branch(j,.113,.41+j*.101,.197,.221-j*.021);
      if(m.near){
        for(let k=0;k<3;k++){
          const a=j*2.07+k*1.84,q=[p[0]+cos(a)*.69,p[1]+.67,p[2]+sin(a)*.69];
          m.beam(p,q,.064,bark);
          m.beam(q,[q[0]+.23,q[1]+.47,q[2]-.29],.049,bark);
          m.foliage(()=>crown(m,rnd,...q,.84,.67,k===0?0x566b37:0x718044,6));
        }
      }else m.foliage(()=>crown(m,rnd,...p,1.45,1.18,0x677b43,4));
    }
  }else{
    if(m.near)for(let j=0;j<11;j++){
      const p=branch(j,.093,steep?.574+j*.027:.344+j*.047,.19-j*.008,.04);
      crown(m,rnd,...p,.89-.021*j,.71-j*.021,j%2?0x3c5842:0x354b38,6);
    }
    for(let j=0;j<3;j++)crown(m,rnd,x,y+h*(steep?.63+.075*j:.45+.165*j),z,
       h*(.23-.038*j),h*(j===2?.22:.30),j===0?0x364939:0x405941,m.near?11:5);
  }
}

// Tall pines on the upper bank become a dark second silhouette behind
// the clay roof. Use the local terrain heights for their separate roots.
function bank(m,east) {
  const rnd=random(east?197:205);
  for(const [i,[x,z,a,b]]of [
    [-14,-9,.89,.60],[-9,-12,2.23,1.69],[-5,-14,2.95,2.43],
    [-1.2,-12,1.78,1.66],[2,-15,2.95,2.74],[5.2,-13,1.93,2],
    [8.4,-15.6,2.62,2.89],[11.7,-11,1.03,1.21],[15.3,-8,.09,.19]
  ].entries()){
    const root=east?b:a,top=i===4?14.6:10.53+3.36*rnd(),h=top-root;
    const w=.016*h;
    m.ring(x,z,w,w,root-.58,.08,.08,top-1.37,0x5f4b3b,m.near?6:4,null);
    m.rect(x,z,w*2,w*2,top-1);
    const n=m.near?5:3;
    for(let k=0;k<n;k++){
      const ratio=k/(n-1),a=ratio*4*PI+i,b=.48+.3*ratio;
      const base=root+h*b,f=.25*(1-ratio);
      const u=x+f*cos(a),v=z+f*sin(a);
      crown(m,rnd,u,base,v,h*(.284-.132*ratio),h*.22,
        [0x334b39,0x384e3f,0x425943][k%3],m.near?10:5);
      if(m.near&&k<=2){
        const tip=[x+h*(.215-.02*k)*cos(a+.93*k),base+.245,z+h*(.215-.02*k)*sin(a+.93*k)];
        m.beam([x,base-.21,z],tip,.134,0x4e4235);
        crown(m,rnd,...tip,h*.115,h*.12,0x304739,7);
      }
    }
  }
}

function garden(m,east) {
  const rnd=random(east?402:404);
  // Low grass along the plinth and on either side of the foot of the path.
  // It uses a neutral sample so the seasonal vertex colour stays visible.
  m.turf(()=>{
    const strips=[
      [-9,-7,-4,-6.7,-4,-5.6,-9,-4.8],
      [-9,-4.8,-5.5,-5.51,-5.76,-1.91,-9,-.58],
      [4,-6.6,10,-6.9,10,-2.6,5.12,-3.28],
      [5.12,-3.28,10,-2.6,9.13,-.38,5.39,1.69],
      [-9,8.7,-6.92,7.06,-1.76,9.74,-7.38,11.35],
      [-1.76,9.74,4.82,7.36,7.85,10.57,-3.55,11.71],
      [4.82,7.36,9.85,6.12,10.16,10.14,7.85,10.57]
    ];
    for(const [i,v] of strips.entries()){
      const p=j=>[v[j],.026,v[j+1]];
      m.face(p(0),p(2),p(4),p(6),[0x889257,0x75804d,0x6c804c][i%3],west,soil);
    }
    const x=east?-1:1;
    m.face([x*4.83,.03,.31],[x*6.74,.03,1.45],[x*5.67,.03,4.49],[x*3.12,.03,2.97],0x839055,west,soil);
    m.face([x*1.16,.025,2.11],[x*3.19,.025,2.84],[x*3.14,.025,4.68],[x*.75,.025,4.01],0x86854b,west,soil);
  });
  // Low vegetation between two worn approaches to the outcrop.
  const apron=[[-5.34,1.21],[-.37,1.37],[4.78,1.24],[5.27,3.66],
    [4.83,5.21],[.27,6.38],[-4.62,5.91],[-5.13,3.67]];
  m.turf(()=>{
    for(let i=0;i<apron.length;i++){
      const p=([u,v])=>[u,.04,v];
      m.tri(p(apron[i]),p(apron[(i+1)%apron.length]),[0,.04,3.74],
        i%2?0xb4aa84:0xb1a57f,west,soil);
    }
  });
  // Broken edges of hard-packed earth open into the woods on both sides.
  for(const d of signs){
    const seq=[[0,6.08,1.11],[3.9,5.92,1.45],[7.94,4.38,1.46],[10.71,2.32,1.15]];
    const inner=d===(east?-1:1);
    if(inner)seq.push([east?14.24:12.766,.02,1.12]);
    else seq.push([11.75,1.43,.59],[12.23,.472,.17]);
    for(let i=1;i<seq.length;i++){
      const [x,z,b]=seq[i-1],[u,v,c]=seq[i],Y=i<3?.066:.037;
      const first=i===3?.066:Y,opt=!inner&&i>=3?0x969266:0xb9ab8d;
      m.face([x*d,first,z-b],[u*d,Y,v-c],[u*d,Y,v+c],[x*d,first,z+b],opt,west,soil);
    }
  }
  if(m.near){
    for(let i=0;i<21;i++){
      const a=(rnd()-.5)*9,v=4.59+2.37*rnd(),w=.12+rnd()*.48,t=.047+rnd()*.093;
      m.tri([a,.085,v],[a+w,.085,v-.08],[a+w*.43,.085,v+t],i%3?0xa99a7d:0xc8bc9d);
    }
    for(let i=0;i<14;i++){
      const d=i%2?1:-1,x=d*(5.09+3.26*rnd()),z=-5.06+5.5*rnd();
      const r=.12+.52*rnd();
      boulder(m,x,z,r,r*.86,-.085,.08+r*.18,i%3?0xbdb395:0x969076,i*11+4);
    }
  }
  bank(m,east);
  // Different tree lines frame the open south faces.
  const grove=east?[
    [-8.1,-2.9,7.31],[-6.65,-6.51,7.67],[-3.12,-7.22,8.4],
    [1.6,-7.37,7.35],[5.84,-6.68,8.03],[8.11,-6.43,6.65],[9.01,-2.25,6.67,true]
  ]:[
    [-8.91,-2.35,6.68,true],[-7.1,-5.36,7.8],[-2.95,-7.18,7.07],
    [-.44,-7.33,8.4],[3.61,-6.63,7.37],[6.65,-4.68,7.67],[9.72,-3.88,5.46,true]
  ];
  for(const [i,[x,z,h,bare]]of grove.entries())tree(m,x,z,0,h,301+i,bare,z<-4);
}

// The trail is an inferred route between the two reported sites. Its cross
// section follows the two adjacent rows of the game's 10 m terrain grid.
// The values below are in metres relative to the western site, after pads.
function ridge(m) {
  const upper=[0,-.5,-2.5,-4.2,-6,-7.7,-8.1,-6.3,-4.6,-2.8,-1.1,.4,1.5,.6,-.6,-2.2,-3.7,-5.7,-7];
  const lower=[0,-.7,-3,-4.7,-6.4,-8.1,-8.3,-6.8,-5,-3.3,-1.5,0,1.3,.2,-1.1,-2.6,-4.2,-6.1,-7];
  const profile=[.02,-1.48,-2.76,-3.21,-2.39,-1.95,-2.3,-2.28,-1.22,-.82,-1.51,-2.9,-3.4,-2.91,-1.84,-1.5,-2.2,-1.62,.02];
  const start=12.76626;
  const ground=(x,z)=>{
    const i=Math.min(17,Math.floor((x-start)/10+.00001));
    const u=(x-start)*.1-i,v=(z+7.437)*.1;
    const a=upper[i],b=upper[i+1],c=lower[i],d=lower[i+1];
    return a+(b-a)*u+(c-a)*v+(a+d-b-c)*Math.max(0,u+v-1);
  };
  const rnd=random(133);
  let last;
  for(let j=0;j<=(m.near?72:36);j++){
    const u=j/(m.near?4:2),i=Math.min(17,Math.floor(u));
    const x=start+u*10,z=profile[i]+(profile[i+1]-profile[i])*(u-i);
    const r=.78+.14*sin(u*PI*.66);
    const slice=[-r-.72,-r,r,r+.72].map(d=>[x,ground(x,z+d)+.039,z+d]);
    if(last){
      m.face(last[1],slice[1],slice[2],last[2],j%4===1?0xbaac8f:0xb5a78b,west,soil);
      m.turf(()=>{
        for(const k of [0,2])m.face(last[k],slice[k],slice[k+1],last[k+1],
          j%3===k?0x848449:0x7e854b,west,soil);
      });
      if(m.near&&j%3===1){
        const v=z+(j%2?1:-1)*(r+.36),g=ground(x,v);
        boulder(m,x,v,.16+rnd()*.19,.22,g-.17,g+.068+rnd()*.052,0xa79d89,j+2);
      }
    }
    last=slice;
  }
  for(const [i,x]of [21.64,37.19,54,72.32,93.9,115,133.47,148.7,164.25,182.42].entries()){
    const z=-6.54+.31*sin(i*2.71);
    const y=ground(x,z);
    tree(m,x,z,y,6.49+(i%3)*.16,457+i,i%4===0,true);
    boulder(m,x+1.1,z+.26,.87,.59,y-.59,y+.74,0x898878,506+i);
    m.rect(x+1.1,z+.26,1.58,1.12,y+.96);
  }
}

export function kumsonWhite(m) {
  terrace(m,false);
  hermitage(m,false);
  outcrop(m,false,1.52,3.8);
  garden(m,false);
  ridge(m);
}

export function pobwangBlue(m) {
  terrace(m,true);
  hermitage(m,true);
  outcrop(m,true,-1.36,3.96);
  garden(m,true);
}
