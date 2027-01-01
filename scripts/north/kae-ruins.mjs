// Surviving stonework in Kaesong. The Kaesong nomination, map 6 and
// figures 3 to 10, gives survey dimensions, surviving footings and breaks
// in the walls. The missing timber halls are intentionally left open.
import { PI, TAU, sin, cos, DEG, TEX, tint } from './model-kit.mjs';

const grey=0xbeb59d,limestone=0xd5cab4,moss=0x73884b,clay=0x997e61;
const sides=[-1,1],quarter=PI/2;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const variation=(x,z)=>.5+.5*sin(x*41.543+z*27.197);

const grain=(x,z)=>{
  const value=sin(x*12.9898+z*78.233)*43758.5453;
  return value-Math.floor(value);
};

// Individual plinths have a darker, buried foot and a worn crown.
// The standing area is inset from the chipped and rounded corners.
function block(m,x,z,w,d,y,top,c,cut=.082,foot=false) {
  if(!m.near){
    m.box(x,z,w,d,y,top,c);
    return;
  }
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  const l=i=>cut*(.74+.72*variation(x+i,z));
  const pts=[[a+l(0),q],[b-l(1),q],[b,q-l(2)],[b,p+l(3)],
    [b-l(4),p],[a+l(5),p],[a,p+l(6)],[a,q-l(7)]];
  const point=(i,h,k=1)=>[x+(pts[i][0]-x)*k,h,z+(pts[i][1]-z)*k];
  const worn=foot&&w>.978&&d>.738;
  const rim=i=>point(i,top,worn?.855+.079*variation(i,x):1);
  const edge=i=>point(i,worn?top-.041-.031*variation(z,i):top);
  const core=[x,top,z];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    if(worn){
      m.face(edge(i),edge(j),rim(j),rim(i),tint(c,.904+.141*variation(z,i)));
      shadeFace(m,[rim(i),tint(c,.854+.184*variation(x,i))],[rim(j),tint(c,.854+.184*variation(x,j))],[core,tint(c,1.05)]);
    }else m.tri(rim(i),rim(j),core,c);
    m.face(point(i,y),point(j,y),edge(j),edge(i),tint(c,worn?.727+.091*variation(i,x):i%2?1.035:.93));
    if(y>2&&!foot)m.tri(point(j,y),point(i,y),[x,y,z],tint(c,.79));
  }
  if(foot){
    const trim=1.38*cut+(worn?.071:0);
    m.tread(x,z,w-trim,d-trim,top);
  }
}

function blend(a,b,t) {
  t=Math.min(1,Math.max(0,t));
  const channel=i=>Math.round(((a>>i)&255)*(1-t)+((b>>i)&255)*t);
  return channel(16)<<16|channel(8)<<8|channel(0);
}

function shadeFace(m,...points) {
  for(const [p,c]of points)m.vertex(p,c,0,[.5,.5]);
}

// A continuous field of vertex colours leaves no patches above the
// grass. Border vertices remain on the apron and stair edges.
function meadow(m,x,z,w,d,h,scale,shade,slope=0) {
  const nx=Math.ceil(w/scale),nz=Math.ceil(d/scale);
  const vertex=(i,j)=>{
    const a=grain(i+x,j+z),b=grain(j+1.77,i+.43);
    const u=w*((i+(i&&i<nx?.47*(a-.5):0))/nx-.5);
    const v=d*((j+(j&&j<nz?.47*(b-.5):0))/nz-.5);
    return [[x+u,h+slope*v,z+v],shade(x+u,z+v,a,b)];
  };
  let row=list(nx+1,i=>vertex(i,0));
  for(let j=0;j<nz;j++){
    const next=list(nx+1,i=>vertex(i,j+1));
    for(let i=0;i<nx;i++){
      const a=row[i],b=row[i+1],c=next[i+1],e=next[i];
      if(variation(i,j)<.5){shadeFace(m,a,e,c);shadeFace(m,a,c,b);}
      else {shadeFace(m,a,e,b);shadeFace(m,b,e,c);}
    }
    row=next;
  }
}

function lawn(m,x,z,w,d,h,c,depth=2,field) {
  if(!m.near||!field)m.box(x,z,w,d,h-depth,h,0xa99c87,m.near?TEX.stone:0,2.42,.53,c);
  else{
    for(const s of sides){
      const f=z+s*d*.5,g=x+s*w*.5;
      const edge=(a,b,u,v,n)=>m.wall([a,h-depth,b],[u,h-depth,v],[a,h,b],[u,h,v],0xa99c87,TEX.stone,n/2.42,depth/.53);
      edge(x-w*.5,f,x+w*.5,f,w);
      edge(g,z-d*.5,g,z+d*.5,d);
    }
    meadow(m,x,z,w,d,h,...field);
  }
  m.tread(x,z,w,d,h);
}

function tuft(m,x,z,y) {
  for(let i=0;i<5;i++){
    const a=i*2.39+x,v=variation(i+z,x);
    const u=x+v*.13*cos(a),w=z+v*.14*sin(a);
    const dx=.042*cos(a),dz=.042*sin(a);
    m.tri([u-dx,y,w-dz],[u+dx,y,w+dz],[u+2*dz,y+.084+.113*v,w-2*dx],
      tint(i%2?0x60732e:0x909a4b,.935+.173*v));
  }
}

// Four rock samples and four fields. All detail uses cells 7 and 13
// of traditions. The distant mesh uses vertex colours alone.
const palaceCell={
  ash:[TEX.tower,0,0],split:[TEX.tower,1,0],base:[TEX.tower,0,1],step:[TEX.tower,1,1],
  sod:[TEX.screen,0,0],dust:[TEX.screen,1,0],fill:[TEX.screen,0,1],wall:[TEX.screen,1,1]
};
function ruinVertex(m,p,c,key,u,v) {
  const [id,a,b]=palaceCell[key];
  const pixel=x=>(x/256-.009)/.982;
  m.vertex(p,c,id,[pixel(a*128+4+120*u),1-pixel(b*128+4+120*v)]);
}

function slabFace(m,a,b,c,d,tint,key='ash',reverse=false) {
  if(!m.near)return m.face(a,b,c,d,tint);
  const l=reverse?1:0,r=1-l;
  ruinVertex(m,a,tint,key,l,0);
  ruinVertex(m,b,tint,key,r,0);
  ruinVertex(m,d,tint,key,l,1);
  ruinVertex(m,b,tint,key,r,0);
  ruinVertex(m,c,tint,key,r,1);
  ruinVertex(m,d,tint,key,l,1);
}

// At each edge of a field the soil goes under the returning masonry.
// A single upper surface carries the seasonal tint and the tread.
function soilField(m,x,z,w,d,y,key,base,scale,shade,slope=0) {
  if(!m.near){
    const half=(a,b)=>[x+w*a,y+d*b*slope,z+d*b];
    m.face(half(-.5,.5),half(.5,.5),half(.5,-.5),half(-.5,-.5),base);
    return;
  }
  const n=Math.ceil(w/scale),k=Math.ceil(d/scale);
  const point=(i,j)=>{
    const a=grain(i+x,j+z),b=grain(j+1.79,i+.43);
    const u=x+w*((i+(i&&i<n?.39*(a-.5):0))/n-.5);
    const v=z+d*((j+(j&&j<k?.39*(b-.5):0))/k-.5);
    return [[u,y+(v-z)*slope,v],shade?shade(u,v,a,b):tint(base,.944+.11*a),i%2,j%2];
  };
  const put=([p,c,u,v])=>ruinVertex(m,p,c,key,u,v);
  let row=list(n+1,i=>point(i,0));
  for(let j=0;j<k;j++){
    const next=list(n+1,i=>point(i,j+1));
    for(let i=0;i<n;i++){
      const a=row[i],b=row[i+1],c=next[i+1],d=next[i];
      for(const p of grain(x+i,j)<.5?[a,d,b,b,d,c]:[a,d,c,a,c,b])put(p);
    }
    row=next;
  }
}

function masonry(m,a,b,lo,hi,color,steps=1,key='wall') {
  const point=(u,v)=>[a[0]+u*(b[0]-a[0]),hi-v*(hi-lo),a[1]+u*(b[1]-a[1])];
  const n=m.near?Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/steps)):1;
  const k=m.near&&key==='wall'?Math.max(1,Math.round((hi-lo)/1.66)):1;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const p=i/n,q=(i+1)/n,r=j/k,s=(j+1)/k;
    const c=tint(color,m.near?.919+.128*grain(i,j+a[1])-.077*r:1);
    slabFace(m,point(p,r),point(q,r),point(q,s),point(p,s),c,key,i%2);
  }
}

function courtField(m,x,z,w,d,y,color,depth=2,field,key='sod',outline=15) {
  const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2;
  const corners=[[a,u],[b,u],[b,v],[a,v]];
  for(let i=0;i<4;i++)if(outline&(1<<i)){
    const short=depth<.861;
    masonry(m,corners[i],corners[(i+1)%4],y-depth,y,short?0xb4aea1:0xa49c8a,short?1.93:4.39,short?'split':'wall');
  }
  const surface=()=>soilField(m,x,z,w,d,y,key,color,field?.[0]??2.95,field?.[1]);
  if(key==='sod')m.turf(surface);
  else surface();
  m.tread(x,z,w,d,y);
}

// Foundation stones at the gates sit at different depths in the soil.
// A low chamfer and a projecting seat belong to the same piece of stone.
function seat(m,x,z,h,w=1.04,round=false) {
  const k=grain(x+.152,z),f=grain(z+.54,x);
  const d=w*(.829+.244*k);
  const rise=.111+.062*f;
  const t=h+rise;
  if(!m.near){
    if(w>1.135){
      const cap=(a,b)=>[x+a*w,t,z+b*d];
      m.face(cap(-.5,-.5),cap(.5,-.5),cap(.5,.5),cap(-.5,.5),0xb8b4aa);
    }
    return;
  }
  const color=tint(blend(0xc5bea8,0xb5b4b4,grain(x+4,z)),.877+.271*k);
  const u=i=>.057+.116*grain(x+i,z);
  const shape=[[u(0),0],[1-u(1),0],[1,u(2)],[1,1-u(3)],[1-u(4),1],[u(5),1],[0,1-u(6)],[0,u(7)]];
  const point=(i,y,scale=1)=>{
    const [a,b]=shape[i];
    return [x+w*(a-.5)*scale,y,z+d*(b-.5)*scale];
  };
  const upper=i=>point(i,t,.823+.131*grain(z+i,x));
  const edge=i=>point(i,t-.029-.025*grain(x,i+3));
  const face=i=>{
    const p=upper(i);
    ruinVertex(m,p,color,'base',.5+(p[0]-x)/w,.5+(p[2]-z)/d);
  };
  const detailed=w>.94;
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const c=tint(color,.773+.118*grain(z,i));
    const a=point(i,h-.022),b=point(j,h-.022);
    if(detailed){
      slabFace(m,a,b,edge(j),edge(i),c,'split',i%2);
      slabFace(m,edge(i),edge(j),upper(j),upper(i),tint(c,1.116),'ash');
    }else slabFace(m,a,b,upper(j),upper(i),c,'split');
    face(i);face(j);
    ruinVertex(m,[x,t,z],tint(color,round?.845:1.037),'base',.5,.5);
  }
  if(k>.737)m.turf(()=>tuft(m,x+w*.259,z+d*.52,h));
  const lip=round?.036+.033*k:0;
  m.tread(x,z,w*.793,d*.794,t+.53*lip);
  if(!round)return;
  const r=w*(.226+.089*grain(x,z));
  const n=w>.89?12:9;
  const cap=(i,outer)=>{
    const a=i*TAU/n,radius=r*(.952+.08*grain(i%n+x,z))-(outer?0:.038);
    return [x+radius*cos(a),outer?t:t+lip,z+radius*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=cap(i,false),b=cap(i+1,false);
    m.face(cap(i,true),cap(i+1,true),b,a,tint(color,.758+.166*grain(i,x)));
    for(const p of [a,b,[x,t+lip,z]])
      ruinVertex(m,p,tint(color,1.047),'ash',.5+(p[0]-x)/(2.11*r),.5+(p[2]-z)/(2.11*r));
  }
}

// A fragment of exposed stone or rubble. Its cut sides reach into the
// field. The raised walking crowns use the same top as their render.
function rubble(m,x,z,w,d,y,top,c,walk=false,key='base',notch=.14) {
  if(!m.near)return;
  const e=i=>notch*(.6+.82*grain(i+z,x));
  const shape=[[0,e(0)],[1-e(1),0],[1,.712],[1-e(2),1],[e(3),.961],[.029,.635]];
  const pt=([u,v],h,r=1)=>[x+w*(u-.5)*r,h,z+d*(v-.5)*r];
  const cap=i=>pt(shape[i],top);
  const uv=i=>ruinVertex(m,cap(i),c,key,...shape[i]);
  for(let i=0;i<6;i++){
    const j=(i+1)%6;
    const u=pt(shape[i],y,1.044),v=pt(shape[j],y,1.044);
    m.face(u,v,cap(j),cap(i),tint(c,.769+.159*grain(i+.22,x)));
    uv(i);uv(j);
    ruinVertex(m,[x,top,z],tint(c,1.073),key,.5,.5);
  }
  if(walk)m.tread(x,z,w*.788,d*.794,top);
}

// Shallow strips end below the stone seats. Stagger the perpendicular
// joints by one mesh increment and omit the buried underside.
function sill(m,x,z,w,d,y,colour=grey) {
  const t=y+(w>d?.081:.058);
  const corners=[[x-w*.5,t,z+d*.5],[x+w*.5,t,z+d*.5],
    [x+w*.5,t,z-d*.5],[x-w*.5,t,z-d*.5]];
  if(m.near)for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    if(m.site.key==='manwoldae')
      slabFace(m,[a[0],y,a[2]],[b[0],y,b[2]],b,a,colour,'split');
    else m.wall([a[0],y,a[2]],[b[0],y,b[2]],a,b,colour,TEX.stone,(i%2?d:w)/1.43);
  }
  m.face(...corners,tint(colour,1.018));
}

