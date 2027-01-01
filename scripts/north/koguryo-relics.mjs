// Three parts of UNESCO property 1091. No opening into a decorated chamber.
// The restored Jinpha-ri mounds use the arrangement in fig. 3 of the nomination.
// Registration uses the four OSM outlines, the separate royal enclosure
// and the clearings on the ridge. Five other centres are estimates.
// The Yaksu-ri willow follows the UNESCO conservation survey (document 9119,
// p. 39). The broad mound at Ryonggang follows the museum's Ansong images.
import { TAU, PI, sin, cos, abs, min, max, hypot, mix, TEX, tint } from './model-kit.mjs';

const sides=[-1,1];
const pine=0x39572d, spruce=0x536c31, bark=0x6a4934, grass=0x92a455;
const straw=0xbab45d, soil=0x947f64, lime=0xf6efe3, ash=0xbab5a7;
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const random=(x,z)=>{
  const a=sin(77.1*x+61.93*z)*73961.7;
  return a-Math.floor(a);
};
const radial=(x,z,y,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const low=([x,y,z],d)=>[x,y-d,z];
const ground=([x,,z])=>[x,z];
const rect=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];

// Keep a small gutter around each swatch inside the cell inset.
const swatches=[
  [4,4,120,120], [4,131,120,58], [4,196,120,56], [132,4,56,120],
  [196,4,56,120], [132,132,56,120], [195,132,30,120], [228,132,24,120]
];
function shade(m,pts,c,k=0,u=0,v=1,s=1,t=0){
  if(!m.near)return m.face(...pts,c);
  const [a,b,w,d]=swatches[k];
  const uv=(x,z)=>[((a+x*w)/256-.009)/.982,1-((b+z*d)/256-.009)/.982];
  m.face(...pts,c,TEX.arch,[uv(u,v),uv(s,v),uv(s,t),uv(u,t)]);
}

function grassClump(m,x,y,z,h,col,n=5,sink=.028){
  if(!m.near)return;
  const start=TAU*random(x,z);
  for(let i=0;i<n;i++){
    const a=start+i*2.4,b=.08+h*.31,t=.04+h*.027,k=.6+random(i,z)*.55;
    const u=cos(a)*b,v=sin(a)*b,f=cos(a)*t,g=sin(a)*t;
    m.tri([x+u+g,y-sink,z+v-f],[x+u-g,y-sink,z+v+f],
      [x+u*1.84-v*.34,y+h*k,z+v*1.84+u*.34],tint(col,.86+.28*random(x,i)));
  }
}

// Short trails branch off the mapped footpaths. Keep both original paths
// through the pine groves and the cart track at Ryonggang on the terrain.
function trail(m,y,line,c,short=false,grassEnd=line.length){
  const edge=line.map(([x,z,w,level=y,slope=0],i)=>{
    const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)];
    const dir=i?Math.atan2(b[1]-a[1],b[0]-a[0])+PI*.5:PI;
    return sides.map(s=>{
      const p=radial(x,z,level,s*w*.5,dir);
      p[1]+=(p[2]-z)*slope;
      return p;
    });
  });
  for(let i=1;i<edge.length;i++){
    const [a,b]=edge[i-1],[p,q]=edge[i];
    shade(m,[a,b,q,p],tint(c,.94+.082*random(a[0],p[0])),2);
    if(!m.near)continue;
    for(const [u,v,l,r] of [[a,p,b,q],[b,q,a,p]]){
      // Bury the rolled edge of the trail in the soil.
      const inset=([x,y,z],[a,,b])=>[x+.164*(x-a),y-.111,z+.164*(z-b)];
      shade(m,[u,v,inset(v,r),inset(u,l)],tint(c,.894),2);
      // Steep ends of the ruts taper off in bare soil beside the cart track.
      if(i>=grassEnd)continue;
      const n=Math.ceil(hypot(u[0]-v[0],u[2]-v[2])/.66);
      for(let k=0;k<n;k++){
        const [x,h,z]=mix(u,v,(k+.26)/n);
        if(short)grassClump(m,x,h-.088,z,.057+.043*random(z,k),k%4?grass:straw,4);
        else grassClump(m,x,h-.047,z,.093+.13*random(z,k),k%4?grass:straw,4);
      }
    }
  }
}

// A low mat of branches. The same outline is kept at a distance.
function foliage(m,x,y,z,w,h,c,seed){
  const n=6;
  const layer=(t,rad,delta)=>times(n,i=>{
    const a=TAU*(i+delta)/n+.661*seed;
    return radial(x,z,y+h*(t+.198*random(i+seed,delta)),
      w*rad*(.803+.359*random(seed,i)),a);
  });
  const belt=layer(.258,1,.137);
  const crown=layer(.623,.763,.53);
  const tip=[x+.212*w*sin(seed),y+h,z-.14*w*cos(seed)],foot=[x,y,z];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,p=belt[i],q=belt[j],k=tint(c,.86+.212*random(i,seed));
    if(m.near){
      m.face(q,p,crown[i],crown[j],k);
      m.tri(crown[i],crown[j],tip,tint(k,1.194));
      m.tri(foot,q,p,tint(k,.758));
    }else if(i%2===0){
      // Reuse every second point of the upper tier at a distance.
      const e=belt[(i+2)%n],f=crown[(i+2)%n];
      m.tri(p,q,crown[i],k);
      m.tri(q,e,f,k);
      m.tri(foot,q,p,tint(k,.758));
      m.tri(foot,e,q,tint(k,.758));
      m.tri(crown[i],f,tip,k);
      m.tri(q,f,crown[i],k);
    }
  }
}

// Tapered, leaning trunks. The pointed branches are deliberately finer
// than the trunk where they divide, so that one can see between the pines.
function trunk(m,p,q,r,t,c,n=6){
  const ring=([x,y,z],w)=>times(n,k=>radial(x,z,y,w,TAU*k/n));
  const a=ring(p,r),b=ring(q,t);
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    shade(m,[a[k],a[i],b[i],b[k]],tint(c,.89+.16*random(r,i)),3);
  }
}
function redPine(m,x,y,z,h,id){
  const dir=id*2.399,dx=cos(dir)*h*.154,dz=sin(dir)*h*.154;
  const p=[x,y-.5,z],mid=[x+.71*dx,y+h*.29,z+.22*dz];
  const a=[x+.52*dx,y+h*.57,z+.86*dz],b=[x+dx,y+h*.843,z+dz],w=h*.0221;
  const tone=tint(id%3?pine:spruce,.87+.32*random(id,h));
  if(m.near){
    for(let i=0;i<3;i++){
      const f=dir+TAU*i/3;
      m.beam([x,y+.19,z],radial(x,z,y-.09,w*2.87,f),.106,bark);
    }
  }
  const n=m.near?6:4;
  trunk(m,p,mid,w*1.32,w*.94,bark,n);
  trunk(m,mid,a,w*.94,w*.741,0x84563b,n);
  trunk(m,a,b,w*.741,w*.29,0x814831,n);
  m.rect(x,z,w*2.67,w*2.67,y+h*.42);
  for(let i=0;i<4;i++){
    const angle=dir+i*2.4;
    const r=h*(.214-i*.044);
    const first=mix(a,b,i*.264);
    const centre=radial(first[0],first[2],y+h*(.612+i*.074),r,angle);
    const [u,v,k]=centre;
    if(m.near){
      const fork=mix(first,centre,.665);
      m.beam(first,fork,w*.79,bark,3);
      m.beam(fork,[u,v+.075*h,k],w*.46,bark,3);
      m.beam(fork,radial(u,k,v+.061*h,h*.096,angle+1.68),w*.34,bark,3);
      if(i%2===0)foliage(m,u+h*.144*cos(angle+1.52),v-.023*h,k+h*.144*sin(angle+1.52),
        h*.118,h*.121,tint(tone,.925),id+i);
    }
    foliage(m,u,v-.031*h,k,h*.208,h*.162,tint(tone,.938+i*.047),i+34*id);
  }
}

function marker(m,x,z,y,angle,two=false,park=false){
  // The chamfered markers are modern interpretive stones.
  m.frame(x,z,angle,()=>{
    if(park&&!m.near){
      m.box(0,0,.653,.337,y-.269,y+1.477,0xe7e1d4);
      return;
    }
    m.box(0,0,.953,.512,y-.29,y+.113,ash);
    m.box(0,0,.782,.378,y+.113,y+.188,0xd9d5c7);
    const w=.308,b=y+.188,t=y+1.387,top=y+1.492,d=.117;
    const edge=[[-w,b],[-w,t],[-.195,top],[.198,top],[w,t],[w,b]];
    for(let i=0;i<5;i++){
      const [u,v]=edge[i],[p,q]=edge[i+1];
      m.face([u,v,-d],[p,q,-d],[p,q,d],[u,v,d],i===2?lime:ash);
    }
    for(const s of sides){
      const k=s*d;
      shade(m,[[-w,b,k],[w,b,k],[w,t,k],[-w,t,k]],0xece8df,2);
      m.face([-w,t,k],[w,t,k],[.198,top,k],[-.195,top,k],0xd6d2c9);
    }
    if(m.near){
      if(park)markerBase(m,y,two);
      const a=two ? .166 : .108;
      shade(m,[[-a,b+.027,.142],[a,b+.027,.142],[a,t,.142],[-a,t,.142]],0xf1ede1,two?6:7);
    }
    m.rect(0,0,.79,.408,top);
  });
}
// A narrow flight leads to the upper portal in the hilltop photograph.
// Lower steps are weathered dark blocks. Shorter, pale steps meet the grass.
function steps(m,y,start,p,foot){
  const w=2.23,d=.409,n=10,h=p.rise/n,end=start+n*d;
  for(let i=0;i<n;i++){
    const v=y+p.rise-i*h,a=start+d*i,b=a+d;
    const color=p.park?(i<4?0xbeb6a1:0x696758):(i<4?0xc5bdae:0x817e6d);
    if(m.near){
      const cut=.27*w*sin(i*2.35);
      for(const [l,r] of [[-w/2,cut-.012],[cut+.012,w/2]]){
        const t=tint(color,l===-w/2 ? .964 : 1.041);
        shade(m,[[l,v,b-.05],[r,v,b-.05],[r,v,a],[l,v,a]],tint(t,1.13),2);
        shade(m,[[l,v-h,b],[r,v-h,b],[r,v-.032,b],[l,v-.032,b]],t,2);
        m.face([l,v-.032,b],[r,v-.032,b],[r,v,b-.05],[l,v,b-.05],tint(t,1.23));
      }
      m.face([cut-.017,v-.024,b-.042],[cut+.017,v-.024,b-.042],
        [cut+.017,v-.024,a],[cut-.017,v-.024,a],0x464233);
      m.face([cut-.017,v-h,b-.026],[cut+.017,v-h,b-.026],
        [cut+.017,v-.024,b-.026],[cut-.017,v-.024,b-.026],0x45412f);
      m.tread(0,a+d/2,w,d,v);
      if(p.park)treadWear(m,v,b,w,i);
    }else{
      m.face([-w/2,v,b],[w/2,v,b],[w/2,v,a],[-w/2,v,a],color);
      m.face([-w/2,v-h,b],[w/2,v-h,b],[w/2,v,b],[-w/2,v,b],tint(color,.841));
    }
  }
  m.tread(0,end+.503,w,1.008,y);
  for(const s of sides){
    const a=s*w/2,b=s*p.a;
    const upper=[a,y+p.rise,start],lower=[a,y-.058,end],side=[b,y+p.rise,start];
    const out=[s*(p.a+1.32),y-.234,foot+.16];
    shade(m,[lower,upper,side,out],0x849146);
    m.tri(side,out,[b,y-.36,foot+.24],0x7f8b45);
    m.tri(upper,lower,[a,y-.16,start],0x797465);
    m.block([[a,start],[a,end],[out[0],out[2]],[b,start]],y+p.rise+.24);
    if(m.near)for(let j=1;j<9;j++){
      const v=j/9;
      grassClump(m,a+s*(.291+.33*random(j,start)),y+p.rise*(1-v),start+v*(end-start),.16,grass,5,.148);
    }
  }
  return end;
}

