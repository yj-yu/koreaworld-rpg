import { TEX, PI, sin, cos, hypot, tint, mix } from './model-kit.mjs';

// Separate cells for the gate and the two monasteries. The inset in Model
// is undone here so hand-drawn patches stop inside their own borders.
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const swatch=(cell,x,y,w,h)=>[cell,[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)]];
const gate=(...a)=>swatch(TEX.tower,...a);
const valley=(...a)=>swatch(TEX.station,...a);
const summit=(...a)=>swatch(TEX.clock,...a);
const lotus=gate(4,4,124,124),bands=gate(132,4,119,24),bud=gate(132,32,42,42);
const heads=gate(178,32,73,41),red=gate(132,78,119,48),tiles=gate(4,133,120,117);
const diagonal=gate(130,131,121,56),chalk=gate(130,191,121,59);
const lattice=valley(4,4,73,114),sash=valley(82,4,66,114),lime=valley(152,4,98,54);
const pine=valley(152,62,98,55),rubble=valley(4,124,124,126);
const leaves=valley(134,124,117,24),rolls=valley(134,202,117,49);
const tablet=summit(4,4,125,47),slit=summit(4,55,66,124),diamond=summit(73,55,66,124);
const clay=summit(144,4,108,61),worn=summit(144,70,108,108),grain=summit(4,184,247,66);
const signs=[-1,1],lift=([x,y,z],dy)=>[x,y+dy,z];
const around=(m,draw)=>{for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>draw(i));};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function panel(m,x,z,w,y,t,c,p) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,...p);
}
function floor(m,x,z,w,d,y,c,p=chalk) {
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,...p);
}
function skirt(m,x,z,w,d,y,t,c,p,n=3.1) {
  m.frame(x,z,0,()=>around(m,i=>{
    const a=i%2?d:w,b=i%2?w:d,count=m.near?Math.max(1,Math.round(a/n)):1;
    for(let k=0;k<count;k++)panel(m,((k+.5)/count-.5)*a,b/2,a/count,y,t,c,p);
  }));
}
function platform(m,x,z,w,d,b,h,c,p=rubble,face=0xd5c8b5) {
  skirt(m,x,z,w,d,b,h,face,p);
  floor(m,x,z,w,d,h,c);
  m.tread(x,z,w,d,h);
}
function flight(m,x,z,w,top,n,step=.16,depth=.46,c=0xc9bbaa) {
  // Five or more risers have rough stone cheek walls to either side.
  if(n>=5)for(const s of signs) {
    const u=x+s*(w/2+.17),h=top-(n+1)*step,l=n*depth;
    m.rect(u,z+l*.5,.336,l,top+.048);
    if(m.near)for(let j=0;j<n;j++){
      const v=z+(j+.5)*depth,k=Math.max(h+.57,top-(j+1)*step+.044);
      m.box(u,v,.331,depth,h-.1,k-.093,0x998972,TEX.stone,2,6);
      m.box(u,v,.358,depth-.012,k-.122,k,0xb3a189);
    }else {
      const a=top-.015,b=h+.57;
      for(const x of [u-.17,u+.17]){
        m.face([x,h-.07,z],[x,h-.07,z+l],[x,b,z+l],[x,a,z],0x988373);
      }
      m.face([u-.17,b,z+l],[u+.17,b,z+l],[u+.17,a,z],[u-.17,a,z],0xafa38e);
      panel(m,u,z+l,.34,h-.07,b,0xb09f89,rubble);
    }
  }
  // The first stone is flush with the upper landing on its long side.
  for(let j=1;j<=n;j++) {
    const y=top-step*j,v=z+(j-.5)*depth;
    m.tread(x,v,w,depth,y);
    floor(m,x,v,w,depth,y,tint(c,j%3===2?.91:1));
    const b=y-step-.04,shade=tint(c,.81);
    panel(m,x,v+depth/2,w,b,y,shade,chalk);
    for(const s of signs) {
      const u=x+s*w/2;
      m.face([u,b,v-depth/2],[u,b,v+depth/2],[u,y,v+depth/2],[u,y,v-depth/2],shade,...chalk);
    }
    if(m.near){
      const joints=w>4?3:w>2?2:1;
      for(let k=0;k<joints;k++){
        const u=x+w*((k+.8+(j%2)*.42)/(joints+1)-.5);
        m.face([u,y+.015,v+depth/2],[u+.026,y+.015,v+depth/2],[u+.051,y+.015,v-depth/2],[u+.023,y+.015,v-depth/2],0x7e7567);
        panel(m,u+.018,v+depth/2+.014,.022,b+.045,y,0x756b59,chalk);
      }
    }
  }
}
function octagon(m,x,z,r,h) {
  m.block(Array.from({length:8},(_,i)=>[x+r*cos(PI*i/4),z+r*sin(PI*i/4)]),h);
}
function chips(m,x,z,rx,rz,b,h,c,seed,n=7) {
  const rand=rng(seed),pts=[];
  for(let i=0;i<n;i++){
    const a=(i+seed*.08)*2*PI/n,t=.77+.31*rand();
    pts.push([x+rx*t*cos(a),b+(h-b)*(.56+rand()*.36),z+rz*t*sin(a)]);
  }
  for(let i=0;i<n;i++){
    const p=pts[i],q=pts[(i+1)%n];
    m.face([p[0],b,p[2]],[q[0],b,q[2]],q,p,tint(c,.69+.23*rand()));
    m.tri(q,p,[x+.05*rx,h,z+.13*rz],tint(c,.9+.15*rand()));
  }
}
function cutEnd(m,A,B,w,c,cell,x,y,u) {
  // The cross section follows the timber inclination. A round tile
  // or rafter end should never look like a square floating in midair.
  const a=B[0]-A[0],b=B[1]-A[1],d=B[2]-A[2],n=6;
  const r=.5*w/cos(PI/n),flat=hypot(a,d),len=hypot(flat,b);
  m.beam(A,B,w,c,n);
  function point(i){
    const t=(i+.5)*2*PI/n,h=r*cos(t),v=r*sin(t);
    return [A[0]-h*d/flat+v*a*b/(flat*len),A[1]-v*flat/len,A[2]+h*a/flat+v*b*d/(flat*len)];
  }
  const tex=i=>uv(x+u*cos((i+.5)*2*PI/n),y+u*sin((i+.5)*2*PI/n));
  for(let i=0;i<n;i++)m.tri(A,point(i),point(i+1),0xdcc5a3,cell,[uv(x,y),tex(i),tex(i+1)]);
}
function post(m,x,z,r,y,t,c,visible=true,paint=red) {
  if(visible)octagon(m,x,z,r+.076,t);
  if(!m.near) {
    m.ring(x,z,r,r,y,r*.78,r*.78,t,c,5,null);
    return;
  }
  m.ring(x,z,r+.076,r+.076,y-.05,r+.05,r+.05,y+.16,0x948979,9,0xc8bca7,.18);
  const point=(k,r,h)=>[x+r*cos(k*PI/5),h,z+r*sin(k*PI/5)];
  const shade=paint===red?0xc2ad9e:0x968374;
  for(let i=0;i<10;i++){
    const foot=k=>point(k,r,y+.15),top=k=>point(k,r*.78,t);
    const a=foot(i),b=foot(i+1),d=top(i),e=top(i+1);
    const l=mix(a,d,.09),u=mix(b,e,.09);
    m.face(a,b,u,l,shade,...paint);
    m.face(l,u,e,d,c,...paint);
  }
}
// The paths use the same ten metre triangles as the game. Each segment
// is clipped to the cell diagonal before interpolating its height.
// Each height grid below is relative to its site's datum after grading.
function trail(m,angle,x0,z0,w,path,heights) {
  const c=cos(angle*PI/180),s=sin(angle*PI/180),snap=x=>Math.round(x*50)/50;
  const clip=(p,f)=>{
    const out=[];
    for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length],u=f(...a),v=f(...b);
      if(u>=0)out.push(a);
      if((u<0)!==(v<0))out.push(mix(a,b,u/(u-v)));
    }
    return out;
  };
  function render(poly,shade) {
    for(let j=0;j<heights.length-1;j++)for(let i=0;i<heights[j].length-1;i++){
      const left=x0+i*10,back=z0+j*10;
      const p=poly.map(([x,z])=>[x*c-z*s-left,x*s+z*c-back]);
      let q=clip(p,x=>x);
      if(!q.length)continue;
      q=clip(clip(clip(q,x=>10-x),(_,z)=>z),(_,z)=>10-z);
      if(!q.length)continue;
      const a=heights[j][i],b=heights[j][i+1],d=heights[j+1][i],e=heights[j+1][i+1];
      for(const k of signs) {
        const vertices=clip(q,(x,z)=>k*(x+z-10)).map(([x,z])=>{
          const u=left+x,v=back+z;
          const h=a+.1*((b-a)*x+(d-a)*z+(a+e-b-d)*Math.max(0,x+z-10));
          return [snap(u*c+v*s),snap(h+.036),snap(v*c-u*s)];
        });
        for(let t=2;t<vertices.length;t++){
          const [A,B,C]=[vertices[0],vertices[t-1],vertices[t]];
          const det=(A[0]-B[0])*(C[2]-B[2])-(C[0]-B[0])*(A[2]-B[2]);
          if(Math.abs(det)>.0001)m.tri(A,B,C,shade,...chalk);
        }
      }
    }
  }
  let last;
  for(let i=0;i<path.length;i++){
    const [x,z]=path[i],a=path[Math.max(i-1,0)],b=path[Math.min(path.length-1,i+1)];
    const u=b[0]-a[0],v=b[1]-a[1],r=w*(1+.125*sin(i*2.27))/hypot(u,v);
    const slice=[-r,0,r].map(d=>[x-d*v,z+d*u]);
    if(last)for(let j=0;j<2;j++){
      render([last[j],slice[j],slice[j+1],last[j+1]],(i+j)%2?0xb7a27d:0xb29a74);
    }
    last=slice;
  }
}

