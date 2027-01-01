// Sosan Stadium, Pyongyang. The local +Z axis points to the main façade.
// Work in metres about the mapped stand. The pitch is offset towards +Z.
import { PI, cos, sin, mix, tint } from './model-kit.mjs';
import { white, rim, steel, dark, pair, panel, patch, door, rail, strip, shrub, football } from './sport-kit.mjs';

const ochre=0xdab987,stucco=0xefdbb6,edge=0xffebc6,shadow=0x9b714f;
const red=0xbd6663,seat=0xd98880,stone=0xafa797,cream=0xeae3ce;
const grass=0x547347,track=0xa35443,line=0xf6efdb,apron=0x817e74;
const mid=52;
// Keep untextured markings and long, thin triangles on the centre
// of the white cell. Sampling a full tile here colours the edges at
// steep angles when the neighbouring window mask enters a mip level.
const solid=Array(4).fill([.5,.5]);
function flat(m,x,z,w,d,y,c,k=0,uv=k?undefined:solid){
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,k,uv);
}
function arc(m,x,z,r,from,to,y,width,n){
  const pt=(j,d)=>[x+(r+d)*cos(j),y,z+(r+d)*sin(j)];
  for(let i=0;i<n;i++){
    const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;
    m.face(pt(a,width/2),pt(a,-width/2),pt(b,-width/2),pt(b,width/2),line,0,solid);
  }
}

// Tile the infield, lanes and apron edge to edge. A stack of thin
// planes broke up into stripes on aerial approaches. Separate boundary
// vertices keep the lane widths constant through the two bends.
const fieldHeight=.12;
function trackOval(m){
  const l=42.12,r=37.85,b=1.22,n=m.near?22:7,h=fieldHeight;
  const outer=r+8*b,finish=23.56,edgeX=99.02;
  const bands=[];
  for(let j=0;j<8;j++){
    const a=r+b*j;
    bands.push([a,a+.046,line],[a+.046,a+b-.046,j%2?tint(track,1.035):track],[a+b-.046,a+b,line]);
  }
  const runs=m.near?bands:[[r,outer,track]];
  // Straight sides, including the green runoff at both touchlines.
  for(const t of pair){
    const end=t>0?105.82:-7.68;
    const d=mid+outer*t;
    flat(m,0,(end+d)*.5,2*l,Math.abs(end-d),h,apron);
    flat(m,0,mid+t*(r+34)*.5,2*l,r-34,h,grass);
    for(const [a,c,col] of runs)flat(m,0,mid+t*(a+c)*.5,2*l,c-a,h,col);
    for(const s of pair){
      const pt=(x,z)=>[s*x,h,mid+t*z];
      const at=(a,d)=>pt(l+cos(a)*d,sin(a)*d);
      const corner=pt(52.5,34),outerCorner=pt(edgeX,Math.abs(end-mid));
      m.tri(corner,pt(l+r,0),pt(52.5,0),grass,0,solid);
      m.tri(corner,pt(l,34),pt(l,r),grass,0,solid);
      m.tri(outerCorner,pt(l+outer,0),pt(edgeX,0),apron,0,solid);
      // The last straight ends in a squared-off projection along +X.
      const ext=t===1 && s===1;
      if(!ext)m.tri(outerCorner,pt(l,outer),pt(l,Math.abs(end-mid)),apron,0,solid);
      const angles=Array.from({length:n+1},(_,i)=>i*PI/2/n);
      const cut=Math.acos(finish/outer);
      if(ext)angles.push(cut);
      angles.sort((a,b)=>a-b);
      for(let j=1;j<angles.length;j++){
        const a=angles[j-1],u=angles[j];
        m.tri(corner,at(a,r),at(u,r),grass,0,solid);
        for(const [p,q,col] of runs)m.face(at(a,p),at(u,p),at(u,q),at(a,q),col,0,solid);
        const x=at(a,outer),z=at(u,outer);
        if(ext && a>=cut){
          const high=v=>[v[0],h,d],lip=v=>[v[0],h,end];
          m.face(x,z,high(z),high(x),track,0,solid);
          m.face(high(x),high(z),lip(z),lip(x),apron,0,solid);
        }else m.tri(outerCorner,x,z,apron,0,solid);
      }
      if(ext)m.tri(outerCorner,at(cut,outer),pt(l+finish,Math.abs(end-mid)),apron,0,solid);
    }
  }
  if(!m.near)return;
  for(let j=0;j<8;j++){
    const d=r+b*(j+.5);
    flat(m,51.22,mid+d,1.48,1.04,.15,white,7,[[0,j/8],[1,j/8],[1,(j+1)/8],[0,(j+1)/8]]);
    flat(m,-35+1.4*j,mid-d,.14,b,.16,line);
  }
  for(let j=0;j<=8;j++)flat(m,l+finish*.5,mid+r+b*j,finish,.082,.16,line);
  for(const x of [49.56,60.74])flat(m,x,mid+r+4*b,.10,8*b,.16,line);
  for(const s of pair)for(let u=-39;u<42;u+=5.15){
    flat(m,u,mid+(outer+.27)*s,4.96,.22,.16,0x504c45);
  }
}