// A stair is drawn from the highest landing toward local +Z. Its walking
// strip includes the shallow kerbs, so a wheel or foot cannot slip down
// between the outside of a flight and the earth on the other side.
function stairs(m,x,z,w,run,num,top,bottom,grand=false) {
  const l=x-w/2,r=x+w/2,h=(top-bottom)/num,d=run/num;
  const kerb=grand?.36:.21;
  if(!m.near){
    m.face([l,bottom,z+run],[r,bottom,z+run],[r,top,z],[l,top,z],0xb9b4aa);
  }else for(let i=0;i<num;i++){
    const f=z+d*(i+1),y=top-i*h;
    const n=grand?(i%3===0?5:4):Math.max(1,Math.floor(w/1.48));
    // Use the same profiles on both sides of each joint. The service
    // surface stays level behind the worn nose of the granite slab.
    const profile=(u,k)=>{
      const lip=grand?.062+.063*k:.038;
      return [[u,y-(i===0&&!grand?.024:0),f-d],[u,y,f-lip],[u,y-(grand?.042+.043*k:.021),f],[u,y-h,f]];
    };
    let a=profile(l,variation(x,i));
    const edge=(b,c,grout)=>{
      for(let j=0;j<3;j++){
        const tone=grout?0x817a6d:j===1?tint(c,1.076):j?tint(c,.862):c;
        if(grout)m.face(a[j],b[j],b[j+1],a[j+1],tone);
        else slabFace(m,a[j],b[j],b[j+1],a[j+1],tone,j===2?'split':'step',i%2);
      }
      a=b;
    };
    for(let j=0;j<n;j++){
      const k=variation(j+i,x+2.32*i),warm=variation(j+x,i);
      const wear=grand?.094*cos(x+2.41*i)*cos(j*3.61+i*.43):0;
      const c=tint(blend(0xcdccc2,0xd0c5ac,warm),.939+.171*k+wear);
      const b=j===n-1?r:l+w*(j+1)/n+(k-.5)*.71;
      const ridge=variation(j+x,i*1.104);
      if(j===n-1)edge(profile(b,ridge),c);
      else{
        edge(profile(b-.031,ridge),c);
        edge(profile(b,ridge),c,true);
      }
    }
    if(grand){
      // Keep the 33 measured risers over 7.8 m. A foot straddling the
      // rounded nose meets the worn lip before it lands on the flat slab.
      const toe=.174;
      m.tread(x,f-(d+toe)/2,w+kerb*2,d-toe,y);
      m.tread(x,f-toe/2,w+kerb*2,toe,y-.062);
    } else m.tread(x,f-d/2,w+kerb*2,d,y);
    if(grand&&variation(x,i+3.18)>.726){
      const a=i%2?r-.172:l+.172;
      m.turf(()=>tuft(m,a,f-d*.79,y));
    }
  }
  for(const s of sides){
    const a=x+s*w/2,b=a+s*kerb;
    const n=grand&&m.near?5:1;
    const at=(u,f,k=0)=>[u,top+(bottom-top)*f+k,z+run*f];
    const base=(u,f)=>[u,bottom-.36,z+run*f];
    const cap=grand?.107:h*.5;
    for(let i=0;i<n;i++){
      const p=i/n,q=(i+1)/n,c=tint(limestone,.858+.16*variation(i,b));
      if(!m.near){
        m.face(at(a,p,cap),at(a,q,cap),at(b,q,cap),at(b,p,cap),c);
        if(grand)m.wall(base(b,p),base(b,q),at(b,p,cap),at(b,q,cap),grey);
        continue;
      }
      const g=s*(grand?.043:0);
      slabFace(m,at(a+g,p,cap),at(a+g,q,cap),at(b-g,q,cap),at(b-g,p,cap),c,'step',i%2);
      for(const u of [a,b]){
        const inner=u===a?u+g:u-g;
        if(g)m.face(at(inner,p,cap),at(inner,q,cap),at(u,q,.082),at(u,p,.082),tint(c,1.116));
        const corner=g?.082:cap;
        slabFace(m,at(u,p,corner),at(u,q,corner),at(u,q,-.24),at(u,p,-.24),tint(c,.843),'split',i%2);
        if(u===b)slabFace(m,at(u,p,-.24),at(u,q,-.24),base(u,q),base(u,p),tint(grey,.883),'wall');
      }
    }
    if(m.near){
      m.face(base(a,1),base(b,1),at(b,1,cap),at(a,1,cap),grey);
      m.face(at(a,0),at(b,0),at(b,0,cap),at(a,0,cap),grey);
    }
  }
}

// Tight horizontal masonry, with staggered courses and darker recessed
// joints. The back and front walls stop against the outside of the kerbs.
function facing(m,x,z,w,y,h) {
  const t=h-y,rows=Math.max(1,Math.round(t/.357));
  const edge=(a,b,v)=>[a,b,z+v];
  m.face(edge(x-w/2,y,0),edge(x+w/2,y,0),edge(x+w/2,h,0),edge(x-w/2,h,0),m.near?0x686152:grey);
  if(!m.near)return;
  for(let i=0;i<rows;i++){
    const n=Math.max(2,Math.round(w/1.28)+(i%3)-1);
    let l=x-w/2;
    for(let j=0;j<n;j++){
      const k=variation(i+x,j+z),u=y+t*i/rows+.012,v=y+t*(i+1)/rows-.02;
      const b=j===n-1?x+w/2:x-w/2+w*(j+1)/n+(k-.5)*.48;
      const f=.033+.053*k,c=tint(0xaea99c,.836+.198*k);
      const a=edge(l+.019,u,f),d=edge(b-.016,u,f),e=edge(b-.039,v,f),g=edge(l+.04,v,f);
      slabFace(m,g,e,d,a,tint(c,1.109),k>.44?'split':'ash',i%2);
      m.face(g,e,edge(b-.018,v+.021,0),edge(l+.013,v+.021,0),tint(c,1.21));
      m.face(a,g,edge(l+.013,v+.021,0),edge(l+.01,u,0),tint(c,.825));
      if(k>.71)m.tri(edge(l+.019,u,f+.024),edge(l+.18,u,f+.024),edge(l+.11,u+.093,f+.024),tint(moss,.816));
      l=b;
    }
  }
}

function bank(m,a,b,z,d,h,t) {
  if(!m.near)m.turf(()=>m.face([a,t,z+d],[b,t,z+d],[b,h,z],[a,h,z],moss));
  else{
    const shade=(x,v,u,k)=>{
      const margin=Math.min(x-a,b-x,v-z,z+d-v);
      const wear=.11*cos(x*.976+v*.44)+.12*sin(x*1.21-v*.784)+.54*u+.42*k;
      const tone=blend(0x667b3c,0x988c50,wear-.16);
      return tint(tone,(margin<.31?.846:.965)+k*.101);
    };
    m.turf(()=>soilField(m,(a+b)*.5,z+d*.5,b-a,d,(h+t)*.5,'sod',moss,1.137,shade,(t-h)/d));
    for(let i=0;i<51;i++){
      const u=variation(i*1.77,a),v=variation(3.17*i,b);
      const x=a+.18+(b-a-.36)*u,f=.031+.939*v;
      m.turf(()=>tuft(m,x,z+d*f,h+(t-h)*f-.017));
    }
  }
  if(h<0)for(const x of [a,b])m.tri([x,h,z],[x,t,z+d],[x+(x===a?.142:-.142),t,z],0x807555);
  const n=Math.ceil((h-t)/.157);
  for(let i=0;i<n;i++)m.tread((a+b)/2,z+(i+.5)*d/n,b-a,d/n,h+(t-h)*(i+.5)/n);
}

function crown(m,x,z,y,r,h,phase,c) {
  const n=m.near?6:5;
  const rim=(i,level)=>{
    const a=phase+TAU*(i+.19*level)/n,k=variation(i%n+level,phase);
    const t=r*(.84+.318*k)*(1-.27*level);
    return [x+t*cos(a),y+h*(.21+level*.485+.21*k),z+t*.96*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=rim(i,0),b=rim(i+1,0),top=[x+r*.16*cos(phase),y+h,z];
    m.tri(a,b,[x,y,z],tint(c,.704));
    if(!m.near)m.tri(b,a,top,c);
    else{
      const d=rim(i+1,1),e=rim(i,1);
      m.face(b,a,e,d,tint(c,.924+.17*variation(phase,i)));
      m.tri(d,e,top,tint(c,1.08));
    }
  }
}

function tallTree(m,x,z,y,h,phase,fir=false) {
  const tx=x+.48*sin(phase),tz=z+.32*cos(phase);
  const tinting=grain(x,z),c=fir?0x37563b:blend(0x677b35,0x47653e,tinting);
  const bark=fir?0x644d37:0x5b503f;
  const leaf=(...params)=>{
    if(fir)crown(m,...params);
    else m.foliage(()=>crown(m,...params));
  };
  m.rect(x,z,.48,.48,y+h*.6);
  if(!m.near){
    m.beam([x,y,z],[tx,y+h*.884,tz],.43,bark,4);
    if(!fir)for(const s of sides)m.beam([x,y+h*.253,z],[tx+s*h*.207,y+h*.59,tz],.153,bark);
    leaf(tx,tz,y+.316*h,h*(fir?.248:.373),.684*h,phase,c);
    return;
  }
  // A flared foot, a leaning trunk and smaller forks carry the uneven
  // crown. Deciduous foliage follows the game's seasonal draw range.
  const fork=[x+.133*sin(phase),y+h*.321,z+.096*cos(phase)];
  m.ring(x,z,.343,.341,y-.059,.22,.216,y+.91,bark,7,null);
  m.beam([x,y+.27,z],fork,fir?.326:.403,bark,6);
  m.beam(fork,[tx,y+h*.904,tz],fir?.213:.247,tint(bark,1.15),5);
  for(let i=0;i<5;i++){
    const a=phase+i*2.39,k=.5+grain(i,x)*.37;
    m.beam([x,y+.275,z],[x+k*cos(a),y-.073,z+k*sin(a)],.135,bark);
  }
  for(let j=0;j<9;j++){
    const a=phase+j*2.394,f=.294+.054*j,dy=y+f*h;
    const px=x+f*(tx-x)/.88,pz=z+f*(tz-z)/.88;
    const d=h*(fir?.197-.017*j:.257-.012*j);
    const u=px+d*cos(a),v=pz+d*sin(a);
    const r=h*(fir?.159-.011*j:.185-.007*j);
    const col=tint(c,.794+.283*grain(u,v));
    const mid=[px+(u-px)*.48,dy+h*.098,pz+(v-pz)*.48];
    m.beam([px,dy,pz],mid,.182-.013*j,tint(bark,1.036));
    m.beam(mid,[u,dy+h*.216,v],.095,bark);
    leaf(u,v,dy+h*.147,r,h*(fir?.15:.213),a,col);
    if(fir)leaf(px,pz,dy+h*.126,r*1.38,h*.169,a+.31,col);
    else{
      const b=a+.97,k=d*.731;
      const outer=[px+k*cos(b),dy+h*.237,pz+k*sin(b)];
      m.beam(mid,outer,.074,bark);
      const tip=[u+r*.533*cos(a),dy+h*.192,v+r*.545*sin(a)];
      m.beam([u,dy+h*.216,v],tip,.058,tint(bark,1.19),3);
      m.beam(outer,[outer[0]+cos(b)*.711,outer[1]+.646,outer[2]+sin(b)*.711],.047,bark,3);
      leaf(outer[0],outer[2],dy+h*.183,r*.817,h*.193,b,tint(col,1.09));
    }
  }
  leaf(tx,tz,y+h*.742,h*(fir?.096:.183),h*.258,phase,tint(c,1.13));
}

// The palace panel stands on a waisted pedestal. The observatory panel
// sits on a long stone foot. The abbreviated site names and inventory
// numbers are modelled. Rows suggest the longer text.
function heading(m,x,y,star) {
  // A two centimetre stroke is one unit in the stored mesh.
  const glyphs={
    man:['11110010','10010010','10010011','10010010','11110010','00000000','01000000','01000000','01111111'],
    wol:['01100010','10010010','01101110','11111010','00100010','00000000','01111110','00000010','01111110','01000000','01111110'],
    dae:['00000000','11110101','10000101','10000101','10000111','10000101','10000101','11110101','00000101'],
    chom:['01100010','00000010','11110110','01100010','10010010','00000000','01111110','01000010','01111110'],
    song:['01000010','01000010','10101110','10010010','00000010','00111000','01000100','01000100','00111000']
  };
  const letters=star?['chom','song','dae']:['man','wol','dae'];
  const mark=(rows,l,z,h,col)=>{
    const x0=Math.round(l*50)/50,y0=Math.round(h*50)/50;
    rows.forEach((row,j)=>{
      const v=y0-j*.02;
      for(const group of row.matchAll(/1+/g)){
        const a=x0+group.index*.02,b=a+group[0].length*.02;
        m.face([a,v,z],[b,v,z],[b,v+.02,z],[a,v+.02,z],col);
      }
    });
  };
  const red=0x90463d;
  letters.forEach((letter,i)=>{
    const rows=glyphs[letter];
    mark(rows,x+(i-1)*.32-.08,.157,y+(star?1.32:1.69)-(11-rows.length)*.01,0x253858);
    mark(rows,-.08,.144,y+.829-i*.239,red);
  });
  const number=star?
    ['1011101','1000101','1011101','1000101','1011101']:
    ['101110111','100010001','101110111','101000100','101110111'];
  mark(number,star?-.07:-.09,.144,y+1.042,red);
}

function markers(m,y,star=false) {
  const board=star?1.84:-2.47,tablet=star?-1.8:2.09;
  const pale=0xd0cfc5,dark=0x4e534e,ink=0xb5aa89;
  const slab=(x,w,d,b,t,c=pale)=>m.box(x,0,w,d,y+b,y+t,c);
  const panel=(x,t,w,h,z,c)=>{
    const l=x-w*.5,r=x+w*.5,b=y+t;
    m.face([l,b,z],[r,b,z],[r,b+h,z],[l,b+h,z],c);
  };
  // Keep a separate footprint for each stone and leave both gaps open.
  m.rect(board,0,1.6,.37,y+(star?1.43:1.74));
  m.rect(0,0,.24,.24,y+1.32);
  m.rect(tablet,0,1.24,.4,y+2.16);
  if(!m.near){
    slab(board,1.44,.27,star?0:.84,star?1.43:1.74);
    if(!star)slab(board,.62,.34,0,.84);
    slab(0,.24,.24,0,1.32);
    slab(tablet,1.24,.4,0,2.16);
    panel(tablet,.72,.94,1.13,.23,dark);
    return;
  }
  if(star){
    slab(board,1.91,.56,0,.19,grey);
    slab(board,1.5,.24,.19,1.43);
  }else{
    slab(board,1.96,.68,0,.08);
    slab(board,1.7,.52,.08,.16,grey);
    const level=(w,h)=>[[board-w,y+h,.18],[board+w,y+h,.18],[board+w,y+h,-.18],[board-w,y+h,-.18]];
    for(const [a,b]of [[level(.44,.16),level(.24,.49)],[level(.24,.49),level(.44,.8)]]){
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        m.face(a[i],a[j],b[j],b[i],pale);
      }
    }
    const diamond=[[0,.36],[.13,.49],[0,.62],[-.13,.49]];
    for(let i=0;i<4;i++){
      const p=(j,k)=>[board+diamond[j][0]*k,y+.49+(diamond[j][1]-.49)*k,.218];
      const j=(i+1)%4;
      m.face(p(i,1),p(j,1),p(j,.74),p(i,.74),0x817b70);
    }
    slab(board,1.59,.44,.8,.94,0xe1ddd4);
    slab(board,1.4,.24,.94,1.74);
  }
  heading(m,board,y,star);
  const count=star?9:6;
  for(let i=0;i<count;i++){
    const b=(star?1.03:1.44)-i*.077;
    panel(board-.419,b,.334,.023,.155,i===0?0x97473e:0x68717a);
    panel(board+.164,b,.79-.156*variation(i,board),.023,.155,0x6d7781);
  }
  slab(0,.58,.51,0,.083);
  slab(0,.36,.33,.083,.166,grey);
  slab(0,.225,.221,.166,1.25);
  m.ring(0,0,.161,.161,y+1.25,.046,.046,y+1.32,pale,4,limestone,PI/4);
  for(const x of [-.043,.043])panel(x,1.137,.048,.043,.14,0x9f4f49);
  slab(tablet,1.24,.4,0,2);
  slab(tablet,.88,.31,2,2.1,0xb2ad9f);
  slab(tablet,1.47,.55,2.1,2.17);
  panel(tablet,.736,.94,1.14,.225,0x333f40);
  panel(tablet,.14,.94,.37,.225,0xb7b5ab);
  panel(tablet,.161,.888,.322,.25,pale);
  for(const v of [1.03,.955,.88,1.21,1.14])panel(tablet,v,.69+.12*sin(v*59),.022,.251,ink);
  // Two small gold motifs on the dark inset, following the 2021 photograph.
  const a=tablet-.205,b=tablet+.192;
  for(let i=-2;i<=2;i++)panel(a+i*.061,1.51,.025,.143,.25,ink);
  for(const v of [1.46,1.68])panel(a,v,.322,.024,.25,ink);
  m.tri([a-.16,y+1.717,.25],[a+.16,y+1.717,.25],[a,y+1.782,.25],ink);
  for(const [n,r]of [[10,.151],[4,.098]]){
    const p=(i,u)=>[b+u*cos(TAU*i/n),y+1.598+u*sin(TAU*i/n),.25];
    for(let i=0;i<n;i++)m.face(p(i,r),p(i+1,r),p(i+1,r-.026),p(i,r-.026),ink);
  }
}

