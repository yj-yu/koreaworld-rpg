// Nampho. OSM plans, public photographs and Sentinel imagery set the layout.
// The Academy of Korean Studies entries E0001204, E0001199 and E0001206
// supply the three diameters and rises. Remaining heights, colours and
// details out of view are estimates. Everything here is baked in metres.
import { TEX, PI, TAU, cos, sin, tint, mix, hypot } from './model-kit.mjs';

const sides=[-1,1], chalk=0xdddcd2, iron=0x3d4d54, concrete=0xaba99e;
const noise=i=>{ const v=sin(i*77.1+17.3)*178.937; return v-Math.floor(v); };

// Pavements repeat in world-sized bays. The collision and floor share the
// outline including the rotated pieces where the routes change direction.
function platform(m,x,z,w,d,b,y,c,top=c,size=0) {
  m.box(x,z,w,d,b,y,c,0,3.5,3.4,top);
  m.tread(x,z,w,d,y);
  if(m.near && size) {
    const l=x-w/2, r=x+w/2, a=z-d/2, e=z+d/2, t=y+.02;
    m.wall([l,t,e],[r,t,e],[l,t,a],[r,t,a],top,TEX.paving,w/size,d/size);
  }
}

function along(m,[a,b],[x,z],fn) {
  const l=hypot(x-a,z-b);
  m.frame((x+a)/2,(z+b)/2,Math.atan2(z-b,x-a),()=>fn(l));
}

// In the Academy's front views woody runners spread across both sets of
// pale walls. The offset follows the wall normal, including the deep returns.
// Keep the stems visible when the leaves fall.
function kangsoVines(m,side,p,q,r,t,index,small) {
  const dx=q[0]-p[0],dz=q[2]-p[2],len=hypot(dx,dz);
  const offset=(o,x,h,d)=>[o[0]+(dx*x-side*dz*d)/len,o[1]+h,o[2]+(dz*x+side*dx*d)/len];
  const place=(x,y,d)=>offset(mix(mix(p,q,x),mix(t,r,x),y),0,0,d);
  const seed=index*127+side*62+(small?13:0);
  const tone=small?0x76603d:0x746242;
  const limit=a=>Math.max(.015,Math.min(.985,a));
  const root=.291+.423*noise(seed+4);
  const main=u=>limit(root+.194*sin(seed+u*5.74)+.179*(noise(seed+Math.round(u*9))-.5));
  // Flatten fine lateral shoots against the stone.
  const shoot=(a,b)=>{
    const x=((b[0]-a[0])*dx+(b[2]-a[2])*dz)/len,y=b[1]-a[1],k=.016/hypot(x,y);
    m.face(offset(a,-k*y,k*x,0),offset(a,k*y,-k*x,0),offset(b,k*y,-k*x,.011),offset(b,-k*y,k*x,.011),tone);
  };
  for(let i=0;i<(small?3:5);i++){
    const level=(1+(i*5)%7)/9;
    const tip=(i%2?1:-1)*(.428+.178*noise(seed+i));
    const n=i?5:9;
    let u;
    for(let k=0;k<=n;k++){
      const f=k/n,s=noise(seed+k*13+i),d=.058+i*.014;
      const a=i?limit(main(level)+f*tip):main(f);
      const b=i?limit(.05+level*.895+f*(.163*sin(seed+i)+.159*(s-.5))):.05+f*.895;
      const v=place(a,b,d);
      if(u && hypot(...u.map((c,j)=>c-v[j]))>.057){
        if(i)shoot(u,v);
        else m.beam(u,v,.038,tint(tone,.859+.226*s),3);
        const w=(k%2?1:-1)*(.09+.181*s);
        const end=offset(v,w,.127-.31*s,.019);
        if(k%2===0)shoot(offset(v,0,0,.017),end);
        if(k%2===0 || !small)m.foliage(()=>{
          const c=tint(small?0x807344:0x405636,.723+.52*s);
          const places=k%2===0?[v,mix(v,end,.61),end]:[v,mix(u,v,.37)];
          for(const [j,o] of places.entries()){
            const r=(small?.053:.073)+(small?.054:.081)*noise(seed+13*k+31*i+j);
            const l=(j%2?1:-1)*r*.812;
            m.tri(offset(o,-r*.64,0,.067),offset(o,r*.74,-.019,.081),offset(o,l,-r*1.33,.121),c);
            m.tri(offset(o,-r*.63,.013,.052),offset(o,-l,r*.79,.117),offset(o,r*.66,.014,.073),tint(c,1.36));
          }
        });
      }
      u=v;
    }
  }
}

// Hand-set flagstones on the small tomb's narrow path and wider apron.
function kangsoFlags(m,width,a,b,y,count,rows) {
  const d=(b-a)/rows;
  const corner=(i,j)=>{
    const k=i+67*j;
    const u=i===0||i===count?i:i+.676*(noise(k)-.5);
    const v=j===0||j===rows?j:j+.474*(noise(k+47)-.5);
    return [width*(u/count-.5),y,a+v*d];
  };
  for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
    const k=i+67*j,r=.086+noise(k+1)*.176;
    const l=corner(i,j),a=corner(i+1,j),b=corner(i+1,j+1),u=corner(i,j+1);
    const at=(s,t)=>mix(mix(l,a,.023+s*.954),mix(u,b,.023+s*.954),.027+t*.946);
    const c=tint(0xc4b9a2,.83+.239*noise(k+14));
    const p=[at(0,r),at(r,0),at(.907,.012),at(1,.352),at(.87,.98),at(.166,1),at(.014,.723)];
    m.face(p[0],p[1],p[2],p[3],c);
    m.face(p[0],p[3],p[4],p[5],c);
    m.tri(p[0],p[5],p[6],tint(c,.97));
  }
}

// The 2013 Kangso photograph shows a grilled outer door, a second glazed
// door, and a clipped bank faced with ivy. The recess is cut out of the
// grass mesh itself so there is no earth behind the bars.
function entrance(m,cut,small,great) {
  const z=cut[0][1], lintel=3.02, edge=1.36;
  const lip=small?0xb6a891:0xe4e2d4, apron=small?6:3.18;
  platform(m,0,z+apron/2,small?5.8:7.26,apron,-.12,.18,concrete,small?0x786f5d:0xd4c6ac,small?0:.52);
  if(small && m.near)kangsoFlags(m,5.76,z+.02,z+apron-.028,.209,14,15);
  platform(m,0,z+.23,2.8,.52,.17,.31,0x888377,0xb9b09f);
  m.box(0,z-.1,small?4.08:edge*2,.2,.02,lintel,lip);
  m.box(0,z+.015,small?1.208:1.73,.1,.263,2.62,small?0x6b5e48:0x554236);
  m.box(0,z+.085,1.05,.08,.33,2.44,small?0x312d20:0x9ca3a3);
  m.box(0,z+.134,.92,.098,.47,2.35,small?0x16140d:0x28302f);
  m.box(0,z,small?4.524:3.58,.64,lintel-.041,3.37,small?lip:0xc4bda8);
  if(m.near && small) {
    // Two vertical silver pull handles in the narrow dark door frame.
    for(const x of [.446,.596]) {
      m.box(x,z+.236,.037,.043,1.137,1.666,0xc3bda8);
      for(const y of [1.19,1.571])m.box(x,z+.145,.068,.163,y,y+.039,0xaaab9d);
    }
    for(let i=0;i<8;i++){
      const x=-2.173+i*.543+.1*noise(i+26),w=.104+.249*noise(i+321);
      const y=3.037+.178*noise(i+61),v=z+.357;
      m.face([x,y,v],[x+w,y+.036,v],[x+w*.641,y+.079,v+.026],
        [x+.034,y+.067,v+.016],tint(0xa68f73,.874+.264*noise(i)));
    }
  }
  if(m.near && !small) {
    m.box(0,z+.209,.95,.067,1.06,1.17,0x9d9e97);
    for(const s of sides) {
      m.box(s*.84,z+.2,.07,.45,.267,2.63,0x49342b);
      for(let j=0;j<8;j++){
        const a=j*PI/4,b=(j+1)*PI/4;
        const p=t=>[s*.66+.119*cos(t),2.4+.119*sin(t),z+.45];
        m.beam(p(a),p(b),.029,0x3f3129);
      }
    }
    for(let i=-5;i<=5;i++)m.beam([i*.14,.32,z+.41],[i*.14,2.58,z+.41],.031,0x41453a);
    for(const y of [.34,1.39,2.23,2.58])m.box(0,z+.459,1.7,.078,y,y+.048,0x414137);
  }
  if(m.near) {
    // The front slab sits proud of the older stone jambs. A narrow shadow
    // falls over the metal frame. Keep both layers of the central door shut.
    const bright=small?0xb2aa91:0xcfccbb;
    const rim=small?0x7f7057:0x756c58;
    const hw=small?.622:.886;
    m.box(0,z+.122,2*hw+.116,.151,2.596,2.718,rim);
    m.box(0,z+.171,2*hw+.248,.167,2.683,2.794,bright);
    m.box(0,z+.206,1.164,.167,.318,.383,0x6d6452);
    for(const s of sides) {
      m.box(s*(hw+.078),z+.127,.14,.229,.331,2.698,bright);
      m.box(s*(hw+.016),z+.232,.081,.112,.394,2.617,rim);
      const a=small?2.079:1.456;
      m.box(s*a,z+.102,small?.45:.468,small?.404:.636,2.781,2.987,bright);
    }
    const mottle=(x,y,w,h,c)=>{
      const q=z+.345;
      m.face([x,y,q],[x+w,y-.018,q],[x+w*.711,y+h,q+.012],[x+w*.07,y+h*.803,q+.011],c);
    };
    if(!small) {
      // Light on two long panes behind the grille. The reference leaves
      // the small hardware indistinct, so no sign or lock text is added.
      for(const [x,c] of [[-.193,0x424f43],[.193,0x34483e]]){
        const u=x-.177,v=x+.177;
        m.face([u,1.228,z+.231],[v,1.228,z+.231],[v,2.319,z+.231],[u,2.319,z+.231],c);
        m.tri([u,1.811,z+.268],[v,2.233,z+.268],[u,2.261,z+.268],tint(c,1.126));
      }
      for(const s of sides) {
        for(const y of [.622,1.93]){
          m.box(s*.813,z+.446,.131,.114,y,y+.089,0x635747);
          m.box(s*.84,z+.483,.068,.074,y-.041,y+.127,0x423c33);
        }
      }
      m.box(0,z+.476,.129,.088,1.197,1.421,0x645948);
      m.beam([.014,1.299,z+.583],[.207,1.299,z+.583],.04,0xa89d85);
      for(const x of [.014,.207])m.beam([x,1.299,z+.413],[x,1.299,z+.583],.04,0x80735c);
      for(let i=0;i<6;i++) {
        const x=-1.71+.57*i+.128*noise(i),w=.166+.211*noise(i+22);
        mottle(x,3.046,w,.084,0xcac3ac);
      }
    } else {
      for(const s of sides){
        for(let i=0;i<6;i++){
          const x=s*(2.04-.163*noise(i+47*s)),v=z+.269;
          const y=.411+i*.421,w=.103+.151*noise(s*3+i+77);
          m.face([x,y,v],[x+s*w,y+.082,v],[x+s*w*.708,y+.363,v+.014],
            [x+s*.031,y+.247,v+.019],tint(0x92704f,.873+.274*noise(s+i*41)));
        }
      }
    }
  }

  m.rect(0,z+.14,2.75,.57,lintel);
  const green=small?0xaba081:great?0xcac7b8:0xb7af99;
  for(const s of sides) {
    m.box(s*(small?2.078:1.45),z+(small?.021:.14),.33,small?.429:.52,.163,3.12,lip);
    if(m.near && great) {
      m.box(s*1.45,z+.073,.422,.768,.089,.357,0xcac6b5);
      m.box(s*1.45,z+.115,.492,.866,.274,.395,0xd8d5c8);
    }
    if(m.near && small) {
      const a=s*.713,b=s*1.863,d=z+.072;
      kangsoVines(m,s,[a,.18,d],[b,.18,d],[b,2.97,d],[a,2.97,d],0,true);
    }
    // Shallow facets trace each side of the retaining wall towards the lawn.
    for(let i=0;i<cut.length-1;i++){
      const [x,u,h]=cut[i], [a,v,j]=cut[i+1];
      const b=i?-.08:lintel;
      const p=[x*s,b,u], q=[a*s,b,v], r=[a*s,j,v], t=[x*s,h,u];
      const last=i===cut.length-2;
      const stone=great&&last?0x524b33:green;
      m.face(p,q,r,t,tint(stone,.89+.06*i),small?TEX.stone:0);
      if(great && last)m.foliage(()=>{
        const lip=([x,y,z])=>[x-.032*s,y,z+.034];
        m.face(lip(p),lip(q),lip(r),lip(t),0x34602d);
      });
      // The middle tomb's present finish is uncertain. Retain its ivy
      // cover in summer and expose the masonry and runners in winter.
      if(!small && !great && i && !last)m.foliage(()=>{
        const lift=([x,y,z])=>[x,y,z+.048];
        m.face(lift(p),lift(q),lift(r),lift(t),0xd8e3bb,TEX.ivy,[[.16,.69],[.96,.67],[.96,1],[.16,1]]);
      });
      if(!m.near)continue;
      if(i && !(great&&last)) {
        const cap=small?tint(0xb4a28b,.919+.152*noise(i+s)):lip;
        m.beam([x*s,h,u+.08],[a*s,j,v+.08],small?.29:great?.214:.18,cap);
      }
      if(last) {
        m.box(s*x,u+.16,.46,.59,-.06,h+.16,lip);
        if(great)m.box(s*x,u+.16,.584,.702,h+.15,h+.252,0xc5c3b8);
        else m.box(s*a,v+.07,.39,.32,-.18,small?.54:.19,lip);
        if(small)m.box(s*a,v+.094,.473,.371,.49,.589,0xc0b5a0);
      }
      if(!i || last)continue;
      kangsoVines(m,s,p,q,r,t,i,small);
      if(!small && !great) {
        const n=Math.round((a-x)*14);
        m.foliage(()=>{
          for(let k=0;k<n;k++) {
            const f=noise(k+i*47+s*29), scale=noise(k*2+i*91+s);
            const w=(x+(a-x)*f)*s, y=b+(h+(j-h)*f-b)*scale, z=u+(v-u)*f+.11;
            const size=.035+noise(k*3+i)*.104;
            m.tri([w-size,y+size,z-.05],[w+size,y+size*.61,z+.04],[w,y-size,z+.11],
              tint(0x566d2d,.76+.68*noise(k*24+s)));
          }
        });
      }
    }
  }
}