function goals(m){
  for(const s of pair){
    // Local +Z runs into the net. Posts on the goal line, 7.32 m clear.
    m.frame(52.5*s,mid,-s*PI/2,()=>{
      const d=2.16,w=3.72,bottom=fieldHeight,top=bottom+2.5;
      const rim=(a,b,w=.104)=>m.beam(a,b,w,white,6);
      for(const t of pair){
        const x=w*t;
        rim([x,bottom,0],[x,top,0],.12);
        rim([x,top,0],[x,top,.92],.065);
        rim([x,top,.92],[x,bottom,d],.066);
        rim([x,bottom,0],[x,bottom,d],.072);
        m.rect(x,0,.15,.17,top);
      }
      rim([-w,top,0],[w,top,0],.12);
      rim([-w,bottom,d],[w,bottom,d],.073);
      if(!m.near)return;
      m.rect(0,d-.38,7.48,.12,top);
      // Open mesh, including the return over the crossbar. No alpha
      // sorting between the two nets and distant seats.
      const cord=0xe0dccc;
      for(let i=0;i<=36;i++){
        const x=(i/18-1)*w,a=x-.015,b=x+.015;
        m.face([a,bottom,d],[b,bottom,d],[b,top,.92],[a,top,.92],cord);
        m.face([a,top,.92],[b,top,.92],[b,top,0],[a,top,0],cord);
      }
      for(let i=1;i<=12;i++){
        const f=i/12,y=bottom+2.5*f,z=d+(.92-d)*f;
        m.face([-w,y,z],[w,y,z],[w,y+.032,z-.014],[-w,y+.032,z-.014],cord);
        for(const x of [-w,w]){
          m.face([x,y,0],[x,y,z],[x,y+.028,z-.014],[x,y+.028,0],cord);
        }
      }
      for(const t of pair)for(let i=1;i<=7;i++){
        const x=w*t,a=d*i/8,b=.92*i/8;
        m.face([x,bottom,a],[x,top,b],[x,top,b+.03],[x,bottom,a+.03],cord);
      }
    });
  }
}