// UNESCO 1278rev, figure 10, section A-A. Read the vertical chain as
// 160 + 2444 + 298 + 83 = 2985 mm. The top slab sits in a rebate.
// The two cut profiles follow the survey at its drawing resolution.
const starLevel={foot:.16,bearing:2.604,bed:2.852,lip:2.902,top:2.985};
const starPatches={
  shaft:[4,4,62,252],shadow:[68,4,126,252],edge:[132,4,252,63],
  soffit:[132,69,252,146],plain:[132,152,252,252]
};
function starUV(key,u,v){
  const [x,y,a,b]=starPatches[key];
  return [((x+u*(a-x))/256-.009)/.982,1-((b+v*(y-b))/256-.009)/.982];
}
function dressed(m,a,b,c,d,key,color) {
  m.face(a,b,c,d,color,TEX.ivy,[[0,0],[1,0],[1,1],[0,1]].map(q=>starUV(key,...q)));
}

// Localised grain in the standing stone. The atlas contains the smaller
// inclusions. Keep continuous streaks and irregular lichen in the vertices.
function granite(m,[x,z],[u,v],lo,hi,c,seed) {
  const w=Math.hypot(u-x,v-z),h=hi-lo;
  const tall=h>1, key=tall?(seed>3?'shadow':'shaft'):'edge';
  const nx=Math.max(1,Math.round(w/.104)),ny=Math.max(1,Math.round(h/.143));
  const p=(i,j)=>{
    const a=grain(i+seed,j+1.71),b=grain(j+8.51,i+seed);
    const t=(i+(i&&i<nx?.412*(a-.5):0))/nx,f=(j+(j&&j<ny?.427*(b-.5):0))/ny;
    const k=.318*sin(12*t+seed+1.8*cos(8*f+seed))+.14*sin(f*7.1*h-2*t+seed)+a*.385+b*.361;
    const wet=!tall?.21:f>.841?.257:f<.114?.134:t<.16||t>.864?.101:0;
    const patina=k+wet;
    const color=patina>.86?tint(0xb3b5a8,1.366-.397*patina):tint(c,.937+.091*b+.063*a-wet*.301);
    const q=tall?t:.074+.857*t;
    return [[x+t*(u-x),lo+h*f,z+t*(v-z)],color,starUV(key,q,f)];
  };
  const draw=(...vs)=>{
    for(const [pos,color,uv] of vs)m.vertex(pos,color,TEX.ivy,uv);
  };
  let row=list(nx+1,i=>p(i,0));
  for(let j=0;j<ny;j++){
    const next=list(nx+1,i=>p(i,j+1));
    for(let i=0;i<nx;i++){
      const a=row[i],b=row[i+1],c=next[i+1],d=next[i];
      if(grain(i+seed,j)<.5)draw(a,b,c,a,c,d);
      else draw(a,b,d,b,c,d);
    }
    row=next;
  }
}

// Irregular footprints traced approximately from B-B, relative to each
// pier. The broad south-west base has a lopped corner on its north edge.
const starBases=[
  [[-.43,.39],[.04,.371],[.405,.409],[.493,.305],[.471,.074],[.459,-.31],
   [.373,-.39],[-.238,-.416],[-.429,-.373],[-.486,-.17],[-.455,.166]],
  [[-.388,.32],[-.041,.347],[.331,.354],[.397,.268],[.423,-.211],
   [.379,-.317],[.144,-.355],[-.295,-.382],[-.405,-.328],[-.418,.176]],
  [[-.336,.364],[.051,.353],[.324,.31],[.466,.292],[.47,.149],
   [.407,-.085],[.429,-.317],[.327,-.37],[-.25,-.371],[-.419,-.327],
   [-.397,-.082],[-.45,.187],[-.426,.304]],
  [[-.43,.443],[-.284,.488],[.119,.459],[.458,.478],[.562,.414],
   [.549,.18],[.54,-.293],[.391,-.457],[.174,-.568],[-.238,-.637],
   [-.437,-.618],[-.552,-.519],[-.545,-.264],[-.502,-.016],[-.536,.293]],
  [[-.41,.379],[-.267,.461],[.089,.407],[.33,.459],[.418,.396],
   [.396,.059],[.436,-.23],[.381,-.389],[.167,-.461],[-.343,-.483],
   [-.472,-.419],[-.471,-.205],[-.455,.21]]
];
function granitePost(m,x,z,w,d,bw,bd,index) {
  const {foot,bearing}=starLevel;
  const color=tint(0xf8f6f0,.973+.036*variation(x,z));
  m.rect(x,z,w,d,bearing);
  if(!m.near){
    m.box(x,z,bw,bd,-.025,foot,grey);
    m.box(x,z,w,d,foot,bearing,0xbebcaf);
    return;
  }
  const base=starBases[index];
  const pt=(i,t,f)=>[x+base[i][0]*f,t,z+base[i][1]*f];
  const rim=i=>pt(i,(index===3?.048:.081)+.031*variation(i,z+x),.991);
  const top=i=>pt(i,foot,(index===3?.778:.842)+.075*variation(i+x,z));
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    dressed(m,pt(i,-.027,.972),pt(j,-.027,.972),rim(j),rim(i),'soffit',0xb4ad9d);
    dressed(m,rim(i),rim(j),top(j),top(i),'plain',tint(0xd6cebd,.865+.154*variation(i,z)));
    const map=t=>starUV('plain',.5+.74*base[t][0],.5+.74*base[t][1]);
    m.tri(top(i),top(j),[x,foot,z],0xd1c8ae,TEX.ivy,[map(i),map(j),starUV('plain',.5,.5)]);
  }
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  const cut=i=>.034+.022*variation(x+i,z);
  const post=[[l+cut(0),b],[r-cut(1),b],[r,b-cut(2)],[r,a+cut(3)],
    [r-cut(4),a],[l+cut(5),a],[l,a+cut(6)],[l,b-cut(7)]];
  const at=(i,t,k=1)=>[x+(post[i][0]-x)*k,t,z+(post[i][1]-z)*k];
  const lo=foot+.061,hi=bearing-.055;
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    dressed(m,at(i,foot,.918),at(j,foot,.918),at(j,lo),at(i,lo),'soffit',0xbcb6a5);
    if(i%2)dressed(m,at(i,lo),at(j,lo),at(j,hi),at(i,hi),'shaft',0xe7e5db);
    else granite(m,post[i],post[j],lo,hi,color,x*1.85+z*3.77+1.53*i);
    dressed(m,at(i,hi),at(j,hi),at(j,bearing,.89),at(i,bearing,.89),'edge',0xd1cdbc);
  }
  if(index!==3)m.tread(x,z,bw-.216,bd-.216,foot);
  else{
    // The north-west shoulder of the south-west footing is broad
    // enough to catch a foot outside the post. Match its sloping rim.
    m.tread(x,z,.813,.819,foot);
    m.tread(x-.129,z-.457,.831,.296,.058);
    m.tread(x+.382,z+.338,.299,.254,.058);
    m.tread(x-.238,z-.453,.412,.201,.106);
    m.tread(x-.407,z-.387,.195,.206,.106);
  }
}


// The opposing sockets flare out on either side of a dark recessed
// joint. The photograph resolves the shape of the empty stone cut-outs.
function cramp(m,x,c) {
  const row=[[0,.022],[.031,.021],[.059,.021],[.101,.055],[.136,.038],[.155,.019]];
  const {bearing,lip}=starLevel, y=bearing+.146;
  for(const s of sides){
    const pt=(i,h,back=false)=>[x+s*row[i][0],h,back?1.249:i?1.302:1.273];
    for(let i=0;i<row.length-1;i++){
      const j=i+1,cut=(k,d,inset)=>pt(k,y+d*row[k][1],inset);
      for(const d of sides){
        const level=d>0?lip:bearing;
        dressed(m,pt(i,level),pt(j,level),cut(j,d),cut(i,d),'edge',tint(c,i?1:.67));
        m.face(cut(i,d),cut(j,d),cut(j,d,true),cut(i,d,true),d>0?0x574e3c:0x948770);
      }
      m.face(cut(i,1,true),cut(j,1,true),cut(j,-1,true),cut(i,-1,true),0x443c31);
    }
    const k=row.length-1;
    m.face(pt(k,y-.019),pt(k,y+.019),pt(k,y+.019,true),pt(k,y-.019,true),0x756852);
  }
}

// Corner sockets are reported as 120 mm in diameter and 90 mm deep.
// Use the same estimate for the two inner sockets on the northern member.
function socket(m,x,z,y,width,r,drop,c) {
  const square=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const rim=i=>[x+width*square[i][0],y,[.918,z,1.212][square[i][1]+1]];
  const at=(i,t,d)=>[x+t*cos(i*PI/4),y-d,z+t*sin(i*PI/4)];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    dressed(m,rim(i),rim(j),at(j,r+.021,0),at(i,r+.021,0),'plain',c);
    m.face(at(i,r+.021,0),at(j,r+.021,0),at(j,r,.026),at(i,r,.026),0x948e80);
    m.face(at(i,r,.026),at(j,r,.026),at(j,r,drop),at(i,r,drop),0x655b4b);
    m.tri(at(i,r,drop),at(j,r,drop),[x,y-drop,z],0x494133);
  }
}

function beamFace(m,k) {
  const c=tint(0xf9f7f2,.966+.034*cos(k)),r=1.302;
  const {bearing:y,bed,lip:t,top}=starLevel;
  const short=k%2;
  if(short){
    for(const s of sides){
      cramp(m,s*.94,c);
      granite(m,[s*1.095,r],[s*1.266,r],y,t,c,k+s*1.38);
    }
    granite(m,[-.785,r],[.785,r],y,t,c,k+6);
  }else granite(m,[-1.266,r],[1.266,r],y,t,c,.61+k);
  dressed(m,[1.266,y,r],[r,y,1.266],[r,t,1.266],[1.266,t,r],'edge',c);
  const span=(x,y,z,v,w,d,col,key='soffit')=>
    dressed(m,[-x,y,z],[x,y,z],[v,w,d],[-v,w,d],key,col);
  // Butt the short side members into the through beams. Their seams
  // continue from the dovetail recesses onto the underside at each end.
  if(short){
    span(.926,y,r,.926,y,.842,0xddd3c2);
    for(const s of sides){
      const ledge=(x,h,z)=>[s*x,h,z];
      m.face(ledge(.926,y,r),ledge(.954,y,r),ledge(.954,y,.842),ledge(.926,y,.842),0x655c4c);
    }
  }else{
    span(1.302,y,1.266,1.302,y,.954,0xe1d7c8);
    span(1.266,y,r,1.266,y,1.266,0xe1d7c8);
    for(const s of sides)m.tri([1.266*s,y,r],[r*s,y,1.266],[1.266*s,y,1.266],0xaba28e);
    span(.842,y,.954,.842,y,.842,0xd8cdb9);
  }
  // Two distinct bearing levels leave the upper six flagstones seated
  // in the supporting frame. Each exposed top margin has a weathered lip.
  span(.842,y,.842,.842,bed,.842,0xccc0ad);
  span(.842,bed,.842,.918,bed-.027,.918,0xbeb19b);
  span(1.266,t,r,1.212,t,1.212,0xf2efe9,'edge');
  m.tri([1.266,t,r],[r,t,1.266],[1.212,t,1.212],0xb4ae9c);
  span(1.212,t,1.212,1.212,top,1.212,c,'edge');
  if(short){
    span(.918,top,.965,.918,top,1.212,0xe7e2cf,'plain');
    span(.918,bed,.965,.918,top,.965,0xb8b0a1);
  }else{
    const centers=k===0?[-1.093,1.093]:[-1.093,-.394,.4,1.093];
    const cap=(a,b)=>dressed(m,[a,top,.918],[b,top,.918],[b,top,1.212],[a,top,1.212],'plain',0xeee9d7);
    let a=-1.212;
    for(const x of centers){
      const w=.10;
      cap(a,x-w);
      socket(m,x,1.091,top,w,.06,.09,0xe9e2d4);
      a=x+w;
    }
    cap(a,1.212);
    span(.965,bed,.918,.965,top,.918,0xb8b0a1);
  }
}

// The chip on one transverse slab and the notch on the opposite edge
// follow the plan. Their depth and the colours inside the joints are estimates.
function starSlab(m,l,r,u,v,kind,colour) {
  const {bed,top}=starLevel;
  const cut=kind===3?.11:kind===5?.083:.044;
  const shape=[[l+.048,u],[r-.046,u],[r,u+.049],[r,v-cut],[r-cut,v],[l+.043,v],[l,v-.041],[l,u+.053]];
  if(kind===5)shape.splice(5,0,[l+.326,v],[l+.266,v-.048],[l+.136,v-.053]);
  if(kind===3)shape.splice(3,2,[r,v-.216],[r-.119,v-.151],[r-.224,v]);
  const x=(l+r)/2,z=(u+v)/2;
  const at=([i,j],y)=>[i,y,j];
  const coord=([i,j],key)=>starUV(key,(i-l)/(r-l),(j-u)/(v-u));
  for(let i=0;i<shape.length;i++){
    const a=shape[i],b=shape[(i+1)%shape.length];
    dressed(m,at(a,bed),at(b,bed),at(b,top),at(a,top),'soffit',0xbeb197);
    for(const h of [bed,top]){
      const key=h===bed?'soffit':'plain';
      m.tri(at(a,h),at(b,h),[x,h,z],colour,TEX.ivy,[coord(a,key),coord(b,key),starUV(key,.5,.5)]);
    }
  }
}
function starDeck(m) {
  const {bearing,bed,top}=starLevel;
  if(!m.near){
    m.box(0,0,2.606,2.606,bearing,top,0xa9a694);
    return;
  }
  for(let k=0;k<4;k++)m.frame(0,0,k*quarter,()=>beamFace(m,k));
  // The broad lower surface of the middle bearer rests on the fifth
  // post. Only the narrow ridge projects between the two rows of three.
  const box=(s,h)=>[.842*s,h,.224];
  for(const s of sides){
    const at=(x,y)=>[x,y,.224*s];
    dressed(m,at(-.842,bearing),at(.842,bearing),at(.842,bed),at(-.842,bed),'soffit',0xd3c5ab);
    dressed(m,at(-.842,bed),at(.842,bed),[.928,bed-.027,.121*s],[-.928,bed-.027,.121*s],'soffit',0xc4b69f);
  }
  dressed(m,box(-1,bearing),box(1,bearing),[.842,bearing,-.224],[-.842,bearing,-.224],'soffit',0xe2d8c5);
  starSlab(m,-.94,.94,-.119,.119,0,0xe7deca);
  for(const s of sides){
    const cuts=s<0?[-.973,-.172,.426,.972]:[-.973,-.331,.373,.973];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      const c=tint(0xf0e8d3,.861+.04*i+.021*s);
      if(i>1)m.box(a,s*.53,.068,.604,bed+.036,top-.031,0x645846);
      const l=i===1?a+.033:a+.012,r=i===3?b-.033:b-.012;
      starSlab(m,l,r,s>0?.137:-.906,s>0?.897:-.137,i+(s<0?0:3),c);
    }
  }
}


