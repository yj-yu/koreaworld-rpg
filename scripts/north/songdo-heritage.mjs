// The two sites survive as open-air stonework. Preserve the open sky
// between the shafts and the turf all the way to the top of the mound.
import { PI, TAU, sin, cos, abs, min, max, mix, tint, TEX } from './model-kit.mjs';

const white = 0xffffff;
const patches = {
  ochre:[4,4,118,104], granite:[126,4,252,104], sod:[4,112,141,252],
  letters:[149,112,197,252], rolls:[205,112,252,180], lichen:[205,188,252,252],
  sun:[149,112,200,252], shade:[208,112,252,252]
};
const uv = (x,y) => [(x/256-.009)/.982,1-(y/256-.009)/.982];
const cell = m => m.site.key==='munrae' ? TEX.clock : TEX.ivy;
const turn = (a,y) => [a[0],y,a[2]];
const vary = n => .5+.5*sin(11.997*n+sin(n*2.61)*10.23);
const arc = (i,n,r,y,x=0,z=0) => [x+r*cos(TAU*i/n),y,z+r*sin(TAU*i/n)];

function face(m,a,b,c,d,key,color=white) {
  const [l,t,h,s]=patches[key];
  m.face(a,b,c,d,color,cell(m),[uv(l,s),uv(h,s),uv(h,t),uv(l,t)]);
}
function top(m,x,z,w,d,y,key,col) {
  face(m,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],key,col);
}
function deck(m,x,z,w,d,y,color) {
  m.tread(x,z,w,d,y);
  m.turf(()=>{
    const nx=m.near?Math.ceil(w/2.24):1,nz=m.near?Math.ceil(d/2.24):1;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const X=x+w*((i+.5)/nx-.5), Z=z+d*((j+.5)/nz-.5);
      const grid=(u,v)=>[x+w*(u/nx-.5),y,z+d*(v/nz-.5)];
      face(m,grid(i,j+1),grid(i+1,j+1),grid(i+1,j),grid(i,j),'sod',tint(color,.958+.08*vary(X+Z*3)));
    }
  });
}