function pathStrip(m,points,w,y,c=0xb79d74) {
  const corner=(i,d)=>{
    const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+1)];
    const x=q[0]-p[0],z=q[1]-p[1],f=d*w/(2*hypot(x,z));
    return [points[i][0]-f*z,y,points[i][1]+f*x];
  };
  for(let i=1;i<points.length;i++){
    const a=corner(i-1,-1),b=corner(i-1,1),d=corner(i,-1),e=corner(i,1);
    m.face(a,b,e,d,c,...chalk);
    if(!m.near)continue;
    const n=Math.max(1,Math.round(hypot(d[0]-a[0],d[2]-a[2])/.6));
    for(const [p,q,v] of [[a,d,b],[b,e,a]]){
      for(let k=0;k<n;k++){
        const P=mix(p,q,k/n),Q=mix(p,q,(k+1)/n);
        const s=.096+.083*sin(k*2.41+i*7.1);
        const tip=[.57*P[0]+.43*Q[0]+s*(p[0]-v[0]),y,.57*P[2]+.43*Q[2]+s*(p[2]-v[2])];
        m.tri(P,Q,tip,tint(c,.89+.10*cos(k*.547)));
      }
    }
  }
}
// The old grey covering on the mountain hall has individually lapped
// round tiles. Straight runs stop at the hip instead of fanning sideways.
function oldRoof(m,ray,sx,hipX,grey) {
  const pitch=q=>ray(false,1,q)[0];
  const laid=(x,q)=>{
    const a=Math.min(1.5,Math.floor(q*2)*.5),b=a+.5,t=(q-a)*2;
    const P=pitch(a),Q=pitch(b),u=x/(P+(Q-P)*t);
    const j=Math.max(0,Math.min(9,Math.floor(5*(u+1))));
    const p=j*.2-1,r=p+.2;
    const L=mix(ray(false,p,a),ray(false,p,b),t);
    const R=mix(ray(false,r,a),ray(false,r,b),t);
    const M=mix(ray(false,r,a),ray(false,p,b),t);
    const [U,V]=x<M[0]?[L,M]:[M,R];
    const y=U[1]+(V[1]-U[1])*(x-U[0])/(V[0]-U[0]||1);
    return [x,y,L[2]];
  };
  const rand=rng(129);
  for(let course=1;course<9;course++){
    const q=course*.2182,w=pitch(q+.026)-.046;
    for(let n=0;n<12;n++){
      const a=w*(n/6-1),b=a+w/6;
      m.face(lift(laid(a,q),.017),lift(laid(b,q),.017),
        lift(laid(b,q+.026),.035),lift(laid(a,q+.026),.035),0x736b58);
    }
  }
  const count=Math.round(sx*2/.328);
  for(let j=1;j<count-1;j++){
    const x=sx*((j+.5)*2/count-1),r=.077+rand()*.014;
    const end=Math.min(2,Math.abs(x)>hipX-.07?(sx-Math.abs(x)-.051)/(sx-hipX):2);
    const color=tint(grey?0x989a9e:0xa79e85,.85+rand()*.23);
    function section(q){
      const [x0,y,z]=laid(x,q);
      return [[-1,0],[-.76,.84],[0,1.205],[.76,.84],[1,0]].map(([u,v])=>
        [x0+u*r,y+r*v+.012,z+(q?0:.072+.033*sin(j))]);
    }
    let a=section(0);
    m.tri(a[0],a[1],a[2],0x635945);
    m.tri(a[0],a[2],a[4],0x544938);
    m.tri(a[2],a[3],a[4],0x746450);
    const n=Math.max(1,Math.round(end*4));
    for(let i=1;i<=n;i++){
      const b=section(end*i/n),c=tint(color,.88+.16*rand());
      for(let k=0;k<4;k++)m.face(a[k],a[k+1],b[k+1],b[k],tint(c,k===2?1.08:k===1?1.03:.77));
      a=b;
    }
  }
}