function bollard(m,x,z) {
  const c=tint(0xc8c4b6,.91+.12*variation(x,z));
  m.rect(x,z,.238,.238,.749);
  if(!m.near){
    // Retain the outline while the detailed collision posts stream in.
    m.face([x-.12,0,z],[x+.12,0,z],[x+.12,.731,z],[x-.12,.731,z],c);
    m.face([x,0,z-.12],[x,0,z+.12],[x,.731,z+.12],[x,.731,z-.12],c);
    return;
  }
  const pigment=tint(0xe4e3dd,.97+.086*variation(x,z));
  // The pairs of old chain holes face the next post in each row.
  m.frame(x,z,Math.abs(x)>3.5?0:quarter,()=>{
    const h=.702;
    const rim=[[-.12,.12],[.12,.12],[.12,-.12],[-.12,-.12]];
    for(let i=0;i<4;i++){
      const [a,b]=rim[i],[d,e]=rim[(i+1)%4];
      m.tri([a,h,b],[d,h,e],[0,.751,0],tint(c,1+.042*i));
    }
    for(const s of sides){
      const a=s*.12;
      dressed(m,[a,0,-.12],[a,0,.12],[a,h,.12],[a,h,-.12],'plain',pigment);
      const at=(x,y)=>[x,y,a];
      for(const [b,t]of [[0,.115],[.232,.474],[.592,h]])
        dressed(m,at(-.12,b),at(.12,b),at(.12,t),at(-.12,t),'plain',pigment);
      for(const [b,t]of [[.115,.232],[.474,.592]]){
        const y=(b+t)/2;
        const contour=(k,z,r=.047)=>[r*cos(k*PI/3),y+r*sin(k*PI/3),z];
        const edges=[[.12,y],[.12,t],[-.12,t],[-.12,y],[-.12,b],[.12,b]];
        for(let i=0;i<6;i++){
          const j=(i+1)%6;
          dressed(m,at(...edges[i]),at(...edges[j]),contour(j,a),contour(i,a),'plain',pigment);
          const inner=(k,e)=>contour(k,e*.094,.034);
          m.face(contour(i,a),contour(j,a),inner(j,s),inner(i,s),0x90826e);
          if(s>0)m.face(inner(i,1),inner(j,1),inner(j,-1),inner(i,-1),0x574e41);
        }
      }
    }
  });
}

// Each outer edge meets the undisturbed ground about 20 cm below the
// path. Three narrow strips carry a walker down the same shallow slope.
function verge(m,field,a,b,c,d) {
  const at=(r,f)=>{
    const x=a[0]+r*(b[0]-a[0]),z=a[1]+r*(b[1]-a[1]);
    const u=c[0]+r*(d[0]-c[0]),v=c[1]+r*(d[1]-c[1]);
    return [x+f*(u-x),-.24*f,z+f*(v-z)];
  };
  for(let i=0;i<3;i++){
    const p=i/3,q=(i+1)/3;
    const bounds=[at(0,p),at(0,q),at(1,p),at(1,q)];
    const limits=k=>[Math.min(...bounds.map(t=>t[k])),Math.max(...bounds.map(t=>t[k]))];
    const [l,r]=limits(0),[u,v]=limits(2);
    m.tread((l+r)/2,(u+v)/2,r-l,v-u,-.08*(i+.5));
  }
  const tone=(r,f)=>{
    const [x,y,z]=at(r,f),k=grain(x,z);
    const colour=f?tint(0x737e48,.886+.211*k):field(x,z,k,grain(z,x));
    return [[x,y,z],colour];
  };
  const n=24;
  for(let i=0;i<n;i++){
    const r=i/n,s=(i+1)/n;
    shadeFace(m,tone(r,0),tone(s,0),tone(r,1));
    shadeFace(m,tone(s,0),tone(s,1),tone(r,1));
    if(grain(i,c[0]+d[1])>.46){
      const [x,y,z]=at((r+s)/2,.17+.47*grain(i+c[1],r));
      tuft(m,x,z,y-.035);
    }
  }
}

// Low bushes visible on the grassy rise beyond the fence. The exact
// pattern varies between photographs. Leave the track to the east open.
function brush(m,x,z,w,h) {
  const y=-.237;
  if(!m.near){
    m.foliage(()=>crown(m,x,z,y,w,h,x,0x64733e));
    return;
  }
  for(let i=0;i<7;i++){
    const a=x+2.395*i,k=grain(i,z);
    const u=x+w*.681*cos(a),v=z+.634*w*sin(a);
    const t=h*(.521+.399*k);
    const root=[u,y-.094,v],fork=[u+.082,y+t*.32,v-.035];
    m.beam(root,fork,.063,0x5f4632);
    for(const side of [-1,1]){
      const end=[u+.31*t*cos(a+side),y+t*.76,v+.312*t*sin(a+side)];
      m.beam(fork,end,.054,0x764f37);
    }
    m.foliage(()=>crown(m,u,v,y,w*(.446+.315*k),t,a,tint(0x637a3d,.829+.31*k)));
  }
  m.foliage(()=>crown(m,x,z,y,w*.654,h,z,0x556b38));
}

// Kaesong Chomsongdae. The extant granite platform and five footings.
// The original observing equipment has not survived.
export function kaecheom(m) {
  // Sand is exposed between the posts. Grass survives in islands around
  // the low stone curb, with a narrow entrance from the track to the east.
  const field=(x,z,a,b)=>{
    const radius=Math.hypot(.98*x,1.07*z);
    const soil=Math.max((3.53-radius)*.78,1.15-Math.abs(x+.28*z-1.22)*.65-Math.max(0,-z));
    const shadow=Math.min(1.13,Math.max(.66,.6+.21*radius));
    const dust=blend(0x80804c,0xbca57c,soil+.151*sin(x*.91+z*1.57)+.34*(a-.5));
    return tint(dust,shadow*(.955+.093*b));
  };
  m.turf(()=>lawn(m,-1.87,.87,13.02,12.05,0,0x85864f,1.5,[.485,field]));
  m.frame(-6.76,-.32,-quarter,()=>markers(m,0,true));
  for(const args of [[-9.39,-3.85,1.17,1.62],[-3.72,-7.31,1.38,1.156],[2.62,-7.93,1.51,1.78]])
    brush(m,...args);
  if(m.near){
    for(const s of sides){
      const a=.87+s*6.025,b=-1.87+s*6.51;
      const v=a+s*.85,u=b+(s>0?.53:-.7);
      m.turf(()=>verge(m,field,[-8.38,a],[4.64,a],[-9.08,v],[5.17,v]));
      m.turf(()=>verge(m,field,[b,-5.155],[b,6.895],[u,-6.005],[u,7.745]));
      for(let j=0;j<10;j++){
        const z=-3.99+.884*j;
        for(let i=0;i<4;i++){
          const k=variation(i+j,s+i);
          tuft(m,s*(2.13+1.97*k),z-.47+i*.26,0);
          if(k>.38)tuft(m,(j-4.5)*.91+.129*(i-1),s*(2.51+k*1.95),0);
        }
        for(let i=0;i<3;i++)tuft(m,-5.11+s*(1.1+.79*variation(j,i)),z,0);
      }
    }
    for(let i=0;i<9;i++){
      const x=-7.33+i*1.287,k=variation(x,i);
      block(m,x,-4.88,1.24,.38,0,.106+.081*k,tint(grey,.781+.142*k),.068,true);
      if(i<4)m.foliage(()=>crown(m,x+.117,-4.97,.053,.589,.456+.42*k,k,0x65743e));
    }
  }
  for(const [index,row] of [[-1.088,-1.052,.396,.386,.96,.81],[1.059,-1.052,.412,.397,.79,.78],
    [0,0,.447,.423,.88,.73],[-1.088,1.063,.412,.414,1.092,1.087],[1.059,1.063,.419,.4,.86,.86]].entries())
    granitePost(m,...row,index);
  starDeck(m);
  m.rect(0,0,2.606,2.606,starLevel.top,starLevel.bearing);
  for(const s of sides){
    for(let i=-3;i<=3;i++)bollard(m,s*3.62,i*1.325);
    for(let i=-2;i<=2;i++)if(i||s<0)bollard(m,i*1.206,s*3.975);
    sill(m,s*3.62,0,.116,7.96,0,grey);
    sill(m,s*1.81,-3.975,3.62,.116,0,grey);
    sill(m,s*2.41,3.975,2.42,.116,0,grey);
  }
}

// Add the surveyed bay widths to retain the differences between spans.
// A dot is an empty position in the excavated grid, O a round seat on a slab.
function bays(start,widths) {
  const xs=[start];
  for(const w of widths)xs.push(xs[xs.length-1]+w);
  return xs;
}

function grid(m,xs,zs,rows,h,w=1) {
  for(let j=0;j<rows.length;j++)for(let i=0;i<xs.length;i++){
    const r=rows[j][i];
    if(!r||r==='.')continue;
    seat(m,xs[i],zs[j],h,w*(r==='O'?1.19:r==='s'?.71:1),r==='O');
  }
}

// At the buried edges some facing stones are missing. Keep the breaks
// and the shallow entrance slots visible, especially at Hoegyong Hall.
function coping(m,w,d,t,opening) {
  const major=opening==='hoegyong';
  for(const sign of sides){
    const xhalf=w*.5,zhalf=d*.5;
    const edge=(span,z,face,exterior)=>{
      const connects=opening===(sign>0?'south':'north');
      const gaps=!exterior?[]:connects?[[0,4.69]]:major?
        (sign>0?[[13.56,1.31],[5.21,1.67]]:[[13.25,1.33],[0,2.01]]):[];
      const n=Math.round(span/1.427);
      let x=-span*.5;
      for(let i=0;i<n;i++){
        const r=grain(w+i,d+z),k=grain(z,i);
        const end=(i+1)*span/n-span*.5+(i===n-1?0:(k-.5)*.298);
        const v=(end+x)*.5;
        if(k>(major?.117:.276)&&!gaps.some(([a,r])=>Math.abs(Math.abs(v)-a)<r)){
          const height=t+.044+.045*r,depth=.182+.117*k;
          const c=tint(0xbab6a8,.792+.243*r);
          const a=x+.019,b=end-.018,f=z+face*.023,g=z-face*depth;
          m.face([a,height,f],[b,height,f],[b-.047,height,g],[a+.039,height,g],c);
          m.face([a,t,f],[b,t,f],[b,height,f],[a,height,f],tint(c,.8));
          m.face([a+.039,t,g],[b-.047,t,g],[b-.047,height,g],[a+.039,height,g],tint(c,.776));
          for(const [u,v]of [[a,a+.039],[b,b-.047]])
            m.face([u,t,f],[v,t,g],[v,height,g],[u,height,f],tint(c,.742));
        }
        x=end;
      }
    };
    edge(w,sign*zhalf,sign,true);
    m.frame(0,0,-quarter,()=>edge(d-.574,sign*xhalf,sign,false));
  }
}

function podium(m,x,z,w,d,y,t,c=moss,opening) {
  const tone=(u,v,a,b)=>{
    const edge=Math.min(w*.5-Math.abs(u-x),d*.5-Math.abs(v-z));
    const patch=blend(c,0x9d8c60,.086+.287*a+.087*sin(u*1.98+v*.46));
    return tint(patch,(edge<.24?.844:.957)+b*.12);
  };
  courtField(m,x,z,w,d,t,c,t-y+.05,[opening==='hoegyong'?1.84:2.27,tone]);
  if(m.near&&opening!=='bridge')m.frame(x,z,0,()=>coping(m,w,d,t,opening));
}

// Figure 5. The middle of the surviving footing projects slightly in
// front and behind the two wings. The difference in level is inferred.
// The four front flights, three rear flights and two short end flights
// follow the Korean account. Missing corners stay broken.
function hoegyong(m) {
  m.frame(46.42,58.1,0,()=>{
    const center=.603,side=.498,half=21.1175,inner=9.46;
    const surface=(x,z,a,b)=>{
      const wear=.16*cos(z*.957+x*.56)+.113*sin(x*.441-z*.462);
      const c=blend(0x758346,0xc09d6b,.92*a+wear-.243);
      return tint(c,.926+.136*b);
    };
    courtField(m,0,0,2*inner,23.01,center,moss,.71,[1.839,surface]);
    for(const s of sides){
      courtField(m,s*(half+inner)/2,0,half-inner,22.38,side,moss,.61,[1.857,surface],'sod',s<0?13:7);
      m.frame(s*half,7.93,-s*quarter,()=>stairs(m,0,0,1.986,1.163,3,side,0));
    }
    const xs=bays(-19.45,[4.534,4.534,2.569,4.837,5.366,4.988,2.645,4.459,4.534]);
    const zs=bays(-8.525,[4.412,3.698,3.873,4.246]);
    const rows=['xxxxxxxxxx','xxxOOOOOOx','x........x','xOxOOOOxOx','xOxOOOOxOx'];
    const at=x=>Math.abs(x)<inner?center:side;
    for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
      const code=rows[j][i];
      if(code==='.')continue;
      const boss=code==='O';
      seat(m,xs[i],zs[j],at(xs[i]),boss?1.402:1.18,boss);
    }
    const front=[[-13.7,2.35],[-5.26,3.02],[5.13,3.04],[13.41,2.36]];
    for(const [x,w]of front)stairs(m,x,at(x)===side?11.19:11.505,w,1.36,3,at(x),0);
    m.frame(0,0,PI,()=>{
      for(const x of [-13.25,0,13.25])stairs(m,x,x?11.19:11.505,x?2.4:3.79,1.36,3,at(x),0);
    });
    if(!m.near)return;
    for(const s of sides){
      sill(m,14.36*s,-8.53,9.65,.31,side);
      sill(m,s<0?-19.45:19.02,-1.1,.28,14.38,side);
      for(const x of [-17.42,-13.161,-11.49,11.384,16.91]){
        const a=s*grain(1.443,x);
        if((s>0&&x===-13.161)||grain(s,x)<.11)continue;
        rubble(m,x,s*(10.571+.065*a),1.25,.39,side-.02,side+.069,0xbdb7a5);
      }
    }
    sill(m,0,-8.53,18.918,.31,center);
    sill(m,-.44,-4.11,5.02,.24,center);
    sill(m,9.07,-3.68,.26,9.46,center);
    sill(m,-10.7,-.1,.27,1.89,side);
    for(const x of [-1.32,.917])rubble(m,x,-8.53,.631,1.404,center,center+.142,grey,true);
    for(const [x,z]of [[-19.95,-10.37],[-8.36,-10.18],[-20.21,10.536],[7.66,-10.543]])
      seat(m,x,z,at(x),.91,true);
    rubble(m,-9.59,8.32,.34,1.03,side,side+.126,grey,true);

    // Interrupted coping, with a darker line beneath the dressed top.
    for(const s of sides){
      for(let i=-12;i<=12;i++){
        const x=i*1.675,k=grain(i+8,s);
        if(k<.154||Math.abs(Math.abs(x)-inner)<.827)continue;
        if(s>0?front.some(([a,w])=>Math.abs(x-a)<w/2+.82):Math.abs(x)<2.61||Math.abs(Math.abs(x)-13.25)<2.057)continue;
        const z=(at(x)===center?11.505:11.19)*s;
        const a=x-.8,b=x+.8,p=z+s*(.038+.061*k),h=at(x)+.048+.043*k;
        const q=z-s*.281;
        const c=tint(0xbdb7a6,.833+.224*k);
        const upper=k>.288?h:h-.19;
        slabFace(m,[a,upper,p],[b-.031,upper,p],[b,.019,p],[a+.027,.019,p],c,'split',i%2);
        if(upper>at(x)){
          slabFace(m,[a,upper,p],[b-.031,upper,p],[b,upper,q],[a+.051,upper,q],tint(c,1.09),'base');
          m.face([a+.051,upper,q],[b,upper,q],[b,at(x),q],[a+.051,at(x),q],tint(c,.75));
          for(const [l,r]of [[a,a+.051],[b-.031,b]])
            m.face([l,upper,p],[r,upper,q],[r,at(x),q],[l,at(x),p],tint(c,.815));
        }else m.face([a,upper,p],[b-.031,upper,p],[b,upper+.036,z],[a+.031,upper+.036,z],tint(c,1.1));
        if(k>.69)m.turf(()=>tuft(m,a+.035,p+s*.107,0));
      }
    }
  });
  if(!m.near)return;
  // Keep the breaks visible in the lateral galleries. The east track
  // reaches the plateau between two missing stretches of the outer row.
  for(const s of sides)for(let i=0;i<19;i++){
    const z=45.18+i*3.81;
    if(!(s===1&&i>=1&&i<=3)&&i!==9)seat(m,46.4+s*27.23,z,0,.81);
    if(i%7!==4&&i!==10)seat(m,46.4+s*23.65,z,0,.763);
  }
}

