// Pakyon valley. The Kaesong visitor map and photographs, pp. 38 to 46,
// identify the north gate and distinguish the two temple sites. The stair
// alignments, rock profiles and unseen elevations are interpretations.
import { PI, TAU, DEG, sin, cos, tint, mix, TEX } from './model-kit.mjs';

const sides=[-1,1], ivory=0xeee3cd, timber=0x614332, red=0x843e2e, ink=0x3d2920;
const jade=0x356257, tile=0x525858, ash=0x9c9383, stone=0xbfb6a4, earth=0xc2ac89;
const art={
  flower:[4,5,40,121], screen:[46,5,82,121], tablet:[87,4,165,31],
  beam:[87,34,165,53], eave:[87,56,165,75], soffit:[87,78,165,123],
  poem:[169,4,201,122], water:[205,5,243,121], wick:[247,116,252,122]
};
function patch(m,a,b,c,d,key,tone=0xffffff){
  const [l,t,r,h]=art[key], uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,tone,TEX.dorm,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
function panel(m,x,z,w,y,h,key,c){
  const a=x-w/2,b=x+w/2;
  patch(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],key,c);
}
function slab(m,x,z,w,d,bottom,y,c=stone){
  m.box(x,z,w,d,bottom,y,ash,m.near?TEX.stone:0,.94,.46,c);
  m.tread(x,z,w,d,y);
}
function flag(m,x,z,w,d,y,c=stone){
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,p=z+d/2,q=z-d/2;
  m.wall([a,y,p],[b,y,p],[a,y,q],[b,y,q],c,TEX.paving,w/.84,d/.66);
}
// Local +Z points downhill. Each nosing shares its endpoints with its
// footprint to avoid fissures at the junctions of differently rotated runs.
function steps(m,x,z,w,d,low,high,n,depth=1.1){
  const a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,low,z+d],[b,low,z+d],[b,high,z],[a,high,z],stone);
  }else for(let i=0;i<n;i++){
    const y=high-(high-low)*i/n,t=y-(high-low)/n,p=z+i*d/n,q=z+(i+1)*d/n;
    m.face([a,y,q],[b,y,q],[b,y,p],[a,y,p],i%2?0xbbaf9a:stone);
    m.face([a,t,q],[b,t,q],[b,y,q],[a,y,q],i%3?ash:0x8e8576);
    m.tread(x,(p+q)/2,w,q-p,y);
    if(w>2&&i%3!==0){
      const k=x+w*(i%4-1.5)*.097;
      m.face([k,y+.016,q],[k+.024,y+.016,q],[k+.024,y+.016,p],[k,y+.016,p],ash);
    }
  }
  for(const u of [a,b]){
    m.face([u,low-depth,z+d],[u,low,z+d],[u,high,z],[u,high-depth,z],ash);
    if(m.near)m.beam([u,low+.08,z+d],[u,high+.08,z],.17,0xb4a792);
  }
}
// Low poly granite, root balls and foliage share the same irregular facets.
function crag(m,x,z,rx,rz,y,h,c,seed=0,n=6){
  const point=(i,k)=>{
    const a=TAU*i/n+.12*k+.18*seed,j=sin(a*3+seed),r=[.82,1,.64][k]*(1+.12*j);
    return [x+rx*(r*cos(a)+k*.079*sin(seed)),y+h*([0,.49,.85][k]+.09*j),z+rz*(r*sin(a)+k*.081*cos(seed))];
  };
  const a=[x,y+h,z],b=[x,y-h*.05,z];
  for(let i=0;i<n;i++){
    const u=point(i,0),v=point(i+1,0),p=point(i,1),q=point(i+1,1);
    if(!m.near){
      m.tri(a,p,q,c);
      m.tri(b,q,p,tint(c,.79));
      continue;
    }
    const s=point(i,2),t=point(i+1,2);
    m.tri(b,v,u,tint(c,.64));
    m.face(u,v,q,p,tint(c,.79+.065*sin(i+seed)));
    m.face(p,q,t,s,tint(c,.97+.084*cos(i+seed)));
    m.tri(a,s,t,tint(c,1.09));
  }
}
function boulder(m,x,z,w,d,y,h,c,k=0){
  crag(m,x,z,w,d,y-.32,h+.32,c,k);
  if(h>.6)m.rect(x,z,w*1.46,d*1.43,y+h);
}
function bush(m,x,z,r,y,c,k){
  if(m.near)crag(m,x,z,r,r*.8,y-.16,r*1.26,c,k,5);
}
function tree(m,x,z,y,h,k,old=false,pine=false){
  const r=h*(old ? .049 : .019),lean=sin(k)*h*.053,c=pine?0x34513c:[0x526937,0x58703e,0x405e39,0x446443][k%4];
  const p=[x+lean,y+h*.49,z];
  m.beam([x,y-1,z],p,r*1.54,0x604934,5);
  m.rect(x,z,r*1.86,r*1.86,y+h*.41);
  if(!m.near){
    crag(m,x+lean,z,h*.38,h*.34,y+h*.37,h*.65,c,k);
    return;
  }
  if(old){
    m.ring(x,z,r*1.6,r*1.6,y-.12,r*.87,r*.87,y+h*.28,0x705139,9,null);
    for(let j=0;j<7;j++){
      const a=j*TAU/7+k;
      m.beam([x+r*.79*cos(a),y+1.6,z+r*.79*sin(a)],[x+r*3.7*cos(a),y-.02,z+r*3.7*sin(a)],r*.45,0x614a37,5);
    }
  }
  for(let i=0;i<4;i++){
    const a=k+2.15*i,w=i===3?0:h*.21;
    const u=x+lean+w*cos(a),v=z+w*sin(a),s=y+h*(.56+.095*i);
    m.beam(p,[u,s,v],r*.63,0x594534,4);
    crag(m,u,v,h*.263,h*.25,s-h*.08,h*(pine ? .215 : .32),tint(c,.89+i*.066),k+i,5);
  }
}

// Nested courses share the same lifted corners. A full hip closes to a
// short ridge, a pavilion exposes a timber gable above the lower courses.
function roof(m,w,d,y,rise,kind='gable'){
  const a=w/2,b=d/2,stop=kind==='hip'?1:kind==='gable'?0:.56;
  const cut=stop*Math.min(b*.84,a*.72),lift=Math.min(.68,rise*(stop ? .244 : .099));
  const span=t=>a-(stop?cut*Math.min(1,t/stop):0);
  const base=t=>y+rise*(.39*t+.61*t*t);
  const e=(u,t)=>lift*Math.abs(u)**4*(1-.72*t);
  const point=(s,u,t)=>[u*span(t),base(t)+e(u,t),s*b*(1-t)];
  const edge=(s,u,t)=>[s*span(t),base(t)+e(1,t)*((1-t/stop)*Math.abs(u)**4+t/stop),u*b*(1-t)];
  const lower=([x,h,z],dy)=>[x,h-dy,z];
  const rows=m.near?[0,.28,.56,1]:stop===.56?[0,.56,1]:[0,1];
  const n=m.near?Math.max(4,Math.ceil(w/5)*2):2;
  function lip(p,q,r,s){
    const u=lower(p,.26),v=lower(q,.26),inner=([x,h,z])=>[x,Math.min(y-.18,h-.39),z];
    patch(m,u,v,q,p,'eave');
    patch(m,u,v,inner(s),inner(r),'soffit');
  }
  for(const s of sides){
    for(let j=1;j<rows.length;j++){
      const t=rows[j-1],v=rows[j];
      for(let i=0;i<n;i++){
        const l=2*i/n-1,r=l+2/n;
        const p=point(s,l,t),q=point(s,r,t),u=point(s,l,v),k=point(s,r,v);
        m.face(p,q,k,u,tint(tile,.96+.17*t),m.near?TEX.tile:0);
        if(m.near&&j===1)lip(p,q,u,k);
      }
      if(t<stop){
        const count=m.near?4:2;
        for(let i=0;i<count;i++){
          const l=2*i/count-1,r=l+2/count;
          const p=edge(s,l,t),q=edge(s,r,t),u=edge(s,l,v),k=edge(s,r,v);
          if(v===1)m.tri(p,q,k,tile,m.near?TEX.tile:0);
          else m.face(p,q,k,u,tile,m.near?TEX.tile:0);
          if(m.near&&j===1)lip(p,q,u,k);
        }
      }
      for(const f of sides){
        const p=point(f,s,t),q=point(f,s,v);
        if(t>=stop){
          const g=point(1,s,stop),k=[g[0],g[1]-.24,0];
          m.tri(k,p,q,red);
          if(t===stop)m.tri(p,lower(p,.24),k,timber);
          if(m.near)m.beam(lower(p,.13),lower(q,.13),.14,ivory);
        }
        if(m.near)m.beam(p,q,.196,stop&&t<stop?0x939488:tile);
      }
    }
    if(!m.near)continue;
    const high=point(1,s,1),p=point(1,s,stop);
    if(stop!==1){
      m.beam([p[0],p[1]-.2,0],high,.19,red);
      m.beam([p[0],p[1]-.2,p[2]], [p[0],p[1]-.2,-p[2]],.18,ink);
    }
    m.beam(high,[high[0]+s*.19,high[1]+.23,0],.217,tile);
  }
  if(!m.near)return;
  for(let i=0;i<4;i++)m.beam(point(1,i/2-1,1),point(1,(i+1)/2-1,1),.27,0x565754);
  const u=span(.28),v=.72*b;
  m.face([-u,y-.182,-v],[-u,y-.182,v],[u,y-.182,v],[u,y-.182,-v],0x493328);
}
function post(m,x,z,y,h,rich=false,pale=false){
  const c=pale?0xc7b899:red;
  m.rect(x,z,.38,.38,y+h,y-.12);
  if(!m.near){
    m.beam([x,y,z],[x,y+h,z],.29,c);
    return;
  }
  const r=rich ? .225 : .164;
  m.box(x,z,2.46*r,2.46*r,y,y+.16,stone);
  m.ring(x,z,r*.95,r*.95,y+.16,r,r,y+h*.36,c,8,null);
  m.ring(x,z,r,r,y+h*.36,r*.81,r*.81,y+h,tint(c,.89),8,null);
  for(let i=0;i<(rich?3:1);i++){
    const t=y+h-.25-i*.17,u=.67-.122*i;
    m.box(x,z,u,.31,t,t+.13,i===1?red:jade);
    m.box(x,z,.22,u*1.34,t+.068,t+.223,i===1?jade:red);
  }
}
function lintel(m,w,d,y,n=3){
  const a=w/2,b=d/2;
  m.box(0,0,w+.41,d+.39,y-.25,y,ink);
  if(!m.near)return;
  for(const s of sides)for(let i=0;i<n;i++){
    const t=(i+.5)/n-.5;
    panel(m,w*t,s*(b+.22),w/n,y-.274,.26,'beam');
    m.frame(s*(a+.23),d*t,PI/2,()=>panel(m,0,0,d/n,y-.274,.26,'beam'));
  }
}
function shrine(m,w,d,y,h,n=3,rich=false){
  const b=d/2,bay=w/n;
  m.box(0,0,w+.56,d+.55,y-.2,y,timber);
  m.tread(0,0,w+.56,d+.55,y);
  for(const s of sides){
    m.box(s*(w/2-.08),0,.16,d,y,y+h-.14,ivory);
    m.rect(s*(w/2-.08),0,.16,d,y+h);
    if(m.near){
      for(const t of [-1/6,1/6])m.box(s*(w/2+.032),t*d,.11,.17,y,y+h-.24,timber);
      m.box(s*(w/2+.025),0,.078,d,y+h-.9,y+h-.74,ink);
    }
    for(let i=0;i<=n;i++){
      const x=(i-n/2)*bay;
      if(s===1||rich)post(m,x,b*s,y,h,rich);
      if(i===n||s===1&&rich&&i===1)continue;
      const u=x+bay*.5;
      m.box(u,s*(b-.082),bay-.11,.164,y,y+h-.14,ivory);
      m.rect(u,s*(b-.082),bay,.19,y+h);
      if(m.near){
        m.box(u,s*(b+.031),bay-.31,.111,y+.02,y+h-.66,ink);
        for(let j=-1;j<=1;j++)panel(m,u+j*(bay-.42)/3,s*(b+.109),(bay-.47)/3,y+.08,h-.81,
          rich&&(s>0||i===1)?'flower':'screen',s<0?0xb59f8f:n>3?0x9fb8a9:0xffffff);
      }
    }
  }
  lintel(m,w,d,y+h,n);
  if(rich){
    m.box(0,0,w+.88,d+.81,y+h,y+h+.45,timber);
    // The centre bay opens on the altar. The outer leaves remain in place.
    for(const s of sides){
      const x=s*(bay/2-.39);
      m.box(x,b,.58,.12,y,y+h-.28,ivory);
      m.rect(x,b,.58,.16,y+h);
      if(m.near)panel(m,x,b+.083,.53,y+.072,h-.77,'screen');
    }
    if(m.near){
      for(let i=0;i<7;i++){
        const x=(i-3)*1.372;
        for(let j=0;j<3;j++){
          const u=1.36-.26*j,v=y+h+.063+.145*j;
          m.box(x,b+.12,.22,u,v-.21,v-.076,j===1?jade:red);
          m.box(x,b+.24,.36,u*.72,v-.086,v,j===1?red:jade);
        }
      }
      m.box(0,b+.73,1.91,.14,y+h-.56,y+h+.076,ink);
      panel(m,0,b+.82,1.87,y+h-.526,.569,'tablet');
    }
  }
}
function house(m,x,z,angle,w,d,y,wide=false){
  m.frame(x,z,angle*DEG,()=>{
    const h=wide?3.36:2.94,fw=w-2.55,fd=d-2.48;
    slab(m,0,0,fw+1.45,fd+1.4,y-.6,y+.19);
    shrine(m,fw,fd,y+.34,h,wide?4:3);
    m.rect(0,0,fw,fd,y+h);
    roof(m,w,d,y+h+.48,wide?2.26:1.95,wide?'pavilion':'gable');
  });
}