// Curved roof patches meet exactly at each hip. A lower skirt can finish
// under an open upper storey, or a short gable can rise above the hips.
// The plain gable on Samhwasang is a continuous pair of long pitches.
function roof(m,sx,sz,y,rise,liftY,kind,detail,weather=false) {
  const near=m.near,high=near&&detail>0;
  const courses=high&&(weather||kind==='principal');
  const gable=kind==='gable',open=kind==='apron',small=detail<0;
  const hipX=gable?sx:open?3.92:Math.max(1.28,sx-Math.min(sz*.64,2.1));
  const hipZ=gable?0:open?1.36:sz*.48;
  const ridge=hipX+(gable?0:.16),pitch=weather?worn:tiles;
  const base=weather?0x665c4b:0x535255,cap=weather?0x968875:0x858486;
  function ray(side,u,q){
    const ex=side?sz:sx,ez=side?sx:sz;
    const hx=side?hipZ:hipX,hz=side?hipX:hipZ;
    const f=u**4,a=[ex*u,y+liftY*f,ez];
    const b=[hx*u,y+rise*(open||gable?1:.417)+liftY*f*.298,hz];
    const t=q>1?q-1:q;
    const v=q>1?mix(b,[ridge*u,y+rise+.35*liftY*f,0],t):mix(a,b,t);
    v[1]-=Math.sin(PI*t)*(q>1?.081:gable?.144:.11)*(small?.55:1);
    return v;
  }
  around(m,i=>{
    const side=i%2===1;
    if(side&&gable)return;
    const n=near?(small?4:side?8:10):(small?2:4),last=side||open||gable?1:2;
    const at=(u,q)=>ray(side,u,q);
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1,dy=small?.1:.161;
      for(let k=0;k<last;k++){
        const parts=near&&!small?2:1;
        for(let g=0;g<parts;g++){
          const t=k+g/parts,h=k+(g+1)/parts;
          const A=at(a,t),B=at(b,t),C=at(b,h),D=at(a,h);
          const p=weather?0xe8e4d6:0xd0d1d3;
          if(courses&&i===0)m.face(A,B,C,D,tint(weather?0x9c9280:0x84858b,(j+k)%4===0?.94:1),...chalk);
          else m.face(A,B,C,D,tint(p,(j+k)%4===0?.94:1),...pitch);
          if(near||open)m.face(lift(B,-dy),lift(A,-dy),lift(D,-dy),lift(C,-dy),weather?0x65523e:0x57493d);
        }
      }
      const A=at(a,0),B=at(b,0);
      m.face(lift(A,-dy),lift(B,-dy),B,A,base);
      if(near||open){
        const down=small?.175:.288;
        m.face(lift(A,-down),lift(B,-down),lift(B,-dy),lift(A,-dy),
          weather?0xb4a58a:0xd1c8af,...(detail===2?heads:rolls));
      }
    }
    if(side)return;
    for(const s of signs){
      const v=q=>at(s,q);
      const A=v(0),B=v(1);
      if(!gable) {
        const M=v(.5);
        if(near){
          m.beam(lift(A,.055),lift(M,.055),.174,base);
          m.beam(lift(M,.055),lift(B,.055),.174,base);
          m.beam(lift(A,-.31),lift(B,-.395),.218,weather?0x695642:0x744132);
          const end=[A[0]+s*.15,A[1]+.27,A[2]+.135];
          m.beam(lift(A,.09),end,.15,cap);
          m.beam(lift(A,.184),lift(M,.184),.084,cap);
          m.beam(lift(M,.184),lift(B,.184),.084,cap);
        }else m.beam(lift(A,.08),lift(B,.08),.236,cap);
      }
    }
  });

  if(high){
    if(courses)oldRoof(m,ray,sx,hipX,!weather);
    around(m,i=>{
      const side=i%2===1;
      if(side&&gable)return;
      const chief=i===0||detail===2;
      const count=Math.round((side?sz:sx)*2/(chief?.346:.57));
      for(let j=0;j<count;j++){
        const u=2*(j+.5)/count-1,H=ray(side,u,0),I=ray(side,u,1);
        const A=[H[0],H[1]-.34,H[2]+.02],B=[I[0],I[1]-.62,I[2]-.11];
        const color=weather?0x725e47:detail===2?0x778581:0x725344;
        if(!chief){m.beam(A,B,.114,color);continue;}
        cutEnd(m,A,B,.147,color,TEX.tower,153,53,20);
        const E=ray(side,u,.56);
        m.beam(lift(H,-.241),lift(E,-.34),.096,weather?0x785d42:0x664735);
        if(!courses)cutEnd(m,lift(H,.036),lift(E,.036),.106,cap,TEX.station,148,215,12);
      }
    });
  }
  if(open)return;
  const summitAt=u=>ray(false,u,gable?1:2);
  const n=near&&!small?10:4,d=small?.131:.213;
  for(let j=0;j<n;j++){
    const A=summitAt(j*2/n-1),B=summitAt((j+1)*2/n-1);
    m.beam(lift(A,.04),lift(B,.04),d,base);
    if(near&&!small)m.beam(lift(A,.194),lift(B,.194),.11,cap);
  }
  for(const s of signs)m.frame(0,0,s*PI/2,()=>{
    const apex=summitAt(1),C=[0,apex[1],ridge];
    const A=gable?[-sz,y+liftY,hipX]:ray(true,-1,1);
    const B=gable?[sz,y+liftY,hipX]:ray(true,1,1);
    const foot=y-.48;
    if(gable)m.face([A[0],foot,hipX],[B[0],foot,hipX],B,A,0x76563c,...pine);
    else {
      const n=near?8:4;
      for(let j=0;j<n;j++){
        const a=ray(true,2*j/n-1,1),b=ray(true,2*(j+1)/n-1,1);
        m.face(lift(a,-.134),lift(b,-.134),[b[0],A[1],hipX],[a[0],A[1],hipX],0x68513a);
      }
    }
    m.tri(A,B,C,weather?0x867257:0x79503d,...pine);
    m.beam(A,B,.134,0x58402c);
    for(const P of [A,B])m.beam(P,C,.156,base);
    if(small)return;
    if(!near){m.box(0,ridge,.22,.256,C[1]-.03,C[1]+.44,base);return;}
    for(const P of [A,B]){
      const mid=mix(P,C,.5),L=lift(mid,-(gable?.14:.08));
      m.beam(lift(P,.07),lift(L,.07),.135,cap);
      m.beam(lift(L,.07),lift(C,.07),.135,cap);
      const out=p=>[p[0],p[1]-.13,p[2]+.08];
      m.beam(out(P),out(L),.10,0x967956);
      m.beam(out(L),out(C),.10,0x967956);
    }
    m.box(0,ridge,.208,.19,C[1]-.12,C[1]+.27,base);
    m.beam([0,C[1]+.14,ridge-.135],[0,C[1]+.387,ridge+.161],.145,cap);
    const v=A[1]+.03;
    for(let i=0;i<5;i++){
      const w=Math.min(1.02,hipZ||1.1)*(.81-.092*i);
      panel(m,0,hipX+.052+.019*i,w,v+.081*i,v+.081*i+.046,0x3d3028,grain);
    }
  });
}

// Crossbars, projecting arms and the carved block above the lintel.
function bracket(m,x,z,y,style,weather=false) {
  const a=weather?0xaa8559:0xd7c89d,body=weather?0x775a40:0x744335;
  const h=style===2?3:2;
  m.box(x,z,.36,.38,y,y+.17,body);
  for(let j=0;j<h;j++){
    const t=y+.155+j*.175,u=z+.245+j*.234,v=.56+j*.31;
    const c=j%2?0x4c5845:0x74573e;
    m.box(x,u-.25-j*.112,.154,.69+j*.28,t,t+.152,c);
    m.box(x,u,v,.157,t+.063,t+.2,body);
    panel(m,x,u+.104,v,t+.044,t+.20,a,j%2?leaves:bands);
    const nose=u+.243,hi=t+.169;
    for(const s of signs) {
      const dx=x+s*.076;
      m.face([dx,t,nose-.22],[dx,t+.074,nose+.063],[dx,hi+.06,nose+.114],[dx,hi,nose-.22],a,...leaves);
    }
    m.face([x-.076,t+.074,nose+.063],[x+.076,t+.074,nose+.063],
      [x+.076,hi+.06,nose+.114],[x-.076,hi+.06,nose+.114],a,...bud);
  }
}
function lintel(m,w,z,y,bays,style,weather=false) {
  const c=weather?0x664832:0x783728;
  const finish=weather?0xb3997b:0xe5cca6;
  m.box(0,z,w+.29,.337,y,y+.322,c);
  if(!m.near)return;
  m.box(0,z,w+.42,.36,y+.472,y+.62,0x5e503c);
  for(let i=0;i<bays.length-1;i++){
    const a=bays[i],b=bays[i+1],x=(a+b)*.5;
    panel(m,x,z+.185,b-a,y+.011,y+.312,finish,weather?leaves:bands);
    panel(m,x,z+.202,b-a,y+.48,y+.60,finish,weather?bands:leaves);
    if(style===0) {
      for(let j=0;j<4;j++)m.box(a+(j+.5)*(b-a)/4,z,.17,.27,y+.311,y+.499,0x6d5640);
    }else if(style===2)bracket(m,x,z,y+.22,style,weather);
    else {
      const p=[x-.43,y+.46,z+.15],q=[x+.43,y+.46,z+.15];
      m.face([x-.20,y+.31,z+.15],[x+.20,y+.31,z+.15],q,p,finish,...leaves);
      panel(m,x,z+.17,.189,y+.304,y+.474,finish,bud);
    }
  }
  for(const x of bays)bracket(m,x,z,y+.217,style,weather);
}