function janghwa(m) {
  // Front hall and paired wings. The rear section runs on a second axis.
  m.frame(74.7,-29.55,5.28*DEG,()=>{
    const y=1,t=1.38;
    podium(m,0,8.95,40.11,14.71,y,t,0x7e8e4f,'north');
    podium(m,0,-11.85,42.91,8.72,y,t,0x8b8754,'south');
    const link=t-.021;
    podium(m,-.08,-2.9475,8.92,9.085,y,link,0x9a945d,'bridge');
    const xs=bays(-19.025,[4.696,4.569,2.133,4.799,5.439,4.906,2.174,4.438,4.479]);
    grid(m,xs,[3.98,6.71,9.35,11.97,14.58],
      ['xxOOxxOxxx','xxxOxxOxxx','s..s..s..s','xOxxxxxOxx','OxxOxxOxOO'],t,.97);
    grid(m,[-2.54,2.73],[-3.86,.37],['xx','xx'],link,.99);
    grid(m,[-20.77,-16.76,-12.57,-8.62,-6.62,-2.46,2.74,7.39,9.33,13.21,17.42,20.82],
      [-14.04,-8.94],['ssxssxxOxsss','xxxxxOOxxOxx'],t,.84);
    for(const x of [-13.42,-5.01,4.89,12.75])stairs(m,x,16.305,2.45,.86,2,t,y);
    for(const s of sides){
      sill(m,s*13.13,4.06,12.02,.25,t);
      sill(m,s*13.13,6.74,12.02,.25,t);
      sill(m,s*18.91,9.26,.29,10.47,t);
      sill(m,s*7.57,5.43,.29,2.91,t);
      m.frame(s*20.055,13.93,-s*quarter,()=>stairs(m,0,0,1.68,.86,2,t,y));
    }
    m.frame(20.055,4.04,-quarter,()=>stairs(m,0,0,1.51,.86,2,t,y));
    sill(m,0,3.98,15.09,.31,t);
    sill(m,0,6.71,5.27,.28,t);
    sill(m,8.13,-11.56,.25,7.32,t);
    if(m.near){
      // The narrow passage links the two foundations on the same axis.
      for(const s of sides){
        sill(m,s*4.23,-2.95,.325,8.85,link);
        sill(m,s*13.472,-12.01,13.61,.256,t);
        sill(m,s*5.96,4.913,.254,3.99,t);
      }
      for(const x of [-5.74,-4.26,-2.19,-.38,1.61,3.29])
        block(m,x,-12.015,.62,.81,t,t+.133,grey,.064,true);
      for(const s of sides)for(let i=0;i<13;i++)seat(m,s*23.7,-17.09+3.77*i,y,.73);
      for(let i=0;i<11;i++)seat(m,(i-5)*3.99,34.15,y,.81);
    }
  });
}

function wondok(m) {
  // Only a broken run of foundations north of Janghwa is shown on map 6.
  m.frame(82.51,-81.6,5.28*DEG,()=>{
    const t=3.16;
    podium(m,0,0,31.7,11.84,t,t+.21,0x888b51);
    grid(m,[-13.83,-10.11,-6.37,-2.54,2.01,5.81,9.54,13.21],
      [-4.19,-.61,3.84],['ss..ss.s','x.x..s.x','xOxxOxxx'],t+.21,.87);
    for(const s of sides){
      sill(m,s*10.34,3.79,7.06,.27,t+.21);
      sill(m,s*14.13,-.34,.28,7.45,t+.21);
    }
    for(let i=0;i<8;i++)seat(m,-19.21+3.58*i,10.83,t,.76);
  });
}

function gateOfHoegyong(m) {
  m.frame(46.45,119.24,0,()=>{
    const t=.36,xs=bays(-19.376,[3.319,3.242,2.935,3.891,3.73,4.284,3.384,3.412,3.198,3.555,3.902]);
    podium(m,0,0,39.84,8.73,0,t,0x918955);
    grid(m,xs,[-2.64,.07,3.017],['sssOOOOOOsss','...xOxxOx...','sssOO.OOOsss'],t,.86);
    sill(m,-.49,.07,18.71,.33,t);
    for(const i of [3,8])sill(m,xs[i],.171,.275,5.67,t);
    if(m.near){
      for(const i of [0,1,2,9,10,11])block(m,xs[i],2.187,.571,1.264,t,t+.104,grey,.057,true);
      sill(m,-1.51,-3.94,28.07,.237,t);
    }
    for(const x of [-6.34,6.02])stairs(m,x,4.365,6.29,.84,2,t,0);
    m.frame(0,0,PI,()=>stairs(m,0,4.365,5.02,.84,2,t,0));
  });
}

// The stand at Sinbong Gate is evergreen. Keep the slender branches
// below the dark, overlapping sprays when the deciduous foliage falls.
function gatePine(m,x,z,y,h) {
  const lean=.251*sin(z);
  const bark=tint(0x725742,.864+.218*grain(x,z));
  const tone=blend(0x385b42,0x475d31,grain(x+.93,z));
  m.rect(x,z,.414,.413,y+h*.559);
  m.beam([x,y-.053,z],[x+lean,y+h*.903,z],.255,bark,m.near?6:4);
  if(!m.near){
    crown(m,x+lean*.45,z,y+h*.212,h*.291,h*.786,x,tone);
    return;
  }
  m.ring(x,z,.287,.306,y-.038,.135,.129,y+.914,bark,6,null);
  for(let j=0;j<7;j++){
    const dy=.228+.096*j,q=grain(x,j);
    const center=x+lean*dy;
    const w=h*(.234-.024*j)*(.945+.11*q);
    const color=tint(tone,.826+.356*q);
    const high=[center+lean*.16,y+h*(dy+.181),z];
    const low=[center,y+h*(dy-.057),z];
    const edge=i=>{
      const a=i*TAU/14+j*2.35+x,r=w*(i%2?.551:.894+.189*grain(i%14,j));
      return [center+r*cos(a),y+h*(dy+(i%2?.061:.034*grain(i%14,x))),z+r*sin(a)];
    };
    for(let i=0;i<14;i++){
      const a=edge(i),b=edge(i+1);
      m.tri(low,b,a,tint(color,.729));
      m.tri(a,b,high,tint(color,i%2?.911:1.059));
      if(j<3&&i%4===0){
        const tip=[a[0]*.927+center*.073,a[1]+.072,a[2]*.927+z*.073];
        m.beam([center,low[1]+.259,z],tip,.069,bark,3);
      }
    }
  }
}

// Figure 6. Two diagonally set stones sit beyond the rear post row.
// Narrow horizontal leaves of the sill end against the flanking return.
function changhap(m) {
  m.frame(47.1,159,0,()=>{
    const y=-7.8,t=y+.206;
    const xs=bays(-9.67,[3.774,3.648,4.105,3.668,4]);
    const turf=(x,z,a,b)=>{
      const path=Math.min(1,Math.abs(x-.526*sin(z*.71))*.309);
      return tint(blend(0xc7b089,0x77803d,path*.89-.17+.364*a),.95+.108*b);
    };
    courtField(m,0,0,22.152,13.51,t,moss,.27,[1.679,turf]);
    grid(m,xs,[-4.41,-.045,3.96],['OOOOOO','OxOOOO','OOOOOO'],t,1.012);
    for(const i of [0,5])sill(m,xs[i],-.226,.337,8.343,t);
    for(const i of [1,3,4])sill(m,xs[i],1.986,.288,4.012,t);
    for(const x of [-5.87,5.64])sill(m,x,0,7.22,.28,t);
    if(m.near){
      for(const s of sides)m.frame(10.512*s,-5.621,PI*.25,()=>{
        rubble(m,0,0,1.264,1.255,t-.04,t+.067,grey,true);
        seat(m,0,0,t+.067,.871,true);
      });
      for(const i of [1,2,3,4])
        rubble(m,xs[i]+(i%2?.828:-.824),-.09,.354,1.31,t,t+.108,grey,true);
      // Only short sections of the perimeter remain legible in the grass.
      for(const s of sides)for(let j=0;j<7;j++){
        const x=2.628+j*1.16,k=grain(j,s+2.7);
        if(k<.282)continue;
        rubble(m,s*x,6.124+.083*k,1.087,.3,t-.021,t+.023+.077*k,tint(0xc2bcae,.846+.191*k));
      }
      for(let j=0;j<15;j++){
        const u=grain(j,8),v=grain(6,j);
        if(u>.15)m.turf(()=>tuft(m,(u-.5)*18,5.729*v-3.113,t));
      }
    }
    stairs(m,-.19,6.755,3.82,.853,3,t,y);
  });
}

// The modern approach crosses Sinbong Gate and continues over the
// stream. Its full road width stays on the terrain. Omit buried seats,
// including the south-east corner occupied by the small present building.
function sinbong(m) {
  const y=-10.2;
  const path=(x,z,a,b)=>{
    const r=Math.min(Math.abs(x-44),Math.abs(z-224)*.61+2.6);
    return tint(blend(0xd2bea0,0x828348,.178*(r-3)+.118*(a-.5)),.949+.09*b);
  };
  function strip(a,b,x,u,v,sign){
    courtField(m,(a+b)*.5,(u+v)*.5,b-a,v-u,y,0x938957,1.24,[1.92,path],'sod',u===235.74?14:15);
    for(let i=0;i<2;i++){
      const t=y-.099*(i+1);
      courtField(m,x+sign*(i+.5)*.176,(u+v)*.5,.176,v-u,t,0xbca17b,.716,[2.25,path],'dust',sign>0?2:8);
    }
  }
  strip(28.93,38.389,38.389,217.8,243.8,1);
  strip(49.405,66.93,49.405,217.8,235.74,-1);
  strip(49.405,51.313,49.405,235.74,243.8,-1);
  const xs=bays(47.93-13.389,[3.15,4.329,3.822,4.262,3.89,4.146,3.179]);
  const zs=bays(230.8-6.237,[3.368,3.039,2.85,3.216]);
  grid(m,xs,zs,['OO..OOOO','xO..OxxO','xx....xx','.x..OOxx','....x...'],y,1.107);
  for(const i of [0,1,6,7])sill(m,xs[i],228.92,.34,8.69,y);
  sill(m,55.216,233.82,10.95,.3,y);
  if(!m.near)return;
  rubble(m,37.867,233.781,.772,1.386,y-.01,y+.136,grey,true);
  for(const i of [4,5,6]){
    const x=xs[i];
    rubble(m,x-.818,233.68,.432,1.39,y-.012,y+.154,grey,true);
    rubble(m,x+.863,233.68,.366,1.38,y-.012,y+.112,grey,true);
  }
  // Conifers visible in the photograph of the surviving footings.
  for(const [x,z,h] of [[30.421,219.27,8.21],[34.612,219.73,6.79],[36.97,221.32,8.51],
    [53.613,219.54,7.89],[57.386,218.88,6.89],[64.501,220.11,8.32]])
    gatePine(m,x,z,y,h);
}

// Earthen approaches continue the walk down to the surrounding sampled
// terrain. The short contact bands have no separate visible risers.
function slope(m,x,z,angle,w,d,top,low,earth=false) {
  m.frame(x,z,angle,()=>{
    const drop=top-low;
    const base=earth?0xa68968:0x88904f;
    const draw=()=>soilField(m,0,d/2,w,d,(top+low)/2,earth?'fill':'sod',base,1.722,null,-drop/d);
    if(earth)draw();
    else m.turf(draw);
    if(m.near){
      const n=Math.max(2,Math.ceil(drop/.139));
      for(let i=0;i<n;i++)m.tread(0,d*(i+.5)/n,w,d/n,top-drop*(i+.5)/n);
      for(const s of sides){
        const a=s*w/2;
        slabFace(m,[a,top,0],[a,low,d],[a,low-.249,d],[a,low-.249,0],0x948267,'fill');
      }
    }
  });
}

// Receding patches of turf and exposed rammed earth interrupt the
// weathered stonework at the high shelf behind the western courts.
function highShelf(m) {
  const shade=(u,v,a,b)=>{
    const r=Math.abs((v+155)*cos(7.1*DEG)-(u-7.5)*sin(7.1*DEG));
    const c=blend(0x788549,0xb2946d,7.922-r+.75*a);
    return tint(c,.885+.139*b+.08*a);
  };
  courtField(m,6,-151,90,36,4.2,0x8c8a52,4.14,[2.88,shade],'sod',11);
  slope(m,1.694,-169,PI,58.33,2.284,4.2,3.824);
  slope(m,-39,-164.26,quarter,6.544,1.398,4.2,3.774);
  slope(m,51,-157.32,-quarter,11.653,1.627,4.2,3.774);
  if(!m.near){
    masonry(m,[-39,-133],[51,-133],.06,4.2,0xa69272,5.5);
    return;
  }
  const n=33;
  const field=list(n+1,i=>{
    const x=-39+90*i/n;
    const a=grain(i,18);
    const z=.35+.76*a;
    const y=3.292+.529*sin(i*1.127)+.351*a;
    return [[x,4.2,-133],[x,y,-133+z],[x,y-.461,-133+z+.207]];
  });
  for(let i=0;i<n;i++){
    const [a,b,c]=field[i],[u,v,w]=field[i+1],q=grain(i+.3,15);
    const fill=tint(0xb09b71,.834+.186*q);
    m.turf(()=>slabFace(m,a,u,v,b,tint(moss,1.193-.227*q),'sod',i%2));
    slabFace(m,b,v,w,c,fill,'fill',i%2);
    const end=p=>[p[0],.06,p[2]-.163];
    slabFace(m,c,w,end(w),end(c),tint(0xac9882,.93+.106*q),'wall',i%2);
    if(q<.377)continue;
    const r=(c[0]+w[0])/2,t=(c[1]+w[1])/2,z=(c[2]+w[2])/2;
    rubble(m,r,z,2.211,.653,t-.451,t+.116,0xbaaa93);
    if(q>.623)m.turf(()=>tuft(m,r-.583,z-.312,t+.231));
  }
  for(const k of [0,n]){
    const [a,b,c]=field[k];
    slabFace(m,a,b,c,[a[0],c[1],a[2]],0x9c8664,'fill');
    slabFace(m,[a[0],c[1],a[2]],c,[c[0],.06,c[2]-.163],[a[0],.06,a[2]],0xad9a79,'wall');
  }
  // The broken retaining lip is too steep to use as a staircase.
  m.rect(6,-132.431,90,1.138,4.14);
}