function entrance(m,y,p,foot,lip){
  const {a,rise,h,finish}=p;
  const level=y+rise,top=level+h,from=lip+.074;
  const width=finish===2?1.32:1.22,half=width/2;
  const end=foot-(foot-lip)*rise/(h+rise);
  const reservoir=finish===2;
  if(p.park&&!m.near){
    m.face([-a,level,from],[a,level,from],[a,top+.113,from],[-a,top+.113,from],0xe7dfcd);
    const z=from+.143;
    m.face([-half,level,z],[half,level,z],[half,top-.193,z],[-half,top-.193,z],finish?0xb7885d:0xb9ab95);
    for(const s of sides){
      const x=a*s;
      m.tri([x,level,end],[x,level,lip],[x,top,lip],0xd4ccba);
      m.face([x-.149,level,end],[x+.149,level,end],[x+.149,top+.147,lip],[x-.149,top+.147,lip],lime);
    }
    m.face(...rect(0,(lip+end)*.5,2*a,end-lip,level),rise?0xbfb8a3:0xa2a659);
    if(!rise)return end;
    const d=end+4.09;
    m.face([-1.115,y,d],[1.115,y,d],[1.115,level,end],[-1.115,level,end],0x938b78);
    for(const s of sides)m.face([1.115*s,y,d],[(a+1.31)*s,y,foot],[a*s,level,end],[1.115*s,level,end],0x809047);
    return d;
  }
  // Shade within the shallow rebate behind the protective door.
  m.face([-a,y-.35,lip],[a,y-.35,lip],[a,top,lip],[-a,top,lip],0x655c50);
  for(const s of sides){
    const x=s*a;
    m.face([x,y-.4,lip],[x,y-.4,foot],[x,y,foot],[x,top,lip],0x94897b);
    const c=reservoir?0x959e8c:lime;
    const jamb=half+.212;
    if(m.near){
      // The returns are in short, staggered courses below a sloping cap.
      for(let j=0;j<7;j++){
        const t=j/7,v=(j+1)/7;
        const at=t=>[x-s*.038,level+t*h,end+(lip-end)*t];
        const q=[x-s*.038,level+t*h,lip],u=[x-s*.038,level+v*h,lip];
        const r=at(t),b=at(v);
        const k=tint(c,.901+.05*sin(j*16));
        const run=.984*(r[2]-lip)/(end-lip),stop=.984*(b[2]-lip)/(end-lip);
        const tex=(l,t)=>[(4+l*120-2.304)/251.392,1-(131+58*t-2.304)/251.392];
        const a1=tex(0,t),a2=tex(run,t),a3=tex(stop,v),a4=tex(0,v);
        m.tri(q,r,u,k,TEX.arch,[a1,a2,a4]);
        if(j<6)m.tri(r,b,u,k,TEX.arch,[a2,a3,a4]);
      }
      shade(m,[[s*jamb,level,from],[x,level,from],[x,top,from],[s*jamb,top,from]],c,1);
      m.box(s*(half+.142),from+.106,.366,.398,level-.057,top-.096,0xd1c8b7);
      shade(m,[[s*(half-.041),level,from+.342],[s*(half+.335),level,from+.342],
        [s*(half+.335),top-.143,from+.342],[s*(half-.041),top-.143,from+.342]],c,2);
      m.box(s*(half-.084),from+.131,.089,.177,level+.066,top-.232,0x82725f);
    }else{
      m.tri([x,level,end],[x,level,lip],[x,top,lip],ash);
      m.face([x,level,from],[s*half,level,from],[s*half,top,from],[x,top,from],ash);
    }
    m.box(s*(a+jamb)*.5,lip+.105,a-jamb+.087,.356,top-.053,top+.121,ash);
    // A narrow cap with closed end faces. Its foot is partly buried.
    const shape=[[level-.117,end+.051],[level+.083,end+.142],
      [top+.152,lip+.067],[top-.065,lip+.003]];
    const edge=dx=>shape.map(([y,z])=>[x+dx,y,z]);
    const inside=p.park?.071:.124;
    const left=edge(s>0?-inside:-.124),right=edge(s<0?inside:.124);
    m.face(...left,tint(c,.927));
    m.face(...right,tint(c,.927));
    for(const i of [0,1,2]){
      const j=i+1;
      m.face(left[i],right[i],right[j],left[j],tint(c,i===1 ? .97 : .839));
    }
  }
  m.box(0,from+.151,width+.84,.576,top-.179,top+.213,reservoir?0xc3c5ad:0xe8e3d4);
  const leaf=reservoir?0x57818e:finish===1?0xc4975d:0xe5ddd0;
  const z=from+.113;
  shade(m,[[-half,level,z],[half,level,z],[half,top-.175,z],[-half,top-.175,z]],leaf,5);
  m.rect(0,z,width+.668,.531,top);
  if(m.near){
    m.box(0,z+.055,width+.076,.23,level-.037,level+.102,ash);
    m.box(0,z+.028,width-.236,.117,top-.264,top-.187,0x786a55);
    if(p.park)portalStone(m,p,level,from,lip,end,half);
    else{
      for(const u of [.24,.71]){
        const v=level+u*h;
        m.box(half-.154,z+.094,.126,.084,v,v+.088,0x766651);
      }
      m.box(-half+.183,z+.081,.089,.077,level+.71,level+.932,reservoir?0x444d4e:0x776049);
    }
    if(reservoir){
      yaksuFacing(m,p,level,lip,end);
      for(const v of [.257,.613,1.359])m.box(0,z+.04,width-.304,.055,level+v,level+v+.047,0x465963);
    }
  }
  const length=end-lip;
  shade(m,rect(0,(lip+end)*.5,2*a,length,level),rise?0xbfb8a3:0xa2a659,rise?2:0);
  m.tread(0,(lip+end)*.5,2*a,length,level);
  if(rise)return steps(m,y,end,p,foot);
  return end;
}

// Rings are cut back exactly to the two stone cheeks when a conservation
// entrance is documented. The footprint uses the same gap. On untouched
// mounds the lower rings follow the hillside and there is no opening.
function mound(m,rx,rz,y,h,color,id,opts={}){
  const {gate,power=.932,sx=0,sz=0}=opts;
  const n=opts.broad ? (m.near?36:18) : gate ? (m.near?30:opts.park?14:16) : m.near?24:opts.park?12:14;
  const pow=x=>Math.sign(x)*abs(x)**power;
  const cut=gate?gate.rise+gate.h:h*.53;
  const a=gate?gate.a:0;
  const rCut=gate?1.038-.77*cut/h:.66;
  const arc=(r,v,edge)=>{
    const start=Math.acos((edge/(rx*r))**(1/power));
    const t=v/h;
    return times(n+1,i=>{
      const b=start-(PI+2*start)*i/n;
      const lump=sin(b*3+id)*.025+sin(b*5+id*7)*.013;
      const f=1+lump*(gate?sin(PI*i/n):1);
      const x=r*rx*pow(cos(b))*f,z=r*rz*pow(sin(b))*f;
      const ripple=opts.broad&&t>0&&t<.94?
        sin(PI*t)*(.139*sin(b*5-.896)+.076*cos(b*7+.43)):0;
      const shift=(sx*x+sz*z)*(1-max(t,0)*.48)+ripple;
      return [x,y+v+shift,z];
    });
  };
  const rings=m.near?[-.74,0,.27,.72,1]:[-.74,.433,1];
  const rows=[];
  if(opts.broad){
    const profile=m.near?
      [[1.048,-.117],[1,0],[.937,.152],[.781,.478],[.584,.818],[.508,.938],[.423,.978],[.274,.993]]:
      [[1.048,-.117],[.8,.435],[.483,.952],[.279,.992]];
    for(const [r,v] of profile)rows.push(arc(r,v*h,0));
  }else{
    for(const t of rings){
      const r=t<0?1.054:1-(1-rCut)*t;
      rows.push(arc(r,t<=0?t:t*cut,a));
    }
    for(const [k,d] of (m.near?[[.7,.42],[.442,.752],[.241,.923],[.103,.986]]:[[.531,.64],[.205,.973]]))
      rows.push(arc(rCut*k,cut+(h-cut)*d,a*k));
  }
  const lip=gate?rows[rings.length-1][0][2]:0;
  for(let j=1;j<rows.length;j++){
    const cur=rows[j],before=rows[j-1];
    for(let i=0;i<n;i++){
      const points=[before[i],before[i+1],cur[i+1],cur[i]];
      if(opts.broad)bankFace(m,points,false,j);
      else {
        const c=tint(color,.948+.079*sin(i*1.246+id)*.52+.06*j/rows.length+.04*random(i,j));
        shade(m,points,c,0,i%2,j%2,1-i%2,1-j%2);
      }
    }
    if(gate&&j>=rings.length)shade(m,[before[n],before[0],cur[0],cur[n]],color);
  }
  if(opts.broad)villageGrass(m,rows,n,y+h);
  // Anchor tufts on the sloping triangles of the bank.
  // The village mound has coarser, less evenly cut grass than the restored ones.
  if(m.near&&(opts.broad||gate)){
    const count=opts.broad?5:2;
    for(let i=0;i<n;i++)for(let j=0;j<count;j++){
      const k=1+(opts.broad&&j%3===0?1:0);
      const t=random(i*1.57+j,id),v=random(j+id,i+.51);
      const p=mix(rows[k][i],rows[k][i+1],t);
      const [x,y,z]=mix(p,rows[k+1][i],.72*v);
      grassClump(m,x,y-.046,z,opts.broad ? .164+.187*t : .127+.072*t,
        tint(color,.712+.473*random(v,j)),4,.167);
    }
  }
  if(m.near&&opts.rough)hillside(m,rows,n,id,opts.broad);
  if(m.near&&opts.park){
    // Small patches follow the individual slope triangles. Cut grass is
    // lower on the crest than on the two shoulders of each mound.
    for(let i=0;i<n;i++)for(let j=0;j<(gate?3:2);j++){
      const k=2+(i+j*3+id)%5;
      const u=.139+.741*random(i,id*j+3);
      const t=.124+.677*random(j,i+id*.337);
      const a=mix(rows[k][i],rows[k][i+1],u),p=mix(a,rows[k+1][i],t);
      const c=tint(color,.691+.552*random(i+j,id));
      grassClump(m,p[0],p[1]-.019,p[2],.118-.009*k,c,3,.133);
    }
  }
  const top=[0,y+h,0],tip=rows.at(-1);
  for(let i=0;i<n;i++){
    if(opts.broad)bankFace(m,[tip[i],tip[i+1],top],false,i);
    else m.tri(tip[i],tip[i+1],top,tint(color,1.032));
  }
  if(gate)m.tri(tip[n],tip[0],top,tint(color,1.021));
  if(m.near){
    const shape=arc(.998,0,a).map(ground);
    if(gate)shape.push([-a,lip+.162],[a,lip+.162]);
    else shape.pop();
    m.block(shape,y+h);
  }
  if(gate)return entrance(m,y,gate,arc(1,0,a)[0][2],lip);
}
function boulder(m,x,y,z,r,c,id) {
  const side=times(6,j=>{
    const a=j*TAU/6;
    return radial(x,z,y+r*(.28+.31*random(id,j)),r*(.7+.38*random(j,id)),a);
  });
  const tip=[x-.1*r,y+r*.7,z+.23*r];
  for(let j=0;j<6;j++){
    const p=side[j],q=side[(j+1)%6];
    m.tri(p,q,tip,tint(c,.885+.21*random(id+j,r)));
    if(m.near)m.face(low(p,r*.91),low(q,r*.91),q,p,tint(c,.753));
    else m.tri([x,y-r*.82,z],p,q,tint(c,.81));
  }
  if(r>.54)m.rect(x,z,1.45*r,1.36*r,tip[1]);
}
function verge(m,x,z,y,w,d,col,id,count,short=false) {
  if(!m.near)return;
  for(let i=0;i<count;i++){
    const a=x+(random(id,i)-.5)*w,b=z+(random(i+1,id)-.5)*d;
    const f=random(id+i,b);
    if(short){
      grassClump(m,a,y-.014,b,.085+.05*f,i%5?col:straw,4);
      if(!(i%4)){
        const st=radial(a,b,y+.105+.027*f,.11,1.344*i);
        m.tri([a-.026,y-.03,b],[a+.036,y-.03,b],st,0x998f58);
      }
      continue;
    }
    grassClump(m,a,y,b,.17+.159*f,i%5?col:straw,4);
    if(i%4===0){
      const st=radial(a,b,y+.292+.064*f,.181,1.344*i);
      m.tri([a-.026,y-.03,b],[a+.036,y-.03,b],st,0x989154);
      m.tri([st[0]-.043,st[1]-.08,st[2]],[st[0]+.027,st[1]-.103,st[2]],
        [st[0]+.063,st[1]+.04,st[2]+.06],0xc8b267);
    }
  }
}