function planted(m,x,z,w,d,y,shade=0x89965c) {
  m.turf(()=>{
    if(!m.near){floor(m,x,z,w,d,y,shade);return;}
    const cols=Math.max(2,Math.min(5,Math.round(w/3.4)));
    const rows=Math.max(2,Math.min(5,Math.round(d/3.4)));
    function corner(i,j){
      const a=sin(i*2.109+j*7.21+x),b=cos(j*4.387-i*1.13+z);
      const u=i+(i===0?.14+.14*a:i===cols?-.14+.14*a:.15*a);
      const v=j+(j===0?.17+.16*b:j===rows?-.17+.16*b:.14*b);
      return [x+w*(u/cols-.5),y,z+d*(v/rows-.5)];
    }
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const A=corner(i,j),B=corner(i+1,j),C=corner(i+1,j+1),D=corner(i,j+1);
      const ink=tint(shade,1+.077*sin(5*i+7.8*j+x));
      m.tri(A,D,C,ink,...chalk);
      m.tri(B,A,C,tint(ink,.956),...chalk);
    }
  });
}
function branchTip(m,rng,x,y,z,r,h,c,n) {
  const a=rng()*PI,b=[],top=[x+.2*r,y+h,z+.13*r],foot=[x-.13*r,y-.29*h,z];
  for(let i=0;i<n;i++){
    const b0=a+PI*2*i/n,rad=r*(.73+.43*rng());
    b.push([x+cos(b0)*rad,y+(.37-rng())*h*.36,z+sin(b0)*rad]);
  }
  for(let i=0;i<n;i++){
    const p=b[i],q=b[(i+1)%n];
    m.tri(p,q,top,tint(c,.87+.28*rng()));
    m.tri(q,p,foot,tint(c,.63+.18*rng()));
  }
}
function tree(m,x,z,y,h,seed,type='pine') {
  const rand=rng(seed),pine=type==='pine',drape=type==='willow';
  const bark=pine?0x675143:0x665345,r=h*(drape?.036:.021);
  m.ring(x,z,r,r,y-.61,r*.43,r*.43,y+.83*h,bark,m.near?8:4,null);
  octagon(m,x,z,r+.045,y+.82*h);
  if(pine){
    if(m.near)for(let j=0;j<8;j++){
      const a=2.3*j,d=h*(.17-j*.0087);
      const b=y+(.39+j*.056)*h,p=[x+cos(a)*d,b+.056*h,z+sin(a)*d];
      m.beam([x,b,z],p,.092,bark);
      branchTip(m,rand,...p,h*.105,.102*h,j%2?0x344e37:0x435c39,6);
      for(const s of signs){
        const u=a+s*.39;
        branchTip(m,rand,x+cos(u)*d*1.1,b+h*.059,z+sin(u)*d*1.1,
          h*.079,h*.084,j%3?0x41593a:0x354f3a,5);
      }
    }
    for(let i=0;i<3;i++)branchTip(m,rand,x,y+h*(.445+.163*i),z,h*(.255-.048*i),
      h*(i===2?.24:.31),i===0?0x314937:0x405b3c,m.near?9:4);
    return;
  }
  for(let j=0;j<5;j++){
    const a=j*2.3+seed,b=y+(.334+j*.105)*h;
    const q=[x+h*.194*cos(a),b+.206*h,z+h*.194*sin(a)];
    if(m.near||j%2===0)m.beam([x,b,z],q,h*.015,bark);
    const c=j%2?0x576f38:0x7c8c3f;
    if(m.near)for(let k=0;k<3;k++){
      const p=[q[0]+h*.10*cos(a+2*k),q[1]+h*(.08+rand()*.07),q[2]+h*.10*sin(a+2*k)];
      m.beam(q,p,h*.0082,bark);m.beam(p,[p[0]+.21,p[1]+.35,p[2]-.24],.041,bark);
      const bud=[p[0]+.481*cos(a+k),p[1]+.549,p[2]+.437*sin(a+k)];
      m.beam(p,bud,.054,bark);
      m.foliage(()=>{
        branchTip(m,rand,...p,h*.122,h*.113,c,6);
        const v=mix(q,p,.34);
        branchTip(m,rand,...v,h*.128,h*.103,tint(c,.87),7);
        branchTip(m,rand,...bud,h*.096,h*.087,tint(c,1.108),6);
        if(!drape)return;
        for(let l=0;l<11;l++){
          const u=l*.73,dx=cos(u)*.096*h,dz=sin(u)*.096*h;
          const v=[p[0]+dx,p[1],p[2]+dz],w=.12+rand()*.15;
          const len=(.145+rand()*.167)*h;
          const s=[v[0]+.26*dx,v[1]-.45*len,v[2]+.26*dz];
          const f=[s[0]-.11*dx,v[1]-len,s[2]-.11*dz];
          m.face([v[0]-w,v[1],v[2]],v,s,[s[0]-w*.88,s[1],s[2]],tint(c,.93));
          m.tri([s[0]-w*.88,s[1],s[2]],s,f,tint(c,1.14));
        }
      });
    }else m.foliage(()=>branchTip(m,rand,...q,h*.186,h*.191,c,4));
  }
}