// A short edge on each corner keeps the fitted stones from looking
// like cut cubes. Leave the buried bases open and use real shadow gaps.
function edge(x,z,w,d,y,c) {
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
  return [[l+c,y,s],[r-c,y,s],[r,y,s-c],[r,y,n+c],
          [r-c,y,n],[l+c,y,n],[l,y,n+c],[l,y,s-c]];
}
function cap(m,p,x,y,z,w,d,key,col) {
  const [l,t,r,b]=patches[key], a=[x,y,z];
  const map=q=>uv(l+(r-l)*(.5+(q[0]-x)/w),t+(b-t)*(.5+(q[2]-z)/d));
  for(let i=0;i<p.length;i++){
    const q=p[i],h=p[(i+1)%p.length];
    m.tri(a,q,h,col,cell(m),[map(a),map(q),map(h)]);
  }
}
function slab(m,x,z,w,d,y,h,key,col=white,cut=.056,underside=false) {
  if(min(w,d)<.15){
    const [a,b,c,e]=[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
    for(const [p,q] of [[a,b],[b,c],[c,e],[e,a]]){
      face(m,p,q,turn(q,h),turn(p,h),key,col);
    }
    if(underside)face(m,e,c,b,a,key,tint(col,.58));
    top(m,x,z,w,d,h,key,col);
    return;
  }
  const c=min(cut,w*.2,d*.2), lip=min(c*.72,(h-y)*.32);
  const base=edge(x,z,w,d,y,c), rim=edge(x,z,w,d,h-lip,c);
  const crown=edge(x,z,w-lip*2,d-lip*2,h,c*.68);
  for(let i=0;i<8;i++){
    const j=(i+1)%8, shade=tint(col,i%2?.81:.944);
    face(m,base[i],base[j],rim[j],rim[i],key,shade);
    face(m,rim[i],rim[j],crown[j],crown[i],key,col);
  }
  cap(m,crown,x,h,z,w,d,key,col);
  if(underside)cap(m,base.reverse(),x,y,z,w,d,key,tint(col,.57));
}

// Offset joints and slightly uneven bedding in the exposed walls. The
// inlaid steps leave a recess between courses on the flank of the tomb.
function courses(m,left,right,z,levels,stone,seed,w,key='ochre') {
  if(!m.near){
    m.box((left+right)/2,z-.22,right-left,.42,levels[0],levels.at(-1),stone);
    return;
  }
  m.box((left+right)/2,z-.23,right-left-.08,.27,levels[0],levels.at(-1)-.07,tint(stone,.46));
  for(let j=1;j<levels.length;j++){
    let a=left;
    for(let i=0;a+.05<right;i++){
      const u=seed+j*17+i, n=w*(i===0&&j%2?.59:.84+.4*vary(u));
      const b=(right-a<n+w*.51)?right:a+n;
      const y=levels[j-1]+.012,h=levels[j]-.01;
      const drift=.036*vary(u*2)-.018;
      const col=tint(0xffe5c9,.738+.21*vary(u*.86));
      const low=[a+.01,y,z+drift],end=[b-.014,y,z+drift];
      const upper=[b-.032,h-.018,z+drift-.015],beg=[a+.03,h-.018,z+drift-.015];
      const g=[a+.065,h,z+drift-.058],k=[b-.058,h,z+drift-.058];
      const back=p=>[p[0],p[1],z-.31];
      face(m,low,end,upper,beg,key,col);
      face(m,beg,upper,k,g,key,tint(0xffeddb,.86+.11*vary(u)));
      face(m,g,k,back(k),back(g),key,col);
      face(m,back(low),low,beg,back(beg),key,tint(col,.71));
      face(m,end,back(end),back(upper),upper,key,tint(col,.78));
      a=b;
    }
  }
}


// Both sites use short rises with a measured tread at every change of level.
// The routes through the grasses are interpretive where photos end.
function stair(m,x,z,width,run,start,end,count,ground=end-.22) {
  const dh=(start-end)/count;
  for(let i=1;i<=count;i++){
    const n=z+(i-1)*run, s=n+run, y=start-i*dh;
    m.tread(x,(s+n)/2,width,run,y);
    const l=x-width/2,r=x+width/2;
    const color=tint(0xead9c3,.85+.12*vary(i-x));
    const front=[l,y,s],side=[r,y,s],rear=[r,y,n],corner=[l,y,n];
    const key='ochre';
    const toe=i===count?ground:y-dh-.022;
    if(!m.near){
      face(m,turn(front,toe),turn(side,toe),side,front,key,tint(color,.79));
      face(m,front,side,rear,corner,key,color);
    }else{
      const j=width*(.29+vary(i+2.07*x)*.38)+l;
      const edge=(a,b)=>[a,y,b];
      const strip=(p,q,u,v,col)=>{
        const a=turn(p,toe),b=turn(q,toe);
        face(m,a,b,q,p,key,tint(col,.72));
        face(m,p,q,bevel(q),bevel(p),key,col);
        face(m,bevel(p),bevel(q),v,u,key,tint(col,.93));
      };
      const bevel=p=>[p[0],p[1]+.034,p[2]-.041];
      const p=turn(front,y-.034),q=turn(side,y-.034);
      const low=[j-.021,y-.034,s],high=[j+.021,y-.034,s];
      strip(p,low,corner,edge(j-.089,n),color);
      strip(low,high,edge(j-.089,n),edge(j-.047,n),tint(color,.46));
      strip(high,q,edge(j-.047,n),rear,tint(color,.89));
      if(i%2===1){
        const verge=i%4===1?-1:1;
        tuft(m,x+verge*(width*.5-.043),n+.084,y,.076,i-x,true);
      }
    }
  }
  for(const side of [-1,1]){
    const X=x+side*width/2;
    for(let i=0;i<count;i++){
      const n=z+i*run,y=start-(i+1)*dh;
      const col=0xd2be9f;
      const u=[X,y-(m.near?.034:0),n+run],v=[X,y,n];
      face(m,[X,ground,n],[X,ground,n+run],u,v,'ochre',col);
      if(m.near)m.tri(v,u,[X,y,n+run-.041],0x968266);
    }
  }
}

// Dry stems and seed heads stay visible against winter turf. Fresh blades
// and the leaves on the field margins use the seasonal draw range.
function tuft(m,x,z,y,h,i,green=false) {
  const seed=vary(i*5.17+x);
  const grass=green?0x819041:0xaa874c;
  const draw=()=>{
    for(let j=0;j<5;j++){
      const a=TAU*(seed+j*.382), r=h*(.31+vary(j+i)*.44);
      const u=cos(a),v=sin(a), w=max(.026,min(.038,h*.119));
      const p=[x+u*r*.28,y-.035,z+v*r*.28];
      const q=[x+u*r,y+h*(.51+vary(j+i*4)*.59),z+v*r];
      const t=[x+u*r*.43,y+h*.58,z+v*r*.43];
      const color=tint(grass,.83+.38*vary(i*23+j));
      m.tri([p[0]-w*v,p[1],p[2]+w*u],[p[0]+w*v,p[1],p[2]-w*u],q,color);
      if(!green && j===2 && h>.26){
        const p=mix(t,q,.88);
        m.tri([p[0]-.028,p[1],p[2]],[p[0]+.028,p[1],p[2]],[q[0]+.051,q[1]+.116,q[2]],0xc2ac74);
      }
    }
  };
  if(green)m.foliage(draw);else draw();
}
function bramble(m,x,z,y,h,seed) {
  for(let i=0;i<7;i++){
    const a=TAU*(i/7+seed),k=vary(i+seed);
    const v=[cos(a),0,sin(a)];
    const branch=(r,s)=>[x+v[0]*h*r,y+h*s,z+v[2]*h*r];
    const root=branch(.1,-.05),fork=branch(.24,.33),tip=branch(.44+.38*k,.6+.4*k);
    const side=mix(fork,tip,.44);
    side[0]-=.2*h*v[2];side[2]+=.2*h*v[0];
    m.beam(root,fork,.064,0x68482e);
    m.beam(fork,tip,.046,0x715037);
    m.beam(fork,side,.047,0x87633e);
    m.foliage(()=>{
      for(const [p,w] of [[mix(fork,tip,.75),.31],[side,.235]]){
        const [u,l,s]=p;
        const color=tint(0x678435,.74+.46*k);
        for(let j=0;j<6;j++){
          const a=arc(j,6,w*h,l,u,s), b=arc(j+1,6,w*h,l,u,s);
          m.tri(a,b,[u,l-h*w*.57,s],tint(color,.62));
          m.tri(b,a,[u+.08,l+h*w*.7,s],color);
        }
      }
    });
  }
}



// Sampled returns along the existing slope. Small tufts soften the
// exposed footing without changing the height of the farm track below.
function bankGrass(m) {
  for(const s of [-1,1]){
    const profile=s===1?[1.15,.55,.275,.148,.008,-.132,-.272,-.542,-.909]:
      [1.15,.55,.314,.274,.234,.165,.065,-.191,-.531];
    for(let i=1;i<profile.length;i++){
      for(let j=0;j<8;j++){
        const t=(j+.5)/8,z=-7+2*(i-1+t);
        const x=s*(7+.28*vary(i+j*s*.37));
        const y=profile[i-1]*(1-t)+profile[i]*t;
        if(i%2===0 && j===2)boulder(m,x,z,.32,.44,y-.12,y+.096,j+s*i,'ochre',0xc4b79b);
        tuft(m,x,z,y-.035,.186+.14*vary(i+8*j),i*j+s,j%3>0);
      }
    }
    const h=s===1?.141:.209;
    bramble(m,s*7.22,s===1?-1.41:1.18,h,.541,s*12.71);
    for(let i=0;i<34;i++){
      const x=s*(1.39+.149*i),z=10+.29*vary(i*.57);
      const y=-.909-(s>0?.022:.03)*x-.17*(z-10);
      tuft(m,x,z,y-.036,.19+.18*vary(i+s),i+.34*s,i%3>0);
      if(i%7===2)boulder(m,x,z,.39,.37,y-.148,y+.093,i+s,'ochre',0xad9474);
    }
  }
}


function burialGround(m) {
  const hi=1.24, lo=.04, grass=0x7e904e;
  deck(m,0,-.43,13.76,13.38,hi,grass);
  deck(m,0,8.07,13.76,3.62,lo,0x798b46);
  const upper=[-.08,.35,.76,1.114], lower=[-1.17,-.7,-.37,-.042];
  const wall=(l,r,z,rows,seed)=>courses(m,l,r,z,rows,0xa7835c,seed,1.21);
  wall(-6.88,6.88,6.26,upper,19);
  wall(-6.88,6.88,9.88,lower,39);
  m.turf(()=>{
    for(const [z,y] of [[6.26,hi],[9.88,lo]]){
      face(m,[-6.88,y-.28,z-.132],[6.88,y-.28,z-.132],[6.88,y,z],[-6.88,y,z],'sod',0x626d39);
    }
  });
  // Return the courses into the natural bank. The hillside reaches the
  // top of the upper lawn just beyond the northern edge.
  for(const s of [-1,1]){
    m.frame(6.88*s,0,-PI/2*s,()=>{
      const wallSide=(a,b,r,i)=>wall(min(-s*a,-s*b),max(-s*a,-s*b),0,r,i);
      wallSide(-7.12,5.99,[-.56,-.14,.32,.72,1.1],14+4*s);
      wallSide(6.26,9.61,[-1.14,-.78,-.37,-.05],24+7*s);
      const rim=(a,b,h)=>face(m,[-s*a,h-.27,-.132],[-s*b,h-.27,-.132],[-s*b,h,0],[-s*a,h,0],'sod',0x717741);
      m.turf(()=>{rim(-7.12,6.26,hi);rim(6.26,9.88,lo);});
    });
    stair(m,s*5.45,6.26,2.12,.36,hi,.21,6,-.12);
  }
  face(m,[-6.88,.86,-7.12],[6.88,.86,-7.12],[6.88,hi,-7.12],[-6.88,hi,-7.12],'sod',0x7c843f);
  stair(m,0,9.88,2.38,.32,lo,-1.15,7,-1.48);
  if(!m.near)return;
  bankGrass(m);
  for(let i=0;i<69;i++){
    const x=(vary(i)-.5)*13.4;
    if(abs(x)>4.27 && abs(x)<6.71)continue;
    for(const [z,y] of [[6.13,hi],[6.41,lo],[9.79,lo]]){
      if(z>9 && abs(x)<1.46)continue;
      const h=.075+vary(x*2.73+z)*.107;
      tuft(m,x,z-.1*vary(i*6),y,h,i+z,i%3!==0);
    }
  }
  for(const s of [-1,1]){
    bramble(m,s*6.36,-6.6,hi,s<0?.73:.9,s*.76);
    for(let i=0;i<59;i++){
      const z=vary(i*7.41+s)*13.03-6.97, x=s*(6.69+.11*cos(i));
      tuft(m,x,z,hi,.12+.19*vary(x*13+z),i,i%4!==2);
    }
  }
}


function kerb(m) {
  if(!m.near){
    m.ring(0,0,4.26,4.26,1.21,4.18,4.18,1.86,0xa88862,16,null);
    return;
  }
  // Slight batter and staggered vertical joints on the low retaining ring.
  const count=28;
  for(let j=0;j<3;j++){
    const r=4.26-.036*j,h=1.17+j*.234;
    m.ring(0,0,r-.07,r-.07,h,r-.1,r-.1,h+.236,0x635441,count,null);
    for(let k=0;k<count;k++){
      const i=k+(j%2)*.5, col=tint(white,.78+.216*vary(i+j*7));
      const p=(u,w,y)=>arc(i+u,count,r+w,h+y);
      const a=p(.012,0,.012),b=p(.986,0,.012);
      const c=p(.974,-.022,.216), d=p(.026,-.022,.216);
      const e=p(.05,-.063,.23),f=p(.955,-.063,.23);
      face(m,b,a,d,c,'ochre',col);
      face(m,c,d,e,f,'ochre',white);
      face(m,a,p(.014,-.17,.012),p(.042,-.17,.21),d,'ochre',0x938774);
      face(m,p(.986,-.17,.012),b,c,p(.956,-.17,.21),'ochre',0x928876);
      face(m,f,e,p(.06,-.37,.23),p(.95,-.37,.23),'ochre',col);
    }
  }
}
function mound(m) {
  const n=m.near?42:14, apex=4.22;
  kerb(m);
  const bands=m.near?[[4.11,1.73],[4.05,1.96],[3.93,2.33],[3.6,2.82],[3,3.38],
    [2.38,3.76],[1.61,4.03],[.99,4.16],[.51,4.2]]:
    [[4.2,1.79],[3.6,2.84],[2.34,3.75],[1.05,4.16]];
  let lower;
  // Share the sward colours at course boundaries so the patches of
  // weathered grass follow the earth, not the polygon edges.
  function sward(j,i){
    const a=TAU*i/n;
    const dry=m.near?max(0,min(1,(2.8-j)*.26+.45*sin(7*a+j*.61)+.27*cos(11*a-j*1.8))):.07;
    const q=.93+.08*cos(4*a+j)+.032*sin(i*TAU*.5);
    const r=Math.round(q*(100+48*dry)),g=Math.round(q*(137-34*dry)),b=Math.round(q*(59+10*dry));
    return r<<16|g<<8|b;
  }
  const lip=[];
  m.turf(()=>{
    for(const [j,[radius,y]] of bands.entries()){
      const row=Array.from({length:n},(_,i)=>{
        const f=m.near?min(.045,(apex-y)*.26,radius*.015):0;
        const r=radius+f*sin(i*4.17+j);
        return arc(i+.13*sin(j),n,r,y+f*cos(i*2.86+j));
      });
      if(j===1||j===2)lip.push(...row);
      if(lower)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        for(const [p,col,u,v] of [
          [lower[k],sward(j-1,k),3,251],[lower[i],sward(j-1,i),141,251],[row[k],sward(j,k),3,113],
          [lower[i],sward(j-1,i),141,251],[row[i],sward(j,i),141,113],[row[k],sward(j,k),3,113]
        ])m.vertex(p,col,cell(m),uv(u,v));
      }
      lower=row;
    }
    for(let i=0;i<n;i++)m.tri(lower[(i+1)%n],lower[i],[0,apex,0],0x738740);
  });
  if(m.near)for(const [i,[x,y,z]] of lip.entries()){
    tuft(m,x*.998,z*.998,y-.021,.108+.094*vary(i),i,i%4!==0);
  }

  // A single continuous pale rail, low enough to see the separate kerb.
  const posts=16,r=4.71,h=1.67,outer=[];
  for(let i=0;i<posts;i++){
    const a=TAU*i/posts, b=PI/posts;
    const p=arc(i,posts,r,1.24);
    outer.push([4.87*cos(a),4.87*sin(a)]);
    if(!m.near)continue;
    m.frame(p[0],p[2],a,()=>{
      slab(m,0,0,.26,.24,1.17,1.78,'granite',tint(white,.87+.088*vary(i)),.046);
    });
    m.frame(r*cos(b)*cos(a+b),r*cos(b)*sin(a+b),a+b+PI/2,()=>{
      const w=2*r*sin(b)-.195;
      slab(m,0,0,w,.16,h-.083,h+.086,'granite',0xf2f4ef,.032,true);
    });
  }
  if(!m.near)m.ring(0,0,r,r,h-.11,r,r,h+.09,0xcdc7b3,posts,null);
  m.block(outer,apex);
  if(m.near){
    m.ring(-4.38,4.02,.18,.16,1.17,.128,.115,1.61,0x86796b,7,null);
    m.ring(-4.38,4.02,.128,.115,1.61,.067,.066,1.77,0x968778,7);
    m.rect(-4.38,4.02,.33,.29,1.77);
  }
}