// Seven courses flank the closed leaves on the hill and on the lower
// ochre portal. The staggered stone on the returns meets the sloped coping.
// None of these joints continues into a passage behind the closure.
function portalStone(m,p,level,from,lip,end,half) {
  const {a,rise,h,finish}=p,top=level+h,cap=from+.464;
  const chalk=finish===1?0xede4ce:0xe8e2d6;
  const stone=(j,i,s)=>tint(chalk,.92+.111*random(j+s,i));
  const panel=(x,z,y,t,w,c)=>m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c);
  for(const s of sides){
    const base=half+.333,x=s*(a-.074);
    for(let j=0;j<7;j++){
      const y=level+j*h/7,t=y+h/7;
      const z=from+.036;
      let left=base;
      for(let i=0;left<a-.083;i++){
        let v=left+.673+random(j,i)*.207-(!i&&j%2?.379:0);
        if(v>a-.384)v=a-.086;
        if(v-left<.067)break;
        const u=s*(left+.013),k=s*(v-.013),c=stone(i,j,s);
        m.face([u,y+.016,z],[k,y+.016,z],[k,t-.016,z],[u,t-.016,z],c);
        m.face([u,t-.016,z],[k,t-.016,z],[k,t-.019,z-.031],[u,t-.019,z-.031],tint(c,.844));
        left=v;
      }
      const below=lip+(end-lip)*(1-(j+.065)/7);
      const above=lip+(end-lip)*(1-(j+.943)/7);
      let w=from+.066;
      for(let i=0;w<above-.071;i++){
        let b=w+.673+random(j+9,i)*.277-(!i&&j%2?.259:0);
        if(b>above-.346)b=above;
        const u=w+.018,v=b-.014;
        const q=b===above?v+(below-above)*.782:v;
        m.face([x,y+.019,u],[x,y+.019,q],[x,t-.018,v],[x,t-.018,u],stone(j+3,i,s));
        w=b;
      }
    }
    const heel=s*(half+.147);
    panel(heel,from+.373,level+.033,top-.181,.297,finish?0xe0d5c0:0xe1dbce);
    const outside=s*(half+.302),inside=s*(half+.056);
    for(const u of [outside,inside])panel(u,from+.371,level+.027,top-.159,.033,0xc1b9a9);
    m.box(heel,from+.36,.348,.089,level-.028,level+.068,0xbab29f);
    // A shallow drip edge and a broken damp line above the final course.
    m.box(s*(a+base)*.5,from+.223,a-base,.137,top-.084,top-.035,0x817b6b);
    for(let i=0;i<8;i++){
      if(random(i,s+a)<.451)continue;
      const x=s*(base+(a-base)*(.29+i)/8),z=from+.069;
      m.tri([x-.022,top-.093,z],[x+.019,top-.093,z],[x+.009,top-.124-random(i,a)*.072,z],0xcfbfa2);
    }
  }
  panel(0,cap,top-.149,top+.174,2*half+.809,0xe3ded3);
  panel(0,cap+.011,top-.163,top-.11,2*half+.779,0xb9af9c);
  const left=-half-.427,right=half+.427;
  m.face([left,top+.174,cap],[right,top+.174,cap],
    [right,top+.235,cap-.071],[left,top+.235,cap-.071],0xf2ead9);
  for(let i=0;i<11;i++){
    const x=-.876+i*.168;
    if(random(i,h)<.57)panel(x,cap+.028,top-.123,top-.091+random(i,x)*.063,.026,0xd1ccbd);
  }
  // Leave the documented weathering on the two pale doors distinct from
  // the darker, ochre-coloured closure on the eastern approach.
  const z=from+.156;
  for(const s of sides){
    panel(s*(half-.124),z,level+.109,top-.18,.052,0x847662);
    panel(s*(half-.186),z,level+.113,top-.182,.031,finish?0xa57547:0xc5b7a1);
  }
  panel(0,z+.043,top-.372,top-.225,2*half-.339,finish?0x956737:0xbcb39f);
  panel(0,z+.049,top-.271,top-.19,2*half-.289,0x625744);
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.068;
    const c=finish?0xba8c59:rise?0xb9a389:0xbbaa8f;
    const v=.151+.262*random(x,a);
    m.tri([x-.027,level+.108,z],[x+.025,level+.108,z],[x+.023,level+v,z],tint(c,.919+.145*random(i,x)));
  }
  if(finish===1){
    m.box(-.316,z+.047,.058,.071,level+.753,level+.856,0x564837);
    m.beam([-.316,level+.788,z+.06],[-.316,level+.788,z+.164],.051,0x625337,6);
  }else for(const u of [.226,.724]){
    const t=level+u*h,q=half-.156;
    m.box(q,z+.061,.076,.088,t,t+.098,0x786e57);
    panel(q-.063,z+.108,t+.026,t+.062,.103,0x978970);
  }
}

function treadWear(m,y,z,w,i) {
  const v=z-.062;
  for(const s of sides){
    const u=s*(w/2-.071-.195*random(s,i));
    const c=i>3?0x565543:0x8d8a62;
    m.tri([u-.126,y+.024,v],[u+.122,y+.024,v],[u-.025,y+.025,v-.206],c);
    if(i%3!==1)grassClump(m,u+s*.268,y-.026,v-.133,.043,0x758039,3,.086);
  }
  for(let j=0;j<7;j++){
    if(random(i+.55,j)<.58)continue;
    const x=(j-3)*.287+.074*sin(i*6.21+j);
    const d=.024+.057*random(j,i),t=y-.043-.024*random(j,i);
    m.tri([x-d,t,z+.024],[x+d,t,z+.024],[x,t-.078*random(i,j)-.027,z+.024],
      i>3?0x4e4d3c:0x938762);
  }
}

function markerBase(m,y,two) {
  // A low irregular bedding stone and a recut shoulder beneath each marker.
  const at=(j,b,h)=>[b*.662*cos(j*TAU/8),y+h,b*.394*sin(j*TAU/8)];
  for(let i=0;i<8;i++){
    const a=at(i,.932,.047),b=at(i+1,.932,.047);
    m.face(a,b,at(i+1,1,-.13),at(i,1,-.13),i%2?0x968e7b:0xa79d8a);
    m.tri(a,b,[0,y+.072,0],0xbeb5a1);
  }
  for(const s of sides){
    for(const f of sides){
      const a=(t,v,k)=>[s*t,y+v,f*k];
      m.face(a(.471,.096,.258),a(.39,.182,.188),a(.387,.182,-.001),a(.471,.096,-.001),0xc9beaa);
      m.face(a(0,.096,.258),a(.471,.096,.258),a(.39,.182,.194),a(0,.182,.194),0xdbd2c5);
    }
    m.face([s*.296,y+.201,.143],[s*.327,y+.201,.102],[s*.327,y+1.38,.102],[s*.296,y+1.38,.143],0xccc3b3);
    m.face([s*.296,y+1.38,.143],[s*.327,y+1.38,.102],[s*.198,y+1.491,.095],[s*.191,y+1.492,.143],0xd9d2c1);
  }
  for(let i=0;i<11;i++){
    const x=-.236+.047*i,y0=y+.213,z=.169;
    const w=.021+.009*random(i,two?13:19);
    m.tri([x-w,y0,z],[x+w,y0,z],[x,y0+.126*random(i,8)+.043,z],0xc3b099);
  }
}

// Compact radial profiles replace the overlapping branch surfaces at a distance.
// The lower stems in the grove tilt in different directions before turning
// up towards the light. Keep the bases clear of all three entrance walks.
function needleSpray(m,x,y,z,w,h,c,j,n=6,cross=true) {
  const belt=times(n,i=>{
    const a=TAU*i/n+j;
    return radial(x,z,y+h*(.42+.209*sin(2.467*i+j)),w*(.907+.228*sin(8.211*i+j*.747)),a);
  });
  const tip=[x+w*.121*cos(j+.31),y+h,z+w*.133*sin(j+.31)];
  if(!m.near){
    // Four radial profiles retain the widest sprays. Alternate layers
    // carry two horizontal chords for the view looking down from a hill.
    const d=v=>(v[0]-x)**2+(v[2]-z)**2;
    const edge=belt.slice().sort((a,b)=>d(b)-d(a));
    for(const p of edge.slice(0,n===6?4:3))m.tri(p,[x,y,z],tip,c);
    if(n===6&&cross){
      m.tri(belt[0],belt[2],belt[4],tint(c,.826));
      m.tri(belt[1],belt[3],belt[5],c);
    }
    return;
  }
  for(let i=0;i<n;i++){
    const p=belt[i],q=belt[(i+1)%n];
    m.tri(p,q,tip,tint(c,.914+.166*random(i,j)));
    m.tri(q,p,[x,y,z],tint(c,.661+.162*random(j,i)));
  }
}