// The lower posts measure 9.81 by 6.77 m from centre to centre.
// The four inside posts continue above the open floor of the gate.
export function onmu(m) {
  trail(m,-32.36,-3.13793,4.64128,1.38,
    [[0,12.17],[0.19,15.09],[1.57,19.39],[2.83,23.42],[5.75,26.14],[9.71,27.03],[14.62,26.88]],
    [
      [0.0,0.0,0.0,0.0,-0.9],
      [0.0,0.0,0.0,-0.4,-1.6],
      [0.0,-0.1,-0.7,-1.6,-2.2]
    ]);
  const ground=.022,H=1.16,upper=6.34;
  const rows=[-4.905,-1.73,1.73,4.905],side=[-3.385,-1.23,1.23,3.385];
  const high=[-3.92,-1.73,1.73,3.92],rail=0x805040;
  platform(m,0,0,15.92,10.8,-.18,H,0xb4a38b,diagonal,0xdfd5c7);
  for(const s of signs)m.frame(0,0,s===1?0:PI,()=>{
    flight(m,0,5.4,5.88,H,6,.16,.50);
    pathStrip(m,[[0,8.4],[0,11.45],s===1?[0,12.16]:[.52,14.91]],4.1,ground);
    if(m.near)for(const s of signs)for(let i=0;i<6;i++){
      const z=8.78+i,x=s*2.027+(z-11.2)*.088;
      chips(m,x,z,.24,.31,-.024,.063,0xb29570,i+11);
    }
    if(m.near)for(const d of signs){
      for(let j=0;j<6;j++){
        const x=3.25+(j+.5)*.785;
        m.box(d*x,5.401,.771,.113,.922,H,0xb6ac9e);
      }
    }
  });
  // Weathered timber posts and a second ring of smaller posts upstairs.
  for(const [i,x] of rows.entries())for(const [j,z] of side.entries()){
    const through=i>0&&i<3&&j>0&&j<3;
    post(m,x,z,.247,H,through?9.17:4.55,m.near?0xe5c9b6:0x995740);
  }
  for(const x of [-3.92,3.92])for(const z of [-1.23,1.23]){
    post(m,x,z,.187,upper,9.17,m.near?0xd0b6a7:0x904936,false);
  }
  around(m,i=>{
    const end=i%2;
    lintel(m,end?6.77:9.81,end?4.905:3.385,4.386,end?side:rows,0);
    lintel(m,end?2.46:7.84,end?3.92:1.23,8.966,end?[-1.23,0,1.23]:high,1);
    if(!m.near)return;
    const width=end?2.46:7.84,z=end?3.92:1.23,count=end?8:22;
    for(const x of [0,.28,.832])m.box(0,z,width+.1,.125,upper+x,upper+x+.102,rail);
    for(let j=0;j<count;j++){
      const x=(j+.5)*width/count-width/2;
      m.box(x,z,.066,.065,upper+.08,upper+.852,0x824334);
      m.box(x,z,.088,.09,upper+.615,upper+.736,0x5c6755);
      panel(m,x,z+.075,.113,upper+.618,upper+.733,0xeee1b6,bud);
    }
  });
  m.box(0,0,8.13,2.88,5.85,upper,0x753e2d);
  m.box(0,0,8.061,2.79,9.472,9.62,0x644533);
  if(m.near)for(const s of signs){
    for(let j=-1;j<2;j++){
      const u=2.78*j;
      const c=0x784332;
      m.beam([u,9.444,1.26*s],[u,10.62,.28*s],.196,c);
      m.beam([u,9.57,1.24*s],[u,9.599,2.28*s],.172,0x513d30);
      panel(m,u,s===1?2.303:-2.303,.167,9.51,9.683,0xf4e6bb,bud);
    }
    m.box(0,1.51*s,9.42,.21,9.74,9.976,0x544a37);
    m.box(0,1.36*s,8.761,.22,10.05,10.217,0x714638);
    panel(m,0,1.505*s,8.76,10.05,10.217,0xf5ead8,bands);
  }
  m.rect(0,0,11,8,12.46,4.35);
  if(m.near){
    // Painted coffers occupy the centre. Rafters remain visible at the sides.
    for(let j=0;j<4;j++)for(let k=0;k<6;k++)
      floor(m,(k-2.5)*.59,(j-1.5)*.615,.59,.615,5.453,0xfff7f1,lotus);
    for(const s of signs){
      m.box(0,s*1.273,9.89,.198,5.314,5.69,0x843c2b);
      m.box(s*1.78,0,.191,6.85,5.298,5.616,0x85402f);
      m.box(s*1.74,0,.254,7.03,4.418,4.75,0x844932);
      panel(m,s*1.74,3.532,.242,4.47,4.708,0xfff3cb,bud);
      for(const t of signs) {
        m.box(s*3.286,t*1.23,2.973,.232,4.423,4.724,0x7d4539);
        panel(m,s*3.286,t*1.23+.135,2.93,4.442,4.71,0xe6d6b4,bands);
        bracket(m,s*1.73,t*1.23,4.67,1);
      }
    }
    for(let i=0;i<2;i++)m.frame(0,0,i*PI*.5,()=>{
      const d=i?4.98:3.44,w=i?2.37:9.47;
      for(const s of signs)m.box(0,d*s,w,.16,5,5.13,0x4a513b);
    });
    // The path stone and top of the outer foundation stay level.
    for(let j=0;j<12;j++)for(const x of [-1,0,1]){
      const shade=[0xd0c6b6,0xb8ae97,0xbfb499,0xc7bca8][(x+j*3+1)%4];
      floor(m,x*.91,(j-5.5)*.898,.891,.873,1.178,shade);
    }
  }
  roof(m,7.25,5.39,5.368,.88,.88,'apron',2);
  roof(m,6.002,3.379,9.952,2.041,.765,'hip',2);
  for(const d of signs){
    planted(m,d*11.563,1.41,7.01,14.1,.028,d===1?0x828650:0x899154);
    planted(m,d*8.77,-10.52,10.33,4.2,.025,0x96945d);
  }
  pathStrip(m,[[-11.1,8.99],[-7.02,10.38],[-3.7,10.82],[3.52,10.96],[7.15,10.24],[11.7,8.12]],2.14,.041);
  for(const [x,z,h,k] of [[9.85,6.39,9.2,16],[-10.14,1.46,7.28,9],[9.01,-8.9,6.9,22],[-10.74,-9.84,9.7,4]]){
    tree(m,x,z,.04,h,k,'broad');
  }
}

