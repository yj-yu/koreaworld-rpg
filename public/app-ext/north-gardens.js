// Pyongyang Station Square. One local coordinate frame, one shared atlas.
// The OSM survey supplies the trunk anchors, lamps and the grass boundary.
// Species, pruning, paint, kerbs and flower colours are estimates.
const {PI,cos,sin,hypot,round,max,min}=Math,TAU=2*PI;
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
const size=512,resolution=480;

// Yield during the first visit on slower phones. A move back out of
// range can cancel work before any mesh or contact ring reaches the scene.
async function finish(parts,signal){
  function* active(){
    while(!signal?.aborted){
      const step=parts.next();
      if(step.done)return step.value;
      yield;
    }
  }
  const job=active();
  if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
  // Source-only checks and older clients have no shared frame queue.
  let step;
  do step=job.next();while(!step.done);
  return step.value;
}

function* paint(canvas,season) {
  const g=canvas.getContext('2d'),rand=seed(4812);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const bare=season.k==='bare',early=season.k==='spring';
  g.setTransform(resolution/size,0,0,resolution/size,0,0);
  g.clearRect(0,0,size,size);
  function oval(x,y,w,h,a,ink){
    g.fillStyle=ink;
    g.beginPath();
    g.ellipse(x,y,w,h,a,0,TAU);
    g.fill();
  }
  function line(x,y,u,v,w,ink){
    g.strokeStyle=ink;g.lineWidth=w;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function patch(x,y,w,h,ink){
    g.fillStyle=ink;
    g.fillRect(x,y,w,h);
  }
  // Split each twig twice. Put the leaves on terminal sprays, leaving
  // space between them for the sky. A winter crown keeps the same twigs.
  for(let j=0;j<2;j++){
    const base=j*224+112,tips=[];
    // Bend the tips back toward the crown before drawing. A hard cut
    // at a texture boundary would otherwise leave a perfectly flat edge.
    function project(x,y){
      const h=max(0,217-y)+.074*Math.abs(x-base);
      return [base+88*Math.tanh((x-base)/98),211-185*sin(min(258,h)*PI/516)];
    }
    function twig(x,y,dx,dy,order){
      const a=x+dx,b=y+dy;
      line(...project(x,y),...project(a,b),[1.21,1.84,3.1,4.9][order],pick(['#685745','#725e4a','#5b4d43']));
      if(!order){
        tips.push(project(a,b));
        return;
      }
      for(let i=-1;i<2;i++){
        const t=i*(.48+rand()*.68)+rand()*.48-.24;
        const l=.39+rand()*.31;
        twig(a,b,(dx*cos(t)-dy*sin(t))*l,(dy*cos(t)+dx*sin(t))*l,order-1);
      }
    }
    g.save();g.beginPath();g.rect(j*224+3,3,218,218);g.clip();
    for(let k=-2;k<=2;k++){
      const a=k*.497+(rand()-.5)*.5;
      twig(base,217,sin(a)*(46+rand()*17),-cos(a)*(72+rand()*17),3);
    }
    tips.sort((a,b)=>b[1]-a[1]);
    const leaves=seed(22249+j);
    let clusters=0;
    if(!bare)for(const [x,y] of tips){
      if(++clusters%24===0)yield;
      if(y>194)continue;
      const n=early?8:13,shade=leaves()*.33;
      for(let l=0;l<n;l++){
        const a=l*2.4,r=Math.sqrt(leaves())*(early?10:15);
        const light=.42+shade+leaves()*.32+(150-y)*.00145;
        const c=round(min(255,light*236));
        const w=(early?1.83:2.41)+leaves()*2.4;
        oval(x+cos(a)*r,y+sin(a)*r*.84,w,w*.64,a+.36,'rgb('+c+','+c+','+c+')');
      }
    }
    g.restore();
    yield;
  }

  // Grain for whitewash, dark bark, dressed kerb stones and clipped shrubs.
  patch(448,0,64,256,'#d3c9b8');
  for(let i=0;i<720;i++){
    const x=449+rand()*60,y=rand()*222;
    line(x,y,x+rand()*4-2,y+rand()*31,.42+rand()*1.7,pick(['#fff9ee','#9a9083','#bbb09d','#e4dccf']));
  }
  function* grit(x,y,w,h,count,palette,scale){
    patch(x,y,w,h,palette[0]);
    for(let i=0;i<count;i++){
      if(i%700===0)yield;
      const r=rand()*scale+.25;
      patch(x+1+rand()*(w-scale-2),y+1+rand()*(h-scale-2),r,r*.78,pick(palette));
    }
  }
  yield* grit(448,256,64,128,970,['#e7dfd2','#fdf7eb','#aba294','#cec5b7'],1.54);
  yield* grit(0,224,192,192,5200,['#d3d4ca','#e4e3d8','#abaea0','#f8f3ec','#969583'],3.8);
  yield* grit(192,224,128,256,4700,['#a9b09a','#6e775f','#f2edd9','#c1c8af','#808974'],4.8);
  yield* grit(320,224,128,128,2400,['#bdc3ae','#a3aa98','#e0dfc8','#929882','#edece1'],3.9);

  // Individual sprays of flowers and foliage. The outer leaves fall
  // below the centre of each cluster. Keep a transparent gutter on all sides.
  for(let i=0;i<63;i++){
    const a=i*2.4,d=Math.sqrt(rand()),x=384+cos(a)*49*d,y=408+sin(a)*36*d+17*d;
    line(384+rand()*36-18,472,x,y,1.45,'#3e5023');
    for(let j=0;j<5;j++)oval(x+rand()*13-6,y+j*4,6.5,3,j*.9,pick(['#527323','#374e1a','#789449']));
    if(!bare){
      const ink=pick(early?['#fcde72','#f6efe0','#f2abbd']:['#ef5547','#f69966','#c33142','#fac741','#f8edef']);
      const r=1.8+rand()*2.21;
      for(let j=0;j<5;j++){
        const a=j*TAU/5;
        oval(x+cos(a)*r,y+sin(a)*r,r*.92,r*.81,a,ink);
      }
      oval(x,y,r*.64,r*.64,0,'#fbd06c');
    }
  }
  // New growth along the silhouette of the evergreen pads.
  for(let j=0;j<210;j++){
    const a=TAU*j/210,r=rand()*35,x=114+r*cos(a),y=464+r*sin(a)*.87;
    line(114,496,x,y,.96,'#9ba18b');
    oval(x,y,3.6,1.65,a,'#bcc5aa');
  }
  // A single repeat on the pressed metal board, with two fixing bolts.
  patch(1,419,65,92,'#e1a233');
  patch(2,420,63,86,'#ffca28');
  g.fillStyle='#191c20';
  g.beginPath();
  g.moveTo(3,422);
  for(const [x,y] of [[35,422],[62,463],[35,504],[3,504],[29,463]])g.lineTo(x,y);
  g.closePath();
  g.fill();
  for(const y of [427,499]){
    oval(51,y,2.36,2.46,0,'#8d5c22');
    oval(51,y-.67,1.62,1.74,0,'#e0e6df');
  }
  patch(449,386,63,121,'#fff');
}

// The kerb rises 13 cm above the road. Reuse the exact same diagonals
// and vertex heights for feet. A query touches only its own angular slice.
function islandFloor(cx,cz,positions,rings){
  const n=rings[0].length-1;
  const at=i=>positions.slice(i*3,i*3+3);
  function triangle([x,y,z],[a,b,c],[d,e,f]){
    const ux=a-x,uz=c-z,vx=d-x,vz=f-z,det=ux*vz-uz*vx;
    return (l,m)=>{
      const u=((l-x)*vz-(m-z)*vx)/det,v=((m-z)*ux-(l-x)*uz)/det;
      if(u>=-.00001 && v>=-.00001 && u+v<=1.00001)return y+u*(b-y)+v*(e-y);
    };
  }
  const steps=[];
  for(let i=0;i<n;i++){
    const faces=[];
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      faces.push(triangle(at(a[i]),at(b[i]),at(a[i+1])),
        triangle(at(b[i]),at(b[i+1]),at(a[i+1])));
    }
    steps.push(faces);
  }
  return {x0:cx-14,x1:cx+14,z0:cz-14,z1:cz+14,floor(x,z){
    const a=x-cx,b=z-cz;
    if(a*a+b*b>14*14)return;
    const i=(Math.floor(Math.atan2(b,a)*n/TAU)+n)%n;
    for(const face of steps[i]){
      const h=face(a,b);
      if(h!==undefined)return h;
    }
  }};
}