function mound(m,r,h,small,grass,great) {
  // A round footprint blends into the photographed V-shaped portal.
  // The front coordinates are constrained to the same height profile.
  const radial=y=>r*(1-y/h)**(1/1.72);
  const shape=small?[[0,3.46],[1.36,3.46],[2.17,3.35],[2.28,1.97],[2.6,1.12],[3.1,0]]:
    [[0,3.52],[1.36,3.52],[2.58,3.5],[4.14,3.22],[5.8,2.46],[7.3,1.56],[8.45,0]];
  const cut=shape
    .map(([x,y])=>[x,Math.sqrt(radial(y)**2-x*x),y]);
  const n=m.near?48:16, f=Math.asin(cut.at(-1)[0]/r), outline=[];
  for(const [x,z] of cut.slice(0,-1))outline.push([x,z]);
  for(let i=0;i<=n;i++){
    const a=f+i*(TAU-2*f)/n;
    outline.push([r*sin(a),r*cos(a)]);
  }
  for(const [x,z] of cut.slice(1,-1).reverse())outline.push([-x,z]);
  const turf=(v,t)=>{
    const [x,z]=v, a=t*hypot(x,z)/r;
    // A subtle shoulder in the rear photograph of the great tomb.
    // Blend it out before reaching the portal and preserve the entire outline.
    const bank=great?Math.min(1,Math.max(0,(.93-z/r)*1.69)):0;
    const rise=a<.909?-.372*Math.max(0,1-Math.abs(a-.85)/.059):
                           .348*Math.max(0,1-Math.abs(a-.945)/.04);
    return [t*x,h*(1-a**1.72)+bank*rise-.12*Math.max(0,(a-.97)/.03),t*z];
  };
  const steps=m.near?[0,.16,.38,.56,.72,.85,...(great?[.903]:[]),.945,1]:[0,.41,.78,1];
  // A thin, removable green cover follows the actual portal cut, including
  // the shoulder at the rear. In winter expose the mottled dry sod beneath.
  const dry=small?0x766844:great?0x695e40:0x706544;
  const sample=(i,k)=>{
    i%=outline.length;
    const p=turf(outline[i],steps[k]);
    const [x,,z]=p,q=hypot(x,z)/r;
    const n=.966+.14*cos(x*.61+sin(z*.76))*sin(z*.92)+.093*noise(91*i+11*k);
    const warm=k?n*(1.033-.189*q+.111*cos(14*q)):1.052;
    const dark=k===steps.length-1 && p[1]<0;
    const earth=[x,p[1]-.061,z];
    return {p,earth,c:tint(grass,warm),d:tint(dark?0x514b34:dry,warm)};
  };
  const slice=(a,b,c)=>{
    for(const v of [a,b,c])m.vertex(v.earth,v.d,0,[.5,.5]);
    m.foliage(()=>{
      for(const v of [a,b,c])m.vertex(v.p,v.c,0,[.5,.5]);
    });
  };
  for(let i=0;i<outline.length;i++){
    let a=sample(i,0),b=sample(i+1,0);
    for(let k=1;k<steps.length;k++) {
      const p=sample(i,k),q=sample(i+1,k);
      if(k===1)slice(a,p,q);
      else {
        slice(a,p,b);
        slice(p,q,b);
      }
      if(m.near && k>1 && noise(83*i+k+41)>.39) {
        // Sparse dry stalks catch the light along the lower bank.
        const o=mix(mix(b.p,p.p,.24+.56*noise(k*16+i)),q.p,.36);
        const [x,y,z]=o,t=.121+.104*noise(i*48+k),l=.042;
        const c=tint(0x888059,.96+.143*sin(k+i));
        m.tri([x-l,y-.087,z],[x+l,y-.087,z],[x+.074,y+t-.053,z-.032],c);
        m.tri([x,y-.07,z-l],[x,y-.07,z+l],[x-.04,y+t-.09,z+.028],tint(c,.806));
      }
      a=p;b=q;
    }
  }

  m.block(outline,h);
  entrance(m,cut,small,great);
  return cut[0][1]+(small?6:3.18);
}

// Low tufts and wear along the mown edges. Leave the open lawn to the
// regional terrain so the path merges into the changing ground colour.
function verge(m,x,z,r,seed) {
  const shades=[0x797042,0x8d7544,0x746847,0x655d3a];
  const blade=(i,h,c)=>{
    const a=2.39*i+seed,t=r*(.24+.76*noise(i+32*seed));
    const u=x+t*cos(a),v=z+t*sin(a),p=.077*cos(a),q=.077*sin(a);
    m.tri([u-p,-.019,v-q],[u+p,-.019,v+q],[u-q,h,v+p],c);
  };
  for(let i=0;i<5;i++)blade(i,.078+.096*noise(seed+14*i),shades[i%4]);
  m.foliage(()=>{
    for(let i=5;i<8;i++)blade(i,.125+.07*noise(seed+17*i),tint(0x516633,.89+.211*noise(i+seed)));
  });
}

function apronEdge(m,a,b,great,small) {
  if(!m.near)return;
  const edge=small?.817:1.477;
  const end=great?b-3.76:b-1.297;
  for(const s of sides) {
    for(let i=0;i<14;i++){
      const k=i*27+71*s+Math.floor(b);
      const z=a+.279+(end-a-.31)*(i+.182*noise(k))/14;
      const x=s*(edge+.278+1.216*noise(k+5));
      if(great && z>30.624 && z<32.267)continue;
      if(small && z<22.661)continue;
      verge(m,x,z,.19+.218*noise(k+7),k);
    }
    for(let i=0;i<15;i++){
      const u=s*(3.877+i*.469+.127*sin(2*i)),v=a+.513+4.941*noise(i+31*s);
      verge(m,u,v,.409,i+756*s);
    }
    // Short weathered edges soften the transition into the grit.
    if(!small)for(let i=0;i<11;i++){
      const z=a+.203+(end-a-.411)*i/11;
      const u=1.363*s,v=u+s*(.057+.183*noise(i+14*s));
      m.face([u,.044,z],[v,.024,z+.094],[v,.018,z+.178],[u,.045,z+.296],tint(0x817050,.81+.264*noise(i)));
    }
  }
}