function pitch(m){
  trackOval(m);
  m.tread(0,49.07,198.04,113.5,fieldHeight);
  for(let j=0;j<14;j++){
    flat(m,(j-6.5)*7.5,mid,7.5,68,fieldHeight,j%2?0x597846:0x4b7043,m.near?15:0);
  }
  function stripe(x,z,w,d){flat(m,x,z+mid,w,d,.156,line);}
  function spot(x){
    const dot=i=>[x+.148*cos(i*PI/7),.161,mid+.148*sin(i*PI/7)];
    for(let i=0;i<14;i++)m.tri([x,.161,mid],dot(i),dot(i+1),line);
  }
  stripe(0,0,.186,68);
  for(const s of pair){
    stripe(0,34*s,105,.18);
    stripe(52.5*s,0,.18,68);
    for(const [depth,r] of [[16.5,20.16],[5.5,9.16]]){
      stripe(s*(52.5-depth),0,.18,r*2);
      for(const t of pair)stripe(s*(52.5-depth/2),r*t,depth,.18);
    }
    const theta=Math.acos(5.5/9.15),a=s>0?PI:0;
    arc(m,s*41.5,mid,9.15,a-theta,a+theta,.16,.18,m.near?19:7);
    if(!m.near)continue;
    spot(s*41.5);
    for(const t of pair){
      const x=s*52.5,z=mid+t*34;
      const start=Math.atan2(-t,-s)-PI/4;
      arc(m,x,z,1,start,start+PI/2,.18,.14,10);
      m.disc(x,z,.034,.14,1.72,0xf9f0cc,6);
      m.face([x,1.34,z],[x+.46,1.36,z+.13],[x+.44,1.72,z+.12],[x,1.68,z],0xf1bf28);
      m.face([x+.46,1.36,z+.13],[x+.69,1.28,z+.06],[x+.67,1.66,z+.07],[x+.44,1.72,z+.12],0xd85334);
    }
  }
  arc(m,0,mid,9.15,0,2*PI,.16,.18,m.near?64:24);
  if(m.near){
    spot(0);
    football(m,0,.267,mid,.114);
  }
  goals(m);
}

// Twenty-eight rows below the projecting roof. Short half-steps in
// each gangway lead up to the covered cross aisle behind the seats.
function mainSeats(m){
  const n=28,h=.38,run=.782,base=109,top=h*n,back=base+run*n;
  const gangways=[-52,-26,0,26,52],width=2.4;
  const stage=(z,t,w,d,x,c)=>m.box(x,z,w,d,-.44,t,c);
  if(!m.near){
    m.face([-55,.16,base],[55,.16,base],[55,top,back],[-55,top,back],red);
    for(const x of gangways)m.face([x-1,.21,base],[x+1,.21,base],[x+1,top+.1,back],[x-1,top+.1,back],cream);
  }else{
    for(let j=0;j<n;j++){
      const y=j*h,z=base+j*run;
      for(let k=0;k<2;k++){
        const t=y+(k+1)*h*.5,v=z+(k+.5)*run*.5;
        // The same solid steps run underneath each bank of seats.
        stage(v,t,110,run*.5,0,k?0xaaa193:0xcac0a7);
        m.tread(0,v,110,run*.5,t);
        flat(m,0,v-run*.19,110,.076,t+.02,rim);
      }
      for(let i=1;i<gangways.length;i++){
        const w=gangways[i]-gangways[i-1]-width,x=(gangways[i]+gangways[i-1])/2;
        const color=tint(j%4===1?red:seat,.88+.04*((j+i)%4));
        // Seat lip, back and row divisions. An empty aisle stays clear.
        const v=z+run-.035,t=y+h;
        m.box(x,v-.18,w,.41,t+.096,t+.19,color);
        m.box(x,v,w,.105,t+.045,t+.5,tint(color,.95));
        patch(m,x,v-.072,w,t+.19,t+.5,white,6,w/.5,1);
        patch(m,x,v+.068,w,t+.096,t+.5,white,6,w/.5,1);
      }
    }
    // Keep the raised banks solid to the player. Collision starts above
    // the passage floor at the back of the stand.
    for(let j=1;j<gangways.length;j++){
      const x=(gangways[j-1]+gangways[j])/2;
      for(let i=0;i<n;i++){
        const z=base+(i+.6)*run,y=(i+1)*h;
        m.rect(x,z,26-width,.78,y+.48,y-.29);
      }
    }
  }
  m.box(0,back+1.08,110,2.16,-.57,top,ochre);
  m.tread(0,back+1.08,110,2.16,top);
  // Exposed triangular cheeks read from the field entrances.
  for(const s of pair){
    const a=55.13*s;
    m.tri([a,-.28,base],[a,-.28,back],[a,top,back],ochre);
    m.tri([a,-.28,base],[a,top,back],[a,0,base],ochre);
    const cap=(x,z,y)=>[x,y,z];
    const u=[a,.24,base],v=[a,top+.37,back];
    m.face(u,v,cap(a,back,top+1.26),cap(a,base,1.13),stucco);
    m.beam(cap(a,base,1.11),cap(a,back,top+1.25),.26,edge);
    m.rect(a,back+1,.37,2.24,top+1.19);
    m.box(a,back+1,.4,2.24,-.31,top+1.19,stucco);
  }
}