// Build one indexed surface. Points remain in park metres until the model
// transform is applied, keeping the narrow edging stable 190 km from Seoul.
const white=[478,434],up=[0,1,0],stone=[452,261,55,118],grain=[452,5,55,246];
const grass=[325,229,118,117];
const lerp=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);
function unit(x,y,z){
  const d=hypot(x,y,z)||1;
  return [x/d,y/d,z/d];
}
function* build(T,data) {
  const position=[],normals=[],uv=[],rgb=[],index=[],leaves=[],turf=[],hits=[];
  const shades=[],shadeColour=[],shadeIndex=[];
  const colour=new T.Color(),cx=data.centre[0]/100,cz=data.centre[1]/100;
  const pack=t=>round(t*65535/size);
  function vertex(p,n,u,v,ink,shade=1){
    const k=position.length/3;
    position.push(...p);
    normals.push(round(n[0]*127),round(n[1]*127),round(n[2]*127));
    uv.push(pack(u),65535-pack(v));
    colour.setHex(ink);
    for(const c of [colour.r,colour.g,colour.b])rgb.push(min(255,round(c*shade*255)));
    return k;
  }
  function quad(a,b,c,d){index.push(a,b,d,b,c,d);}
  function connect(a,b){
    for(let i=1;i<a.length;i++)quad(a[i-1],b[i-1],b[i],a[i]);
  }
  function hit(x,y,z,r,h,n=8){
    const pts=[];
    x+=cx;z+=cz;
    for(let i=0;i<n;i++){
      const a=i*TAU/n;
      pts.push(x+cos(a)*r,z-sin(a)*r);
    }
    hits.push({pts,x0:x-r,x1:x+r,z0:z-r,z1:z+r,low:y-.27,top:y+h});
  }

  // Tapered round boughs, rooted in the trunk at their actual angle.
  function rod(a,b,r,s,ink,sides=5,tex=grain){
    const [x,y,z]=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const [l,,m]=hypot(z,x)>.001 ? unit(z,0,-x) : [1,0,0];
    let prev;
    for(let j=0;j<=sides;j++){
      const t=j*TAU/sides,u=cos(t),v=sin(t);
      const n=[l*u-m*y*v,(m*x-l*z)*v,m*u+l*y*v];
      const ring=(p,d,h)=>vertex(p.map((k,i)=>k+n[i]*d),n,tex[0]+j*(tex[2]||0)/sides,tex[1]+h*(tex[3]||0),ink);
      const low=ring(a,r,1),high=ring(b,s,0);
      if(prev)quad(prev[0],prev[1],high,low);
      prev=[low,high];
    }
  }

  function fan(p,tip,width,ink,j,shade){
    const x=tip[0]-p[0],y=tip[1]-p[1],z=tip[2]-p[2];
    // Rotate each spray around its own stem. Several oblique fans give
    // the crown volume when seen from the walkway and from above.
    const a=j*2.4,dx=cos(a)*width,dz=sin(a)*width;
    const dy=max(-.55*width,min(.55*width,-(dx*x+dz*z)/max(.5,y)));
    const n=unit(dz*y-z*dy,z*dx-x*dz,dy*x-y*dx);
    const u=3+224*(j&1);
    // Give the two faces their own upward normals. Culling the back
    // of each half avoids dark outlines in backlight.
    for(const side of [-1,1]){
      const normal=unit(side*n[0],1+side*n[1]*.39,side*n[2]);
      const corner=(v,s,t,k)=>{
        const xyz=[v[0]+s*dx,v[1]+s*dy,v[2]+s*dz];
        const id=vertex(xyz,normal,u+(s+1)*109,t,ink,k*shade);
        leaves.push(id);
        return id;
      };
      quad(corner(p,-side,219,.61),corner(tip,-side,4,1.04),corner(tip,side,4,1),corner(p,side,219,.67));
    }
  }

  // A skirt of dark soil and a narrow stone rim. Stay flush so a foot
  // approaching a seat can cross it without meeting a second step.
  function well(x,y,z,r){
    const rim=(radius,h,ink,t,shade)=>{
      const a=[];
      for(let j=0;j<=8;j++){
        const c=cos(j*PI/4),s=sin(j*PI/4);
        a.push(vertex([x+c*radius,y+h,z+s*radius],up,96+c*t,320+s*t,ink,shade));
      }
      return a;
    };
    const a=rim(r,-.134,0x918573,90,.62),b=rim(r,.043,0xdcd7ce,84,1),c=rim(r-.077,.043,0xe2dfd6,66,1);
    const d=rim(r-.078,.029,0x69513a,89,1);
    connect(a,b);connect(b,c);connect(c,d);
    const k=vertex([x,y+.022,z],up,96,320,0x281f16);
    for(let j=0;j<8;j++)index.push(k,d[j+1],d[j]);
  }

  function pool(x,y,z,ground){
    const base=shades.length/3;
    shades.push(x,y+.033,z);
    shadeColour.push(23,17,10,155);
    for(let i=0;i<8;i++){
      const a=i*PI/4,c=cos(a),s=sin(a),d=ground[i]/100;
      shades.push(x+c*.61,y+d*.231+.023,z+s*.61,x+c*2.64,y+d+.028,z+s*2.64);
      shadeColour.push(18,14,8,92,18,14,8,0);
      const l=base+1+i*2,r=base+1+(i+1)%8*2;
      shadeIndex.push(base,r,l,l,r,r+1,l,r+1,l+1);
    }
  }
  function tree([u,v,h,...ground],park){
    const rand=seed(u*13+v*7),x=u/100,z=v/100,y=h/100;
    const tall=park!==0 && rand()<.32;
    const r=.138+rand()*.076,height=(tall?7.5:5.7)+rand()*2.35;
    const p=[x,y,z],k=[x+rand()*.124-.062,y+2.31+rand()*.53,z+rand()*.124-.062];
    const root=lerp(p,k,.086),wash=lerp(p,k,.443);
    const bark=rand()>.45?0x796754:0x6d6457;
    const tint=[0x64843d,0x58763d,0x748f4b,0x476b3d][Math.floor(rand()*4)];
    const foot=park===0;
    hit(x,y,z,r*1.08,k[1]-y+.32);
    if(foot)well(x,y,z,.534);
    pool(x,y,z,ground);
    rod([x,y-.16,z],root,r*1.83,r*1.09,0xbfb8a7,7);
    rod(root,wash,r*1.09,r,0xfffcf6,7);
    rod(wash,k,r,r*.83,bark,7);
    const a=rand()*TAU,arms=foot?6:5;
    for(let i=0;i<arms;i++){
      const angle=a+i*2.4,d=(tall ? .86:1.69)*(1+rand()*.47)*(i===arms-1 ? .28:1);
      const c=cos(angle),s=sin(angle);
      const end=[x+d*c,y+height-(arms-i-1)*(tall ? .71:.414),z+d*s];
      const fork=lerp(k,end,.39),bend=(rand()-.5)*.42;
      fork[0]+=bend*s;fork[2]-=bend*c;
      const off=lerp(fork,end,.38);
      rod(k,fork,r*.52,.057,bark,foot?4:3);
      rod(fork,off,.065,.02,bark,3);
      for(const side of [-1,1]){
        const spread=side*(tall ? .6:.92)*(.7+rand()*.6);
        const tip=[end[0]-s*spread,end[1]+rand()*.49,end[2]+c*spread];
        const start=lerp(fork,off,.38);
        if(foot)rod(start,lerp(start,tip,.48),.034,.01,bark,3);
        fan(start,tip,(tall ? .87:1.19)+rand()*.43,tint,i*2+side+(side>0?1:0),.83+rand()*.28);
      }
      fan(fork,end,tall?1:1.41,tint,13+i,.97);
    }
  }

  // A night-only tail on the shade mesh carries the four lenses and
  // reflective paint. Both layers use the same unlit material.
  const lights=[],lampUV=[],emission=[],faces=[];
  function lightPoint(p,u,v,r,g,b,a=255){
    lights.push(...p);
    lampUV.push(u,v);
    emission.push(r,g,b,a);
  }
  function reflector(start){
    const seen=new Map();
    for(let i=start;i<index.length;i++){
      const id=index[i];
      if(!seen.has(id)){
        seen.set(id,lights.length/3);
        const t=id*3;
        lightPoint(position.slice(t,t+3),uv[id*2],uv[id*2+1],
          round(rgb[t]*.76),round(rgb[t+1]*.72),round(rgb[t+2]*.63),85);
      }
      faces.push(seen.get(id));
    }
  }

  function* island(){
    const rand=seed(23071),slices=data.slices,n=slices.length,height=data.centre[2]/100;
    // Sample the baked ground cross-section between adjacent quarter
    // radii. The outer kerb drops below it, never over the asphalt.
    function point(i,t,h){
      const [radius,...ys]=slices[i%n],a=TAU*i/n,d=radius*t/100;
      const j=min(3,Math.floor(t*4)),f=t*4-j;
      const y=(j?ys[j-1]/100:height)*(1-f)+ys[j]/100*f;
      return [cos(a)*d,y+h,sin(a)*d];
    }
    const edge=(r,h,ink,shade,tex=grass,s=0,dy=1)=>{
      const ring=[];
      for(let i=0;i<=n;i++){
        const a=TAU*i/n,c=cos(a),t=sin(a);
        const p=point(i,r,h);
        const v=h<0 || r<.982 ? 1 : r===1 ? 0 : .82;
        const k=vertex(p,unit(c*s,dy,t*s),tex[0]+(i%2)*tex[2],tex[1]+v*tex[3],ink,shade);
        ring.push(k);
      }
      return ring;
    };
    const a=edge(1,-.14,0x978d81,.8,stone,1,0);
    const b=edge(1,.112,0xe0d9ca,1,stone,1,.33);
    const c=edge(.983,.134,0xf5f1eb,1,stone),d=edge(.981,.089,0xd2cabb,.76,stone,-1,.18);
    connect(a,b);connect(b,c);connect(c,d);
    const rings=[b,c,d];
    let outer;
    let stripe=0;
    for(const t of [.974,.897,.825,.75,.64,.555,.456,.36,.25,.12]){
      stripe++;
      const ring=[],mulch=t<.82 && t>.55;
      for(let i=0;i<=n;i++){
        const p=point(i,t,.097);
        const u=325+((i%2)*118),v=230+((stripe%2)*110);
        const shade=t<.38 ? .43 : t<.46 ? .67 : t<.64 ? .82 : 1;
        const k=vertex(p,up,u,v,mulch?0x706139:t<.56?0x708e42:0x92ae51,shade);
        if(!mulch)turf.push(k);
        ring.push(k);
      }
      if(t>=.555)rings.push(ring);
      if(outer)connect(outer,ring);
      else connect(d,ring);
      outer=ring;
    }
    const mid=vertex([0,height+.103,0],up,357,293,0x384a21);
    for(let j=0;j<n;j++)index.push(mid,outer[j+1],outer[j]);

    // Rounded clipped hedge. A dark, tightly pruned band is visible in
    // both station photographs, with bedding flowers outside the band.
    let previous;
    for(const [t,h,s,dy,v,shade] of [
      [.636,.077,1,0,1,.46],[.635,.496,.99,.14,.36,.76],[.619,.624,.45,.95,.1,.95],
      [.582,.642,-.08,1,.05,1.11],[.568,.52,-.93,.42,.47,.9],[.567,.084,-1,0,1,.45]
    ]){
      const ring=[];
      for(let i=0;i<=n;i++){
        const a=i*TAU/n,p=point(i,t,h+.018*sin(a*19));
        ring.push(vertex(p,unit(s*cos(a),dy,s*sin(a)),199+(i%2)*113,228+v*245,0x48702e,shade));
      }
      if(previous)connect(previous,ring);
      previous=ring;
    }
    function spray(p,r,h,a,tilt,ink,box,shade=1){
      const c=cos(a),s=sin(a),normal=unit(s,tilt,-c);
      const [u,v,w,b]=box;
      function corner(side,f){
        const q=tilt*(.5-f)*h,l=side*r;
        return vertex([p[0]+s*q+c*l,p[1]+h*f,p[2]-c*q+s*l],normal,
          u+w*(side+1)/2,v+(1-f)*b,ink,shade*(f?1:.54));
      }
      quad(corner(-1,0),corner(-1,1),corner(1,1),corner(1,0));
    }
    // A mounded green bed between the stems instead of bare soil seen
    // through the gaps between rows. Aim the flower clusters both out
    // and up. Extra angle variation avoids rows of identical silhouettes.
    let bed;
    for(const [t,h,k] of [[.65,.109,.47],[.68,.27,.76],[.737,.298,.94],[.789,.271,.86],[.82,.108,.62]]){
      const ring=[];
      for(let j=0;j<=n;j++){
        const p=point(j,t,h+.036*sin(j*TAU/n*17+t*186));
        ring.push(vertex(p,up,202+(j%2)*103,231+(t-.65)*1300,0x516d26,k));
      }
      if(bed)connect(ring,bed);
      bed=ring;
    }
    const petals=[323,356,122,119],ink=[0xffdfcf,0xffe3b3,0xe9a19e,0xfffcf4];
    for(let j=0;j<n;j++){
      if(j%4===0)yield;
      for(let k=0;k<3;k++){
        for(let i=0;i<6;i++){
          const t=.672+.058*k+rand()*.018;
          const f=(i+rand()*.6)/6,p=lerp(point(j,t,.156),point(j+1,t,.156),f);
          const a=TAU*j/n+PI/2+(rand()-.5)*1.42;
          spray(p,.286+rand()*.119,.29+rand()*.18,a,.54+rand()*1.84,ink[(k+Math.floor(j/6))%4],petals);
        }
      }
    }

    // Distinct rounded pads are pruned around a few low, bending stems.
    function crown(x,y,z,r,h,colour){
      const n=12,top=vertex([x,y+h,z],up,246,235,colour,1.15);
      let row;
      for(const [width,lift,shade] of [[.3,-.69,.39],[.97,-.26,.54],[1,.18,.85],[.79,.68,1],[.42,.92,1.1]]){
        const ring=[];
        for(let j=0;j<=n;j++){
          const a=j*TAU/n,c=cos(a),s=sin(a);
          const d=r*width*(1+.043*sin(5*a+y)+.027*cos(a*7-x+lift*2));
          const p=[x+c*d,y+h*(lift+.047*cos(3*a+x+lift)),z+s*d*.94];
          if(j<n && (lift===.18 || lift===.68)){
            spray([x+c*d*.985,p[1]-.17,z+s*d*.923],.313,.42+.12*rand(),a+PI/2,.47,colour,[73,418,81,85],shade*1.13);
          }
          ring.push(vertex(p,unit(c*width,lift*1.36,s*width),198+115*(j%2),230+(1-lift)*130,colour,shade));
        }
        if(row)connect(row,ring);
        row=ring;
      }
      for(let j=0;j<n;j++)index.push(row[j],top,row[j+1]);
    }
    // The clipped belt is dense and above knee height. Walk up onto
    // the grass verge without walking through the shrubs at the centre.
    const pts=[];
    for(let j=0;j<n;j++){
      const [x,,z]=point(j,.635,0);
      pts.push(cx+x,cz+z);
    }
    hits.push({pts,x0:cx-9,x1:cx+9,z0:cz-9,z1:cz+9,low:height-.78,top:height+2.25});
    for(let i=0;i<6;i++){
      yield;
      const a=i*TAU/6+.32,d=i===0?0:2.22+rand()*.38;
      const x=cos(a)*d,z=sin(a)*d,h=height+(i?.82+rand()*.28:1.51);
      const off=[x*.52,h-.47,z*.52];
      rod([x*.48,height-.22,z*.48],off,.188,.121,0x61523e,6);
      rod(off,[x,h+.16,z],.142,.067,0x6e5e4c,5);
      for(let j=0;j<3;j++){
        const b=j*2.18+i;
        const w=i===0?1.18:1;
        crown(x+.68*cos(b),h+.28*j,z+.72*sin(b),w*(1.23+rand()*.34),w*(.53+rand()*.22),
          [0x496c3c,0x55824b,0x678f50][j]);
      }
    }
    // The right arrows face inbound traffic. Follow the curved verge
    // with two shallow folded panels. Use the measured change of grade
    // on the planted side, inside the public walk around the island.
    function verge(t){
      const j=Math.floor(t);
      return lerp(point(j,.903,.099),point(j+1,.903,.099),t-j);
    }
    // The stone foot sits on grass. Include its top face and a faint
    // contact patch under the fasteners without a separate material.
    function foot(p,r){
      const [x,y,z]=p,q=[x,y+.092,z];
      rod([x,y-.071,z],q,r,r*.86,0x938a7b,7,stone);
      const mid=vertex(q,up,...white,0x9e9a95);
      const shadow=shades.length/3;
      shades.push(x,y+.023,z);
      shadeColour.push(19,13,8,169);
      for(let j=0;j<7;j++){
        const c=cos(j*TAU/7),s=sin(j*TAU/7),i=(j+1)%7;
        vertex([x+c*r*.86,q[1],z+s*r*.86],up,...white,0xbeb8aa);
        index.push(mid,mid+1+i,mid+1+j);
        shades.push(x+c*r*2.17,y+.019,z+s*r*2.17);
        shadeColour.push(24,15,11,0);
        shadeIndex.push(shadow,shadow+1+i,shadow+1+j);
      }
    }
    function directions(a,b){
      const [x,y,z]=a,[u,v,w]=b;
      const norm=unit(z-w,0,u-x),back=norm.map(r=>-r);
      const at=(t,h,d)=>[x+(u-x)*t+norm[0]*d,y+(v-y)*t+h,z+(w-z)*t+norm[2]*d];
      const corner=(t,h,d,n,k)=>vertex(at(t,h,d),n,...white,k);
      const reflect=index.length;
      for(let j=0;j<4;j++){
        const turn=(l,h)=>vertex(at((j+l)/4,.173+h*.733,.022),norm,3+l*60,504-82*h,0xfffcf1);
        quad(turn(0,0),turn(1,0),turn(1,1),turn(0,1));
      }
      reflector(reflect);
      const edge=[[0,.173],[1,.173],[1,.906],[0,.906]];
      const rear=edge.map(([t,h])=>corner(t,h,-.034,back,0x888e89));
      quad(...rear.reverse());
      for(let i=0;i<4;i++){
        const [t,h]=edge[i],[f,k]=edge[(i+1)%4];
        const n=i%2?[norm[2]*(2*t-1),0,-norm[0]*(2*t-1)]:[0,i-1,0];
        const rim=(a,b,d)=>corner(a,b,d,n,0xb2b3a7);
        quad(rim(t,h,-.034),rim(f,k,-.034),rim(f,k,.022),rim(t,h,.022));
      }
      for(const h of [.29,.785])rod(at(.01,h,-.04),at(.99,h,-.04),.03,.03,0xb7bcb5,4,white);
      for(const t of [.12,.88]){
        rod(at(t,-.03,-.083),at(t,.86,-.083),.044,.041,0xc2c7bd,5,white);
        foot(at(t,0,-.083),.108);
      }
      const pts=[];
      for(const [t,d] of [[0,.03],[1,.03],[1,-.134],[0,-.134]]){
        const [p,,q]=at(t,0,d);
        pts.push(p+cx,q+cz);
      }
      hits.push({pts,x0:cx+min(x,u)-.16,x1:cx+max(x,u)+.16,
        z0:cz+min(z,w)-.16,z1:cz+max(z,w)+.16,low:min(y,v)-.12,top:max(y,v)+.91});
    }
    const join=verge(46);
    directions(verge(47.45),join);
    directions(join,verge(44.55));
    // Rolled border, enamel inset and galvanized reverse of a yield sign.
    {
      const [x,y,z]=verge(43.89),face=unit(.82,0,-.57);
      const offset=(a,b,d)=>[x+a*face[2]+face[0]*d,y+b,z-a*face[0]+face[2]*d];
      rod(offset(0,-.04,-.09),offset(0,1.25,-.09),.053,.041,0xe5e6d9,7,white);
      foot(offset(0,0,-.09),.14);
      hit(x,y,z,.133,1.35);
      const line=[[0,-.624],[.54,.312],[-.54,.312]];
      function trim(k,d,n,ink){
        return line.map(([a,b])=>vertex(offset(a*k,1.035+b*k,d),n,...white,ink));
      }
      const edge=trim(1,0,face,0xb1ae9c),red=trim(.962,0,face,0xdf2f2b);
      const inner=trim(.638,0,face,0xe43128),back=trim(1,-.046,face.map(r=>-r),0x737974);
      for(let i=0;i<3;i++){
        const j=(i+1)%3;
        quad(back[i],back[j],edge[j],edge[i]);
      }
      const reflect=index.length;
      for(let i=0;i<3;i++){
        const j=(i+1)%3;
        quad(edge[i],edge[j],red[j],red[i]);
        quad(red[i],red[j],inner[j],inner[i]);
      }
      index.push(...trim(.638,0,face,0xfffef4));
      reflector(reflect);
      index.push(...back.reverse());
      for(const h of [.76,1.2])rod(offset(-.095,h,-.05),offset(.095,h,-.05),.033,.033,0xbfc1ba,4,white);
    }
    return islandFloor(cx,cz,position,rings);
  }

  function lamp([u,v,h]){
    const x=u/100,z=v/100,y=h/100;
    const base=[x,y-.18,z],band=[x,y+1.18,z],elbow=[x,y+8.55,z];
    rod(base,[x,y+.24,z],.294,.245,0x656766,8,stone);
    rod([x,y+.207,z],band,.179,.143,0x347fb0,8,white);
    rod(band,elbow,.146,.074,0xf4f3e9,8,white);
    hit(x,y,z,.18,8.6);
    const angle=Math.atan2(z,x);
    for(const side of [-1,1]){
      const c=cos(angle+side*.58),s=sin(angle+side*.58);
      const neck=[x+c*1.47,y+9.59,z+s*1.47];
      const tip=[x+c*2.68,y+10,z+s*2.68];
      const end=[x+c*3.06,y+10.12,z+s*3.06];
      rod(elbow,neck,.071,.036,0xe0e3de,6,white);
      rod(neck,tip,.071,.21,0x878b83,7,white);
      rod(tip,end,.21,.035,0xb3bab6,7,white);
      const j=lights.length/3;
      for(const [d,w] of [[2.15,-.115],[2.15,.115],[2.85,.109],[2.85,-.109]])
        lightPoint([x+c*d-s*w,y+9.779+(d-2.68)*.34,z+s*d+c*w],pack(white[0]),65535-pack(white[1]),255,198,131);
      faces.push(j,j+2,j+1,j,j+3,j+2);
    }
  }
  for(const [i,rows] of data.rows.entries())for(const row of rows){
    tree(row,i);
    yield;
  }
  const surface=yield* island();
  data.posts.forEach(lamp);

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(normals),3,true));
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(rgb),3,true));
  geo.setAttribute('uv',new T.BufferAttribute(new Uint16Array(uv),2,true));
  geo.setIndex(index);
  yield;
  // Keep daylight indices first. Switching the clock only changes the
  // draw range. Do not darken the road sign in winter with the leaf shade.
  const dayCount=shadeIndex.length,base=shades.length/3;
  const shadow=new T.BufferGeometry(),coord=new Uint16Array(2*base+lampUV.length);
  for(let i=0;i<base;i++){
    coord[i*2]=pack(white[0]);
    coord[i*2+1]=65535-pack(white[1]);
  }
  coord.set(lampUV,2*base);
  shadow.setAttribute('uv',new T.BufferAttribute(coord,2,true));
  shadow.setAttribute('position',new T.Float32BufferAttribute(shades.concat(lights),3));
  const rgba=new T.BufferAttribute(new Uint8Array(shadeColour.concat(emission)),4,true);
  shadow.setAttribute('color',rgba);
  shadow.setIndex(shadeIndex.concat(faces.map(i=>i+base)));
  shadow.setDrawRange(0,dayCount);
  const colours=geo.getAttribute('color');
  function tints(ids){
    const original=new Uint8Array(ids.length*3);
    for(let i=0;i<ids.length;i++)for(let j=0;j<3;j++)original[i*3+j]=rgb[3*ids[i]+j];
    return (mul)=>{
      for(let j=0;j<ids.length;j++)for(let k=0;k<3;k++){
        colours.array[3*ids[j]+k]=min(255,round(original[3*j+k]*mul[k]));
      }
    };
  }
  const canopy=tints(leaves),lawn=tints(turf);
  return {geo,dayCount,hits,shadow,surface,tint(s,colour){
    const opacity=s.k==='bare' ? .32 : s.k==='spring' ? .71 : .94;
    for(let i=3;i<shadeColour.length;i+=4)rgba.array[i]=round(opacity*shadeColour[i]);
    rgba.needsUpdate=true;
    canopy(s.k==='bare'?[2.5,1.68,5]:colour);
    lawn(s.k==='bare'?[1.71,.81,.64]:[1,1,1]);
    colours.needsUpdate=true;
  }};
}