// Forecourt only. The reference has small, staggered hexagonal paving
// units and a narrow pale kerb at each edge of the approach.
function forecourt(m,x,a,b,small,great) {
  const z=(a+b)/2;
  apronEdge(m,a,b,great,small);
  m.tread(x,z,2.64,b-a,.06);
  if(small) {
    // Keep the original walkable width, with grass flanking the flagstones.
    m.box(x,z-.035,2.64,b-a+.083,-.13,.06,0x827d54,0,3.5,3.4,0x70663f);
    for(const s of sides)m.box(x+s*.71,z-.059,.091,b-a+.101,.016,.127,chalk);
    m.box(x,z-.079,1.39,b-a+.159,.043,.084,0x6f634e);
    if(m.near)kangsoFlags(m,1.276,a,b,.112,3,Math.round((b-a)/.413));
    return;
  }
  m.box(x,z-.045,2.64,b-a+.082,-.13,.06,0x938574,0,3.5,3.4,0x8d8473);
  const setback=great?3.67:0;
  for(const s of sides)m.box(x+s*1.31,z-.112-setback/2,.09,b-a+.098-setback,.03,.13,chalk);
  if(!m.near)return;
  // The great tomb's hexagonal approach meets rectangular forecourt paving.
  if(great) {
    const from=b-3.657;
    for(let j=0;j<6;j++)for(let i=-2;i<=2;i++){
      const u=x+i*.772, v=from+(j+.5)*.606;
      m.box(u,v,.754,.588,-.031,.095,tint(0xbcb39c,.895+.174*noise(j*13+i)));
    }
    b=from;
  }
  const r=.214, w=r*Math.sqrt(3);
  for(let j=0;j<Math.floor((b-a-.12)/(1.5*r));j++)for(let i=-3;i<=3-(j%2);i++) {
    const u=x+(i+(j%2)*.5)*w,t=a+.24+j*1.5*r;
    const p=k=>[u+.209*sin(k*PI/3),.08,t+.209*cos(k*PI/3)];
    const c=tint(0xc6b999,.94+.11*noise(i+j*16));
    m.face(p(0),p(1),p(2),p(3),c);
    m.face(p(3),p(4),p(5),p(0),c);
  }
}

// Broad pine sprays and low clipped bushes in the AKS photographs. The
// drooping twigs over the great tomb's approach are treated as deciduous.
// Stem positions and footprints stay fixed across both seasons.
function spray(m,o,r,d,h,a,seed,color,n,detail=false) {
  const [x,y,z]=o;
  const tip=[x+.21*r*cos(seed),y+h*(.58+.16*noise(seed)),z+.19*d*sin(seed)];
  const base=[x-.11*r*cos(a),y-h*.42,z-.11*d*sin(a)];
  const rim=Array.from({length:n},(_,i)=>{
    const b=TAU*i/n,q=.778+.334*noise(seed+i);
    const u=r*cos(b)*q,v=d*sin(b)*q;
    return [x+u*cos(a)-v*sin(a),y+h*(noise(i+81+seed)*.266-.167),z+v*cos(a)+u*sin(a)];
  });
  for(let i=0;i<n;i++){
    const p=rim[i],q=rim[(i+1)%n],c=tint(color,.851+.228*noise(i+27+seed));
    m.tri(tip,q,p,c);
    m.tri(base,p,q,tint(c,.671));
    if(detail && i%2) {
      const u=mix(p,q,.416),v=mix(tip,q,.486);
      const edge=[x+(u[0]-x)*1.41,u[1]-.135*h,z+(u[2]-z)*1.41];
      m.tri(p,v,edge,tint(c,1.06));
      m.tri(edge,v,q,tint(c,.817));
    }
  }
}

function pine(m,x,z,h,k) {
  const a=(k+1)*2.4, willow=k===0;
  const dir=willow?0:k===22?3.09:a;
  const lean=willow?1.896:k===22?1.327:.741+.399*noise(k+6);
  const bark=willow?0x625340:0x634836;
  const point=t=>{
    const s=h*t,r=lean*t**1.53,q=.192*sin(t*7+a)*t;
    return [x+r*cos(dir)+q*sin(a),s,z+r*sin(dir)-q*cos(a)];
  };
  const base=[x,-.18,z];
  if(m.near) {
    let last;
    for(const t of [0,.128,.467,.713,.911]){
      const [u,y,v]=point(t),r=.251-.207*t-(t?.031:0);
      const ring=Array.from({length:6},(_,i)=>[u+r*cos(i*PI/3+a),t?y:-.227,v+r*sin(i*PI/3+a)]);
      if(last)for(let i=0;i<6;i++){
        const j=(i+1)%6;
        m.face(last[j],last[i],ring[i],ring[j],tint(bark,.827+.303*noise(31*i+k)));
      }
      last=ring;
    }
  } else m.beam(base,point(.91),.306,bark);
  m.rect(x,z,.41,.41,h*.82);
  const n=8;
  for(let i=0;i<n;i++){
    const t=i/(n-1),b=willow&&i<2?-.654+1.38*i:a+i*2.397;
    const v=.38+.423*t+.056*noise(k+9*i);
    const p=point(v),r=(willow?3.96:2.051)*(1-t*.96);
    const mid=[p[0]+r*.523*cos(b+.26),p[1]+.38,p[2]+r*.523*sin(b+.26)];
    const o=[p[0]+r*cos(b),p[1]+.71+.261*sin(i),p[2]+r*sin(b)];
    if(m.near){
      m.beam(p,mid,.172-.081*t,bark);
      m.beam(mid,o,.091-.034*t,bark,3);
    }else if(willow || i<3)m.beam(p,o,.108,bark,3);
    const w=(willow?2.157:1.872)*(.96-.357*t);
    const seed=17*k+i,c=tint(willow?0x435f2e:0x35502f,.846+.461*t+.11*noise(seed));
    const draw=()=>spray(m,o,w,.824*w,.871+.148*t,b,seed,c,m.near?7:4,m.near);
    if(!willow){draw();continue;}
    m.foliage(draw);
    const drops=m.near?5:1;
    for(let j=0;j<drops;j++) {
      const angle=b+(j-(drops-1)/2)*.742;
      const knot=[o[0]+w*.69*cos(angle),o[1]-.08,o[2]+w*.69*sin(angle)];
      const low=[knot[0]+.297*cos(angle),Math.max(2.523,knot[1]-.674-1.06*noise(57*i+j)),knot[2]+.283*sin(angle)];
      m.beam(o,knot,.067,bark,3);
      const elbow=mix(knot,low,.39);
      elbow[0]+=.113*cos(angle+.714);elbow[2]+=.117*sin(angle+.714);
      m.beam(knot,elbow,.04,0x6c563e,3);
      m.beam(elbow,low,.031,0x756241,3);
      if(m.near) {
        const tip=[elbow[0]+.129*sin(angle),low[1]+.136,elbow[2]-.277*cos(angle)];
        m.beam(elbow,tip,.027,0x67543e,3);
      }
      m.foliage(()=>{
        const ends=m.near?7:2;
        for(let q=0;q<ends;q++){
          const k=(q+.19)/ends;
          const [u,y,v]=k<.39?mix(knot,elbow,k/.39):mix(elbow,low,(k-.39)/.61);
          const l=(q%2?1:-1)*(.122+.137*noise(j*37+q));
          m.tri([u-.067,y,v],[u+.071,y+.048,v+.05],
            [u+l*cos(angle),y-.341,v+l*sin(angle)],tint(c,.928+.319*noise(q+23*i)));
        }
      });
    }
  }
}

function clippedBush(m,x,z) {
  m.disc(x,z,.12,-.09,.63,0x574434,6);
  spray(m,[x,.59,z],1.43,1.157,.914,x*.04,x,0x486126,8,m.near);
  if(m.near)for(let j=0;j<9;j++) {
    const a=x+j*2.398,t=j/8,r=.864-.515*t;
    const o=[x+r*cos(a),.42+.443*t,z+.811*r*sin(a)];
    const w=.568+.183*noise(z+j);
    spray(m,o,w,w*.826,.521,a,z+j,tint(0x425823,.867+.381*t),6,true);
  }
  m.rect(x,z,1.44,1.21,.9);
}

function memorial(m,x,z) {
  // Both the small pillar and broad heritage stone are visible behind the
  // great mound in the AKS rear view. The fine print is unresolved.
  m.frame(x,z,PI-.56,()=>{
    m.box(-1.15,0,.4,.44,-.16,1.34,0x9e9684,TEX.stone,1,1.3);
    m.box(.24,0,1.48,.71,-.11,.18,0x999381);
    m.box(.24,0,1.19,.28,.18,1.73,0xc8c5b5);
    m.rect(.24,0,1.48,.71,1.73);
    m.rect(-1.15,0,.42,.46,1.34);
    if(m.near) {
      m.box(.24,.15,.97,.06,.36,1.56,0xbbbaac);
      m.box(.24,0,1.364,.442,.18,.248,0xb2ae9f);
      m.box(.24,0,1.217,.313,1.696,1.752,0xd0cbb9);
      // Preserve only spacing and worn fragments where the photo cannot
      // resolve the lettering. Avoid inventing an inscription.
      for(let j=0;j<6;j++) {
        const y=1.035-.103*j, count=j===0?6:j===5?5:8;
        for(let i=0;i<count;i++) {
          const x=.24+.103*(i-count/2),v=.216;
          const w=.057+.032*noise(i+41*j),h=j===0?.048:.031;
          m.face([x,y,v],[x+w,y,v],[x+w,y+h,v],[x,y+h,v],tint(0x6e6d60,.89+.219*noise(3*i+j)));
        }
      }
      // Rounded marker, fragments of two vertical red rows and the
      // contrasting outline of a pediment and circular relief on the slab.
      m.ring(-1.15,0,.282,.297,1.312,.181,.231,1.399,0xb4b2a6,4,0xcbcabc,PI/4);
      for(const s of sides){
        for(let i=0;i<6;i++){
          const x=-1.15+s*.068,y=1.228-i*.152;
          const a=i===3?.073:.046;
          m.box(x,.25,a,.031,y-.071,y-.023,0x7e3f39);
          if(i%2)m.box(x+.018*s,.245,.061,.035,y-.123,y-.099,0x91483e);
        }
      }
      const c=0x58584e, edge=(x,y,u,v)=>m.beam([x,y,.203],[u,v,.203],.03,c);
      for(const x of [-.071,-.011,.049,.109])edge(x,1.2,x,1.33);
      edge(-.11,1.17,.144,1.17);
      edge(-.11,1.342,.144,1.342);
      edge(-.11,1.342,.019,1.419);
      edge(.019,1.419,.144,1.342);
      for(let i=0;i<12;i++){
        const a=i*PI/6,b=(i+1)*PI/6;
        edge(.465+.144*cos(a),1.29+.144*sin(a),.465+.144*cos(b),1.29+.144*sin(b));
      }
      for(const s of sides)for(const h of [-.085,.085])edge(.465,1.29+h,.465+s*.074,1.29);
    }
  });
}