// Press gallery on fourteen raking piers. The upper windows occupy
// thirteen distinct bays. View towards the pitch remains open below.
function grandstand(m){
  mainSeats(m);
  const span=109.4/13;
  m.box(0,134.54,110.32,3.1,-.62,12.96,ochre);
  m.rect(0,134.54,110.32,3.1,12.96);
  m.box(0,135,110.72,8.03,12.95,20.24,ochre,0,1,1,0x944e42);
  m.loft(0,135,110.72,8.03,20.24,12.95);
  for(const y of [13.44,14.2,18.28,19.84]){
    m.box(0,139.17,111,.42,y,y+.2,y<14?shadow:stucco);
  }
  for(let i=0;i<=13;i++){
    const x=(i-6.5)*span;
    m.beam([x,-.12,142],[x,13.2,137.49],1.21,stucco);
    m.box(x,139.24,.98,1.08,12.83,20.92,stucco);
    m.rect(x,141.72,1.34,1.4,2.98);
    m.rect(x,139.73,1.16,1.12,11.06,3);
    m.rect(x,138.68,1.19,1.79,13.17,10.7);
    m.box(x,134.3,1.26,10.3,12.48,13.11,shadow);
    m.box(x,130.47,.87,.85,10.64,18.42,stucco);
    m.rect(x,130.47,.87,.85,18.42,10.6);
    // Slender inner roof edge and reinforced cantilever at the gallery.
    if(m.near){
      m.box(x,141.86,1.66,1.88,-.18,.63,stone,3);
      m.box(x,141.86,1.78,2.02,.63,.78,rim);
      m.box(x,139.3,1.12,1.3,20.82,21,edge);
      m.beam([x-.37,.71,142.3],[x-.37,12.78,138.2],.102,edge);
      const tip=103.68;
      for(const s of pair){
        const u=x+.24*s;
        m.face([u,18.39,tip],[u,16.25,131.04],[u,18.53,131.04],[u,18.59,tip],0xaf8860);
      }
      m.face([x+.24,18.39,tip],[x-.24,18.39,tip],[x-.24,16.25,131.04],[x+.24,16.25,131.04],shadow);
    }
    if(i===13)continue;
    const u=x+span/2;
    m.box(u,139.087,span-.83,.19,15.2,17.95,0x365268);
    if(!m.near)continue;
    patch(m,u,139.23,span-.92,15.25,17.86,white,1,5,1);
    m.box(u,139.38,span-.76,.51,15.11,15.34,stucco);
    m.box(u,139.36,span-.71,.44,17.87,18.06,edge);
    for(const y of [4.98,10.02]){
      patch(m,u,136.14,span-.65,y,y+1.96,white,2,5,1);
      m.box(u,136.3,span-.42,.56,y-.22,y+.03,stucco);
    }
    if(i===2||i===10){
      m.box(u,137.2,4.24,2.39,-.13,12.64,stucco);
      m.rect(u,137.2,4.24,2.39,12.64);
      patch(m,u,138.43,3.99,.23,12.55,white,1,3,5);
    }else{
      patch(m,u,136.17,span-.58,.15,3.52,white,2,5,1);
      if([0,4,6,8,12].includes(i))door(m,u,136.26,3.18,.12,3.24);
    }
  }
  // Roof and cap. Front lip in a fine and a distant model.
  m.box(0,117.39,111.12,27.55,18.52,19.02,0xd6cab6,0,1,1,0x994c42);
  m.loft(0,117.39,111.12,27.55,19.02,18.52);
  m.box(0,103.5,111.5,.4,18.43,19.11,cream);
  if(!m.near)return;
  for(let j=-18;j<=18;j++)m.box(3*j,117.45,.128,27.43,19,19.11,0xb05b4f);
  for(const z of [107.14,112,117.24,122.48,127.46]){
    m.box(0,z,110.8,.158,18.13,18.53,cream);
    for(let k=-5;k<=5;k++)panel(m,k*9.4,z+.092,1.82,18.18,18.46,white,3);
  }
  for(const z of [3.78,8.53,12.07])m.box(0,136.22,110.41,1.08,z,z+.28,stucco);
  m.box(0,136.62,110.44,1.88,-.52,.094,stone,5);
  m.tread(0,136.62,110.44,1.88,.094);
  m.frame(0,130.93,PI,()=>{
    patch(m,0,0,109.24,14.42,17.34,white,1,64,1);
    m.box(0,.27,108.68,.57,14.26,14.52,stucco);
    rail(m,0,-1.81,109.08,10.64);
  });
}