// Each storey has a stepped bearing and a single broad stone roof.
// The corners lift slightly, as in the courtyard photograph.
function pagoda(m,x,z,y){
  m.frame(x,z,0,()=>{
    m.box(0,0,1.81,1.81,y,y+.22,ash);
    m.box(0,0,1.51,1.51,y+.22,y+.67,0x938d7f);
    m.box(0,0,1.77,1.77,y+.67,y+.8,stone);
    let t=y+.8;
    for(let i=0;i<7;i++){
      const a=.88-.065*i,h=i ? .391-i*.025 : .51,b=a*.49;
      m.box(0,0,2*b,2*b,t,t+h,0xa29988);
      if(m.near)for(const s of sides)for(const j of sides)
        m.box(s*(b-.044),j*(b-.044),.118,.118,t,t+h,stone);
      t+=h;
      m.box(0,0,1.47*a,1.47*a,t,t+.081,ash);
      if(m.near){
        for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
          for(const s of sides){
            const p=[s*a,t+.182,a],q=[0,t+.124,a],r=[0,t+.244,b],u=[s*b,t+.244,b];
            m.face(p,q,r,u,stone);
            m.face([s*a,t+.1,a],[0,t+.055,a],q,p,ash);
          }
        });
      }else m.box(0,0,2*a,2*a,t+.081,t+.219,stone);
      t+=.243;
    }
    m.ring(0,0,.18,.18,t,.159,.159,t+.26,stone,7);
    m.ring(0,0,.14,.14,t+.26,.046,.046,t+.49,ash,7);
    m.rect(0,0,1.72,1.72,t+.49);
  });
}
function figure(m,y,c,halo=false){
  // The limestone figure in the western cave rests its head on one hand.
  const fold=tint(c,.79),line=tint(c,.58);
  function shell(x,z,rows,colour,n=9){
    for(let i=1;i<rows.length;i++){
      const [p,a,b]=rows[i-1],[q,u,v]=rows[i];
      m.ring(x,z,a,b,y+p,u,v,y+q,colour,n,i===rows.length-1?colour:null);
    }
  }
  if(halo){
    m.box(0,-.22,1.31,.11,y+.26,y+1.78,0x90352b);
    for(let i=0;i<16;i++){
      const p=TAU*i/16,q=p+TAU/16;
      m.tri([0,y+1,-.142],[.523*cos(p),y+1+.72*sin(p),-.142],[.523*cos(q),y+1+.72*sin(q),-.142],0xd5a43d);
    }
  }
  shell(0,0,[[0,.355,.275],[.26,.416,.335],[.48,.333,.302],[.62,.24,.18],[.9,.31,.182],[1.08,.27,.155],[1.153,.096,.09]],c,11);
  shell(0,.035,[[1.13,.075,.098],[1.22,.108,.112],[1.337,.124,.118],[1.441,.112,.103]],c,10);
  shell(0,.025,[[1.42,.12,.12],[1.525,.162,.14],[1.6,.14,.122],[1.643,.094,.1]],fold,11);
  for(const s of sides){
    m.beam([.271*s,y+1.042,.047],[s*.288,y+.75,.156],.124,fold,7);
    m.beam([s*.107,y+1.323,.051],[s*.133,y+1.186,.068],.045,c,6);
    m.beam([s*.018,y+1.312,.17],[s*.078,y+1.327,.145],.024,line);
    m.beam([s*.024,y+1.356,.164],[s*.085,y+1.353,.146],.022,fold);
    m.beam([s*.106,y+1.079,.154],[0,y+1.021,.19],.033,fold);
    m.beam([s*.128,y+1.08,.138],[0,y+.946,.203],.032,fold);
    for(let i=0;i<3;i++){
      const h=y+.237+i*.082;
      m.beam([s*.34,h+.078,.124],[0,h,.326],.036,fold);
      m.beam([s*(.142+.032*i),y+1.068,.142],[s*(.112+.026*i),y+.628,.193],.029,fold);
    }
    for(let i=0;i<5;i++){
      const a=PI*(i+.5)/5;
      m.beam([s*.122*sin(a),y+1.45,.144*cos(a)+.027],[s*.155*sin(a),y+1.564,.143*cos(a)+.028],.032,c);
    }
  }
  m.beam([0,y+1.322,.163],[0,y+1.278,.188],.033,c);
  m.beam([-.034,y+1.23,.164],[.034,y+1.23,.164],.033,fold);
  m.beam([-.288,y+.75,.156],[-.184,y+.569,.278],.098,c,6);
  m.beam([-.184,y+.569,.278],[.088,y+.58,.249],.078,c,6);
  if(halo){
    m.beam([.288,y+.75,.156],[.184,y+.569,.278],.098,c,6);
    m.beam([.184,y+.569,.278],[-.051,y+.623,.264],.078,c,6);
    return;
  }
  m.beam([.288,y+.75,.156],[.256,y+.91,.205],.118,c,7);
  m.beam([.256,y+.91,.205],[.149,y+1.149,.169],.094,c,7);
  m.beam([.149,y+1.149,.169],[.119,y+1.251,.09],.08,c,6);
}
function lamps(m,z,y,n){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*.221,v=y+.312+.021*(i%3);
    m.disc(x,z,.05,y,v,0xba4b25,6);
    for(const a of [0,PI/2])m.frame(x,z,a,()=>{
      patch(m,[-.037,v,0],[.037,v,0],[.01,v+.102,0],[-.012,v+.102,0],'wick');
    });
  }
}
function sanctum(m,y){
  m.frame(0,-2.14,0,()=>{
    m.box(0,0,4.74,1.68,y,y+.782,0x823d2b);
    m.box(0,0,4.91,1.76,y+.782,y+.9,0x985638);
    m.rect(0,0,4.83,1.74,y+3.45);
    if(!m.near)return;
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)panel(m,(i-2)*.88,.857,.78,y+.065+j*.235,.18,'beam',0xe7b370);
    figure(m,y+.91,0xc98d41,true);
    for(const s of sides)m.disc(s*1.57,0,.14,y+.9,y+2.76,red,7);
    for(let i=0;i<4;i++)m.box(0,0,3.45-.23*i,1.72-.08*i,y+2.76+.141*i,y+2.9+.141*i,i%2?red:0xb16b39);
    lamps(m,.67,y+.91,3);
  });
}
function grotto(m){
  m.frame(-4.44,-18.53,0,()=>{
    slab(m,0,1.22,9,7.4,-.63,.166,0x8d7e66);
    m.rect(0,-1.81,10,1.46,6.94);
    m.rect(0,.57,9.25,6.14,7.64,2.68);
    m.box(0,-1.94,10.12,1.46,-.64,3.02,0x37342e);
    for(const s of sides){
      boulder(m,s*5.35,1.05,2.3,4.15,0,4.48,0x776c5b,3+s);
      crag(m,s*6.94,-1.26,4.64,4.03,-.83,6.72,0x958570,5+s);
      tree(m,s*7.8,2.54,0,7.38,4+s);
    }
    // A continuous undercut across the granite slab leaves headroom below.
    const strata=[[-5.2,2.32,3.25,5.69],[-3.9,2.69,3.57,6.28],[-1.23,2.83,3.48,7.26],
      [1.48,2.91,3.91,7.09],[4.22,2.43,3.51,6.32],[5.63,2.14,3.68,5.57]];
    const cut=([x,h,z,t])=>[[x,h-.16,-2.67],[x,h,z],[x,h+1.07,z+.097],[x,t,z-1.29],[x,t+.14,-4.1],[x,-1,-6]];
    for(let i=1;i<strata.length;i++){
      const p=cut(strata[i-1]),q=cut(strata[i]);
      for(let j=0;j<5;j++)m.face(p[j],q[j],q[j+1],p[j+1],tint([0x3b3935,0x877968,0xa29482,0x908671,0x665f53][j],1+.068*cos(i)));
    }
    if(!m.near)return;
    for(let i=0;i<8;i++){
      const x=(i-3.5)*1.21;
      crag(m,x,-1.61,.98,.83,.08,2.84+.19*sin(i),0x4d473a,i,5);
      if(Math.abs(x)>1.36)crag(m,x,-.53,.75,.62,.15,.41+.19*cos(i),0x675f50,i,5);
    }
    m.box(0,0,1.67,1.3,.166,.35,0x72614d);
    m.ring(0,0,.87,.64,.35,.768,.568,.736,0x9a8060,12);
    for(let i=0;i<10;i++){
      const x=.756*cos(TAU*i/10),z=.545*sin(TAU*i/10);
      m.ring(x,z,.148,.112,.41,.11,.08,.71,0xb19472,6);
    }
    m.box(0,0,1.55,1.14,.72,.786,0xc0a77f);
    figure(m,.786,0xc4ac88);
    for(const s of sides)m.box(s*.51,.87,.047,.047,.166,.844,ink);
    m.box(0,.87,1.13,.12,.83,.876,ink);
    lamps(m,.87,.877,5);
    m.rect(0,.12,1.84,1.84,2.43);
    // Offering stone at the entrance.
    m.box(-1.25,5.22,1.19,.71,-.28,.75,ash);
    m.box(-1.25,5.22,1.41,.88,.75,.87,stone);
    m.rect(-1.25,5.22,1.41,.88,.87);
  });
}

export function kwanumsa(m){
  // West is local -Z. The statue's independent map point is 18.53 m west
  // and 4.44 m south of the temple reference.
  slab(m,0,1.75,41,28.5,-4.65,.063,earth);
  slab(m,-4.4,-14.04,11.2,3.2,-.8,.082,earth);
  slab(m,1.2,-2.62,15,11.54,.063,1.521,stone);
  steps(m,1.2,3.15,1.69,2.94,.063,1.521,8);
  m.frame(1.2,-2.68,0,()=>{
    shrine(m,8.4,6.61,1.68,3.43,3,true);
    roof(m,13.29,11.26,5.72,2.78,'hip');
    sanctum(m,1.68);
  });
  pagoda(m,-2.55,7.63,.063);
  grotto(m);
  house(m,15.27,1.75,90,11.9,8.47,.063);
  house(m,-15.23,-2.17,-90,9.66,7.23,.063);
  for(const s of sides){
    for(let i=0;i<6;i++)bush(m,1.2+s*(1.87+i),3.19,.63+.16*cos(i),.12,0x48603a,i+2);
    tree(m,s*17,12,.064,9+s,5+s);
    tree(m,s*14,-10,.063,9.8,2+s,false,true);
  }
  // Three stone flights descend towards the lane east of the monastery.
  const drops=[[16,25.8,.063,-4.38,25],[27.52,37.11,-4.38,-8.94,26],[39.11,48.92,-8.94,-13.65,26]];
  for(const [i,[z,p,hi,lo,n]] of drops.entries()){
    steps(m,3,z,2.64,p-z,lo,hi,n,4.17);
    if(i+1<drops.length){
      const next=drops[i+1][0];
      slab(m,3,(p+next)/2,4.44,next-p,lo-4.17,lo);
    }
    for(const s of sides){
      const u=3+s*1.26,v=3+s*2.62;
      m.face([u,hi-.12,z],[v,hi-.35,z],[v,lo-.34,p],[u,lo-.12,p],0x777154);
      m.face([v,hi-.35,z],[v,hi-4.24,z],[v,lo-4.24,p],[v,lo-.34,p],ash);
      for(let i=0;i<4;i++){
        const t=(i+.5)/4;
        bush(m,3+s*1.95,z+(p-z)*t,.86,hi+t*(lo-hi)-.42,0x50623c,i);
      }
    }
  }
  slab(m,3,52.46,6.6,7.08,-14.36,-13.65,earth);
}


// The former school on the upper valley floor has a long straight stair
// with a mature tree growing immediately alongside it. The other five
// footprints follow OSM. Their use and connecting passages are inferred.
export function taehungsa(m){
  slab(m,7.5,6.72,44.8,26.84,-.84,.068,earth);
  slab(m,8.5,-18.82,43,24.36,-.93,3.41,earth);
  steps(m,1,-6.64,2.73,7.66,.068,3.41,18);
  flag(m,1,-9.35,3.12,5.38,3.43);
  tree(m,5.4,-1.93,.068,14.15,5,true);
  tree(m,-8.8,-3.7,.068,10.8,4,false,true);
  for(const s of sides)for(let i=0;i<8;i++){
    const x=1+s*(2.5+1.37*i);
    bush(m,x,-6.44,1.12+.28*cos(i),.03,0x415835,i);
    bush(m,x,-6.69,.97,2.5,0x53633c,i+2);
  }
  if(m.near){
    for(let i=0;i<5;i++){
      const x=7+i*1.72;
      boulder(m,x,.51-.73*i,.96,.48,.07,.38+.084*cos(i),0xa89e8c,i);
    }
  }
  m.frame(1,-8.24,0,()=>{
    for(const s of sides)for(const t of sides)post(m,s*1.57,t*.66,3.41,2.56);
    lintel(m,3.14,1.32,5.97,2);
    roof(m,4.87,3.24,6.14,1.12);
  });
  house(m,.539,-21.74,-3,14.31,9.1,3.41,true);
  house(m,23.26,-13.85,-4.1,11.76,9.81,3.41);
  tree(m,12.5,-24.48,3.41,9.71,4);
  tree(m,-9.52,-16.52,3.41,7.94,2);
  tree(m,25,-24.2,3.41,10.65,1,false,true);
  // West court and the transverse path up to it.
  slab(m,-71.5,-30.7,41,44.6,5.3,7.55,earth);
  house(m,-61.71,-43.72,18.9,12.48,7.94,7.55);
  house(m,-81.62,-35.96,-76.5,14.09,10.02,7.55);
  house(m,-65.36,-15.34,12.2,15.65,9.21,7.55);
  tree(m,-73.75,-26.32,7.55,10.8,2);
  tree(m,-87.39,-13.92,7.55,9.36,6);
  tree(m,-54.01,-32.16,7.55,8.82,5);
  // Fieldstone edges and undergrowth soften the ends of the clearings.
  if(m.near)for(const [x,z,y,n] of [[-88,-9.61,7.55,9],[-87.5,-51,7.55,7],[-9,-29.82,3.41,8],[16,17.4,.068,3]]){
    for(let i=0;i<n;i++){
      const u=x+3.66*i,v=z+.71*cos(i*.83);
      if(i%3===1)crag(m,u,v,.98,.77,y-.26,.72,tint(ash,.92),i);
      else bush(m,u,v,.77+.29*sin(i),y,0x486239,i);
    }
  }
  m.frame(-13,-25,-PI/2,()=>{
    slab(m,0,-8.65,3.2,17.3,-.83,3.41);
    steps(m,0,-21.62,2.67,4.32,3.41,5.44,11,3.61);
    slab(m,0,-22.63,3.68,2.02,2.28,5.44);
    steps(m,0,-28.76,2.67,5.12,5.44,7.55,12,2.98);
    slab(m,0,-33.38,3.34,9.24,4.13,7.55);
  });
  // Lower outbuilding near the approach from the mapped valley lane.
  m.frame(29.9,8.76,-PI/2,()=>{
    slab(m,0,1.95,3.13,3.9,-2,.068);
    steps(m,0,3.9,2.6,6.25,-2.31,.068,14,1.86);
    slab(m,0,17.11,3.18,13.92,-4.5,-2.31);
    steps(m,0,24.07,2.6,9.22,-6.02,-2.31,20,2.5);
    slab(m,0,40.7,3.46,14.82,-7.21,-6.02);
  });
  slab(m,76.3,13.17,4.71,5.37,-7.28,-6.02);
  slab(m,81.7,25.14,22.8,18.66,-7.31,-6.02,earth);
  house(m,81.75,28.96,4.9,10.82,9.6,-6.02);
  tree(m,89,19.44,-6.02,7.41,3);
  tree(m,74.32,31.77,-6.02,9.73,1,false,true);
}