// Mitred corners remove the double layer of paving at each bend while
// retaining the original overlapping walking strips.
function kangsoPath(m,chain,branch) {
  const edges=chain.slice(1).map(([x,z],i)=>{
    const [a,b]=chain[i],l=hypot(x-a,z-b);
    return [(x-a)/l,(z-b)/l];
  });
  const corner=(i,s)=>{
    const [x,z]=chain[i];
    const [a,b]=edges[i-1]||edges[0],[c,d]=edges[i]||edges[i-1];
    const r=1.105*s/(1+a*c+b*d),start=i===0&&branch?1.12:0;
    return [x-r*(b+d)+a*start,.046,z+r*(a+c)+b*start];
  };
  for(let i=1;i<chain.length;i++){
    along(m,chain[i-1],chain[i],l=>m.tread(0,0,l+.54,2.21,.03));
    const a=corner(i-1,-1),b=corner(i,-1),c=corner(i,1),d=corner(i-1,1);
    if(m.near)m.wall(a,b,d,c,0xbdb49c,TEX.paving,hypot(b[0]-a[0],b[2]-a[2])/.58,4);
    else m.face(a,b,c,d,0xbdb49c);
    for(const [u,v] of [[a,b],[c,d]])m.face(u,v,[v[0],-.14,v[2]],[u[0],-.14,u[2]],0xb8af97);
  }
}

export function kangso(m) {
  // OSM w427832868, w427832871 and w427832870 in south, NW, NE order.
  for(const [x,z,r,h,lawn,end,small,great] of [
    [13,38,25.8,8.86,0x3e703b,74,false,true],
    [-39,-39,22.725,7.78,0x3e6e3b,-10,false,false],
    [41,-44,20.45,6.81,0x42763d,-10,true,false]
  ]) {
    m.frame(x,z,0,()=>{
      const a=mound(m,r,h,small,lawn,great);
      forecourt(m,0,a,end-z,small,great);
    });
  }
  const path=[[-39,-10],[-15,-10],[41,-10]];
  const loop=[[-15,-10],[-17,13],[-17,45],[-10,61],[1,69.5],[11.72,69.5]];
  kangsoPath(m,path,false);
  kangsoPath(m,loop,true);
  if(m.near){
    // Short, low side paths visible at the forecourt junctions. Keep them
    // flush with the ground beyond the existing walkable platforms.
    m.frame(17.72,69.51,-PI/2,()=>kangsoFlags(m,1.327,-3.26,3.26,.029,3,15));
    m.frame(36.49,-22.279,-PI/2,()=>kangsoFlags(m,1.181,-3.714,3.714,.029,3,17));
  }
  memorial(m,28,12);
  if(m.near)for(let i=0;i<47;i++){
    const x=-24+12*noise(2*i),z=43-1.04*i;
    if(x<-19.3 || x>-15.21)verge(m,x,z,.456,i+101);
    const u=-34+1.47*i,v=-14+.218*i+1.1*sin(i);
    if(v<-11.5 || v>-8.5)verge(m,u,v,.539,i-14);
    if(i%2)verge(m,24+6.671*noise(4*i),8+4.33*noise(29*i+12),.361,i+49);
  }
  // Dark clipped shrubs flanking the pale stone access paths.
  for(const [x,z] of [[7.7,66],[17.7,66],[-44,-13],[-34,-13],[24,10],[20,12]]) {
    clippedBush(m,x,z);
    if(m.near)for(let i=0;i<6;i++) {
      const a=i*PI/3+x;
      verge(m,x+1.268*cos(a),z+1.177*sin(a),.36,i+37*z);
    }
  }
  let k=0;
  for(const [x,z] of [[4,72],[22,73],[-5.5,68],[30,64],[37,52],[45,35],[58,15],
      [61,-7],[64,-26],[63,-50],[51,-69],[24,-69],[1,-63],[-19,-67],[-56,-68],
      [-65,-49],[-65,-28],[-55,-12],[-24,2],[-26,28],[-19,-31],[24,-20],[48,-20]]) {
    pine(m,x,z,6.84+3.55*noise(k),k++);
    if(m.near)for(let i=0;i<4;i++) {
      const a=k+i*PI/2,r=.76+.58*noise(i+k);
      verge(m,x+r*cos(a),z+r*sin(a),.457,i+21*k);
    }
  }
}

// The railings in the Pido roof view have a stainless top tube and a
// thinner middle tube. The same posts step down with the exterior stair.
// At a shared post, omit the start (1), end (2) or both (3).
function handrail(m,start,end,y,t=y,omit=0) {
  along(m,start,end,l=>{
    const a=-l/2,b=l/2,n=Math.ceil(l/2.45);
    m.beam([a,y+1.09,0],[b,t+1.09,0],.074,0xcdcbc1);
    if(m.near) {
      m.beam([a,y+.58,0],[b,t+.58,0],.041,0x949c9e);
      for(let i=omit&1;i<=n-(omit>>1);i++){
        const x=a+i*l/n, h=y+(t-y)*i/n;
        m.beam([x,h-.1,0],[x,h+1.1,0],.064,0x999e9f);
      }
    }
    m.rect(0,0,l,.11,Math.max(y,t)+1.1);
  });
}

// Pido, from the 2012, 2015 and 2019 terrace photographs. Keep the
// weathered cornice separate from the smaller bond on the tapering shaft.
const pidoAshlar=[4,138,172,250],pidoSlab=[179,138,252,250];
const artUV=(x,y)=>[(x/256-.009)/.982,(1-y/256-.009)/.982];
function swatch(m,p,c,tex,[x,y,r,b]) {
  m.face(...p,c,tex,[artUV(x,b),artUV(r,b),artUV(r,y),artUV(x,y)]);
}

function pidoBand(m,w,d,u,v,b,h,c,slabs=0) {
  const corners=(w,d,y)=>[[-w,y,d],[w,y,d],[w,y,-d],[-w,y,-d]];
  const l=corners(w,d,b),r=corners(u,v,h);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,n=m.near?Math.max(1,slabs):1;
    for(let k=0;k<n;k++){
      const p=[mix(l[i],l[j],k/n),mix(l[i],l[j],(k+1)/n),
        mix(r[i],r[j],(k+1)/n),mix(r[i],r[j],k/n)];
      if(slabs)swatch(m,p,tint(c,.965+.07*noise(k+i*49)),TEX.ryomyong,pidoSlab);
      else m.face(...p,c);
    }
  }
}

// A chamfered square, not a circular shaft. The running bond continues
// round all eight faces. Narrow corner strips use only part of the sample.
function bevel(r,b,h) {
  const f=r-b;
  return [[-f,r],[f,r],[r,f],[r,-f],[f,-r],[-f,-r],[-r,-f],[-r,f]].map(([x,z])=>[x,h,z]);
}
function shaft(m,p,q,c,finish=false) {
  const a=bevel(...p),b=bevel(...q);
  const n=m.near?Math.max(1,Math.round((q[2]-p[2])/3.3)):q[2]-p[2]>9?2:1;
  for(let i=0;i<8;i++) {
    const j=(i+1)%8,color=i%2?tint(c,1.073):c;
    for(let k=0;k<n;k++){
      const f=[mix(a[i],b[i],k/n),mix(a[j],b[j],k/n),
        mix(a[j],b[j],(k+1)/n),mix(a[i],b[i],(k+1)/n)];
      if(q[2]-p[2]>2){
        const u=i%2?44:172;
        swatch(m,f,color,TEX.ryomyong,[4,138,u,250]);
      }else m.face(...f,color);
    }
    if(finish)m.tri([0,q[2],0],b[i],b[j],c);
  }
}

// The four flukes leave the shaft on the diagonals. Their blunt square
// tips turn up from the shallow hollow on the top of each ivory arm.
function anchor(m) {
  const profile=m.near?[
    [3.42,10.29,13.01],[4.12,10.45,13.05],[5.98,10.92,13.16],
    [6.51,11.74,13.22],[6.9,12.34,13.32],[7.13,12.7,13.46],
    [7.31,12.99,13.67],[7.43,13.04,13.96],[7.5,13.04,14.41],[8.27,13.04,14.41]
  ]:[[3.42,10.29,13.01],[5.98,10.92,13.16],[7.31,12.99,13.67],
    [7.5,13.04,14.41],[8.27,13.04,14.41]];
  const ivory=0xe8e2d4;
  for(let i=1;i<profile.length;i++){
    const [x,b,h]=profile[i-1],[a,t,k]=profile[i];
    for(const s of sides)m.face([x,b,s*.39],[a,t,s*.39],[a,k,s*.39],[x,h,s*.39],ivory);
    m.face([x,h,-.39],[x,h,.39],[a,k,.39],[a,k,-.39],0xf0ecdf);
    m.face([x,b,-.39],[a,t,-.39],[a,t,.39],[x,b,.39],0xbfb9ae);
  }
  m.face([8.27,13.04,-.39],[8.27,13.04,.39],[8.27,14.41,.39],[8.27,14.41,-.39],ivory);
}

function halo(m) {
  const n=m.near?36:12;
  const v=(i,h,r)=>[r*cos(i*TAU/n),h,r*sin(i*TAU/n)];
  for(let i=0;i<n;i++){
    const steel=tint(0xb2b9bd,.965+.095*sin(i*TAU/n*3)+.062*noise(i));
    m.face(v(i,26.35,2.83),v(i+1,26.35,2.83),v(i+1,26.94,2.83),v(i,26.94,2.83),steel);
    m.face(v(i,26.35,2.37),v(i+1,26.35,2.37),v(i+1,26.94,2.37),v(i,26.94,2.37),0x69737a);
    for(const y of [26.35,26.94])m.face(v(i,y,2.37),v(i+1,y,2.37),v(i+1,y,2.83),v(i,y,2.83),
      y<26.5?0x727a80:0xd5d7d2);
    if(m.near)m.face(v(i,26.35,2.83),v(i+1,26.35,2.83),v(i+1,26.28,2.8),v(i,26.28,2.8),0x646c72);
  }
  for(let i=0;i<8;i+=m.near?1:2)m.frame(0,0,i*PI/4,()=>{
    if(m.near)m.box(0,2.02,.27,.99,26.35,26.88,0x60686a);
    else m.face([-.15,26.5,1.53],[.15,26.5,1.53],[.15,26.5,2.53],[-.15,26.5,2.53],0x626965);
  });
}