function gravePine(m,x,z,y,h,i) {
  const k=i*2.396,w=h*.0213,c=tint(i%4?0x405e35:0x566c3b,.84+.298*random(i,h));
  const dx=h*.129*cos(k),dz=h*.133*sin(k),a=[x,y-.421,z];
  const b=[x+dx*.371,y+h*.262,z+dz*.27];
  const p=[x+dx*.56,y+h*.471,z+dz*.747],q=[x+dx,y+h*.839,z+dz];
  if(!m.near){
    for(const [u,v] of [[w*1.09,0],[0,w*1.09]]){
      m.face([x-u,y-.181,z-v],[x+u,y-.181,z+v],[q[0]+u*.47,q[1],q[2]+v*.47],[q[0]-u*.47,q[1],q[2]-v*.47],bark);
    }
  }else{
    const X=.303*(b[0]-x),Z=.303*(b[2]-z);
    m.rect(x+X,z+Z,w*2.648+abs(2*X),w*2.648+abs(2*Z),y+h*.402);
    trunk(m,a,b,w*1.428,w*.984,0x584737,6);
    trunk(m,b,p,w*.985,w*.812,0x795139,6);
    trunk(m,p,q,w*.814,w*.437,0x835034,5);
    // Low exposed roots and the dark furrows on the near side of the trunk.
    for(let j=0;j<3;j++){
      const angle=k+j*TAU/3;
      const toe=radial(x,z,y-.184,w*(2.19+.684*random(j,i)),angle);
      m.beam([x,y+.369,z],toe,.148,0x5f462e,3);
      const at=(r,u,h)=>radial(x+(b[0]-x)*h,z+(b[2]-z)*h,y+(b[1]-y)*h,w*r,u+angle);
      m.tri(at(1.423,-.196,.04),at(1.439,.21,.065),at(1.11,.238,.642),0x3f372e);
    }
  }
  for(let j=0;j<6;j++){
    const t=j*.187,f=k+2.417*j;
    const start=j?mix(p,q,t):mix(b,p,.539);
    const r=h*(.281-j*.041),u=start[0]+cos(f)*r,v=start[2]+sin(f)*r;
    const Y=y+h*(.443+.086*j),x0=(start[0]+u)*.5,z0=(start[2]+v)*.5;
    const fork=[x0,Y-.031*h,z0];
    if(m.near){
      m.beam(start,fork,w*(.821-.094*j),0x6f4631,3);
      m.beam(fork,[u,Y+.077*h,v],w*.383,0x755137,3);
    }
    const shade=tint(c,.912+.047*j);
    const factor=m.near?1:1.055;
    needleSpray(m,u,Y,v,h*(.253-j*.022)*factor,h*(.17-.003*j)*factor,shade,1.744*k+j,6,j<5);
    if(j===0||j===2){
      const f0=f+1.314,U=u+h*.159*cos(f0),V=v+h*.159*sin(f0);
      if(m.near)m.beam(fork,[U,Y+.017*h,V],w*.36,0x5a452d,3);
      needleSpray(m,U,Y-.038*h,V,h*.149,h*.112,tint(shade,.868),k+j,5);
    }
  }
}

// Pine litter lies in low islands on the cleared, gently sloping ground.
// The level offsets follow the terrain inside the three entrance clearings.
function needleBed(m,x,z,y,w,d,id,dry=false,slope=0) {
  if(!m.near)return;
  const n=14,c=dry?0x978e50:0x788741;
  const point=(a,b,h)=>[x+a*w,y+h+zGrade(b),z+b*d];
  const zGrade=b=>slope*b*d;
  const ext=times(n,i=>{
    const a=i*TAU/n,r=.84+.159*sin(i*3.873+id);
    return point(cos(a)*r,sin(a)*r,.024);
  });
  for(let i=0;i<n;i++){
    const a=ext[i],b=ext[(i+1)%n];
    m.tri(a,b,point(.022,.041,.041),tint(c,.933+.114*random(id,i)));
    const outer=p=>[x+(p[0]-x)*1.166,p[1]-.004,z+(p[2]-z)*1.166];
    m.face(a,b,outer(b),outer(a),tint(dry?0x969a5e:0x89964e,.943+.092*random(i,id)));
    for(let j=0;j<3;j++){
      const r=.811*random(i*3+j,id),a=2.437*(3*i+j)+id;
      const [u,h,v]=point(r*cos(a),r*sin(a),.049);
      const dx=.071*cos(2.93*a),dz=.071*sin(2.93*a);
      m.tri([u-dx,h,v-dz],[u+dx,h,v+dz],[u+dz*.36,h+.024,v-dx*.36],j%2?0xb4a164:0x837344);
      if(j!==2)continue;
      grassClump(m,u,h-.039,v,.102,dry?0xa69553:0x687237,4);
    }
  }
}

function clearingMargins(m) {
  for(const [i,[x,z,y,w,d,dry,slope]] of [
    [-10.6,12.27,-.156,5.61,3.61,true,-.008],[-5.11,13.44,-.167,3.53,2.48,true,-.01],
    [6.484,10.522,-.15,4.49,2.641,true,-.003],[10.99,14.34,-.177,3.869,2.573,true,-.01],
    [7.42,17.78,-.211,4.57,2.787,true,-.01],[-5.59,18.33,-.218,5.55,2.571,true,-.01],
    [12.941,8.26,-.15,3.535,5.845,false],[14.11,-1.536,-.15,2.981,4.16,false],
    [72.81,-84.113,9.246,4.974,3.284,false],[84.55,-83.537,9.25,3.641,2.603,false],
    [86.141,-80.538,9.25,3.87,2.069,false],[74.656,-80.773,9.25,4.882,2.832,false],
    [211.64,52.642,-9.35,4.41,2.929,true],[215.472,54.42,-9.35,3.18,2.011,true],
    [225.394,54.568,-9.35,4.114,3.138,true],[230.832,52.85,-9.35,3.822,3.483,true],
    [234.142,46.637,-9.35,4.014,4.678,false]
  ].entries())needleBed(m,x,z,y,w,d,i,dry,slope);
}

export function jinpa(m){
  // The tomb numbers in older excavation reports and at the site differ.
  // Offsets start at the western OSM outline.
  const restored=(x,z,y,rx,rz,h,c,id,gate)=>{
    let end;
    m.frame(x,z,0,()=>{end=mound(m,rx,rz,y,h,c,id,{gate:{...gate,park:true},park:true});});
    return z+end;
  };
  const west=restored(.51,-1.63,-.064,10.53,10.23,4.48,0x8b9b4e,7,
    {a:1.99,rise:0,h:1.941,finish:0});
  const east=restored(220.8,39.6,-9.255,14.62,14.18,5.42,0xa29e51,1,
    {a:2.68,rise:0,h:2.078,finish:1});
  const north=restored(79.4,-97.7,9.306,12.89,12.42,6.164,0x819c4a,4,
    {a:2.442,rise:1.64,h:2.012,finish:0});
  // The uncut mounds follow gradients sampled from the game terrain.
  for(const [x,z,y,rx,rz,h,sx,sz,c,id] of [
    [220.9,-6.85,-3.98,9.06,9.7,3.46,.002,-.116,0x8c9b49,2],
    [174.2,-5.7,-5.04,16.19,15.08,5.12,.045,-.153,0x97a858,3],
    [39.8,-41.5,5.35,10.54,9.83,4.37,-.012,-.099,0x9fa851,5],
    [84.41,-39,3.65,11.12,10.9,4.51,-.055,-.111,0x93a250,6],
    [31.8,11.9,-.95,9.02,8.77,3.84,-.018,-.135,0x83984a,8],
    [54.4,-6.2,.94,10.67,10.04,4.22,-.029,-.142,0x9eab59,9]
  ])m.frame(x,z,0,()=>mound(m,rx,rz,y,h,c,id,{sx,sz,park:true}));
  // Marker at the lower eastern entrance, the stone stair above the fork
  // and a much smaller stone in the pine grove beside the western trail.
  marker(m,227.9,53.04,-9.313,-.105,false,true);
  marker(m,85.37,-85.13,9.244,-.078,true,true);
  marker(m,38.12,20.641,-2.326,-.052,false,true);
  // The three short connections reach the mapped paths. The extra
  // ordinates follow the changes of slope at the edges of the clearings.
  trail(m,9.309,[[79.4,north,2.25],[79.49,-81.04,2.14],[80.241,-79.47,1.913],
    [81.658,-78.084,1.71,9.283,-.037],[82.501,-77.312,1.541,9.243,-.1],
    [84.47,-75.386,1.32,9.05,-.102],[86.435,-73.921,1.14,8.837,-.102]],0x5e5747,true);
  trail(m,-.074,[[.51,west,2.086],[.47,10.124,1.85],[.083,11.27,1.64],
    [.24,13.561,1.26,-.091],[.83,16.751,1.37,-.121],[1.42,20.812,1.23,-.166],
    [1.837,22.073,1.17,-.196,-.139],[2.5,24.177,1.05,-.838,-.306],
    [3.28,26.763,1.17,-1.617,-.306],[4.1,29.37,1.18,-2.412,-.306],
    [4.68,32.07,1.174,-3.221,-.161],[5.167,34.122,1.31,-3.403,-.059]],0x958863,true);
  trail(m,-9.254,[[220.8,east,1.87],[220.61,54.82,1.75],[219.38,56.11,1.35],
    [217.22,57.54,1.012],[214.474,58.253,1],[211.723,57.067,.87],[209.23,55.708,.72,-9.34]],0x9b935d,true);
  // Additional trees fill the gaps between the forest clearings, behind
  // the mounds and beside the western path. Heights follow the terrain grid.
  clearingMargins(m);
  for(const [i,[x,z,y,h]] of [
    [-10.9,12.5,-0.154,11.4],[-5.94,20.6,-0.235,12.12],[12.2,9.25,-0.15,11.48],
    [20.83,-2.3,0.559,10.41],[21.74,16.75,-1.181,12.31],[35.72,24.06,-2.525,9.65],
    [43.13,18.55,-2.247,11.64],[47.55,12.87,-1.586,10.53],[10.44,-14.23,1.115,9.4],
    [20.91,-21.34,2.954,11.3],[44.7,-22.63,3.38,10.6],[63.77,-23.25,2.97,10.8],
    [95.3,-85.9,9.25,10.5],[67.51,-80.26,9.25,10.24],[64.73,-99.92,9.25,9.53],
    [87.7,-115.3,9.398,10.88],[71.35,-114.8,9.388,11.1],[154.57,-16.74,-3.998,11.98],
    [159.41,4.41,-7.438,10.42],[190.72,9.42,-6.699,9.9],[202.76,43.12,-9.409,11.44],
    [212.37,18.12,-8.317,10.88],[235.44,24.91,-9.35,11.72],[238.12,43.05,-9.35,10.814],
    [227.42,13.3,-6.806,10.554],[-8.13,-15.27,1.102,9.421],[-15.4,-5.4,-0.15,11.871],
    [31.62,-1.811,0.907,11.37],[28.73,-8.99,1.673,10.97],[23.7,3.633,-0.007,12.04],
    [94.253,-109.3,9.287,10.35],[97.64,-98.45,9.255,9.886],[80.994,-116.68,9.425,11.154],
    [62.852,-90.97,9.246,10.77],[202.361,31.44,-9.359,10.718],[230.421,20.473,-8.864,11.13],
    [244.471,27.865,-9.198,12.136],[4.66,19.43,-0.223,11.24],[-15.9,21.54,-0.244,13.67],
    [-16.39,4.02,-0.15,12.94],[1.26,-19.28,1.901,12.78],[18.96,-11.82,1.268,11.36],
    [-16.32,-14.65,0.551,12.45],[5.59,10.65,-0.15,13.42],[11.29,17.85,-0.208,9.97],
    [-4.51,13.38,-0.163,11.83],[18.71,8.9,-0.232,12.18],[8.76,-19.96,2.133,10.92],
    [-16.63,11.51,-0.15,13.71],[-10.45,-9.6,0.138,11.13],[58.87,24.81,-3.463,10.86],
    [31.99,-19.29,3.249,13.26],[53.11,-18.58,2.723,12.0],[26.11,25.58,-2.448,13.66],
    [55.31,8.27,-1.175,9.56],[41.16,-13.59,2.367,10.54],[46.04,3.53,-0.233,12.34],
    [50.83,25.88,-3.192,10.06],[36.2,-7.62,1.626,11.68],[56.4,-82.44,9.126,13.2],
    [63.04,-110.57,9.314,13.79],[102.11,-79.99,9.25,13.42],[56.23,-99.84,9.321,11.75],
    [101.91,-105.61,9.327,11.65],[101.47,-113.31,9.44,11.25],[99.42,-91.75,9.25,12.45],
    [95.06,-116.42,9.438,10.96],[56.21,-113.41,9.696,13.08],[94.42,-79.46,9.25,9.63],
    [57.55,-106.13,9.427,13.78],[243.09,51.79,-9.35,11.02],[198.74,54.62,-9.978,10.4],
    [199.28,23.26,-9.248,12.36],[198.93,13.33,-7.285,13.16],[242.28,36.42,-9.35,10.38],
    [221.56,19.29,-8.565,12.28],[235.76,14.13,-7.084,9.64],[242.04,20.16,-8.867,12.27],
    [207.49,23.21,-9.35,12.73],[28.98,-33.81,4.608,9.6],[53.71,-35.36,4.387,10.41],
    [72.19,-55.47,5.94,10.48],[62.81,-48.99,5.568,11.93],[38.79,-29.45,4.194,10.55],
    [72.85,-30.31,3.404,13.15],[227.11,-18.99,-2.777,11.58],[219.89,-30.96,-2.321,10.11],
    [208.7,-18.55,-2.485,10.53],[218.31,-21.53,-2.542,10.31],[197.21,-29.2,-1.764,12.17],
    [72.9,-77.71,9.234,10.61]
  ].entries())gravePine(m,x,z,y,h,i+13);
  for(const s of sides){
    verge(m,.51+s*4.84,10.22,-.115,6.38,2.62,grass,56+s,19,true);
    verge(m,79.4+s*4.6,-82.313,9.248,5.47,3.22,0x809046,37+s,18,true);
    verge(m,220.8+s*5,55.1,-9.322,5.14,2.5,0x8e9743,14+s,18,true);
    verge(m,79.63+s*6.3,-79.944,9.216,6.25,3.41,0x969b51,79+s,21,true);
    verge(m,.41+s*5.352,13.241,-.133,5.89,3.451,0x8c9546,35+s,19,true);
    if(m.near)for(let i=0;i<6;i++){
      const k=.124+.132*random(i,s),c=i%3?0xaea48a:0x928777;
      boulder(m,.51+s*(2.86+i*1.245),-.12,9.89+random(i,4),k,c,i);
      boulder(m,79.4+s*(3.24+i*.974),9.21,-84.3+random(i,2),k,c,i);
    }
  }
}