// The open U is a separate, much lower structure at either end.
// The paired points follow the inner and outer traces of w1112393997.
// Last column is the estimated height in metres above the pitch apron.
const bends=[
  [45.44,-7.68,35.52,-47.9,15.84],
  [59.21,-4.96,54.32,-43.37,15.12],
  [71.06,.6,69.94,-35.14,13.68],
  [84.13,10.94,85.16,-23.55,11.88],
  [92.72,21.65,99.42,-4.19,9.36],
  [97.01,32,109.67,18.25,7.2],
  [99.02,37.85,113.1,32.3,6.12],
  [99.02,55.39,113.1,52.97,5.4],
  [99.02,80.73,113.1,82.77,5.4],
  [99.02,105.82,113.1,105.82,5.4]
];
function banks(m){
  const n=44,d=.46,rise=.18,start=-7.68,span=n*2*d;
  const landing=start-span-1.24,top=n*2*rise;
  function tier(front,back,h,t,k){
    const [u,v]=front,[x,z]=back;
    const point=(p,y)=>[p[0],y,p[1]];
    const col=tint(seat,k%5===1?.84:k%2?.99:1.08);
    m.face(point(u,h),point(v,h),point(v,t),point(u,t),red);
    m.face(point(u,t),point(v,t),point(z,t),point(x,t),col);
    // Faded bench strips on the concrete treads.
    const len=Math.hypot(u[0]-v[0],u[1]-v[1]),cut=Math.min(.135,.68/len);
    const a=mix(u,v,cut),b=mix(v,u,cut);
    m.wall(point(a,t+.025),point(b,t+.025),point(mix(a,mix(x,z,cut),.61),t+.025),
      point(mix(b,mix(z,x,cut),.61),t+.025),white,6,len/.52,1);
    m.block([u,v,z,x],t+.025);
  }
  const half=2.16;
  // Handrails leave a single continuous lane up to the crest of the hill.
  if(m.near){
    for(let i=0;i<n*2;i++){
      const z=start-d*(i+.5),h=(i+1)*rise;
      m.box(0,z,2*half,d,-.3,h,i%2?stone:cream);
      m.tread(0,z,2*half,d,h);
      flat(m,0,z+d*.39,2*half,.083,h+.019,rim);
    }
    m.box(0,landing,2*half,2.48,-.4,top,cream);
    m.tread(0,landing,2*half,2.48,top);
    rail(m,0,landing-1.14,2*half,top);
  }else{
    m.face([-half,0,start],[half,0,start],[half,top,landing],[-half,top,landing],cream);
  }
  for(const s of pair){
    const p=x=>s*x,z=f=>start-f*span;
    const row=f=>[[p(half),z(f)],[p(45.44-9.92*f),z(f)+.26*f]];
    if(m.near){
      for(let i=0;i<n;i++){
        tier(row(i/n),row((i+1)/n),i*.36,(i+1)*.36,i);
      }
      m.beam([p(2),1,start],[p(2),top+1,start-span],.096,steel,6);
      for(let i=0;i<=n;i+=2){
        const u=p(2),v=z(i/n),y=i*.36;
        m.box(u,v,.082,.084,y-.04,y+1,steel);
        m.rect(u,v,.086,.09,y+1,y-.1);
      }
    }else{
      const at=([a,b],h)=>[a,h,b],r=row(0),q=row(1);
      m.face(at(r[0],0),at(r[1],0),at(q[1],top),at(q[0],top),seat);
    }
    const a=p(35.52),x=(a+p(half))/2,w=Math.abs(a)-half;
    m.box(x,landing,w,2.79,-.54,top,ochre,0,1,1,stone);
    m.box(x,landing-1.2,w,.4,top,top+.84,stucco);
    m.rect(x,landing,w,2.55,top+.83);
    // Rows progressively spread out and flatten towards the two ends.
    for(let j=0;j<bends.length-1;j++){
      const left=bends[j],right=bends[j+1];
      const point=(v,k,y)=>[p(v[0]+(v[2]-v[0])*k),y,v[1]+(v[3]-v[1])*k];
      const levels=m.near?Math.round((left[4]+right[4])/.72):1;
      const outer=(q,d)=>point(q,1,d);
      m.face(outer(left,-.69),outer(right,-.69),outer(right,right[4]),outer(left,left[4]),ochre);
      if(!m.near){
        m.face(point(left,0,.12),point(right,0,.12),outer(right,right[4]),outer(left,left[4]),seat);
        continue;
      }
      m.beam(outer(left,left[4]),outer(right,right[4]),.42,edge);
      for(let i=0;i<levels;i++){
        const k=i/levels,t=(i+1)/levels;
        const u=point(left,k,left[4]*t),v=point(right,k,right[4]*t);
        const w=point(right,t,right[4]*t),q=point(left,t,left[4]*t);
        m.face(point(left,k,left[4]*k),point(right,k,right[4]*k),v,u,red);
        m.face(u,v,w,q,i%3?seat:tint(seat,.88));
        const a=mix(u,v,.046),b=mix(v,u,.046);
        const lift=([x,y,z])=>[x,y+.026,z];
        m.wall(lift(a),lift(b),lift(mix(a,mix(q,w,.046),.6)),lift(mix(b,mix(w,q,.046),.6)),
          white,6,Math.hypot(u[0]-v[0],u[2]-v[2])/.5,1);
        if(i%3===2||i===levels-1){
          const base=(i-i%3)/levels;
          m.block([point(left,base,0),point(right,base,0),w,q].map(([x,,z])=>[x,z]),Math.max(u[1],v[1]));
        }
      }
    }
    m.tri([p(99.02),-.57,105.82],[p(113.1),-.57,105.82],[p(113.1),5.44,105.82],ochre);
    m.beam([p(99.04),.28,105.82],[p(113.17),5.61,105.82],.58,edge);
  }
}