function lantern(m) {
  const silver=0xd2d5cf;
  shaft(m,[1.53,.44,28.78],[2.04,.59,29.46],0x979d9c);
  shaft(m,[2.04,.59,29.46],[2.04,.59,30.73],0xc3c5bf);
  shaft(m,[2.04,.59,30.73],[2.26,.62,30.78],0x8b8c84);
  shaft(m,[2.26,.62,30.78],[2.26,.62,31.06],0xe0ded4,true);
  const n=m.near?12:8;
  const ring=(r,y,s,t,c,cap=null)=>m.ring(0,0,r,r,y,s,s,t,c,n,cap);
  ring(1.48,31.06,1.47,31.34,0x808d91);
  ring(1.43,31.34,1.43,32.76,0x324b59);
  ring(1.54,32.76,1.57,32.93,0xc5c8bc);
  ring(1.57,32.93,.88,33.38,0x677977);
  ring(.88,33.38,.36,33.51,0x627375,0x637774);
  m.beam([0,33.5,0],[0,35,0],.061,iron);
  if(!m.near){
    for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
      m.face([-.056,31.3,1.45],[.056,31.3,1.45],[.056,32.8,1.45],[-.056,32.8,1.45],silver);
    });
    return;
  }
  m.disc(0,0,1.46,32.31,32.38,0xa5b1af,n);
  m.disc(0,0,1.56,32.69,32.76,0x86928d,n);
  for(let j=0;j<n;j++){
    const a=j*TAU/n;
    m.beam([1.43*cos(a),31.28,1.43*sin(a)],[1.43*cos(a),32.82,1.43*sin(a)],.074,chalk);
  }
  const p=bevel(2.19,.61,31.06);
  for(let i=0;i<8;i++){
    const a=p[i],b=p[(i+1)%8],up=([x,y,z])=>[x,y+1.06,z];
    const steps=i%2?1:3;
    for(let j=0;j<steps;j++){
      const v=mix(a,b,j/steps);
      m.beam(v,up(v),j?.043:.061,silver);
    }
    m.beam(up(a),up(b),.058,silver);
    m.beam(mix(a,up(a),.56),mix(b,up(b),.56),.037,0xafb9b7);
  }
  for(const s of sides){
    m.box(s*2.38,-.52,.13,.43,31.17,32.66,0xbcc1bd);
    for(const y of [31.21,32.04])m.box(s*2.19,-.52,.49,.1,y,y+.1,iron);
  }
}

// The three arched windows are set back into the wall. The glass is
// one plane behind the reveal, with two separate radial metal bars.
function fanlight(m) {
  const n=m.near?18:6,y=5.94,r=1.46,z=6.27,t=8.58,w=6.27;
  const arc=(a,r,z)=>[r*cos(a),y+r*sin(a),z];
  const wall=p=>{
    if(!m.near)return m.face(...p,0xd9d8d2);
    const f=p.reduce((sum,[x])=>sum+x,0)<0?0:1;
    m.face(...p,0xefefea,TEX.ryomyong,p.map(([x,h])=>
      artUV(4+168*(1-f+x/w),250-84*(h-y)/(t-y))));
  };
  for(const s of sides)wall([[s*w,y,z],[s*r,y,z],[s*r,t,z],[s*w,t,z]]);
  swatch(m,[[-r,y,5.93],[r,y,5.93],[r,y+r,5.93],[-r,y+r,5.93]],0xffffff,TEX.ryomyong,[4,5,252,129]);
  for(let i=0;i<n;i++){
    const a=i*PI/n,b=(i+1)*PI/n,u=arc(a,r,z),v=arc(b,r,z);
    wall([u,v,[v[0],t,z],[u[0],t,z]]);
    const c=tint(0xe0dfd5,.965+.072*noise(Math.floor(i/3)));
    m.face(arc(a,r,z+.11),arc(b,r,z+.11),arc(b,r+.32,z+.11),arc(a,r+.32,z+.11),c);
    m.face(arc(a,r,5.92),arc(b,r,5.92),arc(b,r,z+.11),arc(a,r,z+.11),0xabaea7);
    if(m.near){
      m.face(arc(a,r+.32,z),arc(b,r+.32,z),arc(b,r+.32,z+.11),arc(a,r+.32,z+.11),0xbabcb7);
      if(i&&i%3===0)m.face(arc(a-.009,r,z+.13),arc(a+.009,r,z+.13),
        arc(a+.009,r+.32,z+.13),arc(a-.009,r+.32,z+.13),0x979993);
    }
  }
  m.face([-1.49,y,5.91],[1.49,y,5.91],[1.49,y,6.36],[-1.49,y,6.36],0x7f807b);
  if(!m.near)return;
  for(const s of sides)m.beam([s*.238,y,6],[s*.736,y+1.278,6],.057,0xc2c4b8);
  m.box(0,6,2.9,.11,5.94,6,0x9fa6a3);
}

// North return seen from the opposite end of the terrace. Leave the
// entrance dark. The round side windows sit between the sloped buttresses.
function pidoReturn(m) {
  m.box(0,-8.51,10.44,4.54,5.26,8.1,0xced0ca,TEX.stone,1,.5);
  m.box(0,-8.51,10.71,4.78,8.1,8.96,0xaaaead);
  m.rect(0,-8.61,10.7,4.76,8.96);
  m.box(0,-10.83,1.8,.29,5.26,7.73,0x20292a);
  m.box(0,-11.04,3.16,.93,7.67,8.2,0xc9cbc8);
  m.rect(0,-11.04,3.16,.93,8.2,7.67);
  if(m.near){
    m.box(0,-11.07,3.2,.94,8.19,8.27,0xe1e0d5);
    m.box(0,-11,.065,.07,5.28,7.69,0x696d69);
    for(const s of sides){
      m.box(s*.52,-10.99,.73,.06,5.43,7.56,0x333c3d);
      m.beam([s*.13,6.08,-11.06],[s*.13,6.47,-11.06],.042,0xabaa9e);
    }
  }
  for(const s of sides){
    m.box(1.04*s,-10.99,.36,.52,5.26,7.75,0xc9cbc8);
    m.rect(1.04*s,-10.99,.36,.52,7.75);
    const x=s*5.13;
    m.face([x-.46,5.26,-12.32],[x+.46,5.26,-12.32],[x+.46,8.96,-10.85],[x-.46,8.96,-10.85],0xd3d3ca);
    m.face([x-.46,5.26,-10.28],[x+.46,5.26,-10.28],[x+.46,8.96,-10.28],[x-.46,8.96,-10.28],0xbebfb8);
    for(const u of [x-.46,x+.46])m.face([u,5.26,-12.32],[u,5.26,-10.28],[u,8.96,-10.28],[u,8.96,-10.85],0xbcbcb6);
    m.face([x-.46,8.96,-10.85],[x+.46,8.96,-10.85],[x+.46,8.96,-10.28],[x-.46,8.96,-10.28],0xced1cb);
    m.rect(x,-11.33,.95,2.16,8.9);
    if(!m.near)continue;
    m.box(x,-12.13,1,.53,5.27,5.54,0x969995);
    for(const z of [-8.29,-9.56]){
      const v=(k,r,a)=>[s*a,6.68+r*cos(k*PI/7),z+r*sin(k*PI/7)];
      for(let j=0;j<14;j++){
        m.tri([s*5.26,6.68,z],v(j,.304,5.26),v(j+1,.304,5.26),0x293839);
        m.face(v(j,.304,5.26),v(j+1,.304,5.26),v(j+1,.304,5.32),v(j,.304,5.32),0x74786e);
        m.face(v(j,.304,5.32),v(j+1,.304,5.32),v(j+1,.421,5.32),v(j,.421,5.32),0x8b8980);
        m.face(v(j,.421,5.22),v(j+1,.421,5.22),v(j+1,.421,5.32),v(j,.421,5.32),0x656a68);
      }
      m.beam([s*5.36,6.38,z],[s*5.36,6.98,z],.047,0x959b98);
    }
  }
}

function lighthouse(m) {
  pidoBand(m,6.48,6.48,6.36,6.36,5.25,5.57,0xc0c2bc);
  pidoBand(m,6.36,6.36,6.36,6.36,5.57,5.91,0xdadad3);
  pidoBand(m,6.36,6.36,6.27,6.27,5.91,5.94,0x888b87);
  m.face([-6.27,5.94,-6.27],[6.27,5.94,-6.27],[6.27,8.58,-6.27],[-6.27,8.58,-6.27],0xdbdcd6);
  const slab=(h,c)=>m.face([-6.96,h,6.96],[6.96,h,6.96],[6.96,h,-6.96],[-6.96,h,-6.96],c);
  slab(8.58,0xd9d8ce);slab(9.42,0xc3c9c4);
  pidoBand(m,6.96,6.96,6.96,6.96,8.58,9.42,0xe7e8e5,14);
  m.rect(0,0,12.96,12.96,9.42);
  for(let i=-1;i<=1;i++)m.frame(0,0,i*PI/2,()=>fanlight(m));
  if(m.near){
    pidoBand(m,6.98,6.98,6.98,6.98,9.36,9.42,0xe2e1d7);
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      for(let k=0;k<10;k++){
        if(k){
          const u=k*.2-1,x=u*6.48,q=u*6.36;
          m.face([x,5.27,6.5],[x+.028,5.27,6.5],[q+.028,5.57,6.38],[q,5.57,6.38],0x96958f);
        }
        const a=(k*.2-.9)*6.36;
        m.face([a,5.57,6.38],[a+.028,5.57,6.38],[a+.028,5.9,6.38],[a,5.9,6.38],0x94958d);
      }
      m.beam([6.3,5.82,6.3],[6.3,8.61,6.3],.096,0xe2e4dc,6);
      m.beam([6.3,5.9,6.3],[6.43,5.7,6.43],.113,0xb8bcb4,6);
    });
  }
  pidoReturn(m);
  shaft(m,[3.12,.6,9.42],[2.69,.56,15.16],0xd4d7d5);
  shaft(m,[2.69,.56,15.16],[2.59,.53,15.21],0xc8ccc8);
  shaft(m,[2.59,.53,15.21],[1.53,.44,28.78],0xc9cecd);
  for(let i=0;i<4;i++){
    m.frame(0,0,(i+.5)*PI/2,()=>anchor(m));
    if(m.near)m.frame(0,0,i*PI/2,()=>{
      // A plain recessed tablet is visible on the near faces. No lettering
      // can be read reliably in the photographs.
      const tile=(w,b,t,d)=>{
        const at=(s,h)=>[s*w,h,3.12-(h-9.42)*.075+d];
        return [at(-1,b),at(1,b),at(1,t),at(-1,t)];
      };
      const wall=tile(.61,10.62,13.67,0),rim=tile(.61,10.62,13.67,.122);
      const lip=tile(.515,10.71,13.58,.122),fill=tile(.515,10.71,13.58,.07);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        m.face(wall[j],wall[k],rim[k],rim[j],0xb4b6ad);
        m.face(rim[j],rim[k],lip[k],lip[j],0xcdcdc3);
        m.face(lip[j],lip[k],fill[k],fill[j],0x979992);
      }
      swatch(m,fill,0xd5d6d1,TEX.ryomyong,[184,139,249,249]);
      m.box(0,3.17,1.29,.26,10.55,10.66,0xb4b5af);
    });
  }
  halo(m);
  lantern(m);
}