// The photographed front of 2-1 has a projecting stone apron, two
// damaged steps and an interrupted return. Its individual bay lengths
// and the extent left exposed in the model are estimated from figure 8.
function secondCourt(m) {
  m.frame(-30.61,-114.19,9.73*DEG,()=>{
    const y=1.048,h=1.437;
    const soil=(u,v,a,b)=>tint(blend(0x9e7758,0xb79971,.118*v+.506*a),.9+.169*b);
    courtField(m,0,0,22.74,21.96,y,0x998360,.814,[1.914,soil],'fill');
    slope(m,-11.37,2.64,quarter,9.624,1.253,y,.736,true);
    slope(m,11.37,2.641,-quarter,9.144,.841,y,.918,true);
    slope(m,-.921,10.98,0,7.5,1.394,y,.647,true);
    courtField(m,.329,-1.286,16.953,10.216,h,0x9d7f5d,.409,[1.319,soil],'fill');
    m.frame(.018,3.822,0,()=>{
      // The lowest strip extends forwards under the whole stair.
      // Breaks in the second course expose a sloping shoulder on each end.
      const levels=[[.378,.756,2.521,h],[.958,.404,2.938,y+.223],[1.242,.164,3.104,y+.064]];
      for(const [z,d,w,t]of levels){
        m.tread(0,z,w,d,t);
        if(!m.near)m.face([-w/2,t,z-d/2],[w/2,t,z-d/2],[w/2,t,z+d/2],[-w/2,t,z+d/2],grey);
      }
      if(!m.near)return;
      const run=(cuts,front,back,lo,t,tone)=>{
        for(let i=0;i<cuts.length-1;i++){
          const l=cuts[i]+.009,r=cuts[i+1]-.009;
          const q=grain(i,front),c=tint(tone,.869+.234*q);
          const edge=front-.038*q;
          const p=t-(q<.23?.029:.019);
          const top=[[l+.034,t,back+.014],[r-.027,t,back+.014],
            [r-.014,t,edge-.111],[r-.073,p,edge-.029],[l+.087,p,edge-.024],[l+.035,t,edge-.076]];
          const base=[[l,lo,back],[r,lo,back],[r,lo,edge-.079],[r-.049,lo,edge],[l+.03,lo,edge],[l,lo,edge-.071]];
          for(let j=0;j<6;j++){
            const v=(j+1)%6;
            slabFace(m,top[j],top[v],base[v],base[j],tint(c,.907-.052*grain(j,front)),'split',i%2);
            for(const u of [top[j],top[v],[(l+r)/2,t,(edge+back)/2]])
              ruinVertex(m,u,c,'base',(u[0]-l)/(r-l),(u[2]-back)/(front-back));
          }
        }
      };
      run([-1.568,-.554,.503,1.568],1.327,.008,y-.044,y+.064,0xbba588);
      run([-1.472,-.89,.224,1.471],1.161,.028,y+.061,y+.223,0xc4b79f);
      run([-1.011,-.393,.616,1.029],.769,.063,y+.206,h,0xcdbb9b);
      for(const s of sides){
        const p=(u,v,t)=>[u*s,t,v];
        const a=p(1.391,.061,h+.032),b=p(1.099,.059,h+.031);
        const c=p(.837,.824,y+.254),d=p(1.166,.801,y+.236);
        slabFace(m,a,b,c,d,0xc4b299,'base');
        slabFace(m,a,d,p(1.166,.801,y+.209),p(1.391,.061,y+.194),0x9c8c76,'split');
        m.face(a,b,p(1.099,.059,y+.198),p(1.391,.061,y+.194),0xa59179);
      }
    });
    if(!m.near)return;
    // No continuous wall survives above the sill stones of the room.
    const xs=[-6.958,-4.051,-1.317,1.986,4.808,7.571];
    for(const i of [0,2,3,5])seat(m,xs[i],-5.052,h,.71);
    for(const i of [0,3,4])rubble(m,xs[i],2.544,.792,.669,h-.062,h+.084,0xada086,true);
    course(m,.116,-3.919,0,11.21,h,.332,.229);
    course(m,-6.731,-2.311,quarter,5.823,h,.32,.319);
    course(m,7.479,.294,quarter,4.266,h,.362,.543);
    for(const x of [-4.194,4.613])course(m,x,-6.016,0,5.715,h,.312,.256);
    course(m,-9.878,1.226,quarter,11.957,y,.477,.324);
    paving(m,-6.347,5.512,11,7,y,.392,0x91775e);
    paving(m,6.93,4.752,7,3,y,.376,0x987754);
    m.frame(-9.019,-2.683,quarter,()=>paving(m,0,0,22,3,y,.318,0x836853));
    for(const s of sides){
      const z=-2.688;
      masonry(m,[.329+s*8.51,z-3.706],[.329+s*8.51,z+6.513],y-.013,h-.117,0xb7a383,1.85,'split');
    }
    for(const [x,z,w]of [[-3.8,3.859,7.267],[5.153,3.856,7.37],[.345,-6.433,16.869]]){
      masonry(m,[x-w/2,z],[x+w/2,z],y,h-.113,0xbcab96,1.803,'split');
      const a=x-w/2,b=x+w/2;
      slabFace(m,[a,h-.116,z],[b,h-.116,z],[b,h-.085,z-.088],[a,h-.085,z-.088],0xcab598,'base');
    }
  });
}

// Joint field photographs show both dressed granite footings and loose
// stones bedded in soil. Keep missing sections open along the returns.
function course(m,x,z,angle,w,h,depth=.513,loss=.18) {
  m.frame(x,z,angle,()=>{
    const n=Math.round(w/1.474),span=w/n;
    if(!m.near){
      if(w>10.1)m.face([-w/2,h+.1,-.264],[w/2,h+.1,-.264],[w/2,h+.1,.264],[-w/2,h+.1,.264],grey);
      return;
    }
    // Use one contact strip for each unbroken run. The narrow joints
    // disappear under a foot, while the actual gaps stay at ground level.
    let start=-1,sum=0;
    const end=i=>{
      if(start<0)return;
      const len=(i-start)*span;
      m.tread((start+i)*span*.5-w/2,0,len-.129,depth*.791,sum/(i-start));
      start=-1;
      sum=0;
    };
    for(let i=0;i<n;i++){
      const a=(i+.5)*span-w/2;
      const f=grain(x+i,z+.617);
      if(f<loss){end(i);continue;}
      const c=tint(0xbfae99,.891+.169*f);
      const b=.078*cos(2.7*i+z),t=h+.068+.119*grain(i+1.881,x);
      if(start<0)start=i;
      sum+=t;
      if(f>.871){
        rubble(m,a-.206*span,b-.031,span*.46,depth,h-.07,t,c);
        rubble(m,a+.253*span,b+.103,span*.413,depth*.671,h-.04,t-.042,tint(c,.827));
      }else rubble(m,a,b,span-.064,depth*(1.041-.235*f),h-.116,t,c,false,'base',.082);
    }
    end(n);
  });
}

// Square flags survive in short patches. Recessed stone channels have
// pairs of narrow kerbs and a few heavy covers out of alignment.
function paving(m,x,z,n,k,y,size=.392,stone=0x958370) {
  if(!m.near)return;
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){
    const q=grain(x+i,z+j+.33);
    if(q+.15*Math.abs(j-k/2)+Math.abs(i-n/2)*.055>1.043)continue;
    const a=x+(i-n*.5)*size,b=z+(j-k*.5)*size,d=size-.032;
    const h=y+.03;
    const c=tint(stone,.781+.316*grain(b,a));
    slabFace(m,[a,h,b],[a+d,h,b+.018],[a+d-.018,h,b+d],[a,h,b+d],c,'base',i%2);
  }
}

function culvert(m,x,z,length,y,covered=false) {
  if(!m.near)return;
  m.frame(x,z,0,()=>{
    const n=Math.round(length/1.14);
    const step=length/n;
    // A walker straddles the narrow open throat. Lids have their own tops.
    m.tread(0,0,.841,length,y+.098);
    const h=y+.029;
    m.face([-.226,h,-length/2],[.226,h,-length/2],[.226,h,length/2],[-.226,h,length/2],0x5f5146);
    for(let i=0;i<n;i++){
      const q=grain(z+i,x),a=-length/2+step*i,b=a+step-.039,t=y+.09+.041*q;
      for(const s of sides){
        const u=.204*s,v=(.421+.033*q)*s;
        const c=tint(0xb8a78d,.883+.193*grain(i,s+x));
        slabFace(m,[u,t,a],[v,t,a],[v,t,b],[u,t,b],c,'ash',i%2);
        for(const p of [u,v])m.face([p,y,a],[p,y,b],[p,t,b],[p,t,a],tint(c,.713));
      }
      if(covered&&(q>.61||i<3)){
        const angle=.263*(q-.38);
        m.frame(.048*cos(i),a+step*.49,angle,()=>{
          rubble(m,0,0,1.153,step*.829,y+.077,t+.083,0xb3a592,true,'split',.092);
        });
      }
    }
  });
}

// The long face is stepped back at each of three stone courses.
// Some of the capping slabs are broken or entirely missing.
function stoneStage(m,w,d,y,h,pale) {
  const colour=pale?0xb9ae96:0xbcaa8f;
  const soil=(u,v,a,b)=>{
    const patch=.206*sin(u*1.32-v*1.934)+.387*a;
    return tint(blend(0x715844,0xb19b73,patch),.91+.158*b);
  };
  courtField(m,0,0,w,d,h,0x90735a,h-y+.032,[1.494,soil],'fill',m.near?0:15);
  if(!m.near)return;
  for(let j=0;j<4;j++)m.frame(0,0,j*quarter,()=>{
    const length=j%2?d:w,z=(j%2?w:d)/2;
    for(let k=0;k<3;k++){
      const lo=y+(h-y)*k/3,hi=y+(h-y)*(k+1)/3;
      const lip=.112-.046*k;
      const edge=z+lip;
      const n=Math.round(length/(1.549+.211*k));
      const bounds=list(n+1,i=>(i/n-.5)*(length+2*lip)+(i>0&&i<n?.526*(grain(i,j+k)-.5):0));
      for(let i=0;i<n;i++){
        const q=grain(i+d+k,j+1);
        const a=bounds[i],b=bounds[i+1];
        const c=tint(colour,.885+.208*q);
        const missing=k===2&&q<.286;
        const l=missing?.053:0;
        const t=hi+(k===2?.02+.09*grain(j,i):0);
        const top=missing?hi-.114:t;
        slabFace(m,[a,lo,edge],[b,lo,edge],[b-.038,top,edge-l],[a,top,edge-l],c,'split',i%2);
        m.face([b,lo,edge],[b-.038,top,edge-l],[b,top,edge],[b,lo,edge-.038],0x84735e);
        if(k<2){
          m.face([a,hi,edge],[b-.038,hi,edge],[b-.038,hi,edge-.046],[a,hi,edge-.046],tint(c,1.068));
        }else if(!missing){
          const inner=edge-.391;
          slabFace(m,[a,t,edge],[b-.038,t,edge],[b-.058,t,inner],[a+.027,t,inner],tint(c,1.085),'base');
          m.face([a+.027,t,inner],[b-.058,t,inner],[b-.058,h,inner],[a+.027,h,inner],tint(c,.788));
          for(const [u,v] of [[a,a+.027],[b-.038,b-.058]])
            m.face([u,t,edge],[v,t,inner],[v,h,inner],[u,h,edge],tint(c,.883));
        }else{
          slabFace(m,[a,top,edge-l],[b-.038,top,edge-l],[b-.038,h,z-.022],[a,h,z-.022],0x876b50,'fill');
        }
      }
    }
  });
}

// Dressed stones outline the five empty altar bases. A sloping outer
// moulding and square mortises distinguish them from the two shallow
// instrument bases in the earth south of the other platform.
function socketBase(m,x,z,w,d,y,inset) {
  const h=y+(inset?.132:.156),lip=inset?.146:.239;
  const c=inset?0xafa186:0xc8bba3;
  const loop=(p,t)=>sides.flatMap(s=>[[s*(w/2-p)+x,t,z+s*(d/2-p)],[-s*(w/2-p)+x,t,z+s*(d/2-p)]]);
  const link=(a,b,col,key)=>{
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      slabFace(m,a[i],a[j],b[j],b[i],tint(col,.913+.149*grain(i,z+x)),key,i%2);
    }
  };
  const base=loop(0,y-.024),rim=loop(.043,h),inside=loop(lip,h);
  link(base,loop(0,h-.051),tint(c,.857),'split');
  link(loop(0,h-.051),rim,tint(c,1.1),'ash');
  if(inset)link(rim,inside,c,'base');
  else{
    // Recess the mortises into the dressed rim. The centres and widths
    // are interpretive. The archive specifies square sockets and moulding.
    const at=(u,t,v)=>[x+u,t,z+v];
    const flat=(l,r,a,b,t,col)=>slabFace(m,at(l,t,a),at(r,t,a),at(r,t,b),at(l,t,b),col,'base');
    for(const s of sides){
      const a=(d/2-.043)*s,b=(d/2-lip)*s;
      const r=w/2-.043,q=w/2-lip;
      const center=s*(w/2-.516),l=center-.063,e=center+.063;
      const c0=(a+b)/2+s*.064,c1=(a+b)/2-s*.064;
      slabFace(m,at(-r,h,a),at(l,h,a),at(l,h,b),at(-q,h,b),c,'base');
      slabFace(m,at(e,h,a),at(r,h,a),at(q,h,b),at(e,h,b),tint(c,.96),'base');
      slabFace(m,at(r*s,h,a),at(r*s,h,-a),at(q*s,h,-b),at(q*s,h,b),tint(c,1.042),'base');
      flat(l,e,a,c0,h,c);
      flat(l,e,c1,b,h,c);
      const p=h-.078;
      flat(l,e,c0,c1,p,0x5f5343);
      for(const u of [l,e])m.face(at(u,h,c0),at(u,h,c1),at(u,p,c1),at(u,p,c0),0x9f8b74);
      for(const v of [c0,c1])m.face(at(l,h,v),at(e,h,v),at(e,p,v),at(l,p,v),0x95866b);
    }
  }
  link(inside,loop(lip,h-.093),tint(c,.752),'split');
  slabFace(m,...loop(lip,h-.093),inset?0x887660:0x887056,inset?'ash':'fill');
  m.tread(x,z,w,d,y+.091);
}
// Excavation group 3. The paired sizes follow the two excavation
// inventories. Position, surviving height and the broken upper courses
// are interpreted from the joint field photographs and the plan.
function pairedStages(m) {
  m.frame(-61.9,-121.2,10.8*DEG,()=>{
    const floor=.814;
    const earth=(u,v,a,b)=>{
      const edge=Math.abs(u)*.048+Math.abs(v)*.017-.83;
      return tint(blend(0x8e6e56,0xb49a72,.48*a+edge),.851+.246*b);
    };
    courtField(m,0,0,34.34,40.72,floor,0xa28967,.489,[1.948,earth],'fill');
    slope(m,0,20.36,0,28.12,1.452,floor,.677,true);
    for(const s of sides)slope(m,17.17*s,-.592,-s*quarter,22.626,1.092,floor,.674,true);
    // The northern terrace is preserved in short staggered lengths.
    const lengths=[[-10.475,8.67],[-2.22,7.461],[7.49,10.7]];
    for(const [x,w]of lengths){
      const t=floor+.863+.694*grain(x,w);
      const z=-19.681-.331*grain(x+.2,w);
      courtField(m,x,z,w,1.026,t,0x9b8463,t-.526,[1.848],'fill');
      slope(m,x,z-.513,PI,w,3.752,t,.856,true);
      if(m.near){
        for(let i=0;i<6;i++){
          const h=t+.093+.262*grain(z,i);
          const a=x+(i-2.5)*w/6;
          rubble(m,a,z,w/6-.024,.896,t-.073,h,tint(0xbba88e,.75+.252*grain(x,i)));
        }
      }
    }
    // Northern footprint, usually identified with Gyeongnyeong Hall.
    m.frame(0,-10.68,0,()=>{
      const h=floor+.753;
      stoneStage(m,22.67,10.15,floor,h,true);
      for(const s of [-1,0,1])stairs(m,s*7.78,5.075,1.984,1.431,4,h,floor);
      if(!m.near)return;
      const xs=[-9.852,-5.93,-2.053,2.077,6.04,9.829];
      for(let i=0;i<5;i++)socketBase(m,(xs[i]+xs[i+1])*.5,-2.765,2.838,2.292,h,false);
      for(const x of xs){
        seat(m,x,3.286,h,1.146);
        seat(m,x,-3.871,h,.833);
      }
      for(const s of sides){
        for(const z of [-1.438,1.081])seat(m,s*9.851,z,h,.989);
        course(m,10.706*s,-.178,quarter,7.91,h,.373,.271);
      }
      course(m,-.12,-4.368,0,20.514,h,.372,.167);
      for(const [x,w]of [[-7.88,2.71],[-4.61,1.314],[-.73,1.429],[4.18,2.117],[8.99,.886]]){
        rubble(m,x,3.335,w,.408,h-.028,h+.068,0xbcae96);
      }
    });
    // Southern stage. The field photograph shows four columns and
    // three rows of bases. Retain all three stair positions and the
    // paired recessed fittings outside, with gaps in the blue flagging.
    m.frame(0,6.784,0,()=>{
      const h=floor+.538;
      stoneStage(m,18.8,10.08,floor,h,false);
      stairs(m,0,5.04,2.072,1.142,3,h,floor);
      for(const s of sides)m.frame(s*9.4,2.519,-s*quarter,()=>stairs(m,0,0,1.667,1.086,3,h,floor));
      if(!m.near)return;
      const xs=[-7.685,-2.625,2.593,7.642];
      for(const z of [-3.636,-.031,3.544])for(const x of xs){
        const w=1.273-.248*grain(z,x+1.081);
        seat(m,x,z,h,w);
      }
      for(const s of sides){
        socketBase(m,5.48*s,8.304,2,.9,floor,true);
        paving(m,4.39*s,5.936,12,3,floor,.396,0x87837c);
        m.frame(10.178*s,-1.626,quarter,()=>paving(m,0,0,12,3,floor,.396,0x838480));
        course(m,s*8.606,-1.883,quarter,4.975,h,.286,.428);
      }
    });
    if(!m.near)return;
    for(const s of sides){
      course(m,s*12.981,-.37,quarter,32.15,floor,.442,.32);
      culvert(m,s*14.713,-.325,32.283,floor,s<0);
      course(m,s*7.18,16.946,0,10.073,floor,.431,.411);
      for(let i=0;i<7;i++){
        const z=-14.982+i*4.9;
        if(grain(s,i)>.287)seat(m,s*15.928,z,floor,.799);
      }
    }
    paving(m,.126,15.016,13,4,floor,.43,0x847f78);
  });
}