// The miniature hipped roof is carved into the stele cap. Separate the
// scooped soffit, curved fascia, hip ribs and high centre ridge in profile.
function steleCap(m,y) {
  const rows=[
    [.294,.195,.004,0], [.485,.332,.062,.078],
    [.645,.457,.146,.19],[.645,.457,.23,.19],
    [.526,.356,.263,.18],[.411,.209,.356,.118],[.319,.059,.486,.081]
  ];
  const point=([x,z,h,l],a,b)=>[a*x,y+h+l*(abs(a*b)**2.25),b*z];
  for(let j=1;j<rows.length;j++)for(const s of [-1,1]){
    const color=[0,0x837e6e,0xbfb7a5,0xece9e0,white,0xf2efda,0xf9f8ef][j];
    const strip=(side,n)=>{
      const at=(k,i)=>point(rows[k],...(side?[s,2*i/n-1]:[2*i/n-1,s]));
      for(let i=0;i<n;i++){
        face(m,at(j-1,i),at(j-1,i+1),at(j,i+1),at(j,i),j===3?'lichen':j>4?'rolls':'granite',color);
      }
    };
    strip(false,10);strip(true,6);
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    let p=point(rows[3],a,b);
    // The weathered end of each hip curls upwards. Carry the curve
    // into a solid terminal instead of attaching a separate end post.
    const tip=(x,z,h,t,w)=>[a*x+b*w,y+h+t,b*z-a*w];
    const sections=[[.531,.367,.343,.086],[.616,.429,.376,.121],[.661,.473,.382,.169]];
    const lip=(i,v,s)=>{
      const [x,z,h,d]=sections[i];
      return tip(x,z,h,d*v,.039*s);
    };
    for(let i=0;i<2;i++){
      for(const s of [-1,1]){
        face(m,lip(i,0,s),lip(i+1,0,s),lip(i+1,1,s),lip(i,1,s),'lichen',0xe0d7be);
      }
      for(const v of [0,1]){
        face(m,lip(i,v,-1),lip(i+1,v,-1),lip(i+1,v,1),lip(i,v,1),'granite',v?0xf0e8d2:0xb0a28c);
      }
    }
    for(const i of [0,2])face(m,lip(i,0,-1),lip(i,0,1),lip(i,1,1),lip(i,1,-1),'lichen',0xf7edce);
    for(let i=4;i<rows.length;i++){
      const q=point(rows[i],a,b);
      const lift=p=>turn(p,p[1]+.062);
      const w=a*.034,d=-b*.032;
      const off=(p,s)=>[p[0]+w*s,p[1],p[2]+d*s];
      for(const side of [-1,1]){
        face(m,off(p,side),off(q,side),off(lift(q),side),off(lift(p),side),'lichen',0xe3dfd3);
      }
      face(m,off(lift(p),-1),off(lift(q),-1),off(lift(q),1),off(lift(p),1),'granite',0xf2efd9);
      p=q;
    }
    slab(m,.31*a,.392*b,.127,.123,y+.239,y+.442,'lichen',0xdbd2b9,.028);
    slab(m,.31*a,.393*b,.145,.14,y+.439,y+.495,'granite',0xf0eddc,.026);
  }
  for(let i=0;i<8;i++){
    const pt=(j,s,h)=>[.319*(j/4-1),y+.485+.081*(j/4-1)**2+h,.059*s];
    for(const k of [-1,1]){
      face(m,pt(i,k,-.031),pt(i+1,k,-.031),pt(i+1,k,.124),pt(i,k,.124),'granite',0xe5dfca);
    }
    face(m,pt(i,-1,.124),pt(i+1,-1,.124),pt(i+1,1,.124),pt(i,1,.124),'granite');
  }
  for(const s of [-1,1]){
    slab(m,s*.327,0,.068,.128,y+.437,y+.742,'lichen',0xe3ddc4,.023,true);
  }
}
function tablet(m,x,z,y) {
  const neck=y+.52, top=neck+1.724;
  m.rect(x,z,1.36,1.04,top+.75);
  if(!m.near){
    m.box(x,z,1.36,1.04,y-.04,neck,0xbeae93);
    m.box(x,z,.596,.386,neck,top,0x252832);
    m.box(x,z,1.29,.91,top,top+.35,0xb9af97);
    m.box(x,z,.7,.25,top+.35,top+.74,0xa89e84);
    return;
  }
  m.frame(x,z,0,()=>{
    slab(m,0,0,1.36,1.04,y-.063,neck,'ochre',0xfff8ec,.081);
    const w=.292,d=.198,c=0x232631;
    face(m,[-w,neck,d],[w,neck,d],[w,top,d],[-w,top,d],'letters',white);
    for(const s of [-1,1]){
      m.face([s*w,neck,-d],[s*w,neck,d],[s*w,top,d],[s*w,top,-d],c);
    }
    m.face([w,neck,-d],[-w,neck,-d],[-w,top,-d],[w,top,-d],0x202631);
    steleCap(m,top-.011);
  });
}