// A small spray of bent yellow stems. Keep the taller ones on the uncut
// bank and out of the narrow path around its foot.
function stalks(m,x,y,z,h,id){
  if(!m.near)return;
  for(let j=0;j<5;j++){
    const a=j*2.4+id,r=.117+.063*random(j,id);
    const h1=h*(.71+.284*random(id,j)),w=.03;
    const u=radial(x,z,y-.062,r,a),v=radial(x,z,y+h1*.672,r*1.225,a+.327);
    const tip=radial(x,z,y+h1,r*1.649,a+.33);
    const side=([x,y,z],s)=>[x+w*s*sin(a),y,z-w*s*cos(a)];
    const c=tint(j%2?0xa1974a:0x8d8738,.91+.261*random(j,x));
    m.face(side(u,-1),side(u,1),side(v,1),side(v,-1),c);
    m.tri(side(v,-1),side(v,1),tip,tint(c,1.159));
    if(j>1)continue;
    const b=radial(x,z,y+h1+.104,r*1.924,a+.321);
    const middle=mix(tip,b,.499);
    const d=[middle[0]-.051,middle[1],middle[2]+.018];
    const f=[middle[0]+.041,middle[1],middle[2]-.02];
    m.tri(low(tip,.028),f,d,0xc8b057);
    m.tri(d,f,b,0xdbbe70);
  }
}

// Barycentric samples on the two triangles of each bank panel anchor the
// dry patches, even where the old burial mound has an irregular shoulder.
function hillside(m,rows,n,id,broad){
  if(!m.near)return;
  for(let i=0;i<n;i++)for(let j=1;j<rows.length-1;j++){
    const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
    const width=hypot(a[0]-b[0],a[2]-b[2]);
    if(width<.299)continue;
    const sample=(u,v)=>u+v<1?mix(mix(a,b,u/(1-v)),d,v):mix(mix(c,b,(1-v)/u),d,1-u);
    const seed=i*13+j+id,seedling=random(i,j+id);
    const u=.168+.647*random(id+j,i),v=.133+.709*random(i,j);
    const [x,y,z]=sample(u,v);
    const h=(broad ? .304:.174)*(.68+.55*seedling)*(1-.073*j);
    if(seedling>.287)
      grassClump(m,x,y-.014,z,h,tint(broad?0x7f784c:straw,.82+.319*random(j,id)),5,.133);
    if(seedling<.359&&j<4)
      stalks(m,x,y,z,h*1.311,seed);
    if(seedling<.69||width<.698||j>=rows.length-2)continue;
    const tone=tint(broad?0x81754d:0xa4a359,.91+.16*random(i,j));
    const p=(u,v)=>low(sample(u,v),-.029);
    const edge=times(7,k=>{
      const w=.087+.037*random(k,seed);
      return p(u+w*cos(k*TAU/7),v+.914*w*sin(k*TAU/7));
    });
    for(let k=0;k<7;k++)
      m.tri(edge[k],edge[(k+1)%7],p(u,v),tint(tone,.96+.085*random(k,id)));
  }
}

// The low blue-grey patch in the survey view is the conservation entrance.
// Slab divisions, hardware and changes in the paint colour are estimates.
function yaksuFacing(m,p,level,lip,end){
  const {a,h}=p,top=level+h,z=lip+.187;
  for(const s of sides){
    const x=s*a;
    // Narrow stone pieces on top of the sloping cheeks.
    const at=(q,t,offset)=>[x+q,level+.112+(h+.069)*t+offset,
      end+.153+(lip-end-.075)*t];
    for(let i=0;i<6;i++){
      const u=(i+.016)/6,v=(i+.987)/6;
      const c=tint(0xb3b2a0,.89+.132*random(i,s));
      shade(m,[at(-.122,u,0),at(.122,u,0),at(.122,v,0),at(-.122,v,0)],c,2);
      for(const j of sides){
        const q=.122*j;
        m.face(at(q,u,-.057),at(q,v,-.057),at(q,v,0),at(q,u,0),tint(c,.871));
      }
    }
    const edge=x-s*.072;
    for(let j=1;j<6;j++){
      const t=j/7,u=level+t*h,v=lip+(end-lip)*(1-t);
      const b=lip+.314+.753*random(j,s);
      if(v-b<.117)continue;
      m.tri([edge,u,b],[edge,u-.061,b+.059],[edge,u,v],0x777a69);
    }
    // Projecting foot and head of the door surround.
    const g=.813*s;
    m.box(g,z+.101,.397,.282,level-.021,level+.144,0xaca38e);
    m.box(g,z+.133,.412,.252,top-.29,top-.213,0xa9a798);
    for(let i=0;i<6;i++){
      const x0=g+.111*s,y=level+.252+i*.209;
      const c=i%3?0x938e7c:0x777760;
      m.tri([x0-.037,y,z+.259],[x0+.021,y+.039,z+.258],
        [x0-.029,y+.116,z+.258],c);
    }
    m.box(s*.489,z+.038,.048,.049,level+.111,top-.268,0x475e65);
    m.box(s*.456,z+.077,.036,.04,level+.111,top-.281,0x71909a);
  }
  // No access through the metal leaf.
  for(const v of [.261,.626,1.36]){
    m.box(0,z+.059,.951,.046,level+v+.03,level+v+.071,0x7e9397);
    for(const s of sides)
      m.box(s*.379,z+.089,.046,.041,level+v+.012,level+v+.059,0x938c72);
  }
  m.box(-.399,z+.112,.151,.053,level+.799,level+.853,0x989479);
  m.box(-.387,z+.151,.052,.043,level+.704,level+.842,0x615e4d);
  m.box(0,z+.243,2.167,.213,top+.163,top+.229,0xb4b49f);
  for(let i=0;i<5;i++){
    const x=(i-2)*.43;
    shade(m,[[x-.211,top-.178,z+.353],[x+.211,top-.178,z+.353],
      [x+.211,top+.151,z+.353],[x-.211,top+.151,z+.353]],
      tint(0xc7c4af,.921+.127*random(i,19)),2);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.344;
    shade(m,rect(x,z+.208,.336,.191,level+.024),
      tint(0xbcb398,.927+.134*random(i,14)),2);
  }
}

// Slender trees in the survey image stand above a lower hedge west of
// the tomb. The forest pixels do not resolve individual species or stems.
function poplar(m,x,z,h,id){
  const a=[x,-.402,z],b=[x+.193,h*.267,z+.066];
  const c=[x+.319,h*.586,z-.099],d=[x+.225,h*.897,z+.119];
  trunk(m,a,b,.191,.131,0x665139,m.near?6:4);
  trunk(m,b,c,.131,.083,bark,m.near?6:4);
  trunk(m,c,d,.083,.044,bark,4);
  m.rect(x+.035,z,.472,.461,h*.65);
  const n=10;
  for(let j=0;j<n;j++){
    const t=j/n;
    const start=t<.49?mix(b,c,t*2):mix(c,d,(t-.49)*1.941);
    const a=id+2.399*j,r=h*(.122-.06*t)*(.811+.335*random(j,id));
    const end=radial(start[0],start[2],start[1]+h*.155,r,a);
    const fork=radial(start[0],start[2],start[1]+h*.099,r*.618,a+.513);
    const tone=tint(0x507138,.826+.272*t+.197*random(id,j));
    if(!m.near){
      const p=mix(start,end,.32),u=[p[0]+.044,p[1],p[2]+.042];
      m.tri(start,end,u,bark);
      m.tri(start,[p[0]-.044,p[1],p[2]-.042],end,bark);
      m.tri(p,u,fork,0x695137);
      m.foliage(()=>{
        const [x,y,z]=end;
        const rim=times(5,k=>radial(x,z,y-.043*h,1.514*r,j+TAU*k/5));
        for(let k=0;k<5;k++){
          const a=rim[k],b=rim[(k+1)%5];
          m.tri(a,b,[x,y-.134*h,z],tint(tone,.817));
          m.tri(b,a,[x,y+.149*h,z],tone);
        }
      });
      continue;
    }
    m.beam(start,end,h*.0081,0x55402a,3);
    m.beam(mix(start,end,.33),fork,h*.005,0x695137,3);
    m.foliage(()=>{
      foliage(m,end[0],end[1]-.116*h,end[2],r*1.233,h*.253,tone,9+j+id);
      foliage(m,fork[0],fork[1]-.068*h,fork[2],r*.87,h*.192,tint(tone,1.162),id+j);
    });
  }
}