// The waterfall and gate share a wooded approach. The separate 'gorges'
// finish keeps the two older temple sites above on their original palette.
const rough=9, water=10, paint=11;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const move=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
const up=(p,t)=>move(p,0,t,0);
const irr=t=>sin(51.81*t+3.78*sin(2.376*t));
const {abs,max,min,round,ceil,hypot}=Math;
const wetStone=0x8a8376, grey=0xb2a996, chalk=0xd4c5a9, bark=0x564235;
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function imageUV(x,y,w,h){
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const granite=imageUV(4,4,154,160),mortar=imageUV(165,4,87,93);
const lichen=imageUV(165,105,87,59),pavers=imageUV(4,171,120,81),grit=imageUV(132,171,120,81);
const ripple=imageUV(4,4,148,179),pebbles=imageUV(4,192,148,60);
const jet=[162,5,87,244],streak=imageUV(...jet);
const script=imageUV(4,4,123,153),scratches=imageUV(4,176,123,76);
const title=imageUV(136,4,116,36),rafter=imageUV(135,46,116,33),fresco=imageUV(135,84,116,32);
const ends=imageUV(135,119,116,30),lotus=imageUV(135,151,116,34),ribs=imageUV(135,188,116,34);
const marker=imageUV(135,226,116,27);
function stoneFace(m,a,b,c,d,hue,pattern=granite){
  m.face(a,b,c,d,hue,m.near?rough:0,pattern);
}
function flat(m,x,z,w,d,y,hue,pattern=granite){
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  stoneFace(m,[a,y,u],[b,y,u],[b,y,v],[a,y,v],hue,pattern);
}
// Repeated patches are useful on the long walks. The geometry is divided
// into large continuous sections, never an individual mesh per cobble.
function surf(m,x,z,w,d,y,pattern,step,c=0xfffcf5){
  if(!m.near)return;
  const n=ceil(w/step),t=ceil(d/step*1.25);
  for(let j=0;j<t;j++)for(let i=0;i<n;i++){
    flat(m,x+w*((i+.5)/n-.5),z+d*((j+.5)/t-.5),w/n,d/t,y,tint(c,.966+.04*irr(i+8*j)),pattern);
  }
}
function terrace(m,x,z,w,d,y,bottom,pattern=grit,c=0xc3b698){
  if(!m.near)return flat(m,x,z,w,d,y,c);
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  for(const s of sides){
    const i=x+w*s/2,j=z+d*s/2;
    stoneFace(m,[a,bottom,j],[b,bottom,j],[b,y,j],[a,y,j],grey,mortar);
    stoneFace(m,[i,bottom,v],[i,bottom,u],[i,y,u],[i,y,v],grey,mortar);
  }
  m.tread(x,z,w,d,y);
  surf(m,x,z,w,d,y,pattern,pattern===pavers?5:9);
}
// The stair floor is flat on each course. A pale, uneven outside edge
// follows the photograph without introducing variations in walking height.
function stair(m,x,z,w,d,low,high,n,depth=1.3,dressed=false){
  const a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,low,z+d],[b,low,z+d],[b,high,z],[a,high,z],grey);
    return;
  }
  const rise=(high-low)/n;
  for(let i=0;i<n;i++){
    const y=high-rise*i,t=y-rise,p=z+i*d/n,q=z+(i+1)*d/n;
    m.tread(x,(p+q)/2,w,q-p,y);
    const colour=tint(dressed?0xd1c5aa:0xb1a997,1+.095*irr(i*1.7+3.4));
    const toe=dressed?0:.08+.09*irr(i+21);
    const l=a-toe,u=b+toe;
    const k=x+w*.207*irr(i*3+2);
    const ab=i%3===2||w<1.9?[l,u]:[l,k,u];
    for(let j=1;j<ab.length;j++){
      const v=ab[j-1],r=ab[j],h=tint(colour,.98+.081*irr(i*2+j));
      flat(m,(r+v)/2,(p+q)/2,r-v,q-p,y,h);
      stoneFace(m,[v,t,q],[r,t,q],[r,y,q],[v,y,q],tint(h,.79));
      if(j>1){
        m.face([v-.018,y+.028,q],[v+.018,y+.028,q],[v+.018,y+.028,p],[v-.018,y+.028,p],0x71675c);
        m.face([v-.018,t,q+.027],[v+.018,t,q+.027],[v+.018,y,q+.027],[v-.018,y,q+.027],0x655944);
      }
    }
    for(const side of [l,u])m.face([side,t-depth,q],[side,t-depth,p],[side,y,p],[side,y,q],tint(colour,.773));
  }
}

// Split granite chips and weathered ledges. The lowest band runs inside
// the terrain or host rock. k is fixed so both detail levels agree.
function chunk(m,x,z,rx,rz,base,h,k,c=grey,hard=false){
  if(!m.near&&!hard)return;
  const n=m.near?5+k%2:5;
  const top=[x+rx*.23*irr(k),base+h,z+rz*.27*irr(k+1)];
  const ring=(v)=>seq(n,i=>{
    const a=i*TAU/n+k*.413,r=(v?.72:1)+.115*irr(k*17+i);
    return [x+rx*(r*cos(a)+.19*v*irr(k)),base+h*(v?.75+.17*irr(i*3+k):0),z+rz*r*sin(a)];
  });
  const foot=ring(0),lip=m.near?ring(1):foot;
  for(let j=0;j<n;j++){
    const l=(j+1)%n;
    if(m.near)stoneFace(m,foot[j],foot[l],lip[l],lip[j],tint(c,.82+.124*irr(k+j)));
    m.tri(lip[j],lip[l],top,tint(c,1.03+.109*irr(k-j)),m.near?rough:0,granite);
  }
}
function crown(m,x,z,y,w,h,k,c,pine=false){
  const n=m.near?5:4;
  const a=[x+w*.256*irr(k+1),y+h,z+w*.22*irr(k)],b=[x-.12*w,y-.25*h,z];
  const leaf=m.near?rough:0;
  const foliage=t=>tint(c,t*(m.near?1.639:1));
  const rim=seq(n,i=>{
    const t=i*TAU/n+1.43*k,r=w*(1+.252*irr(i+3*k));
    return [x+r*cos(t),y+h*(.212+.23*irr(i-k)),z+r*.94*sin(t)];
  });
  const draw=()=>{
    for(let i=0;i<n;i++){
      const p=rim[i],q=rim[(i+1)%n];
      if(m.near&&h>1.07){
        const side=(p,i)=>mix(p,[x+w*.481*irr(k-i),y+h,z-w*.341*irr(k+i)],.432+.236*irr(i-k));
        const u=side(p,i),v=side(q,(i+1)%n);
        m.tri(u,v,a,foliage(1.16+.186*irr(i+k)),leaf,lichen);
        m.face(p,q,v,u,foliage(.992+.171*irr(i+2*k)),leaf,lichen);
        // Fresh shoots catch the light beyond the darker canopy.
        if((i+k)%2===0){
          const t=mix(p,q,.618);
          const point=[x+1.238*(t[0]-x),t[1]+h*(.212+.179*irr(i+4*k)),z+1.23*(t[2]-z)];
          m.tri(mix(p,u,.293),mix(q,v,.37),point,foliage(1.221+.185*irr(i)),leaf,lichen);
        }
      }else m.tri(p,q,a,foliage(1.071+.172*irr(i+k)),leaf,lichen);
      m.tri(q,p,b,foliage(.777+.146*irr(i-k)),leaf,lichen);
    }
  };
  if(pine)draw();else m.foliage(draw);
}
// Rooted mass for a tree viewed across the valley. The lower faces meet
// the bank and share the same seasonal range as the corresponding leaves.
function distantTree(m,x,z,y,w,h,k,c,pine){
  const axis=k*2.391;
  const rim=seq(4,j=>{
    const u=axis+j*PI/2;
    return [x+w*cos(u),y+h*(.573+.074*irr(j+k)),z+w*sin(u)];
  });
  const top=[x+.113*w,y+h,z-.153*w],base=[x,y-.36,z];
  const draw=()=>{
    for(let j=0;j<4;j++){
      const a=rim[j],b=rim[(j+1)%4];
      m.tri(a,b,top,tint(c,1.18+.15*irr(j+k)));
      m.tri(b,a,base,tint(c,.689+.069*irr(k-j)));
    }
  };
  if(pine)draw();else m.foliage(draw);
}
function wooded(m,x,z,y,h,k,pine=false,distant=false){
  if(!m.near&&!distant)return;
  const leaf=pine?0x35573d:[0x63763a,0x5a793e,0x727e3d,0x436543,0x597541][k%5];
  const lean=h*.057*irr(k),root=[x,y-1.81,z],joint=[x+lean,y+h*.41,z],r=.033*h;
  if(!m.near){
    return distantTree(m,x+lean,z,y,.497*h,1.085*h,k,leaf,pine);
  }
  m.rect(x,z,r*1.18,r*1.18,y+h*.54);
  m.beam(root,joint,r,tint(bark,1+.162*irr(k)),6);
  const pole=[x+1.21*lean,y+h*.793,z+.23*lean];
  m.beam(joint,pole,r*.62,bark);
  if(h>8)for(let i=0;i<4;i++){
    const a=k+1.57*i;
    m.beam([x+.22*lean,y+h*.097,z],[x+2.52*r*cos(a),y-.17,z+2.52*r*sin(a)],r*.44,bark,3);
  }
  for(let j=0;j<5;j++){
    const a=2.39*j+k,v=h*(j===4?.052:.208+.057*irr(k-j)),p=move(joint,v*cos(a),h*(.115+.087*j),v*sin(a));
    const u=mix(joint,pole,j*.138);
    m.beam(u,p,r*.44,bark,4);
    const q=move(p,.042*h*cos(a+.7),h*.068,.041*h*sin(a+.7));
    m.beam(p,q,r*.247,bark,3);
    if(!pine)m.beam(mix(u,p,.55),move(q,-.08*h*sin(a),h*.004,.067*h*cos(a)),r*.238,bark,3);
    crown(m,p[0],p[2],p[1]-.034*h,h*(pine?.231:.223),h*(pine?.154:.281),k+j,tint(leaf,.86+j*.071),pine);
  }
}
function thicket(m,x,z,y,r,k,c=0x576830){
  if(!m.near)return;
  for(let j=0;j<3;j++){
    const a=2.1*j+k,u=x+.34*r*cos(a),v=z+.33*r*sin(a);
    const tip=[u,y+r*(.45+.178*sin(a)),v];
    if(r>.93)m.beam([x,y-.741,z],tip,.062,bark,3);
    crown(m,u,v,y+.16*r,.677*r,.727*r,j+k,tint(c,1+.117*cos(a)),j===0);
  }
}

// Secondary stands close the tree line above the cliff and outside the
// fortress. The lower trunks stay visible after the autumn leaf fall.
function understory(m,points){
  for(const [i,[x,z,y,h]]of points.entries()){
    const pine=i%4===2,w=h*(pine?.35:.431),k=i*3+7;
    const c=pine?0x395d3f:[0x507038,0x526638,0x50633d,0x616e32][(i*7)%4];
    if(!m.near){
      if(h>=11||pine)distantTree(m,x,z,y,w*1.286,h*1.021,k,c,pine);
      continue;
    }
    const base=[x,y-.671,z],joint=[x+.042*h*irr(k),y+.485*h,z+.062*h*irr(k+1)];
    m.beam(base,joint,.026*h,bark,3);
    if(h>11||z<-12)m.rect(x,z,.31,.31,y+.499*h,y-.521);
    for(let j=0;j<3;j++){
      const t=2.096*j+k*2.713,s=j===1?.039:.217;
      const p=[x+h*s*cos(t),y+h*(j===1?.59:.39+.072*irr(k)),z+h*s*sin(t)];
      m.beam(mix(base,joint,j===1?.91:.66),p,.014*h,bark,3);
      crown(m,p[0],p[2],p[1]-.063*h,.821*w,h*(j===1?.461:.318),
        k+j,tint(c,j===1?1.203:.977+.122*irr(k+3*j)),pine);
    }
  }
}

// Quantise distant colours only. Repeating these mid-bin colours helps
// the regional packet compress without moving the crest or the bridge.
function distantColours(m){
  if(m.near)return;
  for(const vertices of [m.data,m.leaves??[]])for(let i=3;i<vertices.length;i+=6)
    vertices[i]=(vertices[i]&0xf0f0f0)|0x080808;
}