// Deep sills, paper panels and a second layer of bars over the recessed door.
function joinery(m,x,z,w,y,h,p,c,plain=false) {
  panel(m,x,z,w,y,y+h,c,p);
  if(!m.near)return;
  const wood=plain?0x8e7451:p===lattice?0x505338:0x706044;
  for(const s of signs){
    m.box(x+s*(w*.5+.048),z+.039,.092,.164,y-.02,y+h+.013,wood);
    m.box(x+s*.035,z+.042,.037,.041,y+.028,y+h-.029,wood);
  }
  for(const v of [y,y+h-.074])m.box(x,z+.043,w+.024,.125,v,v+.082,wood);
  if(plain)return;
  for(let j=0;j<6;j++){
    const v=x+w*((j+.54)/6-.5);
    m.box(v,z+.022,.026,.03,y+h*.182,y+h*.942,wood);
  }
  for(const s of signs){
    const u=x+s*.104;
    m.box(u,z+.096,.065,.036,y+.776,y+.901,0x382d25);
    const a=[u-.032,y+.844,z+.12],b=[u+.032,y+.844,z+.12];
    m.beam(a,[u,y+.762,z+.143],.024,0x8c7446);
    m.beam(b,[u,y+.762,z+.143],.024,0x896d42);
  }
}
function sanctuary(m,kind,y,w,d) {
  const mountain=kind==='mansu',archive=kind==='sutra',gable=kind==='sam';
  const eave=y+(mountain?3.896:gable?3.206:archive?3.563:3.67);
  const lintelY=eave-(mountain?1.20:1.081),z=d/2;
  const r=mountain?.18:.164;
  const b0=w*(mountain?.19:.167);
  const xs=[-w/2,-b0,b0,w/2],zs=archive||gable?[-z,z]:[-z,0,z];
  const wood=mountain?0x63442f:0x803b2a;
  const outer=mountain?0xa8988d:0xe8d3c8;
  const door=mountain?slit:archive?sash:lattice;
  // The end bays are light plaster. The principal front at Mansuam
  // instead has four wooden leaves and a diamond grille in the middle.
  skirt(m,0,0,w-.13,d-.14,y-.02,eave+.29,mountain?0x806950:0xf5f3ef,mountain?pine:lime);
  floor(m,0,0,w-.13,d-.14,eave+.29,0x624f39);
  m.rect(0,0,w+.31,d+.295,eave+1.02);
  if(mountain)m.rect(0,0,w+4.62,d+3.913,eave+2.78,eave-.606);
  for(const s of signs)m.frame(0,0,s===1?0:PI,()=>{
    for(const x of xs)post(m,x,z,r,y,lintelY+.158,m.near?outer:wood,false,mountain?pine:red);
    m.box(0,z,w+.22,.212,y+.14,y+.327,wood);
    lintel(m,w,z,lintelY,xs,archive||mountain?2:1,mountain);
    panel(m,0,z+.004,w-.074,lintelY+.21,eave+.317,0x79634f,grain);
    if(!m.near)return;
    m.box(0,z+.31,w+.94,.157,eave-.29,eave-.11,wood);
    m.box(0,z+.088,w+.48,.189,eave-.52,eave-.365,mountain?0x755639:0x6a704c);
    for(let j=0;j<3;j++){
      const u=(xs[j]+xs[j+1])/2;
      panel(m,u,z+.415,xs[j+1]-xs[j],eave-.288,eave-.133,0xd8b986,leaves);
    }
  });
  for(const s of signs)m.frame(0,0,s*PI/2,()=>{
    const f=w/2;
    if(zs.length===3)post(m,0,f,r,y,lintelY+.22,m.near?outer:wood,false,mountain?pine:red);
    m.box(0,f,d-.1,.19,y+.147,y+.322,wood);
    m.box(0,f,d+.24,.17,lintelY,lintelY+.321,wood);
    if(m.near) {
      m.box(0,f+.19,d+.45,.169,eave-.44,eave-.289,wood);
      panel(m,0,f+.003,d-.1,lintelY+.252,eave+.296,0x674b38,grain);
      panel(m,0,f+.12,d-.22,lintelY+.043,lintelY+.28,0xdbbe99,bands);
      for(const x of zs)bracket(m,x,f,lintelY+.216,archive||mountain?2:1,mountain);
      if(!gable)bracket(m,z*.44,f,lintelY+.22,1,mountain);
    }
  });
  for(let i=0;i<3;i++){
    const x=(xs[i]+xs[i+1])/2,span=xs[i+1]-xs[i];
    const v=y+.322,h=lintelY-v;
    if(mountain&&i===1){
      for(const s of signs)joinery(m,s*span*.341,z+.018,span*.213,v,h,slit,0xd7c497,true);
      joinery(m,0,z+.027,span*.435,v,h,diamond,0xf7e4c4);
    }else{
      const a=mountain?span*.74:span*(i===1?.695:.48);
      joinery(m,x,z+.028,a,v,h,door,mountain?0xd1bc99:0xe4e2d9,i!==1||archive);
    }
  }
  if(mountain) {
    // The pale inscribed board tilts out at the top from under the eaves.
    const a=z+.827,v=lintelY+.012;
    m.face([-1.03,v,a],[1.03,v,a],[1.03,v+.77,a+.33],[-1.03,v+.77,a+.33],0xfffbe9,...tablet);
    if(m.near)for(const s of signs){
      m.beam([1.035*s,v,a-.034],[1.035*s,v+.77,a+.30],.08,0x624e37);
      m.beam([.876*s,v+.72,a+.24],[.876*s,v+.71,a-.455],.073,0x624f3b);
    }
  }
  const width=w/2+(gable?.891:mountain?2.25:archive?1.57:1.66);
  const depth=z+(mountain?1.89:gable?1.43:1.58);
  roof(m,width,depth,eave,mountain?2.10:gable?1.67:archive?1.814:1.941,gable?.31:.581,
    gable?'gable':kind==='hall'?'principal':'hip',1,mountain);
}
function lowHouse(m,y,w,d,n,kind) {
  const valleyHome=kind==='quarters',back=kind==='shrines';
  const z=d/2,h=y+(valleyHome?2.693:back?2.863:2.513);
  const c=valleyHome?0x6b4331:0x8b785e;
  const outer=valleyHome?lime:clay;
  skirt(m,0,0,w,d,y-.039,h+.27,valleyHome?0xf2f1f3:0xdfd4bd,outer);
  floor(m,0,0,w,d,h+.27,c);
  m.rect(0,0,w+.13,d+.16,h+.99);
  m.rect(0,0,w+(valleyHome?2.333:1.844),d+2.096,h+2.31,h-.541);
  for(const s of signs){
    m.box(0,z*s,w+.18,.181,h-.63,h-.435,c);
    m.box(0,z*s,w+.18,.177,y+.07,y+.224,c);
    if(m.near)for(let j=0;j<=n;j++)m.box(w*(j/n-.5),s*z,.183,.187,y-.047,h-.597,c);
  }
  if(m.near)for(const s of signs)m.frame(0,0,s*PI/2,()=>{
    m.box(0,w*.5,d,.182,h-.626,h-.447,c);
    m.box(0,w*.5,d,.171,y+.061,y+.209,c);
    if(valleyHome)panel(m,0,w/2+.104,1.041,y+.81,y+1.63,0xe4dfca,sash);
  });
  for(let j=0;j<n;j++){
    const door=back||j===(valleyHome?3:1);
    const x=w*((j+.5)/n-.5),a=w/n*(door?.642:.511);
    joinery(m,x,z+.047,a,y+(door?.15:.679),door?1.736:1.121,door?valleyHome?pine:slit:sash,
      door?0xcbb697:0xe0dcc9,true);
    if(m.near&&!door){
      for(const s of signs)panel(m,x+s*(a*.5+.201),z+.048,.24,y+.667,y+1.81,0xbea37e,pine);
    }
  }
  roof(m,w*.5+(valleyHome?1.105:.855),d*.5+(back?1.16:.986),h,
    valleyHome?1.451:back?1.444:1.281,valleyHome?.421:.312,valleyHome||back?'hip':'gable',0,!valleyHome);
}
function wall(m,x,z,w,y,h) {
  skirt(m,x,z,w,.464,y-.34,y+h,0xbeb4a6,rubble,2.42);
  floor(m,x,z,w,.47,y+h,0xa89e89);
  m.rect(x,z,w,.47,y+h);
  if(!m.near)return;
  const n=Math.round(w/.88);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),h0=y+h+.027+.054*sin(i*4.1);
    m.box(u,z,w/n-.022,.501,y+h-.11,h0,i%3===0?0x827964:0x988a76);
  }
}
function gateHouse(m) {
  m.frame(0,22.42,0,()=>{
    for(const s of signs){
      post(m,s*1.364,0,.144,0,2.696,m.near?0xc8ab8f:0x754f36,true,pine);
      m.box(s*1.57,.655,.117,1.21,.087,2.354,0x755332);
      m.rect(s*1.57,.66,.12,1.221,2.354);
      if(m.near){
        for(const y of [.311,1.277,2.048])m.box(s*1.57,.655,.231,1.251,y,y+.116,0x6b482e);
        m.frame(s*1.57,.655,s*PI/2,()=>panel(m,0,.078,1.211,.087,2.349,0xbf9f76,pine));
      }
    }
    m.box(0,0,3.354,.361,2.392,2.724,0x875537);
    m.rect(0,0,3.35,.37,3.834,2.39);
    roof(m,2.14,1.036,2.833,.871,.176,'gable',-1);
  });
}
function relicStones(m) {
  // The stupa group is documented separately. A pointed, weathered stone
  // and a slim marker suggest it without adding any speculative inscription.
  const x=12.97,z=16.25;
  if(m.near){
    const rand=rng(7741);
    // Rounded shoulders and a dark, pinched neck under the pointed cap.
    // Each cross-section is canted slightly, with a continuous silhouette.
    const pecked=(x,z,sections,n,scale)=>{
      const knots=Array.from({length:n},()=>.94+.113*rand());
      let last;
      for(const [y,r,offset,shade]of sections){
        const next=knots.map((a,i)=>{
          const q=2*PI*i/n+.17;
          return [x+offset+cos(q)*a*r,y+.062*r*(rand()-.5),z+sin(q)*a*r*scale];
        });
        for(let i=0;i<n&&last;i++){
          const j=(i+1)%n;
          m.face(last[i],last[j],next[j],next[i],tint(shade,.918+.12*rand()),
            ...valley(135+37*(i%3),152,37,45));
        }
        last=next;
      }
      const [h,,u]=sections.at(-1);
      for(let i=0;i<n;i++){
        m.tri(last[i],last[(i+1)%n],[x+u,h+.041,z],0xf7ebde,...valley(135,152,37,45));
      }
    };
    pecked(x,z,[[-.074,.437,0],[.173,.482,-.02,0xbdb09c],[.817,.461,-.033,0xd2c6c1],
      [1.284,.367,-.051,0xf2eae9],[1.34,.355,-.064,0xf9f5ef],[1.372,.286,-.066,0x9b897d],
      [1.42,.317,-.067,0xb9a797],[1.562,.269,-.064,0xfffafa],[1.784,.056,-.06,0xfffefe]],12,.858);
    pecked(11.344,14.965,[[-.113,.169,0],[.442,.168,.03,0xcab8aa],[1.231,.16,.05,0xf3ebe9],
      [1.32,.108,.054,0xfffaf6]],6,.84);
    // Low groundcover never reaches the collision envelope of a walker.
    m.foliage(()=>{
      for(let i=0;i<47;i++){
        const q=rand()*2*PI,r=.48+1.25*rand();
        const u=x+cos(q)*r,v=z+sin(q)*r;
        for(let j=0;j<4;j++){
          const a=q+j*PI*.5,s=sin(a),c=cos(a),h=.11+.105*rand();
          m.tri([u+s*.04,.017,v-c*.04],[u-s*.04,.017,v+c*.04],[u+c*.17,h,v+s*.17],
            tint(j%2?0x708345:0x657139,.77+.45*rand()));
        }
      }
    });
  }else{
    m.ring(x,z,.452,.395,-.07,.347,.302,1.367,0x968a78,6,0x90826e,.09);
    m.ring(x,z,.321,.3,1.355,.069,.046,1.82,0xa0988f,6,0xafa695,.02);
    m.box(11.344,14.965,.342,.294,-.15,1.337,0x998e7e);
  }
  octagon(m,x,z,.484,1.82);
  m.rect(11.36,14.965,.38,.331,1.39);
  if(m.near)for(let i=0;i<5;i++)chips(m,12.97+cos(i*1.25)*.55,16.25+sin(i*1.25)*.45,.17,.175,-.064,.141,0x857b64,i+71);
  for(const [x,z,w,d] of [[-6.23,14.42,1.182,.73],[5.61,18.59,1.471,.772],[-10.48,18,1.332,.757]]){
    m.box(x,z,w,d,-.09,.161,0x998979,TEX.stone);
    m.box(x,z,w+.11,d+.14,.127,.211,0xc2baa9);
    m.tread(x,z,w+.11,d+.14,.21);
  }
}
export function pophung(m) {
  trail(m,25,-19.77095,13.51,1.025,
    [[0,22.68],[0.126,26.86],[-0.94,33.62],[2.63,39.98],[6.68,42.98],[11.61,43.68],[19.21,47.97],[26.89,48.91]],
    [
      [0.0,0.0,0.0,0.0],
      [0.0,0.0,0.0,0.0],
      [-0.3,0.0,0.0,0.0],
      [-3.1,-1.5,-0.4,0.0],
      [-7.3,-5.8,-3.7,-1.8],
      [-9.6,-9.8,-8.5,-6.6]
    ]);
  // A short flight faces the small gabled hall. The living quarters face
  // the open lower court, away from the three separate sanctuary plinths.
  const mid=1.32,high=2.28;
  platform(m,0,3.204,45.66,14.88,-.18,mid,0xc7b496);
  platform(m,0,-12.202,45.66,15.924,-.143,high,0xcabb9c);
  flight(m,-1.75,10.644,3.86,mid,7,.16,.43);
  for(const x of [-3.34,12.81])flight(m,x,-4.24,3.18,high,5,.16,.41);
  flight(m,-12.29,-4.24,2.344,high,5,.16,.41);
  pathStrip(m,[[-7.069,-1.028],[-11.708,-1.161],[-12.288,-2.199]],1.723,mid+.044);
  if(m.near)for(const side of signs){
    const x=-12.29+side*1.686;
    chips(m,x,-4.512,.408,.203,high-.19,high+.213,0x837666,side+44);
    chips(m,x+side*.57,-4.501,.385,.181,high-.21,high+.142,0x8f8479,41+side);
  }
  for(const [x,z,w,d,kind] of [
    [-12.29,-11.024,7.045,3.54,'sam'],[.14,-11.42,9.62,5.51,'hall'],[12.738,-11.11,7.351,3.642,'sutra']
  ]){
    m.frame(x,z,0,()=>{
      platform(m,0,.23,w+2.714,d+3.037,high-.049,high+.17,0xa6937d);
      platform(m,0,.23,w+1.98,d+2.371,high+.109,high+.34,0xb1a695,diagonal);
      sanctuary(m,kind,high+.34,w,d);
    });
  }
  m.frame(-12.69,4.221,0,()=>{
    platform(m,0,.272,13.851,5.389,mid-.02,mid+.16,0xb0a18a);
    lowHouse(m,mid+.16,12.624,4.036,5,'quarters');
    m.box(-5.741,-1.263,.473,.493,4.69,5.892,0x988774,TEX.stone);
    m.box(-5.741,-1.263,.563,.568,5.868,5.993,0x786a59);
    if(m.near)m.box(-5.741,-1.263,.347,.356,5.976,6.019,0x322f27);
  });
  for(const s of signs){
    wall(m,12.3*s,22.42,21.48,0,1.11);
    m.frame(23.04*s,0,PI/2,()=>{
      wall(m,-12.31,0,16.16,0,3.38);
      wall(m,3.207,0,14.891,0,2.4);
      wall(m,16.575,0,11.882,0,1.174);
    });
    planted(m,s*11.635,16.663,19.09,11.65,.019,s>0?0x818e52:0x8e9754);
    planted(m,s*21.611,-12.187,1.842,15.828,high+.017,0x7d893e);
    planted(m,s*21.611,3.21,1.842,14.76,mid+.016,0x7e8842);
  }
  wall(m,0,-20.39,46.47,0,3.52);
  gateHouse(m);relicStones(m);
  pathStrip(m,[[0,22.684],[-.04,19.15],[-1.68,13.71]],2.016,.043);
  pathStrip(m,[[-1.73,10.652],[-1.98,7.34],[-3.56,2.13],[-3.38,-2.126]],2.125,mid+.018);
  planted(m,11.42,6.611,16.96,6.64,mid+.017,0x9c9c64);
  planted(m,16.67,-.168,6.445,6.005,mid+.016,0x858f56);
  planted(m,-11.074,-1.348,14.825,4.088,mid+.019,0x98a263);
  for(const [x,z,h,n] of [[-18.85,-14.12,13.2,3],[7.49,-17.48,9.68,16],[18.64,-15.46,10.18,31]]){
    tree(m,x,z,high,h,n);
  }
  for(const [x,z,h,n] of [[-20.01,18.9,8.49,2],[17.21,20.73,9.68,9],[7.21,20.22,6.98,4]]){
    tree(m,x,z,0,h,n,'broad');
  }
  tree(m,2.094,1.326,mid,10.18,22,'willow');
  if(m.near){
    for(let i=0;i<14;i++){
      const a=i*2*PI/14;
      chips(m,2.094+.91*cos(a),1.326+.859*sin(a),.318,.303,mid-.044,mid+.174+.045*cos(a*3),0x756853,i+5);
    }
    for(const [x,z,w,h] of [[-12.819,10.651,14.585,mid],[11.679,10.651,16.747,mid],[-16.17,-4.236,4.113,high],[-7.879,-4.236,5.341,high],[4.121,-4.236,10.084,high]]){
      const n=Math.round(w/.67);
      for(let i=0;i<n;i++)chips(m,x+w*((i+.5)/n-.5),z,.368,.134,h-.361,h+.036+.076*sin(i*2.91),0x97846b,i+36,5);
    }
  }
}