// Low turned supports with side bosses below the offering slab.
function offering(m) {
  const x=-.264,z=7.342;
  m.rect(x,z,2.27,1.05,.722);
  if(!m.near){
    m.box(x,z,2.27,1.05,.36,.722,0xb0a891);
    for(const a of [-1,1])m.box(x+a*.75,z,.59,.74,.012,.36,0x928772);
    return;
  }
  slab(m,x,z,2.27,1.05,.39,.722,'granite',0xdedacc,.048,true);
  for(const a of [-1,1]){
    const u=x+.74*a;
    const bands=[[.023,.223],[.092,.233],[.138,.289],[.27,.291],[.336,.246],[.401,.255]];
    for(let j=1;j<bands.length;j++){
      const [y,r]=bands[j-1],[h,b]=bands[j];
      m.ring(u,z,r,r*1.31,y,b,b*1.31,h,j%2?0x978e79:0xb4aa95,12,null);
    }
    for(const s of [-1,1])for(const k of [-1,1]){
      const p=[u+.166*s,.205,z+k*.267],q=[u+.199*s,.205,z+k*.348];
      m.beam(p,q,.089,0x92886f,6);
      m.beam([q[0]-.038,.204,q[2]],[q[0]+.038,.204,q[2]],.081,0xb0a994,6);
    }
  }
  const u=1.57,v=7.697;
  m.rect(u,v,.56,.55,.561);
  slab(m,u,v,.558,.55,.016,.113,'ochre',0xfaf2e8,.047);
  slab(m,u,v,.405,.396,.11,.431,'granite',0xc4b9a5,.042);
  slab(m,u,v,.51,.496,.409,.479,'lichen',0xfff9ee,.046,true);
  slab(m,u,v,.562,.55,.467,.561,'granite',0xf4efdf,.041);
  for(let i=0;i<4;i++)m.frame(u,v,i*PI/2,()=>{
    // Recessed band with pendant stone petals.
    for(let j=-2;j<=2;j++){
      const x=j*.091, z=.216;
      const a=[x-.05,.382,z],b=[x+.05,.382,z],p=[x,.281,z-.012],q=[x,.353,z+.066];
      m.tri(a,b,q,0xc7bea9);
      m.tri(a,q,p,0x8d816c);
      m.tri(q,b,p,0xa19680);
    }
    slab(m,-.185,.185,.081,.091,.087,.313,'granite',0xc4baa5,.037);
  });
}
export function munrae(m) {
  burialGround(m);
  mound(m);
  tablet(m,2.963,7.368,.04);
  offering(m);
}