// Both roofs are half hipped. The gate uses a single wing bracket over
// each column. Pomsa has low bearing blocks and no projecting bracket set.
const cinnabar=0xa44d33, teal=0x346654, lacquer=0x70352b;
function trimPanel(m,w,y,h,pattern,tone=0xffffff,z=0){
  m.face([-w/2,y,z],[w/2,y,z],[w/2,y+h,z],[-w/2,y+h,z],tone,paint,pattern);
}
function galleryRail(m,x,z,a,w,y,deep=false){
  m.frame(x,z,a,()=>{
    const h=deep?.82:.67;
    if(!m.near)return m.face([-w/2,y,0],[w/2,y,0],[w/2,y+h,0],[-w/2,y+h,0],lacquer);
    m.rect(0,0,w,.124,y+h,y-.04);
    for(const q of [y+.085,y+h-.081])m.box(0,0,w,.142,q-.064,q+.064,cinnabar);
    m.box(0,0,w,.172,y+h-.041,y+h+.017,0xb65a37);
    const n=round(w/.37);
    for(let i=1;i<n;i++) {
      const u=w*(i/n-.5);
      m.box(u,0,.083,.089,y+.136,y+h-.144,i%3?cinnabar:lacquer);
      m.box(u,0,.157,.156,y+h-.244,y+h-.169,cinnabar);
      m.box(u,0,.142,.154,y+.162,y+.248,cinnabar);
    }
  });
}
function timberPost(m,x,z,base,head,gate){
  const b=base+(gate?.76:1.25),r=gate?.187:.151;
  m.rect(x,z,2*r+.079,2*r+.079,head,base-.033);
  if(!m.near){
    m.beam([x,base,z],[x,head,z],.34,gate?cinnabar:0xb69677,3);
    return;
  }
  const s=r*1.29;
  m.box(x,z,.566,.566,base,base+.106,0xae9f88);
  m.ring(x,z,s*1.08,s*1.08,base+.105,s*.952,s*.952,b,gate?0xbfae87:0xd3c6ab,8,null,PI/8);
  m.ring(x,z,s*.964,s*.964,b-.052,s,s,b+.018,0xe0d0b3,8,null,PI/8);
  m.ring(x,z,r*1.07,r*1.07,b,r*.845,r*.845,head-.12,cinnabar,10,null);
  for(const [i,c] of [teal,ivory,lacquer,jade].entries()){
    m.ring(x,z,r*.93,r*.93,head-.425+.073*i,r*.93,r*.93,head-.35+.073*i,c,10,null);
  }
  m.box(x,z,.474,.462,head-.183,head+.014,teal);
  if(!gate)return;
  const sgn=Math.sign(z);
  const tab=(u,v)=>[x+.085*sgn,head+v,z+u*sgn];
  const side=[[0,-.34],[.39,-.19],[.571,-.19],[.69,-.027],[.562,-.073],[.443,.12],[0,.153]];
  const rim=side.map(v=>tab(...v)),outer=rim.map(p=>move(p,-.17*sgn,0,0));
  const mid=tab(.293,-.062);
  for(let j=0;j<side.length;j++){
    const n=(j+1)%side.length;
    // Cut the projecting tip away from the concave corner first.
    const q=j===2?4:n;
    if(j===3){
      m.tri(rim[2],rim[3],rim[4],jade);
      m.tri(outer[2],outer[4],outer[3],teal);
    }else{
      m.tri(mid,rim[j],rim[q],jade);
      m.tri(move(mid,-.17*sgn,0,0),outer[q],outer[j],teal);
    }
    m.face(rim[j],rim[n],outer[n],outer[j],j%2?0x8a4735:0xd6b777);
  }
  m.box(x,z,.883,.181,head-.013,head+.144,red);
}
function eaveWork(m,a,b,head,n,gate){
  const faces=[[0,b,0,2*a,n],[0,-b,PI,2*a,n],[a,0,-PI/2,2*b,gate?1:2],[-a,0,PI/2,2*b,gate?1:2]];
  for(const [x,z,yaw,w,count] of faces)m.frame(x,z,yaw,()=>{
    if(!m.near)return m.face([-w/2,head-.09,0],[w/2,head-.09,0],[w/2,head+.432,0],[-w/2,head+.432,0],teal);
    m.box(0,0,w+.24,.292,head-.042,head+.191,teal);
    m.box(0,0,w+.432,.321,head+.257,head+.424,red);
    for(let i=0;i<count;i++){
      const span=w/count,k=span*(i+.5)-w/2;
      m.frame(k,0,0,()=>{
        trimPanel(m,span,head-.042,.233,fresco,0xf6e5cf,.198);
        trimPanel(m,span,head+.243,.163,fresco,0xf6e5cf,.249);
        m.frame(0,0,PI,()=>trimPanel(m,span,head-.019,.202,fresco,0xd5bd9e,.17));
        for(const u of [-.35,0,.35]){
          const q=span*u;
          m.box(q,0,.261,.228,head+.173,head+.263,lacquer);
          m.box(q,0,.337,.413,head+.21,head+.261,0xc7a053);
        }
      });
    }
    for(let i=0;i<=count;i++){
      const u=w*(i/count-.5);
      m.box(u,0,.259,.713,head+.114,head+.258,teal);
      m.box(u,.373,.222,.066,head+.156,head+.237,0xe0c17b);
    }
  });
  if(!m.near)return;
  m.box(0,0,2*a,2*b,head+.26,head+.445,0x342821);
  for(let j=0;j<n;j++)for(const s of sides) {
    const u=-a+2*a*j/n,v=u+2*a/n;
    m.face([u,head+.241,0],[v,head+.241,0],[v,head+.241,b*s],[u,head+.241,b*s],0xe7c9a3,paint,lotus);
  }
  m.box(0,0,2*a+.235,.268,head+.047,head+.236,teal);
  for(let i=0;i<=n;i++)m.box(-a+2*a*i/n,0,.157,2*b+.17,head+.133,head+.245,red);
}
function ridgeRoof(m,a,b,head,gate){
  const A=a+(gate?1.362:1.274),B=b+(gate?1.294:1.223),joint=.557;
  const h=gate?1.9:1.846,base=head+.565,c=gate?0x858785:0x9b7965;
  const rows=m.near?[0,.25,joint,.792,1]:[0,joint,1];
  const span=t=>A-1.837*min(1,t/joint);
  function course(u,t,v){
    const q=(1-t)*B;
    return [u*span(t),base+h*(.33*t+.67*t*t)+(.466-.347*t)*u**4,v*q];
  }
  const hip=(s,u,t)=>{
    const p=course(s,t,u);
    p[1]-=(.466-.347*t)*(1-u**4)*(1-t/joint);
    return p;
  };
  function roofBand(f,n,j){
    const t=rows[j-1],v=rows[j];
    for(let i=0;i<n;i++){
      const l=2*i/n-1,r=l+2/n,p=f(l,t),q=f(r,t),u=f(l,v),k=f(r,v);
      const hue=tint(c,.93+.075*irr(i+v)+.11*t);
      if(!m.near){m.face(p,q,k,u,hue);continue;}
      m.face(p,q,k,u,hue,paint,ribs);
      if(j===1) {
        const x=up(p,-.228),y=up(q,-.228);
        m.face(x,y,q,p,gate?0xd6d4c9:0xe7c0a3,paint,ends);
        const lower=([a,,b])=>[a*.815,head+.399,b*.815];
        m.face(x,y,lower(k),lower(u),0xe4d6b0,paint,rafter);
        m.beam(up(p,-.243),up(q,-.243),.077,timber);
        for(const t of [.18,.52,.86]){
          const start=mix(x,y,t);
          m.beam(up(start,-.037),up(mix(lower(u),lower(k),t),-.028),.078,jade);
        }
      }
    }
  }
  for(const s of sides){
    for(let j=1;j<rows.length;j++){
      roofBand((u,t)=>course(u,t,s),m.near?8:2,j);
      if(rows[j]<=joint)roofBand((u,t)=>hip(s,u,t),m.near?6:2,j);
      if(m.near)for(const u of sides){
        const p=course(s,rows[j-1],u),q=course(s,rows[j],u);
        m.beam(up(p,.052),up(q,.052),.184,gate?0x68696b:0xa28362,5);
        if(j===1)m.beam(up(p,.097),move(p,.23*s,.31,.225*u),.142,0x534b45);
      }
    }
    const p=course(s,joint,1),q=course(s,joint,-1),peak=course(s,1,0);
    const a=up(p,-.215),b=up(q,-.215);
    m.tri(p,q,peak,tint(timber,.8));
    m.face(a,b,q,p,red);
    if(!m.near)continue;
    for(const [l,r] of [[p,peak],[q,peak],[a,b]]){
      m.beam(move(l,.05*s,-.061,0),move(r,.05*s,-.061,0),.105,ivory);
      m.beam(move(l,.062*s,-.177,0),move(r,.062*s,-.177,0),.117,red);
    }
    m.beam(move(mix(a,b,.5),.065*s,0,0),move(peak,.065*s,-.16,0),.158,teal);
    for(const l of [p,q])m.beam(move(mix(a,b,.5),.08*s,.026,0),move(mix(l,peak,.374),.08*s,-.22,0),.115,teal);
    const e=move(peak,0,.092,0);
    m.beam(e,move(e,.22*s,.243,0),.242,0x71614c,5);
  }
  if(!m.near){
    const p=course(-1,1,0),q=course(1,1,0);
    m.face(p,q,up(q,.326),up(p,.326),tint(c,.746));
  }
  if(m.near)for(let i=0;i<6;i++){
    const tip=t=>up(course(t/3-1,1,0),.11);
    m.beam(tip(i),tip(i+1),.214,c,6);
  }
}