// Flattened grass by the turnout and low mats underneath the trees soften
// the edge of the ground texture. Stay inside the level part of the pad.
function lakesideGrass(m){
  const bed=(x,z,y,rx,rz,c,seed)=>{
    const n=m.near?12:6;
    const p=times(n,i=>{
      const a=i*TAU/n,t=m.near ? .762+.319*random(seed,i):.939+.24*random(seed,i);
      return [x+t*rx*cos(a),y,z+t*rz*sin(a)];
    });
    if(!m.near){
      for(let i=0;i<n;i++)m.tri(p[i],p[(i+1)%n],[x,y+.011,z],c);
      return;
    }
    for(let i=0;i<n;i++){
      const a=p[i],b=p[(i+1)%n],u=low(a,.09),v=low(b,.09);
      const f=[a[0]+(a[0]-x)*.167,u[1],a[2]+(a[2]-z)*.194];
      const g=[b[0]+(b[0]-x)*.167,v[1],b[2]+(b[2]-z)*.194];
      shade(m,[a,b,g,f],tint(c,.974));
      m.tri(a,b,[x,y+.011,z],tint(c,1.02+.098*random(i,seed)));
      if(i%3)grassClump(m,a[0],y-.048,a[2],.098+.066*random(seed,i),c,5);
    }
  };
  for(const [x,z,rx,rz,i] of [[-14.914,-3.753,1.56,1.831,4],[-12.424,-6.921,2.18,1.763,9],
    [-10.31,-10.211,1.873,1.72,8],[-6.103,-12.52,2.83,1.617,3],[1.832,-13.131,1.679,1.386,6],
    [-10.064,3.234,1.825,1.101,6],[10.237,5.149,1.437,1.021,7],[16.711,-4.656,1.298,1.825,2]])
    bed(x,z,-.112,rx,rz,0x6f7940,i);
  for(const [x,z,rx,rz,i] of [[-2.122,9.813,1.71,1.645,7],[4.261,9.339,2.641,1.373,5],
    [-6.784,8.832,2.463,.874,7],[8.162,8.314,1.544,1.435,4],[-8.616,6.669,1.443,1.217,4],
    [11.61,10.236,1.526,1.246,1],[-7.566,14.918,3.816,.575,3],[4.518,14.691,2.661,.511,4]])
    bed(x,z,-.103,rx,rz,0x94924a,i);
  if(!m.near)return;
  for(let i=0;i<109;i++){
    const x=-12.042+24.217*random(i,7.69),z=12.484+2.483*random(i,11.39);
    grassClump(m,x,-.143,z,.161+.028*random(i,3),tint(0xae9b4b,.81+.309*random(i,x)),5);
  }
  for(const s of sides)for(let i=0;i<14;i++){
    const x=(.681+.434*random(i,s))*s,z=5.99+1.935*random(s,i);
    grassClump(m,x,-.066,z,.097+.047*random(i,x),s*i%3?0x7d8848:0xa99245,4);
  }
}

// A wind-scoured grass edge above the reservoir. Use only the landward
// side of the existing break of slope, without an artificial revetment.
function reservoirEdge(m){
  for(const [k,[x,z,y]] of [[-15.896,16.684,-.168],[-13.038,17.647,-.151],
    [-11.174,17.139,-.151],[-7.801,17.381,-.164],[-4.344,16.781,-.15],
    [-.905,16.512,-.154],[.062,16.181,-.148],[-2.473,15.932,-.139],
    [8.445,15.242,-.145],[10.988,14.676,-.154],[14.08,13.036,-.153],
    [15.343,11.289,-.14],[16.868,8.03,-.147]].entries()){
    if(!m.near){
      for(let i=0;i<6;i++){
        const a=x+(i-2.5)*.274,b=z+.278*sin(i+k),t=y+.384+.133*random(k,i);
        m.tri([a-.265,y-.062,b-.081],[a+.252,y-.056,b+.113],[a+.153,t,b-.041],0xa5994b);
      }
      continue;
    }
    for(let j=0;j<7;j++){
      const f=x+1.347*(random(k,j)-.5),g=z+.777*(random(j,k)-.5);
      const h=.254+.292*random(j+x,k);
      stalks(m,f,y,g,h,7*k+j);
      grassClump(m,f,y,g,h*.764,tint(0xaa9541,.87+.31*random(k,j)),7);
    }
  }
}

// Umbrella crown, bifurcating boughs and pendulous shoots. The willow is
// offset from the closed front of the tomb as in the conservation image.
function willow(m,x,z){
  const root=[x,-.397,z],low=[x+.129,1.245,z-.082];
  const trunk1=[x+.28,2.407,z-.15],fork=[x-.33,5.63,z+.29];
  const top=[x-.836,8.947,z+.045];
  const n=m.near?11:6;
  trunk(m,root,low,.512,.401,0x5e442f,n);
  const knot=[x+.282,1.902,z-.142];
  trunk(m,low,knot,.401,.355,0x624832,n);
  trunk(m,knot,trunk1,.355,.33,0x644932,n);
  trunk(m,trunk1,fork,.33,.239,0x5c4835,n);
  trunk(m,fork,top,.239,.071,0x685342,n);
  m.rect(x+.092,z,.96,.939,5.42);
  if(m.near){
    for(let i=0;i<9;i++){
      const t=i*2.399+.22,w=.875+.358*random(i,z);
      const neck=radial(x+.073,z,.402+.462*random(i,x),.302,t-.094);
      const knee=radial(x,z,.041+.094*random(i,z),.527,t+.133);
      const foot=radial(x,z,-.216,w,t);
      trunk(m,knee,neck,.149,.097,0x57442e,5);
      m.beam(knee,foot,.176,0x675034);
      const spur=radial(x,z,-.178,w*.844,t+.523);
      m.beam(mix(knee,foot,.328),spur,.083,0x433725,3);
      grassClump(m,foot[0],-.144,foot[2],.132,0x94793e,5);
      const end=radial(low[0],low[2],low[1],.407,t+.132);
      const crest=radial(trunk1[0],trunk1[2],trunk1[1],.328,t-.062);
      m.beam(neck,end,.054,0x53432f);
      m.beam(end,crest,.057,i%2===0?0x513d2b:0x693f2d,3);
    }
  }
  for(let i=0;i<9;i++){
    const a=TAU*i/9+.147,r=3.47+1.27*random(i,z),h=7.377+1.56*random(z,i);
    const v=radial(x,z,5.83+.54*sin(i),r*.527,a-.23);
    const q=radial(x,z,h,r,a);
    const c=tint(0x617b3e,.93+.184*sin(11*i));
    const base=i%3?fork:trunk1;
    const u=radial(x,z,h-.417,r*.956,a+.293);
    const tip=radial(x,z,h+.369,r+.659,a+.108);
    const count=m.near?5:3;
    trunk(m,base,v,.175,.113,bark,count);
    m.beam(v,q,.169,0x534532,count);
    m.beam(v,u,.097,0x604431,count);
    if(m.near){
      m.beam(q,tip,.082,0x493921);
      m.beam(v,radial(x,z,h+.523,r*.892,a-.33),.111,0x524230,3);
      m.beam(q,radial(x,z,h+.387,r+.358,a-.179),.058,0x664a34,3);
      m.beam(u,radial(x,z,h+.031,r+1.078,a+.314),.073,0x664a34,3);
    }
    m.foliage(()=>{
      foliage(m,q[0],h-.304,q[2],2.37,3.06,c,i+3);
      if(m.near)foliage(m,u[0],h-.496,u[2],1.69,2.581,tint(c,1.077),i+27);
    });
    const strands=19;
    for(let j=0;j<strands;j++){
      if(!m.near&&j%3===2)continue;
      const theta=a+(j/strands-.451)*1.125,k=i*strands+j;
      const outward=1.411+1.503*random(i,k),span=(m.near ? .174:.245)*(.754+.515*random(k,i));
      const y=max(2.463+.618*random(17,k),h-2.338-3.284*random(k,6));
      const point=(dr,b,s,w)=>{
        const f=theta+.157*sin(b*.739+k);
        const sw=.182*sin(b*1.58+k);
        return [q[0]+cos(theta)*dr-(s*w+sw)*sin(f),b,q[2]+sin(theta)*dr+(s*w+sw)*cos(f)];
      };
      const C=tint(c,.873+.538*random(8,k));
      const t=.365+.31*random(k,1);
      const rows=[[outward*.459,h+1.741,span*.781],[outward*.917,h+.674,span],
        [outward,h-.923,span*.812]];
      if(m.near)rows.push([outward-.239,y+.668,span*t]);
      const ribbon=rows.map(([p,y,d])=>sides.map(s=>point(p,y,s,d)));
      const end=point(outward-.312,y,1,.04);
      m.foliage(()=>{
        const last=ribbon.length-1;
        for(let l=0;l<last;l++)
          shade(m,[...ribbon[l+1],ribbon[l][1],ribbon[l][0]],C,4,0,(l+1)/last,1,l/last);
        m.tri(...ribbon[last],end,tint(C,.89));
        if(!m.near)return;
        if(j%3===1){
          const a=point(outward*.682,h+1.234,-1,.144),b=point(outward*.597,h+.341,1,.211);
          const axis=point(outward*.513,h-1.316,-1,.112);
          const fork=point(outward*.682,h-1.523,1,.113);
          shade(m,[axis,fork,b,a],tint(C,.813),4);
          m.tri(axis,fork,point(outward*.611,y+.782,-1,.037),tint(C,.883));
        }
        for(let l=0;l<6;l++){
          const p=1+l%2,t=(.136+l*.143),s=sides[l%2];
          const axis=mix(ribbon[p][l%2],ribbon[p+1][l%2],t);
          const b=[axis[0]+s*.138*cos(theta+.42),axis[1]-.345,axis[2]+s*.129*sin(theta+.42)];
          const u=[axis[0]+s*.035*sin(theta+.42),axis[1]-.183,axis[2]-s*.043*cos(theta+.42)];
          m.tri(axis,b,u,tint(C,1.086));
        }
      });
      // Fine woody switches remain visible under the summer foliage and
      // preserve the silhouette of the willow once the leaf range is hidden.
      if(j%3!==0)continue;
      const p=point(outward*.546,h+.509,0,0);
      const axis=point(outward*.953,h-.95,0,0);
      const b=point(outward-.26,y+.841,0,0);
      const k1=tint(0x664f32,.914+.25*random(j,i));
      if(m.near)m.beam(q,p,.073,k1,3);
      const line=(a,b,v)=>m.face([a[0]-v,a[1],a[2]+.017],[a[0]+v,a[1],a[2]-.017],
        [b[0]+v,b[1],b[2]-.017],[b[0]-v,b[1],b[2]+.017],k1);
      if(!m.near)line(q,p,.042);
      line(p,axis,.031);
      line(axis,b,.019);
      m.tri([b[0]-.018,b[1],b[2]+.019],[b[0]+.018,b[1],b[2]-.019],end,k1);
    }
  }
  m.foliage(()=>{
    foliage(m,x,7.693,z,4.616,4.321,0x72894a,83);
    foliage(m,x-.59,9.34,z+.053,3.46,3.32,0x758d4b,19);
  });
}