// Low open court in group 1. Surviving covers and paving follow the
// photographs of the north edge. In the gateway to the south only
// isolated pads are exposed. Others are marked by changes in the soil.
function firstCourt(m) {
  const x=7.4,z=-97.5,theta=8.78*DEG;
  const shade=(u,v,a,b)=>{
    const h=(u-x)*cos(theta)+(v-z)*sin(theta);
    const k=-(u-x)*sin(theta)+(v-z)*cos(theta);
    const margin=Math.min(18.343-Math.abs(h),15.468-Math.abs(k));
    const soil=tint(blend(0xa77d59,0x947158,.287*a+.258*b+.339*cos(.28*h+.413*k)),.952+.123*b);
    return blend(soil,0x8a924f,.317-.241*margin+.49*a);
  };
  const y=1.15;
  courtField(m,7.8,-97.8,47,42,y,0xa18a56,2,[1.927,shade],'fill');
  slope(m,-15.7,-100.02,quarter,12.633,1.343,y,.872,true);
  slope(m,4.2,-76.8,0,19.372,1.832,y,.859,true);
  slope(m,8.447,-118.8,PI,21.451,1.727,y,.894,true);
  m.frame(x,z,theta,()=>{
    const h=y+.181;
    course(m,-18.736,-.46,quarter,31.761,y,.569,.235);
    course(m,18.772,-.478,quarter,31.647,y,.515,.317);
    const rule=(a,b,q,t=y)=>course(m,(a+b)*.5,q,0,b-a,t,.559);
    rule(-17.881,-2.897,14.774);
    rule(3.122,17.849,14.774);
    rule(-15.265,14.635,-6.489);
    rule(-17.413,-6.554,8.833);
    rule(7.163,17.71,8.833);
    courtField(m,-.03,-12.47,29.47,5.7,h,0x966f53,.214,[1.584],'fill');
    stairs(m,.213,-9.62,3.244,.637,1,h,y);
    // A shallow worn return at each side of a fragmentary porch.
    for(const s of sides){
      m.frame(s*2.516,15.745,quarter,()=>course(m,0,0,0,2.153,y,.514,0));
      course(m,s*16.1,-.895,quarter,23.136,y,.372,.473);
    }
    if(!m.near)return;
    for(let i=-3;i<=3;i++)for(const k of [-1,1]){
      const a=i*3.926,b=-12.42+1.961*k;
      if(i===2&&k<0||i===-3&&k>0)continue;
      rubble(m,a,b,1.309,.927,h-.065,h+.074+.035*grain(i,k),0xbfac92,true);
    }
    culvert(m,-17.489,-2.357,26.213,y,true);
    culvert(m,17.664,-.52,26.765,y);
    m.frame(.041,-8.075,quarter,()=>culvert(m,0,0,30.242,y,true));
    paving(m,-5.76,-12.022,10,3,h,.334,0x926e4e);
    paving(m,-10.557,-4.643,13,4,y);
    paving(m,15.102,6.165,5,6,y);
    for(const [x,z,w,d] of [[-16.15,12.18,.964,.983],[-14.087,10.866,.832,.71],[8.694,10.625,1.139,.761],
      [12.107,12.154,.634,.812],[16.558,-12.32,.874,.845],[-16.328,-12.16,.864,.69]])
      rubble(m,x,z,w,d,y-.027,y+.127,grey,true);
    for(const [a,b]of [[-12.11,11.615],[-8.123,11.654],[-4.274,11.634],[4.298,11.659],[7.929,11.698],[12.052,13.146]]){
      const n=10;
      const at=i=>{
        const r=.692+.108*grain(i%n+a,b);
        return [a+r*cos(i*TAU/n),y+.031,b+r*sin(i*TAU/n)];
      };
      for(let i=0;i<n;i++)m.tri(at(i),at(i+1),[a,y+.048,b],tint(0x746250,.905+.157*grain(a,i)));
    }
    for(let i=0;i<3;i++){
      const z=15.048+i*.376;
      for(const s of sides)rubble(m,s*1.091,z,2.132,.341,y-.038,y+.176-.059*i,grey,true);
    }
  });
}

function westExcavation(m) {
  // The six stretches on the high shelf retain the offsets read from
  // map 6. Partial walls and scattered stones leave the unexposed areas
  // open. There is no evidence for a regular grid over the whole site.
  highShelf(m);
  m.frame(7.5,-149,7.1*DEG,()=>{
    const y=4.2;
    const stretch=(x,z,w,d,rows)=>{
      course(m,x,z-d*.5,0,w,y,.508,.234);
      course(m,x+.387,z+d*.5,0,w-.822,y,.379,.453);
      course(m,x+w*.5,z,quarter,d-.923,y,.437,.329);
      if(!m.near)return;
      const xs=list(rows[0].length,i=>x+(w-1.89)*(i/(rows[0].length-1)-.5));
      const zs=list(rows.length,i=>z+(d-1.91)*(i/(rows.length-1)-.5));
      grid(m,xs,zs,rows,y,.826);
    };
    stretch(-37.77,-5.71,12.65,6.11,['.x.s','s..x']);
    stretch(-20.63,-9.11,20.42,10.98,['..xs.xx','x.....x','s..x..x','..s..xs']);
    stretch(-2.94,-5.71,7.67,10.24,['..x','s..','s..']);
    stretch(8.66,-4.88,12.88,7.04,['x...s','....x','xs...']);
    stretch(22.82,-2.82,13.53,7.37,['..x.x','sx..x','x..s.']);
    stretch(34.21,-2.63,6.58,6.11,['x.s','..x']);
    if(m.near){
      paving(m,-26.28,-9.93,11,6,y);
      paving(m,7.5,-5.28,8,6,y);
      culvert(m,-8.387,-6.43,17.864,y,true);
    }
  });
  firstCourt(m);
  secondCourt(m);
  pairedStages(m);
  courtField(m,-44,32,32,28,-6,0x83864e,1.19,[2.65]);
  slope(m,-42.11,46,0,18.31,1.966,-6,-6.352);
  slope(m,-60,29.51,quarter,12.687,1.471,-6,-6.337);
  m.frame(-44,32,-39.2*DEG,()=>{
    const y=-6;
    course(m,-7.04,0,quarter,14.76,y,.42,.345);
    course(m,6.84,.07,quarter,13.21,y,.43,.518);
    course(m,-.095,-7.47,0,12.963,y,.363,.234);
    if(m.near){
      grid(m,[-5.3,-1.7,1.78,5.4],[-5.83,-1.84,2.31,6.23],['s..s','...x','x...','.x.s'],y,.74);
      paving(m,-2.411,-3.622,9,3,y);
    }
  });
}

function greatStairs(m) {
  // Four sets of 33 steps in the 60 m front. The positions of individual
  // joints, the flight widths and the side wall heights are estimates.
  const foot=-7.8;
  const shade=(x,z,a,b)=>{
    const width=Math.max(0,1-Math.abs(z-140)*.071)*9.34;
    const turf=(Math.abs(x-46)-6.3-width)*.13+.13*sin(x*.46+z*.73)+.23*(a-.5);
    const soil=blend(0xd1b795,0x928b57,turf);
    return tint(soil,.936+.124*b-.033*cos(.343*x+.195*z));
  };
  // Stop the lower court at the last riser. The ground hidden behind
  // the staircases is not a second, lower walking surface.
  courtField(m,46,158.71,60,42.58,foot,0xb69970,1.3,[2.09,shade],'dust',10);
  // The walking strip descends by 30 cm onto the existing approach.
  if(m.near)soilField(m,46,181.52,60,3.04,foot-.162,'dust',0xb69970,1.83,shade,-.324/3.04);
  else m.face([16,foot,180],[76,foot,180],[76,foot-.324,183.04],[16,foot-.324,183.04],0x978461);
  for(let i=0;i<3;i++)m.tread(46,180+3.04*(i+.5)/3,60,3.04/3,foot-.108*(i+.5));
  for(const s of sides){
    stairs(m,46+25.71*s,125.2,7.86,12.22,33,0,foot,true);
    stairs(m,46+8.035*s,125.2,7.17,12.22,33,0,foot,true);
    const x=46+16.7*s;
    facing(m,x,125.2,9.44,-3.99,0);
    bank(m,x-4.72,x+4.72,125.2,11.49,-3.91,-6.51);
    facing(m,x,136.69,9.44,foot,-6.51);
    courtField(m,x,137.055,9.44,.73,foot,0xb19669,.396,[1.51,shade],'dust',0);
  }
  bank(m,41.91,50.09,125.2,12.22,0,foot);
  // The present inscription stones share a shallow apron between the
  // middle flights. Photographs from before inscription show fewer signs.
  courtField(m,46,138.4,8.13,1.924,foot+.137,0xe0d4bf,.137,[1.05],'ash');
  m.frame(46,138.2,0,()=>markers(m,foot+.137));
  if(m.near){
    for(let i=0;i<9;i++)block(m,42.4+i*.9,139.24,.868,.233,foot+.136,foot+.186,tint(limestone,.894+.11*variation(i,4)),.033);
    for(const s of sides){
      const x=46+s*16.7;
      for(let j=0;j<8;j++){
        const v=variation(j,x),z=125.98+v*.92;
        crown(m,x+s*(1.23+j*.398),z,-4.32-(z-126)*.23,.54+.264*v,.829+.594*v,
          j*.357,tint(0x516837,.83+.31*v));
      }
      for(let i=0;i<21;i++){
        const z=139.71+38.9*variation(i+.38,s);
        const u=46+s*(15.82+13.26*variation(i+.13,z));
        m.turf(()=>tuft(m,u,z,foot));
      }
    }
  }
  for(const [x,z,h,fir] of [[16.86,146.41,12.8],[26.36,138.92,10.93,true],[32.21,141.55,13.78],
    [62.73,141.47,13.44],[74.41,153.17,12.39,true],[21.74,169.47,10.34],
    [25.97,158.76,14.16],[66.87,161.82,14.84]])
    tallTree(m,x,z,foot,h,x*.22,fir);
}