// The 3.7 by 3.7 m opening runs through 5.5 m of masonry. The timbers
// above it form three open bays. The eastern bay contains the stair.
function gateway(m){
  const r=1.85,b=2.75,top=5.31,n=m.near?13:7;
  const arch=(i,z,R)=>[R*cos(PI*i/n),r+R*sin(PI*i/n)/cos(PI/(2*n)),z];
  for(const s of sides){
    const a=(5.51+r)/2;
    m.box(s*a,0,5.51-r,2*b,-2.41,top-(m.near?.105:0),0x918879);
    m.rect(s*a,0,5.51-r,2*b,top);
    if(!m.near)continue;
    for(let i=0;i<5;i++)for(let j=0;j<3;j++) {
      const z=2*b*i/5-b,k=z+2*b/5,y=j*r/3,h=y+r/3;
      const x=s*(r-.028);
      m.face([x,y+.014,z+.013],[x,y+.014,k-.013],[x,h-.014,k-.013],[x,h-.014,z+.013],tint(0xa69f8b,.72+.145*irr(i*3+j)),rough,granite);
    }
    // Large square stones at the springing. A door socket and stop survive.
    for(const u of sides){
      for(let j=0;j<3;j++){
        const t=(j+.5)*r/3;
        m.box(s*2.182,u*(b+.019),.657,.129,t-r/6+.012,t+r/6-.013,tint(chalk,.914+.058*j));
      }
      m.box(s*2.206,u*(b+.062),.781,.298,r-.115,r+.025,grey);
    }
    m.box(s*1.64,1.71,.359,.468,0,.136,grey);
    m.disc(s*1.681,1.68,.091,.133,.156,0x3b3732,8);
    m.rect(s*1.641,1.71,.366,.457,.424);
  }
  m.rect(0,0,2*r,2*b,top,3.08);
  for(let i=0;i<n;i++){
    const p=arch(i,-b,r),q=arch(i+1,-b,r),u=arch(i,b,r),v=arch(i+1,b,r);
    if(!m.near)m.face(p,u,v,q,0x776d5f);
    else for(let j=0;j<5;j++){
      const t=j/5,k=(j+1)/5;
      const a=mix(p,u,t),d=mix(q,v,t);
      stoneFace(m,a,mix(p,u,k),mix(q,v,k),d,
        tint(0xa09886,1-.18*sin(PI*(j+.5)/5)+.093*irr(i+11*j)));
      const line=([x,y,z])=>[x*.983,r+(y-r)*.982,z];
      if(j)m.face(line(a),line(d),move(line(d),0,0,.039),move(line(a),0,0,.039),0x494237);
      m.face(line(a),line(mix(p,u,k)),line(mix(mix(p,u,k),mix(q,v,k),.081)),line(mix(a,d,.081)),0x584e3e);
    }
    for(const s of sides){
      const a=arch(i,s*b,r),c=arch(i+1,s*b,r);
      const h0=[a[0],top,a[2]],h1=[c[0],top,c[2]];
      if(!m.near){m.face(a,c,h1,h0,0x9e9382);continue;}
      stoneFace(m,a,c,h1,h0,grey);
      const z=s*(b+.147+.022*irr(i)),low=i+.017,high=i+.983;
      const key=i===6?.706:.572+.066*irr(i),ridge=r+key;
      const v=arch(low,z,ridge),w=arch(high,z,ridge);
      const l=arch(low,z,r-.012),t=arch(high,z,r-.012);
      m.face(arch(i,s*(b+.089),r),arch(i+1,s*(b+.089),r),arch(i+1,s*(b+.089),r+.684),arch(i,s*(b+.089),r+.684),0x60574a);
      stoneFace(m,l,t,w,v,tint(chalk,.947+.063*irr(i)));
      m.face(l,t,c,a,0x8a8069);
      m.face(v,w,arch(high,s*b,ridge),arch(low,s*b,ridge),0xa99e84);
      if(i===6){
        const p=mix(mix(l,t,.5),mix(v,w,.5),.471);
        m.frame(p[0],z,0,()=>m.face([-.059,p[1]-.058,s*.025],[.059,p[1]-.058,s*.025],[.059,p[1]+.058,s*.025],[-.059,p[1]+.058,s*.025],0x62574a));
      }
    }
  }
  if(m.near)for(const s of sides)for(let j=0;j<10;j++){
    const low=-.328+j*.552,t=low+.54;
    const radius=2.517;
    const start=y=>y<r?radius:Math.sqrt(max(0,radius**2-(y-r)**2));
    const x1=start(low),x2=start(t),blank=5.524-x1;
    for(const dir of sides){
      const n=round(blank/1.14)+(j%2);
      const at=(i,top)=>{const x=top?x2:x1;return x+(5.51-x)*i/n;};
      for(let i=0;i<n;i++){
        const off=dir*.016,k=19*j+7*i+dir;
        const z=s*(b+.046+.017*irr(k));
        const p=[dir*at(i,0)+off,low,z],q=[dir*at(i+1,0)-off,low,z];
        const u=[dir*at(i,1)+off,t-.021,z],v=[dir*at(i+1,1)-off,t-.021,z];
        stoneFace(m,p,q,v,u,tint(0xbcb69d,.93+.119*irr(43+k)),j===8&&i%2?lichen:granite);
        m.face(p,q,move(q,0,.024,-.084*s),move(p,0,.024,-.084*s),0x706653);
      }
    }
  }
  if(m.near){
    // The raised sill stays below the step limit in both directions.
    m.box(0,.58,.358,.281,0,.124,wetStone);
    m.tread(0,.58,.358,.281,.124);
    m.box(0,0,11.49,5.889,5.15,top,grey);
    m.tread(-3.825,0,3.83,5.616,top);
    m.tread(3.825,0,3.83,5.616,top);
    // Two small through-openings in the northern parapet.
    m.box(0,2.481,11.39,.584,top,top+.213,grey);
    for(const [x,w]of [[-4.326,2.736],[0,5.03],[4.326,2.736]])
      m.box(x,2.481,w,.584,top+.208,top+.551,0xa39780,TEX.stone,1.19,.43);
    m.box(0,2.481,11.39,.584,top+.544,top+.742,grey);
    m.box(0,2.481,11.49,.699,top+.741,top+.852,chalk);
    m.rect(0,2.481,11.49,.68,top+.851,top-.042);
    m.box(0,-2.453,11.274,.656,top,top+.514,grey,TEX.stone,.83,.329);
    m.box(0,-2.453,11.37,.704,top+.514,top+.614,chalk);
    m.rect(0,-2.453,11.33,.65,top+.62,top-.041);
  }
  const a=3.39,d=1.562,deck=6.28,head=8.783;
  for(const s of sides)for(let i=0;i<=3;i++)timberPost(m,-a+i*a*2/3,s*d,top,head,true);
  m.box(1.13,0,4.668,3.28,deck-.333,deck,lacquer);
  m.loft(1.13,0,4.668,3.28,deck,deck-.332);
  for(const s of sides){
    galleryRail(m,1.13,s*1.591,0,4.548,deck,true);
    if(m.near)galleryRail(m,-2.26,s*1.591,0,2.23,top+.48);
  }
  galleryRail(m,3.39,0,PI/2,d*2,deck,true);
  if(m.near){
    for(let i=0;i<13;i++)m.box(1.13,(i-6)*.238,4.637,.221,deck-.025,deck+.023,tint(0x975839,.949+.073*irr(i)));
    for(let j=0;j<6;j++) {
      const t=1.87/6,x=-1.2-(j+.5)*t,y=deck-(deck-top)*j/6;
      m.box(x,0,t,1.647,y-.218,y,tint(0x934330,1+.076*irr(j)));
      if(j<3)m.loft(x,0,t+.008,1.648,y,y-.217);
      else m.tread(x,0,t+.008,1.648,y);
      m.box(x-t/2,0,.059,1.675,y-.042,y+.018,timber);
    }
    for(const s of sides){
      m.beam([-3.159,top+.118,s*.856],[-1.211,deck+.082,s*.856],.137,cinnabar);
      m.rect(-2.187,s*.858,2.029,.124,deck+.073,top-.05);
    }
  }
  eaveWork(m,a,d,head,3,true);
  ridgeRoof(m,a,d,head,true);
}
function shoulder(m,x,z,a,w,y,base,k){
  m.frame(x,z,a,()=>{
    const h=y+1.06;
    if(!m.near){
      m.box(0,0,w,3.14,base,h,0x948d75);
      return;
    }
    m.rect(0,0,w,3.17,h);
    m.box(0,0,w,3.13,base,y,0x928874,TEX.stone,.94,.481);
    for(let i=0;i<ceil(w/5.3);i++){
      const span=w/ceil(w/5.3),p=-w/2+span*i,q=p+span;
      for(const s of sides)for(let j=0;j<ceil((y-base)/3.6);j++){
        const step=(y-base)/ceil((y-base)/3.6),t=base+step*j,v=t+step;
        stoneFace(m,[p,t,s*1.598],[q,t,s*1.598],[q,v,s*1.598],[p,v,s*1.598],0xe5e2d9,mortar);
      }
    }
    const n=ceil(w/1.33);
    for(let i=0;i<n;i++){
      const u=w*((i+.5)/n-.5),d=w/n,r=1.252+.057*irr(k+i);
      m.box(u,r,d-.014,.79,y,y+.551,tint(0x8d896f,1+.111*irr(i)));
      if(i%4!==3){
        const t=h-.102+.043*irr(i+k);
        m.box(u,r,d-.041,.84,y+.551,t,tint(grey,1+.084*irr(k-i)));
        m.box(u,r,d-.012,.928,t,t+.117,0xb8ae99);
      }
      if((i+k)%3===0)stoneFace(m,[u-d*.52,y-.241,1.663],[u+d*.597,y-.351,1.663],
        [u+d*.561,y+.362,1.68],[u-d*.563,y+.441,1.68],0xb6c28b,lichen);
      if(i%3===1)thicket(m,u,1.529,y-.22,.91+.299*sin(i),i+k);
    }
  });
}
function innerRamp(m){
  // The last three broad steps and the timber stair are visible in
  // side views. Approach levels below them interpolate the steep slope.
  terrace(m,-19.572,-3.89,4.36,12.21,0,-4.14,pavers);
  m.frame(-5.74,0,PI/2,()=>{
    stair(m,0,0,3.846,2.55,4.815,5.31,3,4.41,true);
    terrace(m,0,3.196,3.84,1.292,4.815,-2.13,pavers);
    stair(m,0,3.842,3.678,8.747,0,4.815,27,4.81);
  });
  if(m.near){
    for(const s of sides){
      const z=s*2.19;
      for(let j=0;j<9;j++){
        const x=-6.226-j*1.411;
        const y=j<3?5.85-.175*j:5.282-(j-2)*.649;
        m.box(x,z,1.404,.514,-1.36,y,grey,TEX.stone,.79,.384);
        m.box(x,z,1.397,.647,y,y+.133,chalk);
        m.rect(x,z,1.416,.56,y+.133);
      }
    }
    m.box(-8.46,1.75,.391,.15,4.815,5.54,0xb5aa93);
    m.box(-7.956,1.74,.469,.176,4.815,5.34,chalk);
  }
}
// Earth and stones under the two sides of the stair. The north-facing
// photograph shows a much steeper bank on the right than on the left.
function stairBanks(m){
  const course=[];
  for(let j=0;j<5;j++)for(let i=0;i<(m.near?5:2);i++){
    const t=i/(m.near?5:2);
    course.push([4+14*j+t*12.4,-5.96*(j+t)]);
  }
  course.push([72.412,-29.8]);
  for(const s of sides){
    let previous;
    for(let k=0;k<course.length;k++){
      const [z,h]=course[k],front=s>0?max(0,min(1,(19-z)*.12)):0;
      const facet=irr(7*k+4*s);
      const edge=[s*1.387,h-.303,z],soil=[s*(2.906+.37*facet),h-.234+.206*facet+1.35*front,z];
      const rock=[s*(5.081+.719*facet),h-.428+.214*irr(k)+2.067*front,z];
      const shoulder=[s*(7.742+.34*irr(k)),h-1.267+.437*irr(k+3*s)+1.641*front,z];
      const root=[s*(11.122+.814*facet),h-6.472,z];
      const row=m.near?[edge,soil,rock,shoulder,root]:[edge,rock,root];
      if(previous)for(let j=1;j<row.length;j++){
        const hue=tint(j%2?0x898067:0x8b8668,.93+.113*irr(j+3*k));
        stoneFace(m,previous[j-1],previous[j],row[j],row[j-1],hue,
          j===1||j===4?granite:lichen);
      }
      previous=row;
      if(!m.near||k%3===0)continue;
      const [x,y]=mix(soil,rock,.53);
      thicket(m,x,z,y-.35,1.271+.246*facet,k+1,k%2?0x586232:0x53733f);
    }
  }
}
function mountainSteps(m){
  stairBanks(m);
  // The two packs of steps meet at the landing at 202.70 m above sea level.
  for(let i=0;i<5;i++){
    const z=4+14*i,h=-5.96*i,t=h-5.96;
    stair(m,0,z,2.83,12.4,t,h,34,5.67);
    terrace(m,0,z+12.4+(i===4?2.7:.8),i===4?4.83:4.01,i===4?5.4:1.6,t,t-5.15,pavers);
    if(!m.near)continue;
    for(const s of sides){
      for(let j=0;j<10;j++){
        const k=i*10+j,f=(j+.5)/10,p=z+f*12.4,y=h-5.96*f;
        const x=s*(2.01+.12*irr(k+4*s));
        chunk(m,x,p,.641,.947,y-2.381,2.707+.31*irr(k+s),k,0x928b74);
        if(j%2===0){
          const u=x+s*(i===4&&j>=6&&s===1?2.934:1.478);
          chunk(m,u,p,1.75,2.03,y-5.86,6.45+.78*irr(j+3*s),k+7,0x807f69);
          const brush=1.013+.32*irr(k+s);
          thicket(m,u,p-.19,y+(brush<.93?-.381:.066),brush,k+s+1);
        }
      }
      const v=i*3+(s+1);
      wooded(m,s*(6.71+.55*irr(v)),z+5.67,h-4.531,9.97+1.49*irr(v),v,i===3,true);
      wooded(m,s*((s===1&&i===4?8.18:5.48)+.298*irr(v)),z+9.32,h-5.912,7.61+1.12*irr(v),v+5,i===1);
    }
  }
}
export function taehunggate(m){
  terrace(m,0,-3.55,17.44,15.1,0,-5.64,pavers);
  gateway(m);
  innerRamp(m);
  if(m.near)for(let j=0;j<7;j++){
    const x=-7.39-1.536*j,z=-4.73+.151*irr(j);
    chunk(m,x,z,1.81,2.41,-1.22,1.921+.336*(7-j)+.3*irr(j),j,0x827d67);
    thicket(m,x,z,-.11+.297*(7-j),1.465,j,0x44683b);
  }
  shoulder(m,-12.323,3.837,0,14.021,4.818,-4.14,1);
  shoulder(m,-23.24,3.309,.144,8.51,4.12,-3.91,2);
  shoulder(m,-31.121,1.626,.29,8.32,3.62,-4.21,4);
  shoulder(m,9.61,.542,-.13,8.814,5.204,-4.7,3);
  shoulder(m,17.76,-.857,-.19,8.467,5.091,-3.19,2);
  shoulder(m,26.331,-2.962,-.343,9.716,4.561,-4.86,5);
  if(m.near){
    m.box(-3.731,3.531,1.581,.306,-.36,.92,grey);
    m.box(-3.731,3.531,1.773,.423,-.017,.153,ash);
    m.frame(-3.731,3.715,0,()=>trimPanel(m,1.515,.263,.604,marker));
    m.rect(-3.731,3.51,1.76,.466,.89);
    for(const s of sides)for(let j=0;j<9;j++){
      const x=s*(2.64+.965*j),z=s<0&&j>2?6.877:3.336;
      chunk(m,x,z,1.17,1.37,-4.26,3.927+1.374*irr(j+s),j+2,wetStone);
      if(j%2===0){
        const v=s<0?2.611:j<3?2.673:2.105-.136*(x-9.61);
        thicket(m,x,v,(s<0?4.611:4.981)+.16*irr(j),.936,j+2);
      }
    }
    for(let j=0;j<15;j++){
      const x=4.546+j*.697,z=2.966+2.047*sin(j*.7);
      chunk(m,x,z,1.793,1.787,-6.13,5.807+.542*irr(j),j,0x92876d);
      thicket(m,x,z,-1.389+.6*irr(j),1.86+.348*irr(j+2),j);
    }
  }
  for(const [x,z,y,h,k]of [[-8.71,7.13,-2.4,11.6,3],[-14,6.43,-3.19,12.01,7],[-6.36,9.43,-4.96,8.08,5],
    [6.53,5.37,-3.75,12.21,6],[8.14,6.88,-4.411,11.6,4],[9.72,-5.32,-.34,9.77,8],
    [16.48,-7.96,-.52,9.58,5],[4.97,-9.41,-.29,9.43,6],[4.94,-19.82,1.39,12.45,7],[-5.94,-24.18,3.73,9.87,8],[8.87,-19.61,.845,11.42,3],[-5.22,-13.15,-.2,11.84,11],
    [-14.13,-12.89,-.73,12.62,10],[-22.14,-12.15,-.815,11.41,6]])wooded(m,x,z,y,h,k,k===8,true);
  mountainSteps(m);
  gateTurn(m);
  understory(m,[
    [-20,10,-1.2,14],[-26,12,-3.1,11],[-25,8,-1.8,12],[-18,13,-2.9,9],[-15,16,-5.5,14],
    [-13,19,-7.8,14],[-11,27,-11.7,14],[-14,33,-13.9,12],[-23,-20,0.7,13],[-29,-16,-0.7,12],
    [-13,-23,1.7,14],[12,-26,3.6,13],[17,-17,0.2,14],[14,-12,-0.5,11],[23,-12,-0.7,13],
    [31,-8,-5.9,13],[29,3,-7.6,12],[23,5,-3.7,14],[18,7,-3.4,10],[14,11,-5.9,11],
    [13,16,-8.9,13],[10,20,-10.7,13],[11,26,-13.4,9],[10,32,-16.7,10],[11,37,-19.2,13]]);
  distantColours(m);
}
function gateTurn(m){
  terrace(m,-13.06,-8.64,8.68,2.97,0,-3.88);
  terrace(m,-24.112,-9,4.734,2.883,0,-2.74);
  m.frame(-26.479,-9,PI/2,()=>stair(m,0,0,2.787,2.321,-.64,0,4,3.46));
  terrace(m,-34.348,-9,11.096,2.91,-.64,-4.271);
  for(const [x,z,y,h,k]of [[-23.7,-4.1,-.641,9.1,7],[-26.7,-12.45,-.39,10.1,8],
    [-30.71,-5.41,-1.57,9.6,9],[-35.84,-12.85,-2.31,8.63,10],[-38,-4.28,-2.45,10.49,11]])
    wooded(m,x,z,y,h,k,k===9,k!==9);
  if(!m.near)return;
  for(const s of sides)for(let j=0;j<10;j++){
    const x=-22.82-1.611*j,z=-9+s*(2.218+.235*irr(j+s)),y=x<-27?-.64:0;
    chunk(m,x,z,.885,.691,y-1.873,2.198+.46*irr(j+s),j+11,wetStone);
    if(j%2)thicket(m,x,z+s*.355,y-.49,1.253,j+s);
  }
}