// Flowering rushes by the reservoir. Leave the narrow path west of
// the willow open, including its turn between the exposed roots and bank.
function reeds(m,x,z,id){
  if(!m.near)return;
  for(let i=0;i<10;i++){
    const p=x+1.384*(random(i,id)-.5),q=z+1.412*(random(id,i)-.5);
    const h=.132+.044*random(i+.64,id),j=i*.427+id;
    grassClump(m,p,-.142,q,h,tint(0x95903a,.773+.441*random(j,id)),6);
    const tip=radial(p,q,h-.155,.157,j);
    m.tri([p-.019,-.147,q],[p+.023,-.147,q],tip,0x726530);
    const [a,b,c]=tip;
    m.tri([a-.035,b-.062,c],[a+.034,b-.043,c],[a+.016,b+.045,c+.046],0xd1bc6c);
  }
}

export function yaksu(m){
  const end=mound(m,8.13,8.1,-.06,3.31,0xa29c57,17,
    {power:.9,rough:true,gate:{a:1.354,rise:0,h:1.779,finish:2}});
  willow(m,-2.167,9.89);
  reservoirEdge(m);
  lakesideGrass(m);
  for(const [i,[x,z]] of [[-5.14,8.35],[-4.28,9.23],[-3.687,10.76],
    [2.672,9.2],[4.137,9.592],[4.742,10.83],[6.44,8.036],[7.94,7.35],
    [-8.917,6.761],[-8.243,5.337]].entries())reeds(m,x,z,7+i);
  for(const [x,z,r,c] of [[-10.33,3.62,.745,0xe2daba],[-9.814,3.912,.386,ash],
    [7.093,7.128,.483,0x927e62],[7.42,6.61,.356,0xaea384],[-6.87,8.76,.287,0x978467]])
    boulder(m,x,-.114,z,r,c,8*x);
  trail(m,-.064,[[.012,end,1.76],[.153,9.954,1.521],[.47,11.535,1.536],
    [-.677,12.514,1.48],[-4.12,12.843,1.536],[-8.22,11.873,1.682],
    [-11.52,9.16,1.473],[-14.8,5.442,1.315],[-17.45,.34,.84,-.156]],0xb3a582,true);
  for(const [i,[x,z]] of [[2.739,8.44],[4.446,8.409],[6.146,9.355],
    [10.875,7.789],[-10.16,6.165],[-11.803,-.617],[-6.963,7.363]].entries()){
    if(!m.near)break;
    for(let j=0;j<7;j++){
      const t=i+j*.426;
      stalks(m,x+.364*cos(t),-.129,z+.392*sin(t),.254+.213*random(i,j),t);
    }
  }
  for(const s of sides){
    verge(m,s*8.484,10.012,-.124,6.5,4.1,0x8e8537,52+s,31,true);
    verge(m,s*11.321,.711,-.14,3.97,8.3,0x93974c,31+s,36,true);
    verge(m,s*3.822,-10.28,-.119,6.8,3.42,0x879450,13+s,26,true);
    for(let i=0;i<8;i++){
      const a=s*(9.336+random(s,i)*1.526-(s>0&&i===7 ? .841:0));
      const b=5.68-2.79*i+.371*sin(3*i+s);
      const h=1.079+random(a,i)*.84,k=tint(spruce,.862+.27*random(i,b));
      foliage(m,a,-.51,b,.714+random(i,s)*.475,h,k,i);
      if(m.near)foliage(m,a+.238,-.471,b+1.062,.849,h*.766,tint(k,1.19),i+.713);
      else m.ring(a+.238,b+1.062,.819,.838,-.146,.414,.421,h*.687-.452,tint(k,1.126),4);
    }
  }
  for(const [x,z,h,id] of [[-15.36,-3.58,11.923,17],[-12.97,-6.74,7.747,21],
    [-10.58,-9.9,8.486,6],[-6.248,-12.7,6.733,14],[16.763,-4.68,7.864,12]])
    poplar(m,x,z,h,id);
  for(const [x,z,h,id] of [[-14.96,-7.977,6.767,14],[1.965,-13.58,5.494,37],
    [17.485,1.863,5.167,46]])redPine(m,x,-.14,z,h,id);
}

// The skyline in the archival view has open pine crowns with long lateral
// branches. The two trunk positions follow the earlier interpretation.
function fieldPine(m,x,y,z,h,id){
  const alpha=2.399*id;
  const make=(r,t,d)=>radial(x,z,y+t*h,r*h,alpha+d);
  const base=[x,y-.24,z],heel=make(.016,.102,-.264),knee=make(.041,.293,.034);
  const crook=make(.073,.475,-.177),limb=make(.056,.639,.701);
  const central=make(.113,.808,.424),tip=make(.156,.923,.297);
  const a=.026*h,n=m.near?7:4;
  const levels=[[base,1.249],[heel,.921],[knee,.837],[crook,.713],[limb,.519],[central,.314],[tip,.158]];
  m.rect(x,z,a*2.608,a*2.527,y+h*.654);
  for(let i=1;i<levels.length;i++){
    const [p,v]=levels[i-1],[q,w]=levels[i];
    trunk(m,p,q,a*v,a*w,tint(i<3?0x624430:0x84533b,.945+.052*i),n);
  }
  if(m.near)for(let i=0;i<6;i++){
    const t=i*TAU/6+.208,u=radial(x,z,y+.133,a*1.345,t);
    const q=radial(x,z,y-.167,a*3.843,t+.245);
    const p=radial(heel[0],heel[2],heel[1]-.286,a*.783,t-.177);
    m.beam(p,u,.121,0x523a2b,4);
    m.beam(u,q,.143,0x513827,4);
    grassClump(m,q[0],y,q[2],.117,0x939049,5);
  }
  const c=tint(0x40572d,.914+.165*random(x,h));
  for(let j=0;j<8;j++){
    const t=alpha+j*2.399+.238*random(j,id),w=h*(.241-.0144*j);
    const start=j<=2?mix(crook,limb,.113+.267*j):mix(limb,central,.147*(j-2));
    const elbow=radial(start[0],start[2],start[1]+h*.068,.527*w,t-.112);
    const end=radial(start[0],start[2],elbow[1]+h*(.031+.041*random(j,z)),w,t+.177);
    const side=radial(elbow[0],elbow[2],end[1]+h*.044,.621*w,t+.994);
    const tone=tint(c,.917+j*.052);
    if(m.near){
      m.beam(start,elbow,a*.56,0x664936,5);
      m.beam(elbow,end,a*.411,0x7a4f36,4);
      m.beam(elbow,side,a*.333,0x81513a,4);
      m.beam(mix(elbow,end,.548),low(end,.315),a*.263,0x594738,3);
      for(let k=0;k<4;k++){
        const u=t+k*1.67;
        const twig=radial(end[0],end[2],end[1]+h*(.018+.023*random(k,j)),w*.532,u);
        m.beam(end,twig,.048,0x664634,3);
        foliage(m,twig[0],twig[1]-.117,twig[2],w*.433,h*(.061+.024*random(j,k)),
          tint(tone,.884+.273*random(id,k)),39+j*4+k);
      }
      foliage(m,side[0],side[1]-.186,side[2],.761*w,h*.105,tint(tone,1.14),11+j);
      foliage(m,end[0],end[1]-.194,end[2],w*.855,h*.153,tone,j);
    }else{
      m.beam(start,end,.116,bark,3);
      foliage(m,end[0],end[1]-.201,end[2],w*1.089,h*.159,tone,j);
    }
  }
  foliage(m,tip[0],tip[1]-h*.079,tip[2],h*.155,h*.129,tint(c,1.127),57);
}

// Irregular mats of trampled grass at the foot of the bank. The centre
// sits on the level turf and the rims dip into the game terrain.
function fieldFloor(m){
  for(const [id,[x,z,w,d,tone]] of [
    [-14.34,11.159,2.64,2.546,0x909649],[-8.941,13.462,4.082,2.869,0x948d45],
    [-4.618,14.243,3.174,1.569,0x96904d],[2.618,13.781,4.061,2.039,0xa39752],
    [9.335,13.741,3.059,2.029,0x898544],[13.419,10.73,3.069,2.161,0x929753],
    [16.235,4.87,1.747,4.639,0x949749],[15.842,-1.482,1.82,3.445,0x8c9047],
    [16.068,-9.476,2.613,2.887,0x808642],[-17.632,6.445,1.785,1.862,0x777b3e],
    [-16.285,-3.82,1.779,3.221,0x8e8545],[-13.973,-12.168,3.259,1.979,0x908842],
    [-8.124,17.129,3.716,1.791,0x9b8c49],[11.188,17.898,4.113,1.612,0xa79149],
    [-15.392,17.228,2.936,1.572,0x938949],[17.627,16.837,1.576,1.763,0x878144]
  ].entries()){
    const c=tint(tone,.611+.078*random(id,7));
    const n=m.near?13:7,t=TAU/n;
    const ring=times(n,j=>{
      const a=t*j+.325*id,k=.731+.344*random(j,id);
      return [x+w*k*cos(a),-.048,z+d*k*sin(a)];
    });
    const uv=([u,,v])=>[(62.65+52*(u-x)/w)/251.392,1-(62.65+52*(v-z)/d)/251.392];
    const center=[x,-.023,z];
    if(!m.near){
      for(let j=0;j<n;j++)m.tri(ring[j],ring[(j+1)%n],center,c);
      continue;
    }
    const down=([a,,b])=>[a+.24*(a-x),-.126,b+.271*(b-z)];
    for(let j=0;j<n;j++){
      const a=ring[j],b=ring[(j+1)%n];
      m.tri(a,b,center,tint(c,.946+.067*random(id,j)),TEX.arch,[uv(a),uv(b),uv(center)]);
      shade(m,[a,b,down(b),down(a)],tint(c,1.042));
      grassClump(m,a[0],-.079,a[2],.083+.046*random(j,id),tint(c,.913),5);
    }
  }
}

// Just the southern margin, sampled from this site's existing terrain pad.
// Follow its 10 m triangle split where the track drops towards w1082757398.
const villageRows=[
  [-38,-8,-8,-8,-8,-8,-48],
  [-38,-8,-8,-8,-8,-8,-98],
  [-208,-148,-118,-108,-98,-88,-198],
  [-698,-628,-558,-558,-558,-558,-598],
];
function villageSoil(x,z) {
  const a=2.4*PI/180;
  const u=(x*cos(a)-z*sin(a)+29.06229)/10,v=(z*cos(a)+x*sin(a)-10.17368)/10;
  if(v<=0)return -.08;
  const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;
  const A=villageRows[j][i],B=villageRows[j][i+1],C=villageRows[j+1][i],D=villageRows[j+1][i+1];
  return (f+g<1 ? A+f*(B-A)+g*(C-A) : D+(1-f)*(C-D)+(1-g)*(B-D))*.01;
}