// A public viewing terrace sits above the exhibition hall footprint
// w219208346. Its outer approach stair is estimated from the service loop.
export function wsLookout(m) {
  const y=5.26, stone=0xd6d4c9;
  m.box(0,0,29.8,49.42,-2.9,4.31,stone,TEX.stone,1.1,.63);
  m.box(0,0,30.18,49.84,-1.6,.68,0xaaa99f,TEX.stone,1.25,.68);
  // The lower windows are inferred. Keep the broad stone returns and
  // existing stair and canopy outlines beneath the public roof terrace.
  for(const s of sides) {
    const wall=s*14.99;
    if(m.near) {
      for(let i=-6;i<=6;i++)m.box(s*15.06,i*3.15-1.1,.27,.43,.62,4.34,stone);
      for(let i=0;i<12;i++){
        const z=(i-6)*3.15-1.1;
        swatch(m,[[wall,.95,z+.185],[wall,.95,z+2.965],[wall,3.86,z+2.965],[wall,3.86,z+.185]],
          0xe3e6e0,TEX.screen,[5,5,111,179]);
      }
      m.box(s*15.01,-1.1,.33,38.54,.83,1.01,0xc1c3bb);
    }else m.face([wall,.95,-20],[wall,.95,17.8],[wall,3.86,17.8],[wall,3.86,-20],0x65747a);
    for(let i=-3;i<=3;i++) {
      const x=i*3.72,z=s*24.79;
      if(s===1&&!i)continue;
      swatch(m,[[x-1.31,1.18,z],[x+1.31,1.18,z],[x+1.31,3.75,z],[x-1.31,3.75,z]],
        0xf1eee5,TEX.screen,[5,5,111,179]);
      if(m.near){
        m.box(x,s*24.82,2.88,.43,1.04,1.22,stone);
        m.box(x,s*24.82,2.88,.43,3.7,3.91,stone);
      }
    }
  }
  m.box(0,24.98,4.7,1.28,.23,3.45,0x4d666f);
  m.box(0,25.3,6.44,3.35,3.43,3.85,0xc0c2bd);
  if(m.near){
    for(const x of [-2.28,-1.07,0,1.07,2.28])m.box(x,25.65,.09,.12,.44,3.44,0xbfc4bf);
    m.box(0,25.65,4.63,.12,.45,.64,0x90948f);
    m.box(0,25.65,4.62,.12,2.8,2.9,0xbec5bf);
    m.box(0,26.98,6.48,.075,3.5,3.84,0xd8d9ce);
    for(const s of sides)m.beam([s*.14,1.36,25.735],[s*.14,1.8,25.735],.052,0xc5c9c2);
  }
  m.rect(0,24.98,4.7,1.28,3.45);
  m.rect(0,25.3,6.44,3.35,3.85,3.43);
  for(const s of sides){
    m.box(s*2.73,26.35,.26,.32,.21,3.5,stone);
    m.rect(s*2.73,26.35,.26,.32,3.5);
  }
  for(let i=0;i<3;i++)platform(m,0,27.02-i*.55,6.5,.55,-.3,(i+1)*.15,concrete,stone);
  platform(m,0,0,30.7,50.28,4.31,y,0xb5b9b7,0xe0dcd1,2.25);
  m.frame(0,-4.9,0,()=>lighthouse(m));
  const x=16.92,z=16,d=12,steps=31;
  if(!m.near){
    m.box(x,z+1.6,3.16,3.2,-.32,y,concrete);
    // Retain the thin skyline shown in photographs from below the deck.
    const rail=(a,b)=>along(m,a,b,l=>{
      m.beam([-l/2,y+1.09,0],[l/2,y+1.09,0],.074,0xc7c7be);
      const n=Math.ceil(l/4.8);
      for(let i=0;i<=n;i++){
        const u=l*(i/n-.5);
        m.face([u-.04,y,0],[u+.04,y,0],[u+.04,y+1.09,0],[u-.04,y+1.09,0],0x9ba2a1);
      }
    });
    for(const s of sides)rail([-15.2,s*24.98],[15.2,s*24.98]);
    rail([-15.2,-24.98],[-15.2,24.98]);
    rail([15.2,-24.98],[15.2,z]);
    rail([15.2,z+3.2],[15.2,24.98]);
    const a=x-1.58,b=x+1.58;
    m.tri([b,0,z-d],[b,0,z],[b,y,z],concrete);
    m.face([b,0,z-d],[a,0,z-d],[a,y,z],[b,y,z],stone);
    return;
  }
  m.box(0,0,30.76,50.34,5.13,5.22,0xbab9af);
  // Only the landing's inner edge interrupts the perimeter rail.
  for(const s of sides)handrail(m,[-15.2,s*24.98],[15.2,s*24.98],y);
  handrail(m,[-15.2,-24.98],[-15.2,24.98],y,y,3);
  handrail(m,[15.2,-24.98],[15.2,z],y,y,1);
  handrail(m,[15.2,z+3.2],[15.2,24.98],y,y,2);
  platform(m,x,z+1.6,3.16,3.2,-.32,y,concrete,stone,1.35);
  for(let i=0;i<steps;i++){
    const t=y*(i+1)/steps;
    platform(m,x,z-d+(i+.5)*d/steps,3.16,d/steps,-.31,t,concrete,i%2?stone:0xd0cfc6);
  }
  for(const u of [x-1.49,x+1.49])handrail(m,[u,z-d],[u,z],.12,y);
  handrail(m,[x+1.49,z],[x+1.49,z+3.2],y,y,1);
  handrail(m,[x+1.49,z+3.2],[15.2,z+3.2],y,y,3);
}

// Three navigation chambers and two banks of floodgates between Pido and
// the southern shore. Heights here are absolute, the model origin is sea level.
const deck=6.5, quay=6.42, navy=0x244e6f, rust=0x745743, salt=0xc3beaf;

// Consecutive joint stations are [z, road x, rail x]. Fit a narrow shared
// carriageway to the surveyed swing bridge w722736307. The approaches meet
// the surviving OSM roads at z=-432.44 and 362.96, tracks at -414.63 and
// 363.74. Where the mapped centre lines overlap the track eases outboard.
const joints=[
  [-432.44,18.43,27.68],[-414.63,18.05,27.68],[-398,17.81,27.06],
  [-302,16.98,25.15],[-206,16.13,22.4],[-110,15.29,20.38],
  [-62,14.88,19.47],[-43.1,14.71,19.02],[45.78,14.14,19.61],
  [64,13.81,19.73],[144,12.36,20.27],[224,10.91,20.81],
  [304,9.45,21.35],[322,9.33,21.32],[334.5,9.31,21.23],
  [362.96,9.27,21.09],[363.74,9.27,21.04]
];

function roadDeck(m) {
  for(let i=1;i<joints.length;i++) {
    const [z,x,u]=joints[i-1],[a,b,v]=joints[i];
    const span=z===-43.1, over=span || z===322;
    const left=x-5.34, right=u+2.73, l=b-5.34, r=v+2.73;
    const paint=(x1,x2,x3,x4,h,c)=>m.face([x1,h,z],[x3,h,a],[x4,h,a],[x2,h,z],c);
    const h=over?4.73:4.98;
    paint(left,right,l,r,h,0x615f57);
    paint(left,right,l,r,deck,over?0x888a85:concrete);
    for(const [p,q] of [[left,l],[right,r]]) {
      m.face([p,h,z],[q,h,a],[q,deck,a],[p,deck,z],over?0x52636a:0x959081);
      if(over)m.beam([p,6.18,z],[q,6.18,a],.28,0x93a4a4);
    }
    if(z<362.96)paint(x-3.15,x+3.15,b-3.15,b+3.15,deck+.02,0x736f66);
    if(z>=-414.63){
      paint(u-1.22,u+1.22,v-1.22,v+1.22,deck+.04,0x494740);
      for(const s of sides) {
        const offset=s*.718;
        m.beam([u+offset,6.86,z],[v+offset,6.86,a],.124,0x96938b);
        if(m.near)m.beam([u+offset,6.74,z],[v+offset,6.74,a],.138,0x665548);
      }
    }

    // Follow the varying width closely enough that feet never drift out
    // across the water between consecutive bridge joints.
    const steps=Math.ceil((a-z)/16);
    for(let j=0;j<steps;j++){
      const p=mix([left,right,z],[l,r,a],j/steps),q=mix([left,right,z],[l,r,a],(j+1)/steps);
      const w=(p[1]-p[0]+q[1]-q[0])/2;
      m.tread((p[0]+p[1]+q[0]+q[1])/4,(p[2]+q[2])/2,w,q[2]-p[2]+.04,deck);
    }
    if(!m.near)continue;
    if(z>=-414.63) {
      const n=Math.max(1,Math.round((a-z)/.94));
      for(let k=0;k<n;k++) {
        const t=(k+.5)/n, p=u+(v-u)*t, j=z+(a-z)*t;
        m.face([p-1.21,6.68,j+.135],[p+1.21,6.68,j+.135],[p+1.21,6.68,j-.135],[p-1.21,6.68,j-.135],
          k%3?0x726756:0x645c4e);
      }
    }
    if(a<=-398 || z>=334.5)continue;
    m.beam([x-3.22,6.56,z],[b-3.22,6.56,a],.18,0xc2b9a6);
    if(!over && !(z>=-62 && a<=64) && z<304){
      // Paired concrete beams between the track and the carriageway.
      for(const y of [6.88,7.24])m.beam([x+3.38,y,z],[b+3.38,y,a],.12,salt);
      const n=Math.ceil((a-z)/3.8);
      for(let j=0;j<n;j++){
        const t=j/n,p=x+(b-x)*t+3.38,k=z+(a-z)*t;
        m.beam([p,6.49,k],[p,7.35,k],.16,salt);
      }
      along(m,[x+3.38,z],[b+3.38,a],len=>m.rect(0,0,len,.18,7.35));
    }
  }
  // Leave gaps at the central pivot and service quays.
  for(const [a,b] of [[-41,-13],[7.4,44.4],[322,334.5]]) {
    const x=a>300?9.33:14.43;
    for(const p of [x-5.1,x+(a>300?14.21:7.85)]) {
      if(m.near)handrail(m,[p,a],[p,b],deck);
      else m.beam([p,deck+1,a],[p,deck+1,b],.15,iron);
      m.beam([p,4.84,a],[p,4.84,b],.34,iron);
    }
  }
  m.disc(16,-2.6,6.74,-1.5,5.31,iron,20);
  m.disc(16,-2.6,7.03,4.7,5.3,0x91a2a1,20);
  if(m.near)for(const [x,z] of [[14.71,-43.1],[14.14,45.78]]) {
    m.box(x,z,10.16,.18,deck+.02,deck+.06,iron);
    m.box(x-4.99,z,.54,.64,deck,7.27,0x7a7667);
    m.beam([x-4.99,7.22,z],[x-4.99,10.27,z],.15,iron);
    m.box(x-4.99,z,.47,.39,9.8,10.83,iron);
    m.box(x-4.99,z,.29,.45,9.9,10.19,0x4f9377);
    m.box(x-4.99,z,.29,.45,10.43,10.72,0x80372f);
  }
}