// Stations follow the exposed granite above Komo. The lip recedes by ten
// metres. Close courses at the two ledges create shadows below the slab.
const cliffs=[
  [-42,24,24,16],[-37,17,32,8],[-32,11,36,3],[-28,7,37,-2],[-24,3,40,-5],
  [-18,1,39,-6],[-14,.1,38,-7],[-10,-1,37.3,-8],[-7,-.6,36.9,-8.5],
  [-4.3,-1.4,37.1,-9.3],[-1.65,-2.2,37,-10],[1.65,-2.2,37,-10],
  [4.7,-1.1,37.7,-9.7],[8,.33,38.5,-8.3],[12,1.2,39.3,-7.4],[16,2.8,40.7,-5.8],
  [19,5.5,39.3,-2.5],[23,10,35.3,3.6],[26,17,28,10.2],[31,19,22.5,14]
];
// Each ledge uses a pair of closely spaced levels so the overhang has
// a real underside. The centre line describes the rock below the jet.
function escarpment(m){
  const levels=[[-1.7,-1.86],[2.92,-1.84],[3.38,-.86],[8.33,-1.05],[8.79,-1.32],[13.44,-1.17],
    [17.21,-2.11],[17.61,-1.34],[20.93,-1.09],[22.06,-1.53],[23.23,-1.13],[24.71,-.865],
    [25.39,-.647],[26.56,-1.71],[28.67,-3.34],[31.49,-5.94],[35.37,-8.77],[37,-10.42]];
  const tones=[0x504b47,0x3b332e,0x85796b,0x5d574e,0x73695e,0x796e61,0x534f49,0x9b9280,0x766b5e,
    0x9c9387,0x8d8376,0x93897a,0xcfc6b6,0xd1c7ba,0xded5c9,0xe3d7c9,0xe7e3d9];
  const offsets=[0,.012,.68,.33,.16,.372,-.61,1.17,1.1,.95,1.32,.88,.46,.15,.088,-.16,-.16,0];
  const nodes=cliffs.map(([x,z,h,b],i)=>levels.map(([y,u],j)=>{
    const r=max(0,min(1,(abs(x)-3)/5.71)),a=max(0,y/37),s=min(1,(1-a)*5)*r;
    const dx=s*(.425*irr(j+i*5)+.67*cos(i*2.13+a*4.1));
    const rise=a*(h-37)+s*(2.58*sin(i*.719+a*1.979)+3.17*cos(.619*i+a*3.524)
      +.18*irr(2*j+i)+.723*sin(2.845*i+1.822*a));
    const bed=z+(b-z)*a**3.52+offsets[j]+s*(.52*sin(i*2.3+j*.442)+.41*irr(i+13));
    return [x+dx,j?y+rise:y,u+(bed-u)*r];
  }));
  const rows=m.near?levels.map((_,i)=>i):[0,5,12,17];
  const draw=(p,q,r,hue,k)=>{
    if(!m.near)return m.tri(p,q,r,hue);
    const uv1=granite[0],uv2=granite[1],uv3=granite[k%3?3:2];
    for(const [[x,y,z],t]of [[p,uv1],[q,uv2],[r,uv3]]){
      const d=abs(x+1.24),wet=min(1,max(0,(5.16-d)/3.21))*min(1,max(0,(27-y)*.712));
      const fold=max(0,sin(x*1.917-.176*y)*.51+.56*cos(x*4.327+.24*y));
      const shade=(1-.47*wet)*(.991+.076*sin(.83*x+2.754*y))*(1-.22*fold);
      m.vertex([x,y,z],tint(hue,shade),rough,t);
    }
  };
  for(let i=1;i<nodes.length;i++){
    const p=nodes[i-1],q=nodes[i];
    for(let j=1;j<rows.length;j++){
      const k=rows[j-1],l=rows[j],c=tint(tones[k],1+.104*irr(i+.21*k)+.096*cos(i*.79));
      draw(p[k],q[k],p[l],c,i+k);
      draw(q[k],q[l],p[l],tint(c,.948+.089*irr(i+7*k)),i-k);
      if(m.near&&k>0&&i!==11&&(k===12||k===9||k===6||k===4||(k+i*2)%7===0)){
        const a=move(p[k],0,.05,.072),b=move(q[k],0,.05,.072);
        m.face(up(a,-.111),up(b,-.166),b,a,tint(c,.451));
      }
    }
    const cap=([x,y])=>[x,abs(x)<12?36.743:min(y-.051,36.65),-34.551];
    const u=p.at(-1),v=q.at(-1),a=cap(u),b=cap(v);
    const shoulder=(p,q)=>abs(p[0])<14?[p[0],36.773,-12.59]:mix(p,q,.407);
    const c=shoulder(u,a),d=shoulder(v,b);
    if(m.near){
      stoneFace(m,u,v,d,c,i>5&&i<16?0xc5baac:0x8f906d);
      stoneFace(m,c,d,b,a,i>5&&i<16?0xc2b8a6:0x878d6a);
    }else m.face(u,v,b,a,0xa89b88);
    m.face(a,b,[b[0],-2,b[2]],[a[0],-2,a[2]],wetStone);
    const z=i===2?11.39:max(...p.map(v=>v[2]),...q.map(v=>v[2]));
    if(i===2)m.rect(-35.06,15,2.927,6.14,32.66);
    m.rect((u[0]+v[0])/2,(z-33.55)/2,v[0]-u[0]+.02,z+35.55,36.75);
  }
  for(const a of [nodes[0],nodes.at(-1)])for(let j=1;j<rows.length;j++){
    const p=a[rows[j-1]],q=a[rows[j]];
    stoneFace(m,p,q,[q[0],q[1],-34.551],[p[0],p[1],-34.551],0x887e69);
  }
  // White quartz veins fork below the upper run. The black wet streaks
  // along the lip are attached to the rock rather than the flow material.
  if(!m.near)return;
  for(let i=0;i<cliffs.length-1;i++){
    const p=nodes[i],q=nodes[i+1];
    for(const k of [0,1,2,3]){
      const first=1+(i+k)%4,last=11+(k+2*i)%6;
      const w=(k===2?.119:.014)+.026*abs(irr(k+i));
      const at=(j,s)=>{
        const a=.139+.217*k+.117*sin(.813*j+i*.78);
        return move(mix(p[j],q[j],a+s*w),0,.025,.047);
      };
      for(let j=first;j<last;j++){
        if(irr(k+j+i*11)>.67)continue;
        const c=tint(tones[j],k===3?1.19:k===2?.857:.53+.176*irr(k+.22*i));
        m.face(at(j,0),at(j,1),at(j+1,1),at(j+1,0),c);
      }
    }
  }
}
// The two banks have different weathering patterns. One large slab
// hangs above a dark notch on the left. The opposite bank sheds thin,
// diagonal layers with almost black, moisture-stained joints.
function ledges(m){
  // Weathering and traces of vertical inscriptions projected on the same
  // plane as the host granite. Worn strokes have no invented dedications.
  function incise(a,b,p,k){
    const mark=(t,u)=>move(mix(mix(a,b,t),p,u),0,.019,.038);
    for(let row=0;row<5;row++)for(let j=0;j<3;j++){
      const t=.323+.117*j+.054*irr(row*7+j),v=.131+.128*row;
      const w=.104-.021*irr(k+j),h=.086+.017*irr(k-row);
      const s=row*9+j+2*k;
      const line=(x,y)=>mark(t+w*x,v+h*y);
      const draw=(x,y,u,v,d,e)=>m.face(line(x,y),line(u,v),line(u+d,v+e),line(x+d,y+e),tint(0x635548,.917+.134*irr(s)));
      if(irr(s)>.817)continue;
      draw(.118,.577,.867,.47,.014,.132);
      if(s%3)draw(.359,0,.401,.981,.193,0);
      if(s%4)draw(.98,.798,.27,.91,.004,.116);
      if(s%5)draw(.887,.1,.55,.718,.216,.083);
    }
  }

  function plate(center,rim,c,k){
    const back=([x,y,z])=>[x,y+.246,z-4.617];
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length],d=back(a),e=back(b);
      m.tri(a,b,center,tint(c,.967+.092*irr(k+2*i)),m.near?rough:0,granite);
      if(!m.near)continue;
      m.face(a,b,e,d,tint(c,.62+.12*irr(i)));
      if(k===1&&(i===0||i===2)||k===5&&i===0)incise(a,b,center,k+i);
      const at=(t,h)=>move(mix(mix(a,b,t),center,h),0,.023,.058);
      if((i+k)%3===2){
        for(let j=0;j<3;j++){
          const s=.23+j*.18,t=s+.18,q=.18+.107*irr(i+j);
          const w=q+.058;
          m.face(at(q,s),at(w,s),at(.18+.108*irr(i+j+1)+.057,t),at(.18+.108*irr(i+j+1),t),tint(c,.56));
        }
      }
      m.face(at(0,0),at(1,0),at(.985,.055),at(.015,.043),tint(c,.596));
    }
  }
  plate([-10.38,13.81,2.13],[[-16.58,20.64,1.91],[-9.42,17.52,1.81],[-5.51,14.66,.893],
    [-4.46,8.98,.91],[-6.01,5.37,1.22],[-13.32,8.92,1.38],[-16.16,13.76,2.62]],0xbdb2a5,1);
  plate([-8.01,20.35,2.05],[[-15.17,22.2,1.75],[-9.62,23.1,1.67],[-4.41,22.1,-.16],
    [-3.11,20.97,.09],[-4.11,18.02,1.44],[-5.58,18.67,2.91],[-10.34,18.26,2.53]],0xd1c8b5,2);
  plate([-9.82,23.9,.94],[[-16.14,26.69,.52],[-6.51,25.55,-.44],[-2.77,24.62,-.36],
    [-3.32,22.59,.38],[-7.81,22.76,1.79],[-13.51,23.29,1.55]],0xc4b9ad,3);
  plate([6.91,13.38,2.13],[[.64,17.3,-.31],[4.76,19.82,.57],[7.28,19.1,1.67],
    [12.36,14.6,2.38],[12.9,9.01,3.15],[9.61,8.94,2.51],[3.81,12.17,1.05]],0x867b70,4);
  plate([14.22,18.07,4.16],[[9.33,23.3,1.59],[15.4,25,2.86],[18.44,24.1,3.83],
    [20.1,15.76,6.55],[14.32,10.97,4.62],[10.67,12.6,2.41]],0xb2aaa0,5);
  for(let i=0;i<5;i++){
    if(!m.near&&i!==1&&i!==4)continue;
    const h=[0,.917,2.64,4.19,5.64][i],u=i*.61+.226*irr(i);
    plate([8.43-u+.48*irr(i),4.82+h,3.34+.328*irr(i)],[[.42+u,11.08+h,.69],[8.5-u,6.44+h+.416*irr(i),2.96+.238*irr(i)],[13.96+1.94*u,2.91+h+.312*irr(i),4.61+.44*i],
      [13.41+u,1.34+h*.67,4.55],[9.33,4.15+h,3.26],[4.61-u,6.63+h,1.03]],0x887e70+i*0x080807,7+i);
  }
  plate([-18.4,12.7,3.21],[[-23,18.92,3.6],[-18.7,18.12,2.03],[-16.3,14.9,1.63],
    [-13.3,5.6,.86],[-18.1,4.2,1.37],[-21.6,8.11,2.64]],0x726b61,9);
  plate([-21.2,6.04,4.41],[[-25.8,11.1,5.31],[-19.9,8.78,3.11],[-18.91,3.1,1.43],
    [-22.5,.52,3.1],[-26.45,1.83,5.44]],0x7c7267,11);
  // A slanted fold, with a pocket of shade underneath.
  if(m.near){
    const rim=[[-15.99,20.63,2.11],[-12.51,18.41,2.58],[-8.94,16.37,2.73],
      [-6.52,15.11,1.877],[-4.32,13.4,1.297]];
    for(let i=1;i<rim.length;i++){
      const a=rim[i-1],b=rim[i];
      m.face(a,b,move(b,.41,-.72,-1.1),move(a,.45,-.711,-1.095),0x433932);
      stoneFace(m,up(a,.311),up(b,.37),b,a,0xb4a99b);
    }
  }
  for(const [x,z,w,d,y,h,k]of [[-39,5.72,8.42,9.14,-2,23,4],[-42.4,7.38,8.47,10.54,8,19.44,7],
    [29.21,14.31,8.37,9.71,-2.07,20.35,2],[27.6,7.01,6.82,7.7,10,18.51,11]]){
    chunk(m,x,z,w,d,y,h,k,0x958b7a,true);
    m.rect(x,z,w*1.45,d*1.61,h+y);
  }
  if(m.near){
    for(const [x,y,z] of [[-24,23,2.6],[-17.4,30,-3.5],[-18.87,22.6,1.91],[-13.87,27.4,.344],
      [4.72,19.15,.44],[6.44,19.39,1.197],[12.75,15.169,2.959],[15.92,9.02,4.451]]){
      chunk(m,x,z-.26,1.54,1.267,y-1.715,2.267,5,0x79765e);
      thicket(m,x,z,y+.142,1.212,14,0x515833);
      thicket(m,x-.327,z,y+.376,.83,2,0x628549);
    }
  }
}
function woodedRim(m){
  // The rim breaks into small crowns immediately above the bare lip.
  // Follow each actual station rather than floating a row over the valley.
  for(const [i,[x,,y,z]] of cliffs.entries()){
    if(abs(x)<9.57)continue;
    const w=x<0?4.81:4.47,r=(i===0||i===19)?.809:1;
    const v=y-.316,base=z-1.431;
    const c=x<0?0x425b3c:0x567337;
    crown(m,x,base,v,w*r,4.76+1.11*irr(i),i,c,i%4===3);
    if(!m.near)continue;
    for(let j=0;j<4;j++){
      const t=i*4+j,a=x+cos(1.78*t)*2.12,b=base+sin(t*1.319)*1.988;
      const h=(2.16+.641*irr(3*t))*(j===2?1.56:1);
      const s=v+.992+.682*irr(t);
      crown(m,a,b,s,h,1.088*h,t,tint(c,1.216+.183*irr(t)),j===0);
      if(j===1||j===2)m.beam([x,y-1.921,z-1.117],[a,s+.53,b],.147,bark,3);
    }
  }

  // Pines remain on the skyline in winter. The exposed centre is bare.
  const trees=[[-34,-6,34,10],[-29,-7,35.13,7.23],[-23,-8.01,38.2,8.11],[-20,-11,37.99,9.08],
    [-16.47,-10,37.36,8.85],[-11.74,-10.23,36.99,6.12],[-9.82,-16,36.71,8.282],
    [10.94,-14,36.66,7.29],[12.77,-12,37.62,7.36],[15.65,-8.76,38.74,9.02],[20,-8,37.62,7.786],
    [23.7,-6.26,33.34,7.923],[27.01,-1.23,26.68,10.25]];
  for(const [k,[x,z,y,h]]of trees.entries())wooded(m,x,z,y,h,k,k%3!==1,k%2===1);
  for(const s of sides)for(let i=0;i<6;i++){
    const x=s*((s===1?23.79:39.12)+2.43*cos(i*2.32)),z=15.8-2.842*i,y=1.45+4.85*i;
    if(!m.near){
      if(i%2===0)distantTree(m,x,z,y-4.176,5.82,11.4,i+1,0x456237,i===4);
      continue;
    }
    crown(m,x,z,y,5.211,6.13,i+1,i%2?0x456237:0x43673c,i%3===1);
    for(let j=0;j<3;j++){
      const u=x+s*(2.43*j-1.03),v=z+j*2.4-1.42;
      crown(m,u,v,y+.677*irr(i+j),2.84+1.27*sin(i+j),4.537,i+j+3,
        [0x506d36,0x56713f,0x41673d][j],i===4);
    }
  }
  for(const s of sides)for(let j=0;j<4;j++){
    const x=s*(14.36+6.572*j),v=36.798+1.027*irr(j);
    crown(m,x,-22.83,v,5.31,6.27,j+4,s<0?0x3a573b:0x455d3c,j===2);
    if(m.near)for(let i=0;i<3;i++)
      crown(m,x+i-1,-22.94+3.933*i,v+.88*irr(i+j),3.79,4.914,j+i,0x506a3d,i===0);
  }
}