// Broken margins of the two cultivated plots. Both ends taper below the
// ground. Above the shoulder, dried seed heads remain visible in winter.
function fieldEdge(m){
  for(const s of sides){
    const count=m.near?40:14;
    let before;
    for(let j=0;j<=count;j++){
      const t=j/count,x=s*(5.74+t*11.92);
      const z=18.31-.519*cos(2.19*t+s*.86)+.248*sin(t*9)+.089*random(j,s);
      const f=sin(PI*t)**.58*(.524+.47*random(j,s+49));
      const h=-.053+f*(.133+.068*sin(t*14+1)**2);
      const w=.56+.339*sin(t*12)**2;
      const pts=[-.94,-.27,.16,.88].map((k,i)=>{
        const u=x+.062*sin(i*5+j),v=z+k*w+.125*random(j,i);
        return [u,villageSoil(u,v)+((i===0||i===3)?-.057:h*(i===1?.89:1)),v];
      });
      if(before)for(let k=0;k<3;k++){
        const c=[0x625d46,0x78704a,0x645f43][k];
        shade(m,[before[k],before[k+1],pts[k+1],pts[k]],tint(c,.896+.157*random(j,k)));
      }
      if(m.near&&j%3!==1){
        const [u,y,v]=pts[1];
        grassClump(m,u,y-.025,v,.091+.056*random(j,s),0x928054,5);
        m.foliage(()=>grassClump(m,u+.054,y-.016,v-.058,.083+.023*random(j,s),0x7b903f,4));
      }
      before=pts;
    }
    for(let j=0;j<9;j++){
      const x=7.701+j*1.268+.162*random(s,j);
      let prev;
      for(let i=0;i<11;i+=m.near?1:5){
        const t=i/10,z=20.87+.46*random(j,s)+t*(5.35+.65*random(j,5));
        const u=s*(x+.113*sin(i*.593+j)+.083*random(j,i));
        const h=villageSoil(u,z);
        const a=.089+.172*random(j,i),peak=sin(PI*t)*.096-.046;
        const pts=[[-a,-.043],[.036,peak],[a+.11,-.057]].map(([d,y])=>
          [u+d,villageSoil(u+d,z)+y,z+.051*sin(d*10)]);
        if(prev)for(let k=0;k<2;k++){
          const col=tint(k?0x766746:0x63583a,.893+.18*random(j*s,i));
          shade(m,[prev[k],prev[k+1],pts[k+1],pts[k]],col);
        }
        prev=pts;
        if(!m.near)continue;
        for(let l=0;l<2;l++){
          const b=z+.119*l+.051*random(i,l),c=u+.136*l+.054*random(l,j)-.091;
          const d=.067+.056*random(l,i);
          const v=0x948158;
          m.tri([c-.03,h-.06,b+.022],[c+.03,h-.06,b-.022],[c+.069,h+d,b-.017],v);
          m.tri([c+.017,h-.06,b+.043],[c+.059,h-.062,b-.03],[c+.145,h+d*.85,b+.041],tint(v,.879));
        }
      }
    }
  }
  for(const [i,[x,z]] of [[-14.511,16.681],[-10.921,18.715],[-8.284,18.827],
    [10.272,17.181],[12.837,17.963],[16.342,18.654],[16.536,9.428],
    [17.978,-2.947],[-17.513,10.204],[-16.222,-5.467]].entries()){
    if(!m.near)continue;
    for(let j=0;j<8;j++){
      const t=j*1.84,r=.278+.321*random(i,j);
      stalks(m,x+r*cos(t),-.079,z+r*.71*sin(t),.241+.241*random(j,i),i*8+j);
    }
  }
}

// Use a single continuous cross section for both wheel marks and the
// intervening grass. Narrowing and rolled margins follow the same curve.
function wheelTracks(m){
  const ruts=[
    [-.05,14.64,.54,.207],[.35,16.31,.61,.343],[1.39,18.33,.703,.455],
    [2.92,20.14,.711,.418],[3.296,21.331,.689,.48],[3.821,22.89,.639,.512],
    [3.987,24.871,.659,.516],[4.195,26.927,.681,.514],[4.417,28.663,.707,.479],
    [4.482,29.957,.726,.433],[4.533,30.267,.709,.376]
  ];
  const query=(i,t)=>{
    const a=ruts[max(i-2,0)],b=ruts[i-1],c=ruts[i],d=ruts[min(i+1,ruts.length-1)];
    const curve=(a,b,c,d)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
    return b.map((v,k)=>curve(a[k],v,c[k],d[k]));
  };
  let before,index=0;
  for(let i=1;i<ruts.length;i++){
    const n=m.near?Math.ceil((ruts[i][1]-ruts[i-1][1])/.377):2;
    for(let j=before?1:0;j<=n;j++,index++){
      const t=j/n,[x,z,gap,width]=query(i,t);
      const [u,v]=query(i,t+.001),[p,q]=query(i,t-.001);
      const yaw=Math.atan2(p-u,v-q)*(i<ruts.length-1?1:1-t);
      const off=(r,h)=>{
        const a=x+r*cos(yaw),b=z+r*sin(yaw);
        return [a,villageSoil(a,b)+h,b];
      };
      const damp=min(1,(z-14.64)*1.66,(30.267-z)*2.88);
      const row=off(0,.043*damp-.007);
      const side=s=>{
        const n=gap+.024*sin(s*5+z*1.23);
        const w=width*(.82+.21*random(z,s)+.061*sin(6*x));
        const step=(r,h)=>off(s*(n+w*r),h*damp-.017*(1-damp));
        return [
          step(-.87,.047),step(-.511,.035),step(.467,.029),step(.75,.038),
          step(1.08+.19*random(index,s),.013),step(1.438+.34*random(s,index),-.055)
        ];
      };
      const pts=[...side(-1).reverse(),row,...side(1)];
      if(before)for(let k=0;k<12;k++){
        const l=min(k,11-k);
        const col=pos=>{
          const c=[0x474634,0x615938,0x786544,0x6d593f,0x715d45,0x7d6e45,0x79724b][min(pos,12-pos)];
          return tint(c,.932+.111*random(index,pos));
        };
        const a=before[k],b=before[k+1],c=pts[k+1],d=pts[k];
        weatheredFace(m,[a,b,c,d],[col(k),col(k+1),col(k+1),col(k)],l===3?2:0,index%2===0);
      }
      if(m.near&&z>14.91&&z<29.73){
        const tuft=(p,h,c)=>grassClump(m,p[0],p[1]-.041,p[2],h,c,4,.043);
        tuft(off(.25*(random(index,8)-.5),.032),.082+.049*random(index,5),0x8d7645);
        const s=index%2===0?1:-1;
        const edge=off(s*(gap+.733*width),.022);
        tuft(edge,.061+.067*random(index,6),0x7c7447);
        if(index%4===0){
          const [a,b,c]=off(s*(gap+.97*width),.01);
          boulder(m,a,b-.051,c,.128+.071*random(index,4),0x85755a,55+index);
        }
        m.foliage(()=>{
          if(index%4!==1)tuft(off(-.23*(random(index,1)-.5),.039),.122,0x768940);
          tuft(off(s*(gap+.986*width),.033),.117,0x7b8d44);
        });
      }
      before=pts;
    }
  }
}

// Vertex colours interpolate the transition at the foot of the bank. Keep
// the existing canopy and ground textures in the common survey atlas.
function weatheredFace(m,pts,colors,swatch=0,flip=false) {
  const [x,y,w,d]=swatches[swatch];
  const uv=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>
    [((x+w*u)/256-.009)/.982,1-((y+d*(flip?1-v:v))/256-.009)/.982]);
  for(const i of pts.length===3?[0,1,2]:[0,1,3,1,2,3])m.vertex(pts[i],colors[i],m.near?TEX.arch:0,uv[i]);
}
function bankFace(m,points,summer,j) {
  const colors=points.map(([x,y,z])=>{
    const slope=min(1,max(0,(y+.38)/1.723));
    const drift=.033*sin(x*1.29+z*.43)+.046*cos(z*.737-x*.66);
    return tint(summer?0x849449:0x7c754d,.769+.23*slope+drift);
  });
  weatheredFace(m,points,colors,0,j%2===1);
}

// A low layer of growing grass follows the dark dormant sod. The optional
// foliage range tapers on the crown. Neither season changes the bank's
// collision footprint or walkable grade.
function villageGrass(m,rows,n,h) {
  m.foliage(()=>{
    let before;
    for(let j=0;j<rows.length;j++){
      const cur=rows[j].map(([x,y,z],i)=>{
        const t=(i%n)*TAU/n;
        const rise=j===0?-.035:j===rows.length-1?.064+.011*cos(t*5):
          j===rows.length-2?.071+.016*sin(t*4-j):
          .097+.029*sin(t*4-j)+.018*cos(t*7+j);
        return [x,y+rise,z];
      });
      if(before)for(let i=0;i<n;i++){
        const a=before[i],b=before[i+1],c=cur[i+1],d=cur[i];
        bankFace(m,[a,b,c,d],true,j);
      }
      before=cur;
    }
    for(let i=0;i<n;i++)bankFace(m,[before[i],before[i+1],[0,h+.061,0]],true,i);
  });
}

// Museum views show a broad flat crown and a steep bank above the village.
// Neither the old survey fence nor a cut into the chamber can be verified
// as a permanent part of the present landscape.
export function ryongdaechong(m){
  mound(m,15.41,14.38,-.109,4.739,0x7d764c,41,{broad:true,power:.664,rough:true});
  fieldPine(m,-18.16,-.138,6.221,8.27,37);
  fieldPine(m,16.93,-.131,-10.14,6.417,25);
  fieldFloor(m);
  fieldEdge(m);
  wheelTracks(m);
  for(const s of sides){
    for(let j=0;j<4;j++){
      const x=s*(8.63+3.046*j);
      verge(m,x,17.125,-.129,3.72,4.42,0x7b7048,45+j*s,20,true);
      for(let i=0;i<5;i++){
        const a=x-.312+.806*random(x,i),b=14.221+.154*i-.87*j;
        if(m.near||i===2)boulder(m,a,-.215,b,.221+.251*random(i,j),i%3?0x928167:0xa79c81,i+j*3);
      }
    }
    for(let j=0;j<5;j++){
      const z=-11.731+j*4.69+(j===4&&s<0?1.426:0);
      verge(m,s*17.85,z,-.132,3.72,5.22,0x746a43,19+j,13,true);
      if(j%2===0){
        const x=s*(16.633+.51*sin(j+3)+(s<0&&j===4?1.273:0));
        foliage(m,x,-.373,z,.817,.964+.326*cos(j),spruce,9+j);
        if(m.near)foliage(m,x,-.224,z+.85,.793,.72+.17*cos(j),0x64813b,26+j);
      }
    }
  }
  // Patches of dry grass extend inwards over the field edge.
  for(const s of sides){
    verge(m,s*4.97,16.532,-.143,3.55,2.921,0x776d41,17+s,41,true);
    verge(m,s*5.743,19.252,-.153,3.481,2.044,0x817448,63+s,28,true);
  }
}