function gatePier(m,z) {
  // On the seaward side a stepped haunch supports the winding house.
  const profile=[[-3.2,-1.5],[-3.2,5.5],[-2.56,8.52],[-.46,11.84],
    [2.65,11.84],[2.65,7.54],[6.25,7.54],[6.25,-1.5]];
  const v=(i,s)=>[profile[i][0],profile[i][1],z+s*1.79];
  for(let i=0;i<profile.length-1;i++) {
    const j=i+1;
    m.face(v(i,-1),v(i,1),v(j,1),v(j,-1),tint(salt,.9+.04*(i%3)));
    if(!i)continue;
    for(const s of sides)m.tri(v(0,s),v(i,s),v(j,s),0x9c978b);
  }
  m.box(15.7,z,20.84,3.55,-1.56,5.17,0x8c887f);
  m.box(5.34,z,5.5,4.06,7.42,13.38,0xb7b0a0);
  if(m.near) {
    m.box(5.34,z,5.75,4.32,13.35,13.58,0xd5cdb9);
    m.box(-4.02,z,2.08,3.38,-1.68,2.28,0x938e85);
    m.beam([-3.25,5.48,z],[-2.65,8.56,z],.17,0x918a79);
    m.beam([-2.65,8.56,z],[-.49,11.89,z],.17,0x918a79);
  }
}

function floodgates(m,a,b,n) {
  const d=(b-a)/n, c=(a+b)/2;
  // 36 outlet bays in total (AKS E0028276). The split between the two
  // groups is estimated from their shoreline extents and the roof view.
  for(let i=0;i<=n;i++)gatePier(m,a+i*d);
  m.box(5.75,c,1.14,b-a,-1.46,6.4,0x454744);
  m.box(5.77,c,4.5,b-a,8.74,12.94,0xb5b0a6);
  m.box(-4.49,c,1.98,b-a,3.86,5.02,0xb9b5ab);
  // Long edge first. Once quantised in world coordinates, a heading
  // derived from the narrow edge can send the far end off the catwalk.
  m.frame(-4.49,c,PI/2,()=>m.tread(0,0,b-a+.24,1.98,5.02));
  m.rect(2.49,c,11.37,b-a+3.6,13.59);
  if(m.near)handrail(m,[-5.34,a],[-5.34,b],5.02);
  for(let i=0;i<n;i++){
    const z=a+(i+.5)*d, w=d-3.92;
    m.box(4.09,z,.62,w,5.12,7.14,0x514f45);
    if(!m.near)continue;
    // Alternating slot windows, raised concrete mullions, dark pivot arms.
    const low=9.98,high=12.81;
    for(let j=-2;j<=2;j++){
      const p=z+w*j/5;
      m.face([3.49,low,p-.37],[3.49,low,p+.37],[3.49,high,p+.37],[3.49,high,p-.37],0x3e5357);
      m.beam([3.41,12.86,p],[7.97,12.86,p],.21,0xcac6b9);
    }
    for(const s of sides){
      const t=z+s*(d/2-2.48);
      m.beam([.84,9.78,t],[3.66,5.31,t],.48,iron);
      m.beam([1.24,7.06,t],[3.66,5.31,t],.24,rust);
      m.beam([1.12,9.2,t],[1.12,9.2,t+s*.98],.88,0x5e564b,8);
    }
    m.beam([3.6,8.76,z-w/2],[3.6,8.76,z+w/2],.27,0x80776a);
  }
}

// Twin silhouettes in the 2012, 2013 and 2015 views across the water.
// The southern tower follows w224333889. Through the four white fins, a
// two-pane window strip stands apart from the dark blue corner panels.
const towerPanes=[119,5,176,251],towerGlazing=[183,6,251,122];
const towerNeck=[182,134,251,177],towerTile=[4,188,112,250],towerMetal=[183,191,251,249];
function towerPier(m) {
  const b=6.67,h=26.57,white=0xe5e4dd;
  m.disc(0,0,3.78,quay,b,0x83898b,m.near?16:8);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    // The seam with the next face falls on the bevel, away from the glass.
    const panel=(x,z,u,v,c)=>m.face([x,b,z],[u,b,v],[u,h,v],[x,h,z],c);
    const window=(y,t)=>swatch(m,[[-.79,y,3.12],[.79,y,3.12],[.79,t,3.12],[-.79,t,3.12]],
      0xffffff,TEX.screen,towerPanes);
    if(!m.near){
      panel(-1.83,3.28,1.83,3.28,white);
      panel(1.83,3.28,3.28,1.83,0x214866);
      swatch(m,[[-.79,9.76,3.32],[.79,9.76,3.32],[.79,h,3.32],[-.79,h,3.32]],
        0xffffff,TEX.screen,towerPanes);
      return;
    }
    panel(1.83,3.28,1.99,3.12,0xb7c1c1);
    panel(1.99,3.12,3.12,1.99,0x204768);
    panel(3.12,1.99,3.28,1.83,0xbdc6c4);
    for(const s of sides){
      panel(.79*s,3.28,1.83*s,3.28,white);
      panel(.79*s,3.12,.79*s,3.28,0x96a2a4);
      m.box(s*1.66,3.29,.27,.07,b,h,0xd6d6d2);
      m.box(s*1.25,3.21,1.06,.34,b,7.07,0xd5d6d2);
    }
    m.face([-.79,b,3.12],[.79,b,3.12],[.79,9.76,3.12],[-.79,9.76,3.12],0xcbceca);
    window(9.76,18.16);window(18.16,h);
    m.box(0,3.21,1.64,.3,9.58,9.76,0xdedfd8);
    m.box(0,3.13,.067,.096,9.74,h,0x929d9f);
    for(const y of [12.91,16.06,19.21,22.36,25.51])
      m.box(0,3.14,1.59,.081,y-.035,y+.035,0x9da5a6);
  });
}

function controls(m,x,z) {
  m.frame(x,z,0,()=>{
    const n=m.near?28:10,cream=0xe5e3db,steel=0x648091;
    const at=(i,r,y)=>[r*cos(i*TAU/n),y,r*sin(i*TAU/n)];
    const tier=(r,b,u,t,c,patch)=>{
      for(let i=0;i<n;i++){
        const p=[at(i,r,b),at(i+1,r,b),at(i+1,u,t),at(i,u,t)];
        if(patch)swatch(m,p,c,TEX.screen,patch);
        else m.face(...p,c);
      }
    };
    towerPier(m);
    m.rect(0,0,6.63,6.63,26.69);
    for(let i=0;i<n;i++)m.tri([0,26.57,0],at(i,4.04,26.57),at(i+1,4.04,26.57),0xa9acaa);
    tier(4.04,26.57,4.23,27.82,cream);
    if(m.near)tier(4.23,27.82,4.16,28.01,0x869497);
    tier(4.16,m.near?28.01:27.82,3.63,28.02,steel);
    tier(3.63,28.02,3.67,29.34,0xffffff,towerNeck);
    tier(3.67,29.34,6.44,29.98,0xbbbeb8);
    tier(6.44,29.98,7.08,31.41,0xf4f3ee,towerTile);
    if(m.near)tier(7.08,31.41,6.9,31.52,0x778287);
    tier(m.near?6.9:7.08,m.near?31.52:31.41,7.7,33.34,0xffffff,towerGlazing);
    if(m.near)tier(7.7,33.34,7.82,33.47,0x526470);
    tier(m.near?7.82:7.7,m.near?33.47:33.34,7.26,34.97,0xfffdf7,towerTile);
    tier(7.26,34.97,7.24,35.13,0x455760);
    tier(7.24,35.13,3.3,35.59,0xb7cbce,towerMetal);
    if(m.near)tier(3.3,35.59,3.12,35.86,cream);
    tier(m.near?3.12:3.3,m.near?35.86:35.59,3.04,37.2,0xd4e1e7,towerNeck);
    tier(3.04,37.2,3.7,37.43,0xb3b7b3);
    tier(3.7,37.43,3.71,38.04,cream);
    tier(3.71,38.04,3.07,38.08,0xd3d7d2);
    tier(3.07,38.08,1.56,39.59,0xe1f1dc,towerMetal);
    tier(1.56,39.59,.31,39.71,0xa4b8ae);
    m.disc(0,0,.31,39.71,40,0x7d8786,6);
    if(!m.near)return;
    for(let i=0;i<n;i++){
      m.beam(at(i,6.92,31.49),at(i,7.72,33.39),.067,0x71868e);
      m.beam(at(i,7.24,35.14),at(i,3.23,35.64),.073,0x8b9d9e);
    }
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      for(const s of sides){
        const u=s*.31;
        m.face([u-.24,38.32,2.87],[u+.24,38.32,2.87],[u+.24,38.76,2.43],[u-.24,38.76,2.43],0x344b54);
      }
    });
  });
}