// Above the lip the water moves through a narrow notch. The sheet
// detaches below the pale granite and fans out on the last third.
function spout(m){
  m.jet=[water,...jet];
  const course=[[0,37,-10.347,1.171,.058],[-.017,36.841,-9.813,1.008,.122],
    [-.142,35.37,-8.091,.839,.172],[-.421,31.49,-5.129,.763,.157],
    [-.763,28.67,-2.638,.741,.175],[-1.13,26.56,-.938,.723,.198],
    [-1.264,25.39,-.102,.714,.227],[-1.39,24.71,.407,.71,.257],
    [-1.669,22.24,1.463,.677,.288],[-1.874,19.31,2.171,.709,.37],
    [-2.237,15.4,3.12,.833,.497],[-2.515,12.441,3.721,.982,.656],
    [-2.642,9.23,4.31,1.219,.813],[-2.857,4.84,4.988,1.581,.933],
    [-2.958,2.631,5.283,1.748,.989],[-3,1.174,5.461,1.973,1.159],[-3.04,-.013,5.57,2.197,1.227]];
  const n=m.near?14:5,rows=m.near?course.map((_,i)=>i):[0,3,6,9,13,16];
  function at(i,j){
    const [x,y,z,w,d]=course[i],a=TAU*j/n;
    const t=1+.114*sin(i*1.915+3*a)+.057*cos(i*.831+5*a);
    return [x+t*w*cos(a),y,z+t*d*sin(a)];
  }
  for(let k=1;k<rows.length;k++)for(let j=0;j<n;j++){
    const i=rows[k],h=rows[k-1],p=at(i,j),q=at(i,j+1),u=at(h,j),v=at(h,j+1);
    if(!m.near){m.face(p,q,v,u,0xe5efed,water,streak);continue;}
    const r=.906+.059*sin(j*1.81+i*.21)+.054*irr(j+2*i);
    m.face(p,q,v,u,tint(0xf5ffff,r),water,streak);
  }
  if(!m.near)return;
  for(let i=0;i<33;i++){
    const k=1+i%6,b=11+i%6,w=.034+.051*(i%3);
    const line=(h,side)=>{
      const a=i*2.412+.071*irr(i+h),[x,y,z,r,d]=course[h];
      const f=1.038+.088*sin(i*1.523)+((i%6===0?.54:.28)*(h-k)/(b-k));
      return [x+r*f*cos(a)-side*w*sin(a),y,z+d*f*sin(a)+side*w*cos(a)];
    };
    for(let j=k;j<b;j++)m.face(line(j+1,-1),line(j+1,1),line(j,1),line(j,-1),
      i%4?0xfffdfa:0xbdd1d5,water,streak);
  }
  // Fans of rebound spray. Use small individual droplets at the edges.
  for(let i=0;i<104;i++){
    const a=i*2.4,s=sin(a),c=cos(a),deep=1.42+.35*irr(i);
    const pt=(r,h,t)=>[-3.04+1.49*r*c+t*s,h,5.57+r*s-t*c];
    const h=.291+.833*sin(i*4.61)**2;
    m.tri(pt(deep,.031,-.21),pt(deep,.031,.21),pt(deep+.437,h,0),i%3?0xe9f4ef:0xc3dfdc);
    if(i%3){
      const y=h+.15+.416*cos(i)**2,r=deep+.58+.29*irr(i);
      m.tri(pt(r,y,-.044),pt(r,y,.044),pt(r+.117,y+.138,0),0xedf9f7);
    }
  }
  // An ochre tide mark on the granite above the wet channel.
  for(const s of sides)for(let j=1;j<8;j++){
    const line=(i,k)=>{
      const [x,y,z,w]=course[i];
      return [x+s*(w+.057+.108*irr(i)+k*.22),y-.035,z-.253];
    };
    m.face(line(j-1,0),line(j-1,1),line(j,1),line(j,0),j<5?0x907965:0x675e55);
  }
}
function pool(m){
  const n=m.near?55:22,X=-2,Z=20.94;
  const edge=(i,r)=>{
    const a=TAU*i/n,k=1+.029*sin(3*a)+.024*cos(5*a)+.018*sin(11*a);
    return [X+20.61*cos(a)*k*r,0,Z+20*sin(a)*k*r];
  };
  const surface=p=>{
    const [x,y,z]=p,x0=x-X,z0=z-Z;
    const r=hypot(x0/20.61,z0/20),f=min(1,max(0,(r-.62)*2.61));
    const w=min(1,max(0,(.74-x0/18+z0/26)*.617)),u=1-w;
    const k=.117*irr(x+z*.77)+.141*cos(z*.443+.125*x);
    const t=min(1,max(0,(f*w+.09*k)*1.164)),h=min(1,max(0,1-hypot(x+3,z-5.57)/10));
    const mix=(a,b,c)=>max(0,min(255,round((a*(1-t)+b*t+c*h)*(1+k*.173))));
    const color=mix(43-14*u,204,41)*65536+mix(107-22*u,180,61)*256+mix(83-16*u,117,64);
    m.vertex(p,color,m.near?water:0,uv(77+3.25*x0,91+3.61*z0));
  };
  const radii=m.near?[0,.298,.61,.77,.863,.917,.963,1,1.064]:[0,.729,1.064];
  for(let i=0;i<n;i++){
    for(let j=1;j<radii.length;j++){
      const r=radii[j-1],s=radii[j];
      const a=edge(i,r),b=edge(i+1,r),c=edge(i+1,s),d=edge(i,s);
      if(r>0){surface(a);surface(b);surface(d);}
      surface(b);surface(c);surface(d);
    }
    const a=edge(i,1.064),b=edge(i+1,1.064);
    // Leave a notch in the north-west rim for the outflow.
    if(a[0]<8.8||a[0]>15.6||a[2]<31){
      const c=up(edge(i+1,1.139),.084),d=up(edge(i,1.139),.084);
      if(m.near)m.face(a,b,c,d,0xe7dac6,water,pebbles);
    }
  }
  m.block(seq(28,i=>[X+21.17*cos(TAU*i/28),Z+20.51*sin(TAU*i/28)]),1.55);
  for(let j=0;j<(m.near?9:1);j++){
    const spot=(i,k)=>{
      const a=TAU*i/n,r=1.31+.103*sin(11*a)+j*.552+k*(j?.163:.413);
      return [-3.04+1.73*r*cos(a),.047,5.57+r*sin(a)];
    };
    for(let i=0;i<n;i++){
      if(j&&sin(i*2.616+j)<-.854+.196*j)continue;
      if(!j)m.tri([-3.04,.047,5.57],spot(i,0),spot(i+1,0),0xd4ede7);
      if(m.near)m.face(spot(i,0),spot(i+1,0),spot(i+1,1),spot(i,1),j?0x8eb1a4:0xd1e4da);
    }
  }
  if(!m.near)return;
  for(let i=0;i<228;i++){
    const a=2.402*i,r=Math.sqrt(i/228);
    const x=X+19.8*r*cos(a),z=Z+19.54*r*sin(a),s=.074+.373*cos(i*4.9)**2;
    m.tri([x-s,.022,z],[x+s,.022,z+.027],[x+.055,.022,z+.091],i%6?0x7e9f88:0xc5d1aa);
  }
}
// Narrow water passages use the static ripple and gravel art. The only
// animated rectangle in the packet belongs to the free fall above.
function brook(m,sections,top){
  const p=sections.map(([x,z,h,w])=>[[x-w,h,z],[x+w,h,z]]);
  for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[c,d]=p[i];
    m.face(a,b,d,c,i%2?0x557c70:0x4c7c72,water,ripple);
    if(!m.near)continue;
    for(const s of sides){
      const u=s<0?a:b,v=s<0?c:d;
      const dx=top?s*2.83:(s<0?8.66:15.698)-u[0],dz=top?s*2.83:(s<0?8.66:15.698)-v[0];
      const q=move(u,dx,top?.346:.21,0),r=move(v,dz,top?.346:.21,0);
      if(top){
        const l=mix(u,q,.161),k=mix(v,r,.161);
        stoneFace(m,u,v,k,l,0xa47d59);
        stoneFace(m,l,k,r,q,0xc4b39c);
      }else m.face(u,v,r,q,0xc4b398,water,pebbles);
      if(!top){
        const up=(p,i)=>[p[0],max(p[1]+.086,i>8?-1.47:-.081),p[2]];
        stoneFace(m,q,r,up(r,i),up(q,i-1),grey,mortar);
      }
      if(i===1&&!top)continue;
      for(let j=0;j<3;j++){
        const [x,y,z]=mix(u,v,j*.33+.191),e=i*3+j;
        const w=(top?.644:.327)+.12*irr(e+3*s);
        if(!top&&z>47.46&&z<52.062)continue;
        const embed=!top&&i>7?1.594:.383;
        chunk(m,x+(top?.849:.374)*s,z,w,w*1.25,y-embed,w+embed-.112,e,i%3?grey:wetStone);
      }
    }
    for(let j=0;j<4;j++){
      const t=.21+.177*j+.066*irr(i+j),u=mix(a,b,t),v=mix(c,d,t);
      m.tri(up(mix(u,v,.13),.043),move(mix(u,v,.223),.066,.043,0),
        up(mix(u,v,.44+.31*irr(i+j)),.043),0xbdd3c7);
    }
  }
}
function intake(m){
  // A shallow rock channel represents the northern water outlet reported
  // in the fortress inventory. There is no evidence for a second arch here.
  brook(m,[[-5.11,-77.71,37.713,1.92],[-4.44,-71.34,37.559,1.337],[-1.21,-65.44,37.483,1.973],
    [.352,-56.48,37.397,1.459],[-2.57,-48.06,37.314,1.778],[-1.173,-38.86,37.229,1.36],
    [-.23,-30.7,37.146,1.434],[.444,-23.31,37.07,1.104],[.118,-17.12,37.041,1.244]],true);
  for(const s of sides){
    for(let j=0;j<5;j++){
      const x=s*(5.524+.348*sin(.752*j))+[-4.428,-2.08,-.61,-.338,-.74][j],z=-71.22+j*4.271;
      chunk(m,x,z,2.36,3.118,36.04,2.279+.827*irr(j),j+3,wetStone,j===2);
      if(m.near)thicket(m,x+s,z,37.812,1.661,j+2);
    }
    wooded(m,s*7.047-3.45,-70,36.51,8.323,s+4,s===1,true);
  }
  const n=m.near?38:13;
  for(let i=0;i<n;i++){
    const rim=(j,r)=>{
      const a=TAU*j/n,t=r*(1+.034*sin(5*a)+.019*cos(3*a));
      return [4.027*cos(a)*t,37.01,-14.176+4.197*sin(a)*t];
    };
    const a=rim(i,1),b=rim(i+1,1);
    const coords=([x,,z])=>uv(77+12*x,91+13*(z+14));
    m.tri([0,37.01,-14.176],a,b,0x587864,water,[uv(77,91),coords(a),coords(b)]);
    if(m.near&&abs(a[0])>1.016){
      const u=up(rim(i,1.177),.097),v=up(rim(i+1,1.177),.087);
      m.face(a,b,v,u,0xb3a092,rough,granite);
      const p=up(rim(i,1.036),.047),q=up(rim(i+1,1.036),.047);
      m.face(a,b,q,p,0x926b46);
    }
  }
  m.block(seq(20,i=>[4.259*cos(TAU*i/20),-14.176+4.176*sin(TAU*i/20)]),38.23);
  m.rect(.036,-30.88,3.962,27.72,38.41);
  chunk(m,.31,-14.97,1.51,1.194,36.318,1.921,5,0xa3a196,true);
  chunk(m,.598,-15.29,1.312,.976,37.077,1.228,7,0xc9c6b9,true);
  if(m.near){
    // Pale water-worn rock, bronze tide line and a few small eddies.
    for(let j=0;j<15;j++){
      const a=j*TAU/15;
      if(j%5!==0)chunk(m,.36+1.2*cos(a),-14.99+.925*sin(a),
        .409,.371,36.618,.872+.313*irr(j),j+3,0x948972);
      const at=(a,r)=>[.317+(1.696+r)*cos(a),37.061,-14.981+(1.261+.77*r)*sin(a)];
      for(let i=0;i<3;i++){
        const t=a+.588*i,r=.661*i;
        if(sin(t)<-.742&&i===0)continue;
        m.face(at(t,r),at(t+.309,r),at(t+.31,r+.035),at(t,r+.032),0x9db6ab);
      }
    }
    for(let j=0;j<9;j++){
      const x=(j-4)*.218+.061*irr(3*j),a=-13.81+.113*j,b=-11.671+.068*irr(j);
      const p=[x-.089,37.064,a],q=[x+.037,37.064,a-.182];
      const r=[x*.77+.084,37.083,b],v=[x*.77-.038,37.081,b];
      m.face(p,q,r,v,0x84a49d);
      m.tri(v,r,[x*.914,37.082,-10.418],0xe1f4ed);
    }
  }
  for(const s of sides){
    chunk(m,5.627*s,-10.456,3.117,1.527,36.711,1.616,3+s,0xc3b4a9,true);
    m.rect(5.62*s,-10.46,4.641,2.926,38.462);
    m.rect(1.545*s,-9.957,3.13,.412,39.237);
  }
}
function outlet(m){
  // The pool drains past the rocks beneath the pavilion, then recedes
  // into the lower terrain. The bend and the small crossing are inferred.
  brook(m,[[11.37,35.28,.024,1.611],[12.62,38.48,-.089,1.646],[12.27,41.5,-.228,1.52],
    [11.68,45.27,-.544,1.68],[12.05,47.62,-.816,1.91],[12.24,51.97,-1.021,1.91],
    [12.65,54.34,-1.24,1.744],[12.16,58.81,-1.616,1.81],[11.272,62.17,-2.06,2.13],
    [10.174,66.21,-2.99,1.64],[9.701,70.36,-4.05,1.83]],false);
  for(const s of sides){
    const z=s===1?55.177:41.68;
    m.rect(12.144,z,6.88,s===1?7.61:10.986,.96);
  }
}