// Hyonhwa. The snowy field photograph still shows the paired shafts
// rising above low, rough walling. Only the exposed terrace is suggested.
function boulder(m,x,z,w,d,y,h,seed,key='ochre',color=0xb7ae9c) {
  const n=7;
  const point=(i,s,t)=>{
    const a=TAU*(i+.17*seed)/n;
    const g=.88+.19*vary(i+seed);
    return [x+s*w*.5*cos(a)*g,t,z+s*d*.5*sin(a)*g];
  };
  const col=tint(color,.75+.25*vary(seed*1.53));
  for(let i=0;i<n;i++){
    const k=(i+1)%n,r=.66+.22*vary(i+seed);
    const a=point(i,.78,y),b=point(k,.78,y);
    const c=point(k,1.03,h-(h-y)*r*.48), p=point(i,1.03,h-(h-y)*(.66+.22*vary((i+n-1)%n+seed))*.48);
    const q=point(k,.7,h-(h-y)*.19*vary(k+3.22*seed)),f=point(i,.7,h-(h-y)*.19*vary(i+3.22*seed));
    face(m,b,a,p,c,key,tint(col,.81));
    face(m,c,p,f,q,key,col);
    const [u0,v0,u1,v1]=patches[key];
    m.tri([x,h,z],q,f,tint(col,.94),cell(m),[uv((u0+u1)/2,v0),uv(u0,v1),uv(u1,v1)]);
  }
}
function fieldWall(m,l,r) {
  if(!m.near){
    m.box((l+r)/2,-.24,r-l,.51,-.13,1.035,0x706247);
    return;
  }
  const H=1.04;
  // Preserve mortar-free, recessed joints below the overhanging turf.
  m.box((l+r)/2,-.26,r-l,.414,-.14,H-.063,0x4c3b2d);
  m.turf(()=>face(m,[l,.892,-.043],[r,.892,-.043],[r,H,0],[l,H,0],'sod',0x797439));
  for(let j=0;j<3;j++){
    let a=l;
    for(let i=0;a<r-.146;i++){
      const seed=i+53*j+83*l;
      const u=.43+.46*vary(seed), b=min(a+u,r);
      const y=j*.34-.124+.042*vary(seed),h=y+.495+.119*vary(seed*4.07);
      const c=[0x96816d,0x8f7965,0x948775,0xb1a592,0xa09881][Math.floor(4.99*vary(seed+4))];
      boulder(m,(a+b)/2,-.023,.144+b-a,.34+.21*vary(seed+7),y,min(h,1.02),seed,'ochre',c);
      if(j===2&&i%2===1){
        m.foliage(()=>{
          const head=[a,H,.058],tip=[a+.108,.572+.234*vary(seed),.244];
          m.beam(head,tip,.046,0x60702e);
          for(let v=0;v<6;v++){
            const [p,q,t]=mix(head,tip,.18+.154*v);
            const x=p+(v%2?.117:-.117);
            m.tri([p,q,t],[x,q-.092,t+.04],[x,q+.037,t+.028],tint(0x708432,.89+.28*vary(seed+v)));
          }
        });
      }
      a=b;
    }
  }
  for(let i=0;i<(r-l)*3.7;i++){
    const a=l+(r-l)*vary(i+3.9*l), seed=i+8.4*a;
    tuft(m,a,-.048,H,.132+.29*vary(seed),seed,i%4!==0);
    tuft(m,a,.36+.41*vary(seed*2),0,.18+.36*vary(seed+3),seed,i%7>3);
  }
}