// Shallow rectangular surrounds, recessed six-light windows and paired
// pilasters under a deep white cornice. End walls are inferred.
function quayWindow(m,x,z,w) {
  const at=(s,y,d)=>[x+s*w,y,z+d];
  const pane=[at(-.28,8.12,.044),at(.28,8.12,.044),at(.28,11.26,.044),at(-.28,11.26,.044)];
  const reflection=x>0?[111,5,5,179]:[5,5,111,179];
  swatch(m,pane,tint(0xf3f4f1,.926+.12*noise(77*x+z)),TEX.screen,reflection);
  if(!m.near)return;
  const face=[at(-.477,7.42,.178),at(.477,7.42,.178),at(.477,11.98,.178),at(-.477,11.98,.178)];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const lip=k=>[pane[k][0],pane[k][1],z+.178];
    const back=k=>[face[k][0],face[k][1],z];
    m.face(face[i],face[j],lip(j),lip(i),0xe1e1db);
    m.face(lip(i),lip(j),pane[j],pane[i],i===0?0xf1f0e9:0x979e9f);
    m.face(face[i],face[j],back(j),back(i),0xb5b8b4);
  }
}

function office(m,x,z) {
  m.frame(x,z,0,()=>{
    const c=0xd2d4d0;
    m.box(0,0,23.2,13,quay,7.05,0x9c9c92);
    m.box(0,0,22.98,12.7,7.05,13.19,c);
    m.rect(0,0,23.2,13,13.72);
    m.box(0,0,23.5,13.27,12.94,13.67,chalk,0,3,3,0xabaea9);
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      const half=i%2?1:2,w=i%2?2.82:3.12,z=i%2?11.49:6.35;
      const span=w*(2*half+1);
      for(let k=-half;k<=half;k++)quayWindow(m,k*w,z,w);
      if(!m.near)return;
      m.box(0,z+.065,span+.26,.54,12.16,12.56,0xe3e2dc);
      m.box(0,z+.23,span+.21,.16,12.08,12.16,0xa8afad);
      m.box(0,z+.13,i%2?13:23.49,.24,13.67,14.12,c);
      for(const s of sides)m.box(s*(span/2+.23),z+.06,.42,.29,i===2&&s<0?9.52:7.04,13.94,0xe0e0d9);
    });
    if(!m.near)return;
    for(const s of sides)for(const t of sides){
      m.box(s*10.22,t*6.18,1.98,.87,6.85,13.35,0xdbddd8);
      m.box(s*10.22,t*6.18,2.21,1.18,12.99,13.67,chalk);
      for(const y of [8,10.86,12.05])m.box(s*10.22,t*6.59,1.98,.074,y,y+.046,0xb4b8b3);
    }
    m.box(8.46,-6.4,1.41,.22,6.55,9.28,0x60696b);
    m.box(8.46,-6.57,1.77,.76,9.32,9.53,chalk);
    for(const a of [-7,-4,5]){
      m.box(a,.3,1.63,1.94,13.64,14.38,0xc3c3b6);
      m.box(a,.3,1.98,2.37,14.37,14.54,chalk);
    }
  });
}

function bollard(m,x,z) {
  m.box(x,z,.67,.62,quay,6.58,0x767469);
  m.disc(x,z,.227,6.58,6.95,0x3b4141,6);
  m.box(x,z,.81,.46,6.93,7.12,iron);
}

function quayLight(m,x,z) {
  m.disc(x,z,.28,quay,7.34,0x575e61,6);
  m.beam([x,7.1,z],[x,13.84,z],.16,iron);
  m.box(x,z,1.66,.36,13.72,13.91,0x697677);
  for(const s of sides)m.box(x+s*.61,z,.41,.32,13.54,13.73,0xf2e7bb);
}

function harbour(m,x,z,w,d,edges) {
  platform(m,x,z,w,d,-1.24,quay,0x999588,0xc3baa6);
  for(const s of edges){
    const a=z+s*d/2;
    m.box(x,a,w,.54,5.96,quay+.04,salt);
    if(!m.near)continue;
    // Dark tidal band and rubber fenders below the mooring bollards.
    const v=a+s*.075;
    m.face([x-w/2,-.18,v],[x+w/2,-.18,v],[x+w/2,1.02,v],[x-w/2,1.02,v],0x6d6e64);
    const n=Math.floor(w/21);
    for(let i=0;i<n;i++){
      const p=x+w*((i+.5)/n-.5);
      if(p>-21 && p<32)continue;
      m.box(p,a,.19,.21,-.94,6.04,0x756f62);
      bollard(m,p,a-s*1.06);
      if(i%3===1)quayLight(m,p+3,a-s*3.2);
      if(i%2===0){
        const ring=(k,r)=>[p+r*cos(k*PI/4),3.63+r*sin(k*PI/4),v+s*.27];
        m.beam([p,5.99,v+s*.18],[p,4.46,v+s*.27],.079,iron);
        for(let k=0;k<8;k++)m.face(ring(k,.53),ring(k,.94),ring(k+1,.94),ring(k+1,.53),0x343735);
      }
    }
  }
}

function mitre(m,x,a,b,s) {
  const z=(a+b)/2;
  for(const u of [a,b])along(m,[x,u],[x+s*(b-a)*.105,z],l=>{
    m.box(0,0,l+.18,1.73,-1.28,5.5,0x525756);
    m.box(0,0,l+.22,2.16,5.5,6.37,0x787b73);
    m.tread(0,0,l+.22,2.16,6.37);
    if(!m.near)return;
    for(const y of [1.17,4.21])m.box(0,0,l+.21,2.13,y,y+.26,rust);
    handrail(m,[-l/2,.94],[l/2,.94],6.37);
    for(let i=-2;i<=2;i++)m.box(i*l/5,0,.24,1.94,.1,5.53,0x757364);
  });
}

// Slender open supports on the approach dolphins beyond the chamber walls.
function breakwater(m,x,z,w) {
  platform(m,x,z,w,7.22,4.78,quay,concrete,0xb7af9e);
  const n=Math.round(w/19);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    m.box(u,z,2.54,6.97,-1.94,4.84,0x89857c);
    if(m.near){
      m.box(u,z,4.8,7.39,3.99,5.44,0xa3a094);
      bollard(m,u,z-2.1);
    }
  }
}

// A moored bulk carrier recalls the low dark hull, white wheelhouse and
// ribbed hatch covers visible between the control towers in August 2012.
function freighter(m) {
  const shape=[[-38,4.4],[-31,7.2],[25,7.2],[34,4.44],[40,0],[34,-4.44],[25,-7.2],[-31,-7.2],[-38,-4.4]];
  const at=(k,h,f)=>[shape[k][0]*f,h,shape[k][1]*f];
  for(let i=0;i<shape.length;i++){
    const j=(i+1)%shape.length;
    m.face(at(i,-1,.89),at(j,-1,.89),at(j,1.76,.97),at(i,1.76,.97),0x884633);
    m.face(at(i,1.76,.97),at(j,1.76,.97),at(j,5.21,1),at(i,5.21,1),0x2b404d);
    m.tri([0,5.21,0],at(i,5.21,1),at(j,5.21,1),0x817c71);
  }
  m.block(shape,5.21);
  m.box(5,0,44,11.36,5.19,6.52,0x475a5e);
  m.box(-26,0,12,10.6,5.21,10.22,0xe6e6df,TEX.office,3,2.5);
  m.rect(-26,0,12,10.6,13.24);
  m.box(-23.6,0,7.5,13.04,10.16,12.75,0xecece8,TEX.office,2.11,2.45);
  m.box(-23.6,0,7.8,13.52,12.75,13.14,chalk);
  m.box(-30.54,0,3.14,3.54,9.64,13.45,0x4e6367);
  m.box(-30.54,0,3.14,3.54,13.45,14.3,0xa0442e);
  for(const x of [-23.6,31.4]){
    const y=x<0?20.3:14.74;
    m.beam([x,5.21,0],[x,y,0],.23,0xd3d3c9);
    m.beam([x,y-2.66,-2.69],[x,y-2.66,2.69],.17,0xb2b8b1);
    if(m.near)for(const s of sides)m.beam([x,y-2.5,0],[x+s*3,5.21,s*4.1],.045,iron);
  }
  if(m.near) {
    for(let i=0;i<18;i++)m.box(5+(i-8.5)*2.42,0,2.18,11.05,6.5,6.78,0xa9b3b2);
    for(const s of sides) {
      handrail(m,[-28,s*6.91],[26,s*6.91],5.21);
      m.beam([s*31,5.36,-5.3],[s<0?-30.38:37,6.96,-19.91],.1,0x71634f);
    }
  }
}

function outletBank(m,x,z,u,v,count) {
  const l=hypot(u-x,v-z);
  m.frame(x-14.14,z,Math.atan2(x-u,v-z),()=>{
    floodgates(m,0,l,count);
    for(const s of sides) {
      // Landing steps tie each lower seaward catwalk into both quays.
      for(let i=0;i<7;i++){
        const a=(s<0?0:l)-s*(i+.5)*.36;
        platform(m,-4.49,a+(i?0:s*.08),1.98,i?.36:.52,5,quay-(i+1)*(quay-5.02)/8,concrete,salt);
      }
    }
  });
}

export function wsLocks(m) {
  // The upper deck connects the two abutments through the swing bearing
  // of w722736307. The quay extents follow the three mapped water cuts.
  roadDeck(m);
  outletBank(m,17.81,-398,14.88,-62,21);
  outletBank(m,13.81,64,9.45,304,15);
  harbour(m,17,-414,64,32,[]);
  harbour(m,-5.5,-51.1,261,21.8,[1]);
  harbour(m,-25,-3.3,292,20.9,sides);
  harbour(m,-25,54.1,292,19.8,[-1]);
  harbour(m,8,313,226,18,[1]);
  harbour(m,8,346.25,226,23.5,[-1]);
  for(const [a,b,start,end] of [[-40.2,-13.75,-124,109],[7.15,44.2,-151,111],[322,334.5,-95,112]]) {
    mitre(m,start,a,b,1);
    mitre(m,end,a,b,-1);
  }
  for(const [x,z] of [[-107,-75],[106,-75],[-137,77],[101,77]]) {
    harbour(m,x,z,39,26,[]);
    office(m,x,z);
  }
  breakwater(m,-227,-3.3,112);
  breakwater(m,213,-3.3,184);
  controls(m,-9,-3.1);
  controls(m,-9.53,342.91);
  m.frame(-62,26,0,()=>freighter(m));
}