function ironSpan(m,x,z,w,d,y,lattice=true){
  const c=0x305765,green=0x438279;
  m.box(x,z,w,d,y-.212,y,0x29505c,0,1,1,0x879891);
  m.tread(x,z,w,d,y);
  if(!m.near)return;
  const n=round(w/.713);
  for(const s of sides){
    const v=z+s*(d/2-.087),a=x-w/2,b=x+w/2;
    m.rect(x,v,w,.113,y+1.04,y-.188);
    for(const h of [1.031,.276])m.beam([a,y+h,v],[b,y+h,v],h>.5?.177:.046,h>.5?green:c);
    for(let j=0;j<=n;j++){
      const u=a+j*w/n;
      m.beam([u,y,v],[u,y+1.071,v],.129,j%3?c:0x628c67);
      if(j%3===0)m.box(u,v,.189,.221,y+1.044,y+1.172,green);
      if(j===n)continue;
      const p=u+w/n;
      if(lattice){
        m.beam([u,y+.281,v-.021],[p,y+1.02,v-.021],.041,c);
        m.beam([u,y+1.02,v+.021],[p,y+.281,v+.021],.041,c);
      }else m.beam([(u+p)/2,y,v],[(u+p)/2,y+1.024,v],.046,c);
    }
    const bow=t=>[a+w*t,y-(lattice?1.015:.631)+(lattice?2.883:1.378)*t*(1-t),v];
    for(let j=0;j<9;j++){
      const p=bow(j/9),q=bow((j+1)/9);
      m.beam(p,q,.121,c);
      m.beam(p,[p[0],y-.163,v],.076,c);
    }
  }
}
// Several photographs from the left shore show a bridge to a *large*
// rock with footholds down its sloping face. The four groups of letters
// lie on its top. A smaller pale rock remains on the opposite bank.
function ryongRock(m){
  const y=2.48;
  // One steep flank, a darker tide line and a long pale shoulder rolling
  // down to the right. The bridge and the poem share a level patch.
  const stations=[
    [-23.48,12.84,-24.78,11.84],[-20.22,12.84,-19.93,10.78],[-17.386,12.84,-15.67,10.91],
    [-17.386,14.13,-14.39,12.73],[-17.386,15.02,-13.76,14.89],[-17.386,16.53,-14.18,16.99],
    [-17.386,17.441,-15.36,18.22],[-18.48,17.441,-16.86,19.11],[-19.48,17.441,-18.06,19.39],
    [-20.221,17.441,-19.17,19.76],[-21.251,17.441,-20.91,19.97],
    [-22.398,17.441,-22.39,19.74],[-23.48,17.441,-23.865,19.58],
    [-23.48,16.311,-24.457,18.92],[-23.48,15.046,-24.863,16.21],[-23.48,14.35,-25.11,14.11]];
  const point=(i,t)=>{
    const [x,z,u,v]=stations[i],w=sin(PI*t);
    const c=t-(i>=3&&i<=7?.174:.087)*w,dy=.068*irr(i+33)*w;
    return [u+(x-u)*c+w*.098*irr(i),-.267+(y+.267)*t+dy,v+(z-v)*c+w*.12*irr(i+5)];
  };
  const heights=[0,.118,.184,.269,.337,.402,.476,.556,.622,.707,.773,.846,.907,.971,1];
  for(let i=0;i<stations.length;i++){
    const j=(i+1)%stations.length;
    if(!m.near){
      m.face(point(i,0),point(j,0),point(j,1),point(i,1),grey);
      continue;
    }
    for(let k=1;k<heights.length;k++){
      const t=heights[k-1],s=heights[k];
      const a=point(i,t),b=point(j,t),c=point(j,s),d=point(i,s);
      const marks=i>=9&&i<=12||i===7,shaded=i>=9&&i<=13;
      const shade=.73+.286*t+.051*irr(i+k*.22)+.044*cos(i*2.8);
      const tone=k===1?0x776b57:k===2?0x948373:shaded?0xb5afa4:0xc8b7a5;
      const color=tint(tone,shade);
      if(i===8&&k>4&&k<14&&k%2){
        // Recesses are real pockets. Only the dry top is a walking deck.
        const p=mix(a,b,.291),q=mix(a,b,.703),r=mix(d,c,.715),v=mix(d,c,.274);
        const cut=p=>move(p,-.047,.024,-.178);
        stoneFace(m,a,p,v,d,color);
        stoneFace(m,q,b,c,r,color);
        m.face(cut(p),cut(q),cut(r),cut(v),0x6f6252);
        m.face(p,q,cut(q),cut(p),chalk);
        m.face(q,r,cut(r),cut(q),0x756d5a);
        m.face(v,r,cut(r),cut(v),0x655546);
        m.face(p,v,cut(v),cut(p),0x89765f);
      }else if(marks&&k>=4&&k<14){
        const x=6+((i*19)%86),l=18+(i%3)*3;
        const ty=249-(k-4)*7.28;
        m.face(a,b,c,d,tint(color,1.206),paint,imageUV(x,ty-7.28,l,7.28));
      }else{
        const ox=8+(17*i%81);
        m.face(a,b,c,d,color,rough,imageUV(ox,161-154*s,51,154*(s-t)));
      }
      if(k===13&&i>=6&&i<=12)
        m.face(up(a,.031),up(b,.031),up(move(b,0,0,.026),.074),up(move(a,0,0,.026),.058),tint(color,.711));
    }
  }
  if(!m.near)flat(m,-20.433,15.141,6.094,4.602,y,0xc0b2a5);
  m.rect(-19.94,15.36,8.64,6.44,y-.16);
  m.tread(-20.433,15.141,6.094,4.602,y);
  if(m.near){
    const X=[-23.48,-21.831,-18.424,-17.386],Z=[12.84,13.531,16.14,17.441];
    for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
      const v=i===2&&j===2?script:i===1&&j===2?scratches:imageUV(8,158,116,9);
      m.face([X[i-1],y,Z[j-1]],[X[i-1],y,Z[j]],[X[i],y,Z[j]],[X[i],y,Z[j-1]],0xfffcf3,paint,v);
    }
    for(const s of sides)m.rect(-20.455,15.141+s*2.28,6.037,.112,y+.471,y-.119);
    m.rect(-17.413,15.14,.089,4.556,y+.471,y-.119);
    for(const s of sides)m.rect(-23.462,15+s*1.643,.096,1.226,y+.48,y-.106);
  }
  m.rect(-33.171,17.76,.135,7.42,6.25);
  terrace(m,-32,17.76,2.44,7.42,y,-.428,pavers);
  stair(m,-32,21.47,2.328,7.117,-.062,y,15,1.31,true);
  ironSpan(m,-27.13,15,7.3,2.14,y);
  if(m.near){
    for(let j=0;j<8;j++){
      const low=.319*j-.72;
      chunk(m,-34.89,27.73-j*.91,1.231,.94,low-2.5,2.822,11+j,wetStone);
      thicket(m,-35.744,27.73-j*.91,min(-.082,low-.099),1.433,11+j);
    }
    for(let j=0;j<5;j++)chunk(m,-33.49,14.67+1.429*j,1.848,1.432,-.52,3.153+irr(j)*.198,j,0x968977);
  }
  for(const [x,z,w,d,h,k]of [[15.45,22.03,3.44,2.136,1.157,4],[17.956,23.23,1.617,1.382,1.324,3],
    [14.22,20.168,1.621,1.391,.857,11],[-14.18,33.73,1.877,1.463,1.434,7]]){
    chunk(m,x,z,w,d,-.32,h,k,0xcac0ae,true);
  }
}
function pomsa(m){
  // Eight octagonal stone legs, timber shafts, two by two bays, an open
  // view over the water. The survey gives 4.55 by 3.61 m between columns.
  terrace(m,40.9,42.34,10.4,8.82,9.28,1.26,pavers);
  terrace(m,38.85,49.675,6.3,5.85,9.28,1.26,pavers);
  m.frame(40.91,42.77,-.59,()=>{
    const a=2.275,b=1.805,base=9.62,h=12.298;
    slab(m,0,0,6.431,5.28,9.192,9.45,0xc9b997);
    m.box(0,0,5.382,4.229,9.414,base,timber);
    m.tread(0,0,5.382,4.229,base);
    if(m.near)for(let i=0;i<17;i++){
      const z=(i-8)*.247;
      m.box(0,z,5.321,.234,base-.018,base+.023,tint(0x986744,.963+.084*irr(i)));
    }
    for(const s of sides){
      for(const x of [-a,0,a])timberPost(m,x,s*b,base,h,false);
      timberPost(m,s*a,0,base,h,false);
      galleryRail(m,s*a,0,PI/2,b*2,base);
      galleryRail(m,s*a*.5,-b,0,a,base);
    }
    galleryRail(m,a*.5,b,0,a,base);
    eaveWork(m,a,b,h,2,false);
    if(m.near)m.frame(0,-b-.348,PI,()=>{
      m.box(0,0,1.612,.104,h-.302,h+.164,ink);
      trimPanel(m,1.573,h-.285,.434,title,0xf9eee1,.079);
    });
    ridgeRoof(m,a,b,h,false);
  });
  m.frame(35.7,49.73,PI/2,()=>stair(m,0,0,2.72,20.2,.077,9.28,51,5.27));
  m.frame(39.56,62.7,PI,()=>stair(m,0,0,2.77,10.1,9.28,11.597,14,4.34));
  terrace(m,45.5,66.2,15.6,7,11.597,5.476,grit);
  if(m.near)for(const s of sides){
    const base=t=>[15.5+20.2*t,.139+9.203*t,49.73+1.265*s];
    m.rect(25.6,49.73+1.265*s,20.14,.1,10.24);
    for(let j=0;j<=12;j++){
      const p=base(j/12);
      m.beam(up(p,-.122),up(p,.942),.103,j%3?0x498371:0x648344);
      if(j<12)m.beam(up(p,.908),up(base((j+1)/12),.908),.046,0x355e64);
    }
    for(let j=0;j<11;j++){
      const [x,y,z]=base((j+.5)/11);
      chunk(m,x,z+s*1.111,1.312,1.329,y-5.822,6.354+.47*irr(j+s),j+2,0x8b846f);
      if(j%2===0)thicket(m,x,z+s*1.279,y+.276,1.06,j+2);
    }
  }
  // Bedrock forms the west bank underneath the timber structure.
  for(const [x,z,w,d,h,k]of [[35.91,43.44,4.21,5.19,9.22,2],[33.32,39.86,4.71,5.14,7.573,3],
    [29.96,38.23,3.77,3.89,5.41,4],[33.2,35.313,4.04,5.71,8.56,5],[38.71,33.54,4.79,5.76,11.81,6],
    [38.68,38.87,4.74,3.69,9.64,7],[43.64,37.77,3.369,4.69,9.71,8]]){
    chunk(m,x,z,w,d,-.794,h,k,0x98927e,true);
    if(m.near)thicket(m,x-.438,z-.378,h-1.791,1.793+.56*irr(k),k,0x556438);
  }
  if(m.near)for(let i=0;i<8;i++){
    const x=32.13-.377*i,y=7.691-.767*i,z=42.76-1.053*i;
    const p=[x-1.721,y,z-2.85],q=[x+.6,y-1.95,z+3.214];
    stoneFace(m,p,q,move(q,1.84,.71,0),move(p,2.21,.65,0),tint(grey,.854+.1*irr(i)));
    stoneFace(m,p,q,move(q,.018,-1.571,0),move(p,.384,-1.812,0),tint(0x908378,.83+.205*irr(i)));
  }
  for(const [x,z,y,h,k]of [[45.831,39.877,8.91,11.61,1],[45.147,43.6,8.67,9.36,2],
    [47.342,48.73,8.31,12.54,3],[49.41,53.91,8.55,12.481,4],[31.36,55.33,2.75,9.31,6],
    [32.81,59.84,3.86,10.46,7],[29.75,66.52,2.32,8.61,8],[43.87,61.063,10.14,10.51,10]])
    wooded(m,x,z,y,h,k,k===6||k===1,true);
}
// Local axes reverse at the gate. This ridge walk joins its landing by
// the left turn described in the 2005 travel account, above the river.
function upperWalk(m){
  function reach(a,b,h,t,n){
    const dx=b[0]-a[0],dz=b[1]-a[1],d=hypot(dx,dz);
    m.frame(a[0],a[1],Math.atan2(-dx,dz),()=>{
      if(!m.near){
        m.face([-1.48,h,0],[1.48,h,0],[1.48,t,d],[-1.48,t,d],0xb9a689);
        return;
      }
      const len=(d+.29)/n;
      for(let i=0;i<n;i++){
        const y=h+(t-h)*i/n;
        terrace(m,0,-.125+len*(i+.5),2.971,len,y,y-3.271);
      }
      if(m.near)for(const s of sides)for(let j=1;j<ceil(d/1.5);j++){
        const v=j/ceil(d/1.5),x=s*(2.058+.16*irr(j)),z=d*v;
        const base=h+(t-h)*v;
        chunk(m,x,z,.734,1.418,base-2.85,2.934+.515*irr(j),j+3,0x968f77);
        if(j%3===1)thicket(m,x,z,base-.662,1.539,5+j);
      }
    });
  }
  const a=[83.816,-19.972],b=[68.55,-29.87],c=[48.19,-34.86],d=[24.71,-34.91],e=[6.618,-33.12];
  reach(a,b,40.723,39.685,8);reach(b,c,39.685,38.287,9);
  reach(c,d,38.287,37.239,7);reach(d,e,37.239,36.976,3);
  terrace(m,5.52,-26.52,6.478,15.65,36.968,35.388,granite);
  terrace(m,6.714,-16.321,3.831,4.748,37.115,35.882,granite);
  for(const [x,z,y,h,k]of [[7.911,-36.73,35.81,8.369,3],[20.71,-39.61,35.26,9.13,5],
    [28.27,-30.11,32.281,8.316,8],[39.62,-39.74,36.11,11.306,6],[51.41,-30.41,36.94,8.44,9],
    [61.481,-36.18,37.74,12.38,7],[68.94,-24.72,38.22,9.42,3],
    [79.77,-28.342,38.71,9.27,4],[79.02,-17.918,38.46,8.65,6]])
    wooded(m,x,z,y,h,k,k%3===0,k%2===0);
  if(!m.near)return;
  for(let i=0;i<7;i++){
    const x=1.177+i*1.909,z=-11.78+.378*irr(i),y=37.373+max(0,i-3)*.37;
    chunk(m,x,z,.977,1.571,y-1.387,1.657+.7*irr(i),i,0xb3a391);
    m.rect(x,z,1.806,1.831,y+.831);
  }
  m.rect(8.698,-23.786,.122,15.29,40.31);
}
function bankPath(m){
  terrace(m,-7.24,16.57,59.93,39.94,-.062,-1.231);
  terrace(m,-14.271,45.12,45.868,17.16,-.062,-4.251);
  terrace(m,19.151,45.12,7.148,17.16,-.062,-4.251);
  terrace(m,-10.44,48.24,38.17,11.04,.077,-.391);
  if(m.near){
    // Worn margin above the gravel rather than paving the entire beach.
    for(let j=0;j<9;j++){
      const a=8.641-4.143*j,b=a-4.143;
      const edge=(x,k,side)=>[x,.109,49.626-.089*k+side*(1.959+.25*irr(k+2*side))];
      stoneFace(m,edge(b,j+1,1),edge(a,j,1),edge(a,j,-1),edge(b,j+1,-1),
        tint(0xfcf5e6,.993+.037*irr(j)),pavers);
    }
  }
  ironSpan(m,12.11,49.73,6.94,3.073,.077,false);
  for(const [x,z,h,k] of [[-35.71,25.42,11.68,3],[-34.71,31.9,9.7,5],[-28.41,9.49,11.84,2],
    [-25.55,8.83,9.73,4],[21.97,16.414,10.461,1],[23.604,29.9,11.72,7],
    [22.361,34.24,8.69,2],[-33.44,45.78,9.95,8],[-28.165,53.05,9.83,3],
    [-22.314,56.28,11.829,5],[-12.88,55.48,8.64,9],[4.19,56.86,9.916,6]])
    wooded(m,x,z,z>55?-2.784:-.118,h,k,k%4===3,true);
  if(!m.near)return;
  for(let i=0;i<16;i++){
    const x=i%2?22.51:-35.499,z=13+i*1.843;
    if(i%2===0||i<5||i>10)thicket(m,x,z,-.16,1.59+.39*sin(i),i);
  }
  for(let i=0;i<9;i++){
    const x=22.31+1.51*i,z=38.32+.522*i;
    chunk(m,x,z,1.17,1.239,-.7,1.189+.43*irr(i),i,0x9b8d72);
    thicket(m,x,z+.551,.243+.065*i,1.017,i);
  }
  // The photograph looking over from Ryong Rock shows a shaded,
  // irregular bank under the pavilion and a small exposed beach.
  for(let i=0;i<16;i++){
    const t=i/15,x=21.27+6.36*t+.683*irr(i),z=17.28+20.911*t;
    const w=1.775+.61*irr(3*i),h=1.011+2.946*cos(t*5.19)**2;
    chunk(m,x+1.751,z,w*1.956,w*1.6,-1.237,h+1.34,i+21,0x958c71);
    chunk(m,x,z,w,.941,-.713,h*.517+.447,i,0xa8987e);
    if(i%2!==0)thicket(m,x+1.91,z,h*.576,1.563+.47*irr(i),i+11);
  }
  // Mixed gravel and sand along the eastern shoal. Keep the central
  // approach clear for the seven-metre camera and other visitors.
  for(let j=0;j<53;j++){
    const t=.83+2.544*j/53,x=-2+22.937*cos(t)+.744*irr(j),z=20.94+21.782*sin(t);
    if(x>6.82||x<-22.19&&z<23.9)continue;
    const r=.095+.216*abs(irr(j));
    chunk(m,x,z,r*1.29,r,-.183,.266+.14*irr(j),j,0xb5a183);
  }
}
export function pakyon(m){
  bankPath(m);
  escarpment(m);
  ledges(m);
  woodedRim(m);
  intake(m);
  upperWalk(m);
  pool(m);
  outlet(m);
  spout(m);
  ryongRock(m);
  pomsa(m);
  understory(m,[
    [-42,-4,23.6,13],[-39,-9,28.4,11],[-44,13,23.1,16],[-43,18,17.2,16],[-40,23,-0.5,12],
    [-45,25,-0.5,12],[-40,29,-0.5,15],[-41,34,-0.5,16],[-38,39,-0.5,11],[-37,12,25.9,11],
    [-32,4,33.8,10],[-28,2,29.9,10],[-26,4,23.0,8],[-29,7,20.9,8],[-27,10,-0.4,8],
    [-20,-17,37.9,15],[-14,-17,37.2,13],[-16,-24,36.9,9],[-8,-22,36.4,10],[-9,-28,36.4,12],
    [-13,-29,36.3,13],[-25,-34,36.4,13],[-12,-38,36.0,10],[-7,-41,36.0,12],[-18,-43,36.0,13],
    [-11,-52,36.1,14],[-12,-59,36.2,8],[8,-61,36.2,12],[10,-49,35.9,13],[12,-43,35.3,8],
    [18,-47,35.2,9],[30,-40,35.3,9],[36,-28,32.5,8],[43,-3,26.0,14],[53,6,30.5,15],
    [44,8,24.5,12],[50,16,24.5,13],[43,16,19.9,11],[46,25,16.2,13],[38,22,11.6,12],
    [35,25,6.9,13],[36,29,6.4,9],[31,22,4.7,10],[30,26,3.2,9],[36,9,12.0,11],
    [35,3,11.5,10],[33,-6,10.6,11],[28,5,26.3,10],[52,31,13.4,11],[55,38,9.3,14],
    [55,44,11.4,9],[55,52,12.0,12],[51,59,11.3,9],[47,57,10.9,11],[44,74,10.0,11],
    [-7,61,-0.8,11],[-1,65,-2.9,13],[1,70,-4.6,11],[18,67,-4.5,13],[22,64,-3.3,11],
    [29,59,1.0,8],[23,55,-1.9,8]]);
  distantColours(m);
}