// The covered field falls away on three sides. Shallow concentric
// treads follow the grass slope to within five centimetres vertically.
function apron(m,x0,x1,z0,z1,y,grass) {
  const dx=3.63,dz=4.07,n=11;
  for(let i=1;i<=n;i++){
    const f=i/n;
    m.tread((x0+x1+dx*f)/2,(z0+z1)/2,x1-x0+dx*f,z1-z0+2*dz*f,y*(1-(i-.5)/n));
  }
  m.turf(()=>{
    const strip=(a,b,c,d,n)=>{
      if(!m.near)n=1;
      for(let i=0;i<n;i++){
        const bottom=mix(a,b,i/n),next=mix(a,b,(i+1)/n);
        const left=mix(d,c,i/n),right=mix(d,c,(i+1)/n);
        face(m,bottom,next,right,left,'sod',tint(grass,.91+.134*vary(i)));
      }
    };
    const l=x0,r=x1+dx, front=z1+dz,rear=z0-dz;
    strip([l,-.02,front],[r,-.02,front],[x1,y,z1],[l,y,z1],8);
    strip([r,-.02,rear],[l,-.02,rear],[l,y,z0],[x1,y,z0],8);
    strip([r,-.02,front],[r,-.02,rear],[x1,y,z0],[x1,y,z1],10);
  });
  for(const s of [-1,1]){
    const z=s>0?z1:z0;
    m.tri([x0,-.06,z],[x0,y,z],[x0,-.06,z+dz*s],0x735d47);
    if(!m.near)continue;
    for(let i=0;i<13;i++){
      const f=(i+.35)/13, X=x0-.036, Z=z+s*dz*f, h=y*(1-f);
      const seed=i+s*36;
      if(h>.26)boulder(m,X,Z,.464,.617,-.063,h-.076,seed,'ochre',0xa1937b);
      tuft(m,X,Z,h-.043,.29+.12*vary(seed),seed,i%2===1);
      for(let j=0;j<4;j++){
        const x=x0+.24+(x1-x0-.58)*vary(j*2.61+seed);
        if(abs(x)<1.3)continue;
        tuft(m,x,Z,h-.012,.183+.242*vary(j*7.73+seed),seed+j,i%2>0);
      }
    }
  }
  for(let i=0;i<123&&m.near;i++){
    const f=.01+.982*vary(i),z=z0+(z1-z0)*vary(i*2.96);
    if(abs(z)<1.2)continue;
    tuft(m,x1+dx*f,z,y*(1-f)-.02,.246+.203*vary(i*.36),i*5.07,i%4===1);
  }
}