// Trimmed beds flank a clear approach. The verge slopes down to the
// west, so its two plots share a lower pad, distinct from the track.
function garden(m){
  if(!m.near)return;
  const y=-1.84;
  for(const s of pair){
    const u=16.19*s;
    m.turf(()=>{
      for(let j=0;j<3;j++)for(let i=0;i<3;i++)
        flat(m,u+(i-1)*8.64,195.8+(j-1)*7.2,8.64,7.2,y,0x628044,11);
    });
    const hedge=(x,z,w,angle=0)=>m.frame(x,z,angle,()=>{
      m.rect(0,0,w,.89,y+.82);
      m.foliage(()=>{
        m.box(0,0,w,.78,y+.13,y+.78,0x435c2e,0,1,1,0x597338);
        const n=Math.round(w/.85);
        for(let i=0;i<n;i++){
          const a=w*((i+.5)/n-.5),c=[0x49642d,0x587136,0x475f2b][i%3];
          m.ring(a,0,.49,.48,y+.4,.42,.428,y+.87+.051*sin(i*3.8),c,6,tint(c,1.12));
        }
      });
    });
    hedge(s*10.56,187.88,9.44);
    hedge(s*6.17,191.85,8.34,PI/2);
    hedge(s*23.62,195.68,8.43);
    hedge(s*27.6,199.89,8.6,PI/2);
    for(let j=0;j<4;j++){
      const x=s*(10.53+4.81*j),z=202.86-j%2*2.19;
      const h=2.4+.41*cos(j*7+s);
      m.beam([x,y-.18,z],[x,y+h,z-.09],.079,0x6e5845,5);
      m.rect(x,z,.13,.13,y+h);
      m.foliage(()=>{
        for(let i=0;i<3;i++){
          const a=x+.31*cos(i*4),b=z+.33*sin(i*4),u=y+h+i*.27-.43;
          m.ring(a,b,.23,.18,u-.44,.51,.48,u,0x57723a,7,null);
          m.ring(a,b,.51,.48,u,.24,.23,u+.696,0x678341,7,0x819044);
        }
      });
    }
    for(const x of [12,20.7]){
      const a=s*x,b=191.13;
      m.rect(a,b,.38,.39,y+4.44);
      m.disc(a,b,.16,y-.3,y+3.4,0x563e30,7);
      m.foliage(()=>{
        // Offset the branches around the bole. The lower skirts of
        // planting near the front entrance almost touch the grass.
        for(let j=0;j<4;j++){
          const r=1.64-.245*j,k=y+.56+j*1.06,n=11;
          const point=(i,t)=>{
            const angle=2*PI*i/n+.66*j;
            const wave=sin(angle*3+j+x)+.72*cos(angle*5+j+s);
            const width=r*(1+.112*wave)*(t?.24:1);
            return [a+width*cos(angle),k+(t?2.17:.157*wave),b+width*sin(angle)];
          };
          for(let i=0;i<n;i++){
            const p=point(i,0),q=point(i+1,0);
            m.tri([a,k-.35,b],p,q,0x263d23);
            m.face(p,q,point(i+1,1),point(i,1),tint(0x334b2a,1+.162*sin(i*3.1+j)));
            if(j===3)m.tri([a,k+2.65,b],point(i,1),point(i+1,1),0x566934);
          }
        }
      });
    }
  }
}