// The closed range at Mansuam has no street frontage. The reconstructed
// entrance is an open bay below Yongpha, with no invented interior.
function frontRange(m,y) {
  const deck=y+2.82,xs=[-3.866,-1.676,1.676,3.866];
  m.frame(0,7.096,0,()=>{
    for(const s of signs){
      const z=1.38*s;
      for(const x of xs)post(m,x,z,.152,y,deck+.078,m.near?0x988372:0x75503e,true,pine);
      m.box(0,z,8.187,.253,deck-.294,deck-.07,0x6a513a);
      if(m.near){
        panel(m,0,z+.147*s,8.045,deck-.26,deck-.073,0x997f69,grain);
        for(let k=-7;k<=7;k++){
          m.box(k*.517,z,.125,.356,deck-.384,deck-.247,0x695034);
        }
      }
    }
    m.box(0,0,8.192,3.274,deck-.184,deck,0x755938);
    m.rect(0,0,8.31,3.334,deck+4.024,deck-.628);
    for(const s of signs)m.frame(0,0,s===1?0:PI,()=>{
      for(const x of xs)post(m,x,1.38,.117,deck,deck+1.937,m.near?0x88705a:0x714631,false,pine);
      m.box(0,1.365,7.978,.164,deck+.11,deck+.196,0x60462e);
      m.box(0,1.365,7.992,.186,deck+.651,deck+.737,0x614332);
      if(m.near)for(let k=0;k<29;k++){
        const x=(k-14)*.263;
        if(xs.some(a=>Math.abs(a-x)<.158))continue;
        m.box(x,1.365,.061,.084,deck+.174,deck+.686,0x715239);
      }
      m.box(0,1.385,8.15,.27,deck+1.782,deck+2.026,0x624231);
      if(m.near)for(const x of xs)bracket(m,x,1.38,deck+1.813,1,true);
    });
    for(const x of [-3.87,3.87]){
      m.box(x,0,.148,2.683,deck+.072,deck+.735,0x765137);
      m.box(x,0,.17,2.94,deck+1.765,deck+2.05,0x644636);
    }
    if(m.near){
      for(let j=0;j<14;j++)m.box(.489*(j-6.5),0,.117,3.28,deck-.288,deck-.126,0x5e4931);
      // Viewed from below, the gable and the open ends meet the ridge.
      for(const x of xs)m.beam([x,deck+1.97,-1.55],[x,deck+1.97,1.55],.134,0x604734);
    }
    roof(m,4.967,2.57,deck+2.324,1.377,.359,'hip',0,true);
  });
}
function ledge(m,y) {
  // A narrow raised board follows the foot of the doors, then broad,
  // worn treads step down to the stone edge of the high terrace.
  const w=10.079;
  m.box(0,-4.758,w,1.058,y+.094,y+.204,0xa38865);
  m.tread(0,-4.758,w,1.058,y+.204);
  if(!m.near)return;
  panel(m,0,-4.206,w,y+.085,y+.208,0xe2c6a3,grain);
  for(let x=-4.45;x<4.6;x+=1.48)m.box(x,-4.595,.161,.166,y-.061,y+.154,0x6f5341);
  for(const z of [-4.493,-5.02]){
    for(let i=0;i<3;i++)floor(m,(i-1)*3.36,z,3.339,.516,y+.22,0xedd8b4,grain);
  }
  for(const [i,z] of [-3.92,-3.38,-2.84].entries()) {
    floor(m,0,z,10.617,.523,y+.022,i%2?0xe0c9a6:0xf4ddbb,grain);
    for(const x of [-3.6,3.13])floor(m,x,z,.038,.52,y+.038,0x544636);
  }
}
export function mansuam(m) {
  trail(m,-33,-31.07273,11.4825,0.876,
    [[0,16.896],[-0.64,20.24],[-3.58,23.99],[-9.91,28.26],[-20.16,29.73],[-32.72,32.51],[-45.77,37.6],[-54.34,37.18]],
    [
      [0.8,-0.3,-1.1,-1.9,-2.7,-3.5],
      [0,-1.7,-2.3,-3.1,-3.9,-4.7],
      [-0.8,-3.4,-3.7,-4.3,-5,-6.9],
      [-1.9,-5.5,-6.1,-5.5,-8.8,-14.8],
      [-3,-7.5,-9.8,-11.4,-17,-22],
      [-2.7,-7.2,-11.3,-15.4,-19.5,-23.6],
      [-2.4,-7,-11.6,-16.1,-20.7,-25.2]
    ]);
  // Three stone terraces meet the natural grade. The stairs are centred
  // on the approach, then turn along the right wall to the upper range.
  const lower=.12,H=2.2,T=3.16;
  platform(m,0,3.834,23.12,11.1,-2.324,lower,0xbfa988,rubble,0xcfbb9b);
  platform(m,0,-7.049,23.12,10.669,-1.32,H,0xc4ac8d,rubble,0xcbbda8);
  platform(m,0,-16.554,23.12,8.357,.124,T,0xb7a383,rubble,0xbfb49f);
  flight(m,0,9.384,3.246,lower,19,.16,.396);
  flight(m,0,-1.715,3.16,H,12,.16,.366);
  flight(m,8.798,-12.376,2.143,T,5,.16,.449);

  m.frame(0,-8.104,0,()=>sanctuary(m,'mansu',H,9.345,5.63));
  ledge(m,H);
  // A solitary prop supports the exposed corner beside the timber front.
  post(m,6.35,-3.99,.135,H,H+3.926,m.near?0xa59275:0x84654c,true,pine);
  if(m.near)m.beam([6.35,H+3.65,-3.99],[6.47,H+4.11,-3.746],.161,0x665237);
  for(const s of signs){
    m.frame(s*7.527,3.023,s*PI/2,()=>{
      platform(m,0,.068,7.39,4.043,lower-.07,lower+.16,0xb19974);
      lowHouse(m,lower+.16,6.8,3.33,3,'wing');
    });
  }
  frontRange(m,lower);
  // The raised rim on each side of the upper stairs is built from
  // irregular capstones. Keep the walking camera ahead of this drop.
  for(const s of signs) {
    const z=-1.875;
    m.rect(s*5.92,z,7.94,.352,H+.42,H-.21);
    panel(m,s*5.92,z+.19,7.94,H-.08,H+.12,0xb1a489,rubble);
    if(m.near)for(let i=0;i<13;i++){
      const x=(2.24+i*.614)*s,h=H+.12+.045*sin(i*3.41);
      m.box(x,z,.594,.314,H-.11,h,0x958977);
    }
  }
  m.frame(-.865,-16.576,0,()=>{
    platform(m,0,.17,13.237,4.262,T-.071,T+.16,0xb09f89);
    lowHouse(m,T+.16,12.501,3.18,4,'shrines');
  });
  planted(m,-9.93,-15.92,2.857,5.423,T+.021,0x819053);
  planted(m,8.866,-16.66,4.217,4.84,T+.021,0x858f4d);
  for(const s of signs){
    planted(m,10.48*s,3.656,1.902,10.622,lower+.018,s===1?0x707f42:0x869254);
    planted(m,4.41*s,8.711,4.17,1.113,lower+.018,0x71834b);
    for(let j=0;j<3;j++) {
      const x=s*(2.22+j*1.13),z=8.912;
      if(m.near)chips(m,x,z,.37,.27,lower-.08,lower+.198,0x918370,j+26);
    }
  }
  planted(m,-8.848,-7.02,4.82,9.77,H+.018,0x819454);
  planted(m,8.723,-5.01,4.346,3.853,H+.018,0x768948);
  for(const [x,z,y,h,k] of [
    [-10.67,5.59,lower,9.918,61],[10.33,1.28,lower,9.636,45],
    [-8.913,-6.67,H,12.085,6],[10.75,-5.56,H,9.771,27],
    [-9.747,-16.24,T,11.644,52],[-5.55,-19.42,T,13.796,11],
    [3.54,-19.68,T,12.714,1],[8.781,-17.32,T,12.237,24]
  ])tree(m,x,z,y,h,k);
  tree(m,10.61,7.45,lower,8.745,4,'broad');
  tree(m,10.441,-12.15,H,8.15,28,'broad');
  if(m.near)for(const [z,y,w] of [[-1.705,H,8.87],[9.39,lower,8.864]]){
    for(const s of signs){
      const n=Math.floor(w/.46);
      for(let k=0;k<n;k++) {
        const x=(2.013+w*(k+.5)/n)*s;
        chips(m,x,z,.316,.143,y-.195,y+.05+.066*cos(2.71*k),0xa89a84,k+29,5);
      }
    }
  }
}