function meadow(m) {
  const grass=0x8c9955, y=1.04;
  const x0=-3.86,x1=7.22, z0=-8.26,z1=9.12;
  const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
  deck(m,x,z,w,d,y,grass);
  m.frame(x0,0,PI/2,()=>{
    fieldWall(m,z0,3.76);
    fieldWall(m,6.38,z1);
    wornPath(m,5.07,0,2.62,3.28,y,0,9);
  });
  apron(m,x0,x1,z0,z1,y,grass);
  if(!m.near)return;
  // The modern photograph has a large field of view and very low winter
  // cover. Keep woody growth outside the direct sight lines through the pair.
  for(const [u,v,h] of [[-5.12,-6.56,.73],[-5.74,-3.81,.98],[6.47,-7.11,.87],
      [6.58,-6.04,.797],[6.62,8.65,.8],[5.91,8.73,.64],[-5.63,9.06,.76]]){
    bramble(m,u,v,u<x0?0:y,h,u*v);
  }
  for(let i=0;i<176;i++){
    const X=x0+.35+(w-.7)*vary(2.72*i), Z=z0+.35+(d-.7)*vary(i*4.92);
    if(abs(X)<2.8&&abs(Z)<3.8 || abs(Z)<1.226&&X>2.8)continue;
    const h=(abs(X)<3||abs(Z-2.88)<.63?.116:.219)+.14*vary(i+X);
    for(let j=0;j<3;j++){
      tuft(m,X+.25*cos(i+j),Z+.25*sin(i+j),y,h*(.72+.24*j),i+j*.334,j===1);
    }
  }
  for(let i=0;i<38;i++){
    const X=-4.26-.53*vary(2.03*i),Z=z0+d*vary(5.81*i);
    if(Z>3.34&&Z<6.86)continue;
    boulder(m,X,Z,.21+.21*vary(i),.24+.181*vary(3*i),-.06,.152+.09*vary(i+Z),i+X);
  }
}



// At the break in the field wall the earth path is slightly sunken.
// Its short hidden treads avoid imposing a modern flight of stone steps.
function wornPath(m,x,z,w,d,high,low,steps) {
  const rise=high-low;
  for(let j=0;j<steps;j++){
    const t=(j+.5)/steps;
    m.tread(x,z+d*t,w,d/steps,high-rise*t);
  }
  const left=x-w/2,right=x+w/2;
  const at=(u,v)=>[left+w*u,high-rise*v,z+d*v];
  const stations=v=>[0,.181+.049*sin(v*4),.776+.093*cos(v*6),1];
  m.turf(()=>{
    const n=m.near?6:1;
    for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n,a=stations(t),b=stations(u);
      for(let k=0;k<3;k++){
        const color=k===1?0xb69a69:0x868c44;
        face(m,at(b[k],u),at(b[k+1],u),at(a[k+1],t),at(a[k],t),'sod',tint(color,.923+.1*vary(i+k)));
      }
    }
  });
  for(const a of [0,1]){
    m.tri(at(a,0),at(a,1),turn(at(a,0),low-.08),0x736047);
    for(let i=0;i<13&&m.near;i++){
      const f=(i+.45)/13;
      const [X,Y,Z]=at(a?.964:.044,f);
      boulder(m,X,Z,.25+.11*vary(i),.28+.086*vary(i*4.2),Y-.148,Y+.067,i+a*23,'ochre',0xc4b499);
      tuft(m,X,Z,Y,.193+.146*vary(i*1.12),i*1.61+a,i%3>0);
    }
  }
}