export async function createScenery({T,scene,collider,data,signal}){
  const built=await finish(build(T,data),signal);
  if(!built || signal?.aborted)return;
  const {geo,dayCount,hits,shadow,surface,tint}=built;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=resolution;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.43});
  const mesh=new T.Mesh(geo,material);
  mesh.name='KP station gardens';
  mesh.position.set(data.centre[0]/100,0,data.centre[1]/100);
  mesh.receiveShadow=true;
  mesh.visible=false;
  const wash=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const shade=new T.Mesh(shadow,wash);
  shade.name='KP station shade and lamps';
  mesh.add(shade);
  let day=-1,painted='',disposed=false;
  const controller=new AbortController();
  function watch(treeSeason,seasonTint,light){
    shadow.setDrawRange(0,light<5.5 || light>=18.5 ? shadow.index.count : dayCount);
    const now=Date.now(),d=Math.floor((now+32400000)/86400000);
    if(day===d || !treeSeason)return;
    day=d;
    const s=treeSeason(now,39.005,data.centre[2]/100);
    tint(s,seasonTint(s));
    if(painted===s.k)return;
    return finish(paint(canvas,s),controller.signal).then(()=>{
      if(disposed)return;
      painted=s.k;
      map.needsUpdate=true;
      mesh.visible=true;
    }).catch(error=>{
      if(!disposed)console.warn('KP station foliage',error);
    });
  }
  scene.add(mesh);
  collider?.addExtra(hits);
  return {watch,surface,dispose(){
    if(disposed)return;
    disposed=true;
    controller.abort();
    mesh.removeFromParent();
    collider?.removeExtra(hits);
    geo.dispose();shadow.dispose();wash.dispose();map.dispose();material.dispose();
  }};
}