// The floodlights follow the four mapped masts. Ranks of lamps
// grow wider towards the top of a narrow, open-backed frame.
function lights(m,x,z,base){
  const a=Math.atan2(x,mid-z),y=base+30.36;
  const grey=0x888d8c;
  m.disc(x,z,1.09,base-2,base+1.18,stone,10);
  m.rect(x,z,1.96,1.96,base+1.18);
  m.ring(x,z,.672,.672,base+1.13,.384,.384,y+.52,steel,m.near?12:6);
  m.rect(x,z,1.12,1.12,y+.4);
  m.frame(x,z,a,()=>{
    if(!m.near){
      m.face([-1.52,y,0],[1.52,y,0],[5.02,y+7.2,0],[-5.02,y+7.2,0],0x696c67);
      return;
    }
    for(const s of pair){
      m.beam([s*.25,y-.5,-.35],[s*4.94,y+7,-1.57],.146,grey);
      m.beam([s*.28,y-.3,-.38],[s*1.5,y+7,-1.57],.13,grey);
      m.beam([s*.16,y-.2,-.42],[s*.16,y+7,-1.57],.148,grey);
    }
    m.box(0,-.26,3.02,1.04,y-.34,y-.11,grey);
    for(let i=0;i<8;i++){
      const v=-.31-.166*i,h=y+i*.91;
      const n=4+i,w=.925*n;
      m.box(0,v,w+.08,.56,h,h+.164,grey);
      m.box(0,v-.22,w-.21,.242,h+.245,h+.618,0x576063);
      for(let j=0;j<n;j++){
        const u=(j+.5-n/2)*.925;
        panel(m,u,v+.044,.863,h+.128,h+.86,white,9);
        m.beam([u-.374,h+.143,v],[u-.374,h+.854,v-.125],.061,grey);
      }
    }
  });
}