// The old glass plate shows a broad projecting slab over a course of
// heavier, partly buried stones, and a low feature between the shafts.
function mounting(m) {
  m.tread(0,0,6.28,2.76,1.54);
  m.tread(0,0,5.4,1.92,1.74);
  for(const a of [0,PI])m.frame(0,0,a,()=>stair(m,0,1.38,2.34,.426,1.54,1.207,2));
  m.frame(3.14,0,-PI/2,()=>wornPath(m,0,0,1.96,1.74,1.54,1.04,5));
  if(!m.near){
    m.box(0,0,6.25,2.74,1.02,1.54,0x7d7562);
    m.box(0,0,5.41,1.91,1.54,1.74,0xb3ac9a);
    return;
  }
  m.box(0,0,6.14,2.64,1.019,1.459,0x75644c);
  const joints=[-3.14,-2.04,-.52,.91,2.28,3.14];
  for(let i=1;i<joints.length;i++){
    const a=joints[i-1],b=joints[i],col=tint(0xc6bbac,.82+.163*vary(i*6.1));
    slab(m,(a+b)/2,.02*cos(i),b-a-.044,2.72+.049*vary(i),1.003,1.54,'ochre',col,.103);
  }
  for(const s of [-1,1]){
    for(let i=0;i<23;i++){
      const x=1.32+1.71*vary(i*s+5.13),z=1.433+.39*vary(i*2.78);
      const h=.14+.29*vary(x+i*4.27);
      tuft(m,s*x,i%2?z:-z,1.04,h,i*1.7+s,i%3!==0);
    }
    for(let i=0;i<7;i++){
      const X=s*(1.43+.223*i),Z=(i%2?-1:1)*1.37;
      boulder(m,X,Z,.52,.44,.986,1.23+.18*vary(i*6.31),i+s*8.5,'granite',0xbab6a6);
    }
  }

  // Small undercuts are visible where the upper stones cantilever out.
  m.box(0,0,4.92,1.572,1.48,1.623,0x676153);
  const breaks=[-2.7,-1.759,.293,1.874,2.7];
  for(let i=1;i<breaks.length;i++){
    const a=breaks[i-1],b=breaks[i];
    slab(m,(a+b)/2,.018*sin(i*7),b-a-.022,1.938+.034*cos(i),
      1.58+.014*sin(i),1.74,'granite',tint(0xe2dccf,.82+.175*vary(i)),.087,true);
  }

  // Low worn seat. The opening above it remains completely unobstructed.
  m.tread(0,0,.67,.67,1.836);
  for(let i=0;i<12;i++){
    const p=arc(i,12,.356,1.72),q=arc(i+1,12,.356,1.72);
    const a=arc(i,12,.32,1.836),b=arc(i+1,12,.32,1.836);
    const c=arc(i,12,.186,1.802),d=arc(i+1,12,.186,1.802);
    face(m,q,p,a,b,'ochre',0xb3a993);
    face(m,b,a,c,d,'granite',0xc3baa4);
    m.tri(c,d,[0,1.762,0],0x786951);
  }
}


// One uninterrupted stone per support. The surface and streaks continue
// across each change of section, right up to the worn, unequal shoulders.
function support(m,side) {
  const x=1.062*side, z=.012*side, base=1.74, height=side<0?4.536:4.6;
  const end=base+height;
  const w=side<0?.817:.802,d=side<0?.833:.854;
  const rows=m.near?[
    [-.023,w,d,.078],[.183,w-.013,d-.027,.074],[.49,w-.023,d-.024,.081],
    [1.16,.771,.793,.069],[2.07,.749,.764,.082],[2.87,.738,.742,.066],
    [3.79,.694,.718,.083],[4.102,.68,.714,.076],
    [height-.287,.664,.673,.096],[height-.174,.632,.645,.112],
    [height-.091,.561,.574,.14],[height-.047,.452,.425,.114]]:
    [[-.03,w,d,.08],[height-.32,.681,.711,.083],[height-.091,.53,.56,.14]];
  const corners=edge(x,z,w,d,base,.072);
  m.block(corners.map(([u,,v])=>[u,v]),end);
  let prior;
  const center=[x+.025*side,end,z-.043];
  for(const [i,[h,width,depth,cut]] of rows.entries()){
    const nearTop=h>height-.36;
    const row=edge(x+.021*side*h/height,z-.028*h/height,width,depth,base+h,cut);
    for(const [j,p] of row.entries()){
      const k=side*13.57+j*5.46+i*4.1;
      p[0]+=.017*sin(k);p[2]+=.013*cos(k*2.23);
      p[1]+=nearTop?.042*sin(j*3.76+side)-.043*(1-side*(p[0]-x)*3.04):.028*sin(k);
    }
    if(prior)for(let j=0;j<8;j++){
      const a=prior[j],b=prior[(j+1)%8], c=row[(j+1)%8],p=row[j];
      const long=!(j%2);
      const inner=side>0?6:2, shadow=j===inner || j===4;
      const key=shadow?'shade':'sun';
      const [l,t,r,s]=patches[key];
      const light=shadow?.92:j===2?.836:long?.97:.885;
      const intervals=m.near&&long?4:1;
      const at=(a,b,v,idx)=>{
        const f=v/intervals, q=mix(a,b,f);
        const seed=19.4*idx+side*7.79+j+v*5.13;
        if(f>0&&f<1){
          const scale=a[1]>end-.36?.014:.011;
          q[0]+=scale*sin(seed);q[2]+=scale*cos(seed*1.36);
        }
        const qy=max(0,min(1,(q[1]-base)/height));
        const dry=.81+min(.19,qy*.94);
        const col=tint(white,light*dry*(.93+.062*vary(seed)));
        const u=l+(long?r-l:9)*f;
        return [q,col,cell(m),uv(u,s-(s-t)*qy)];
      };
      for(let v=0;v<intervals;v++){
        const u=at(a,b,v,i-1),w=at(a,b,v+1,i-1);
        const y=at(p,c,v+1,i),z=at(p,c,v,i);
        for(const point of [u,w,z,w,y,z])m.vertex(...point);
      }
    }
    prior=row;
  }
  for(let i=0;i<8;i++){
    m.tri(center,prior[i],prior[(i+1)%8],tint(0xc8c5b5,.86+.142*vary(i+side)));
  }
}

export function hyonhwa(m) {
  meadow(m);
  mounting(m);
  support(m,-1);
  support(m,1);
}