// Excavation group 10, immediately south-east of group 6. The archive
// describes a 10.50 by 12.65 m stair with a 5.07 m rise and exposed fill.
// Only the eight lower risers are legible in the excavation report.
// Displaced blocks, drain profile, orientation and access are estimated.
function westernFlight(m) {
  m.frame(16,8.1,quarter,()=>{
    const drop=5.07,run=10.5,half=6.325;
    const lower=(x,z,a,b)=>{
      const wear=Math.max(0,1-Math.abs(x-.63*cos(z*.723))*.172);
      return tint(blend(0x7e8845,0xb49a73,.229+a*.414+.348*wear),.92+.183*b);
    };
    courtField(m,0,17.91,24.96,14.82,-drop,0x9f895b,1.12,[1.873,lower],'sod',14);
    for(let i=0;i<2;i++){
      const a=25.32+.438*i;
      courtField(m,0,a+.219,24.96,.438,-drop-.09*(i+1),0xb39570,.83,[2.14,lower],'sod',4);
    }
    if(!m.near){
      m.face([-half,0,0],[half,0,0],[half,-drop,run],[-half,-drop,run],grey);
      for(const s of sides){
        const a=half*s;
        m.tri([a,0,0],[a,-drop,run],[a,-drop,0],0x92816a);
        m.face([a,0,0],[s*12.48,0,0],[s*12.48,-drop,run],[a,-drop,run],0x8d8457);
      }
      return;
    }
    // The 2018 investigation found only the bottom eight steps in
    // relatively good condition. Above them, expose the fill, fallen
    // treads and timber-free soil of the excavation photograph.
    const crest=6.73,fall=3.108,n=8,d=(run-crest)/n,h=(drop-fall)/n;
    const grade=z=>z<crest?-fall*z/crest:-fall-(z-crest)*(drop-fall)/(run-crest);
    const soil=(x,z,a,b)=>{
      const edge=Math.abs(x)/half;
      return tint(blend(0x977657,0xb99876,.31*a+.65*edge+.131*sin(.83*z)),.814+.294*b);
    };
    soilField(m,0,crest/2,half*2,crest,-fall/2,'fill',0x987857,.872,soil,-fall/crest);
    // These short horizontal contact bands make the eroded central
    // path walkable. Only the eight actual lower risers are drawn.
    const ramps=23;
    for(let i=0;i<ramps;i++)m.tread(0,(i+.5)*crest/ramps,half*2,crest/ramps,-fall*(i+.5)/ramps);
    slabFace(m,[-half,-fall-.052,crest],[half,-fall-.052,crest],
      [half,-drop-.09,run],[-half,-drop-.09,run],0x786043,'fill');
    for(let j=0;j<n;j++){
      const z=crest+j*d,t=-fall-h*j;
      const cuts=[-half,-5.17+.813*grain(2,j),-3.25+.516*grain(3,j),-1.786+.754*grain(j,4),
        .127+.745*grain(j,7),1.905+.527*grain(j,5),3.522+.36*grain(j,1),4.932+.274*grain(1,j),half];
      const row=(i,f)=>{
        const x=cuts[i],q=grain(i,j+1);
        return [x,t+Math.max(0,Math.abs(x)-1)*.064*(q-.547)-f,z];
      };
      const land=(i,x,g,v)=>[x,row(i,v)[1],z+d*g];
      for(let i=0;i<cuts.length-1;i++){
        const q=grain(i,j+.3),l=cuts[i],r=cuts[i+1];
        const a=l+.013,b=r-.014;
        const c=tint(blend(0xb49b7c,0xddc8aa,grain(i+.8,j)),.816+.25*q);
        if(i===5||(j<2&&(i===1||i===7))||i===0&&j===4){
          slabFace(m,[l,t,z],[r,t,z],[r,t-h,z+d],[l,t-h,z+d],tint(0x946e4c,1.093-.18*q),'fill',i%2);
          continue;
        }
        const set=(id,x,k)=>{
          const v=.152+.107*k;
          return [land(id,x,0,0),land(id,x,1-v,0),land(id,x,1,.044+.031*k),[x,t-h,z+d]];
        };
        const p=set(i,a,grain(i,j)),e=set(i+1,b,grain(i+1,j));
        for(let k=0;k<3;k++){
          slabFace(m,p[k],e[k],e[k+1],p[k+1],
            tint(c,k===1?1.149:k?.808:1),k===2?'split':'step',i%2);
        }
        m.face(p[0],p[2],p[3],[a,t-.266,z],tint(c,.638));
        m.face(e[0],e[2],e[3],[b,t-.266,z],tint(c,.732));
        if(i>0){
          m.face([l-.014,t-.097,z],[a,t-.097,z],[a,t-h,z+d],[l-.014,t-h,z+d],0x735741);
        }
      }
      m.tread(0,z+d*.321,half*2,d*.642,t);
      m.tread(0,z+d*.821,half*2,d*.358,t-.089);
    }
    // The surviving blocks have rolled in several directions, including
    // long canted cheek stones. Their ends stay in the fill.
    const fallen=(x,z,w,d,lift,angle,tilt,seed)=>{
      m.frame(x,z,angle,()=>{
        const c=tint(blend(0xad9679,0xe1d2ba,grain(x+seed,z)),.856+.173*grain(seed,x));
        const h=grade(z)+lift;
        const forward=-.187-.236*grain(x,z);
        const k=.048+.113*grain(z,seed);
        const shape=[[-.5+k,-.5],[.36,-.5],[.5,-.34],[.5,.36],[.37,.5],[-.373,.5],[-.5,.368],[-.5,-.191]];
        const point=(i,level)=>{
          const [u,v]=shape[i];
          const a=u*w,b=v*d,q=grain(x+i,z);
          const up=h+a*tilt+b*forward+.056*(q-.417);
          if(level===1)return [a*.892,up,b*.838];
          if(level===0)return [a,up-.067-.059*q,b];
          return [a*.94,Math.min(up-.153,grade(z+a*sin(angle)+b*cos(angle))-.213),b*.98];
        };
        for(let i=0;i<8;i++){
          const j=(i+1)%8;
          const p=point(i,1),e=point(j,1);
          slabFace(m,point(i,-1),point(j,-1),point(j,0),point(i,0),tint(c,.696+.184*grain(i,x)),'split');
          m.face(point(i,0),point(j,0),e,p,tint(c,.939+.162*grain(i,z)));
          for(const u of [p,e,[0,h+.021,0]])ruinVertex(m,u,c,'base',.5+u[0]/w,.5+u[2]/d);
        }
        const kSteps=Math.abs(tilt)*w>.379?3:1;
        for(let i=0;i<kSteps;i++){
          const u=w*((i+.5)/kSteps-.5);
          const top=h+u*tilt;
          if(top>grade(z+u*sin(angle)))m.tread(u,0,w*.866/kSteps,d*.817,top);
        }
      });
    };
    const blocks=[
      [-5.71,8.976,2.386,.706,.427,-1.289,.326],[-4.676,8.35,1.843,.528,.379,.22,-.21],
      [-4.185,6.818,2.121,.56,.229,.446,-.098],[-2.487,6.223,1.864,.687,.406,.112,.149],
      [-1.935,5.227,1.298,.929,.537,-.516,.083],[-4.72,4.813,2.383,.663,.671,.043,-.316],
      [-5.741,3.56,1.695,.718,.45,-.957,.329],[-2.65,2.331,1.338,.604,.286,.576,-.067],
      [-4.689,1.524,2.088,.662,.46,.042,-.109],
      [1.86,5.802,1.068,.73,.312,.349,.263],[2.675,4.945,2.239,.744,.417,.042,-.108],
      [2.718,3.712,1.495,.719,.489,-.144,.032],[4.664,4.663,2.752,.778,.89,.578,-.385],
      [4.246,3.437,1.731,.842,.271,-.214,-.053],[2.06,2.496,1.461,.589,.331,-.401,.123],
      [5.242,1.957,2.046,.663,.416,.113,.148],[5.884,7.373,2.481,.512,.385,1.347,-.326]
    ];
    for(const [i,args]of blocks.entries())fallen(...args,i);
    // The southern drain is covered on the slope. Only a short mouth is
    // visible in this interpretation, framed by broken slabs and baulks.
    for(const s of sides){
      const u=2.946+s*.825;
      const point=(j,v)=>{
        const z=4.415+j*.891;
        const x=u+v*(.886+.342*grain(j,s))+.088*sin(j*1.772)-.104*(run-z);
        const y=grade(Math.min(z,run))+.274+.064*cos(j*1.392);
        return [x,y,z];
      };
      for(let j=0;j<7;j++){
        const a=point(j,-.332),b=point(j,.332),c=point(j+1,.332),e=point(j+1,-.332);
        const base=([x,y,z])=>[x,y-.562,z];
        slabFace(m,a,b,c,e,tint(0x997952,.861+.168*grain(j,s)),'fill',j%2);
        for(const [p,q]of [[a,e],[b,c]])slabFace(m,p,q,base(q),base(p),0x88674a,'fill');
        m.tread((a[0]+c[0])/2,(a[2]+c[2])/2,.651,.891,(a[1]+c[1])/2);
        if(j===6)m.face(e,c,base(c),base(e),0x826345);
      }
    }
    const z=10.55;
    const low=-drop;
    m.face([2.463,low,z],[3.424,low,z],[3.424,low+.347,z],[2.463,low+.347,z],0x4c3f33);
    for(const x of [2.519,3.358])rubble(m,x,z,.267,.451,low-.073,low+.308,0xaa8e72,true);
    rubble(m,2.955,z-.167,1.346,.651,low+.287,low+.462,0xbba487,true,'split',.076);
    // Loose packing stones visible between the largest sections.
    for(const s of sides)for(let i=0;i<78;i++){
      const x=s*(1.498+4.581*grain(i+7,s));
      const z=.313+6.516*grain(s*.6,i+3);
      const y=grade(z);
      if(blocks.some(([u,v,w,d])=>Math.abs(x-u)<.372*w&&Math.abs(z-v)<d*.452))continue;
      const large=i%4===0;
      const r=(large?.287:.142)+.264*grain(i+s*.761,12);
      const col=tint(0xc8ab84,.762+.412*grain(x,z));
      const at=(j,up)=>{
        const a=j*TAU/5+i*1.329,q=grain(i,j%5);
        const u=r*cos(a),v=.856*r*sin(a);
        return up?[x+u*(.379+.384*q),grade(z+v*.43)+r*(.287+.381*q),z+v*.594]
          :[x+u,grade(z+v)-.239,z+v];
      };
      const top=[x+.133*r,y+r*(large?.73:.536),z-.117*r];
      for(let j=0;j<5;j++){
        const a=at(j,true),b=at(j+1,true);
        const c=tint(col,.845+.189*grain(i,j));
        if(large){
          m.face(at(j,false),at(j+1,false),b,a,tint(c,.814));
          m.tri(a,b,top,tint(c,1.17));
        }else m.tri(at(j,false),at(j+1,false),top,c);
      }
      if(large&&r>.387)m.tread(x,z,r*1.17,r*1.036,top[1]-.084);
    }
    for(const s of sides){
      const a=s*half;
      // A broken front exposes two or three courses of rubble and
      // the receding core of the wall. Keep the lower inspection edge.
      const extent=12.48-half;
      const k=7;
      const broken=list(k+1,i=>{
        const x=s*(half+extent*i/k);
        const z=1.237+.27*i+1.316*grain(i+2,s);
        const y=-.844-.821*grain(i,s)-.12*i;
        return [[x,-.013,.006],[x,y,z],[x,-drop,run]];
      });
      for(let i=0;i<k;i++){
        const [up,cap,foot]=broken[i],[back,lip,base]=broken[i+1];
        slabFace(m,cap,lip,base,foot,tint(0xa18c62,.913+.189*grain(i,s)),'fill',i%2);
        slabFace(m,up,back,lip,cap,tint(0x9d8f67,1.093-.214*grain(i+2,s)),'fill',i%2);
        // Larger remnants collect against the high part of the bank.
        // Only scattered smaller fragments reach the apron.
        for(let j=0;j<7;j++){
          const p=grain(j+7*s,i+.441);
          if(p<.168+j*.048&&j>1)continue;
          const f=.115*j+.098*grain(i+s,j);
          const q=.371+.26*grain(i,j-2);
          const at=l=>(cap[l]*(1-q)+lip[l]*q)*(1-f)+(foot[l]*(1-q)+base[l]*q)*f;
          const z=at(2),y=at(1);
          const w=j<2?.461:.177+.236*grain(i,j);
          const t=j<2?.279-.162*grain(i,4+s):.049+.123*grain(j+s,i);
          // Bury the loose fieldstones obliquely into the sloping fill.
          const slope=(-drop-(cap[1]+lip[1])*.5)/(run-(cap[2]+lip[2])*.5);
          const atStone=(k,top)=>{
            const a=k*TAU/6+f;
            const r=w*(.827+.263*grain(k%6+i,j+7));
            const u=r*cos(a),v=r*.742*sin(a);
            return [at(0)+u*(top?.741:1.19),
              y+v*slope*(top?.614:1.128)+(top?t+.084*(grain(k%6,j)-.526):-.637),z+v*(top?.851:1.16)];
          };
          const tinting=tint(blend(0x988569,0xd6c9b4,p),.849+.197*grain(i+s,j));
          for(let k=0;k<6;k++){
            const a=atStone(k,true),b=atStone(k+1,true);
            m.face(a,b,atStone(k+1,false),atStone(k,false),tint(tinting,.818+.113*grain(k,j)));
            m.tri(a,b,[at(0),y+t+.064,z],tint(tinting,.897+.179*grain(i,k)));
          }
        }
      }
      const [up,cap,foot]=broken[k];
      m.tri(cap,foot,[cap[0],-drop,cap[2]],0x877656);
      slabFace(m,up,cap,[cap[0],-drop,cap[2]],[up[0],-drop,up[2]],0x908063,'wall');
      for(let j=0;j<6;j++)m.rect(s*(half+extent*.5),run*(j+.5)/6,extent,run/6,-drop*j/6);
      m.tri([a,0,0],[a,-fall,crest],[a+s*.521,-drop,0],0x756754);
      m.tri([a,-fall,crest],[a,-drop,run],[a+s*.521,-drop,0],0x756754);
      for(let i=0;i<7;i++){
        const z=11.299+grain(i,s)*1.13,u=grain(i,z);
        const q=(7.141+i*.711)*s;
        rubble(m,q,z,.679,.482+.265*u,-drop-.04,-drop+.078+.126*u,tint(0xaa9c83,.91+.167*u),true);
      }
    }
    // The displaced hinge stone has a shallow socket. Adjacent loose
    // stones stay outside the axial path across the remaining stairs.
    m.frame(-8.121,14.285,-.294,()=>{
      rubble(m,0,0,1.639,.684,-drop-.027,-drop+.181,0xb7ad95,true);
      const y=-drop+.194;
      for(let i=0;i<9;i++){
        const p=i=>[.45+.097*cos(i*TAU/9),y,.107*sin(i*TAU/9)];
        m.tri([.45,y,0],p(i),p(i+1),0x5b5042);
      }
    });
  });
}

// The east spur stops at the edge of the former gallery. Three separate
// strips leave its surface and the cross-track clear where visitors arrive.
function hallYard(m) {
  const grass=(u,v,a,b)=>{
    const wear=Math.max(0,1-Math.abs(u-45.49+sin(v*.143)*1.65)/4.52);
    const mossy=blend(0x718343,0x9b9a4d,.245*a+.214*b+.243*sin(.466*u-.053*v));
    return tint(blend(mossy,0xc5ac77,wear*.513+.294*a),.898+.181*b);
  };
  const patch=(a,b,u,v,d,mask)=>courtField(m,(a+b)/2,(u+v)/2,b-a,v-u,0,0x6c8248,d,[3.056,grass],'sod',mask);
  patch(16,70.252,22,125.2,8.16,8);
  patch(70.252,76,22,46.18,4.16,6);
  patch(70.252,76,57.28,125.2,8.16,3);
  for(let i=0;i<2;i++){
    const a=70.252+.523*i;
    courtField(m,a+.2615,51.73,.523,11.1,-.128*(i+1),0xbaa476,.81,[2.177,grass],'sod',2);
  }
  // The western terrace joins the original landing. The eroded outer
  // retaining faces are represented as open-ended masonry below the turf.
  patch(16,28.2,-4.38,22,5.96,11);
  patch(28.2,46.5,8.42,22,2.28,1);
  patch(46.5,76,16,22,1.66,2);
  const shade=(x,z,a,b)=>tint(blend(0x778744,0xb79562,.281*a+.091*cos(x+z)),.918+.186*b);
  courtField(m,76.5,-22,60,76,1,0x74884e,2.61,[3.456,shade],'sod',14);
  masonry(m,[46.5,-60],[54,-60],-1.61,1,0xb09c8b,3.55);
  courtField(m,82.5,-83.5,57,47,3.16,moss,3.55,[3.867,shade]);
  stairs(m,61.92,16,5.14,2.13,5,1,0);
  stairs(m,79.33,-60,4.85,4.68,12,3.16,1);
  if(m.near){
    for(let i=0;i<47;i++){
      const x=18.6+50.34*grain(i,1),z=73.18+39.73*grain(2,i);
      m.turf(()=>tuft(m,x,z,0));
    }
  }
}

export function manwoldae(m) {
  hallYard(m);
  greatStairs(m);
  changhap(m);
  sinbong(m);
  gateOfHoegyong(m);
  hoegyong(m);
  janghwa(m);
  wondok(m);
  westExcavation(m);
  westernFlight(m);
}