function forecourt(m){
  flat(m,0,128.38,193,45.12,fieldHeight,0xb9ae9a);
  m.tread(0,128.38,193,45.12,fieldHeight);
  for(const s of pair){
    const x=s<0?-85.94:86.68,z=s<0?118.43:119.42;
    m.box(x,z,15.45,5.2,4.52,5.63,ochre);
    m.loft(x,z,15.45,5.2,5.63,4.52);
    for(const t of pair){
      const u=x+t*6.89;
      m.box(u,z,1.74,5.24,-.39,4.59,stucco);
      m.rect(u,z,1.74,5.24,4.59);
      if(!m.near)continue;
      m.box(u,z,1.92,5.27,-.3,.65,stone,3);
      m.box(x+t*4.93,z+.96,2.36,.32,.1,4.19,steel,2,1.15,3.92);
      m.rect(x+t*4.93,z+.96,2.36,.32,4.19);
    }
    m.box(x,z+2.55,15.66,.36,4.74,5.16,0x972e2c);
    m.box(x,z-2.48,15.63,.36,4.74,5.16,rim);
    if(!m.near)continue;
    flat(m,x,z,7.42,5.28,.166,stone,5);
    m.tread(x,z,7.42,5.28,.166);
    for(let j=0;j<3;j++){
      const u=s*(24+j*10.4);
      strip(m,u,148.12,8.36,5.08,.226,0x5e763a);
      m.rect(u,148.12,8.36,5.08,.254);
      shrub(m,u-.56,148.28,.14,j===1?3.86:2.54,s+j);
      shrub(m,u+2.16,147.95,.14,1.46,j);
    }
  }
  // The two masts behind the open stand sit on the hillside.
  lights(m,-71.54,117.91,0);
  lights(m,67.27,117.44,0);
  lights(m,66.85,-47.12,14.41);
  lights(m,-64.75,-49.5,15.82);
  m.frame(74.56,109.03,PI-.82,()=>{
    for(const s of pair){
      m.box(4.48*s,0,.84,.9,-.6,9,stone);
      m.rect(4.48*s,0,.84,.9,9);
    }
    m.box(0,0,14.22,1.14,7.32,14.98,ochre);
    m.loft(0,0,14.22,1.14,14.98,7.32);
    panel(m,0,.64,13.5,7.72,14.62,m.near?white:dark,m.near?8:0);
    panel(m,0,-.64,13.6,7.88,14.47,0x404948);
    if(m.near){
      m.box(0,.77,14.4,1.56,14.87,15.11,stucco);
      m.box(0,.6,14.39,1.41,7.16,7.43,stone);
      for(let j=-4;j<=4;j++)m.box(j*1.44,-.695,.128,.12,7.52,14.92,steel);
    }
  });
}

export function sosanStadium(m){
  garden(m);
  pitch(m);
  banks(m);
  grandstand(m);
  forecourt(m);
}
