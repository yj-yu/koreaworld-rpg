// Kuwol, Anju and Anak. Geometry is site-local and in metres. Measured
// plans set the column grids. Unseen elevations and landscaping are
// estimates from courtyard, aerial and archive photographs.
import { PI, TAU, DEG, sin, cos, TEX, tint } from './model-kit.mjs';

const both=[-1,1], wine=0x843d30, cedar=0x674134, umber=0x46342c;
const spruce=0x245047, ochre=0xc19251;
const tile=0x5a6065, granite=0xc3bba8, ash=0x918e84;
const random=n=>{ const q=sin(11.548*n+.54)*669.952; return q-Math.floor(q); };
const raised=([x,y,z],v)=>[x,y+v,z];

// Reuse the hand-painted Hwanghae woodwork cell. Plaque characters
// and engraved lettering below are outlines, not another texture.
const ink=TEX.ryomyong;
function crop(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const lattice=crop(5,101,64,149), boards=crop(77,219,58,31);
const lotus=crop(142,101,109,35), rail=crop(142,142,109,22);
const ends=crop(142,171,109,22), rafters=crop(142,201,109,50);

function screen(m,x,z,w,y,t,uv,c=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,ink,uv);
}

function deck(m,x,z,w,d,b,t,c,pattern,upper=false) {
  m.box(x,z,w,d,b,t,c,pattern===boards?0:TEX.stone,1.02,.38);
  if(upper)m.loft(x,z,w,d,t,b);else m.tread(x,z,w,d,t);
  if(!m.near || !pattern)return;
  if(pattern===boards){
    const n=Math.ceil(w/2.9),k=Math.ceil(d/1.33);
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const p=(a,b)=>[x+w*((i+a)/n-.5),t+.02,z+d*(.5-(j+b)/k)];
      m.face(p(0,0),p(1,0),p(1,1),p(0,1),tint(0xffebd9,.88+.12*random(i*4+j)),ink,pattern);
    }
  }else{
    const p=(a,b)=>[x+a*w/2,t+.02,z+b*d/2];
    m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,pattern,w/1.08,d/.84);
  }
}

function stairs(m,x,z,w,y,t,n,run=.38) {
  for(let i=0;i<n;i++) {
    const h=t-i*(t-y)/n;
    deck(m,x,z+(i+.5)*run,w,run,y-.19,h,tint(granite,i%2?.95:1));
  }
}

function flight(m,x,z,w,y,t,n,run=.38,railings=false) {
  if(!m.near) {
    m.face([x-w/2,y,z+n*run],[x+w/2,y,z+n*run],[x+w/2,t,z],[x-w/2,t,z],granite);
    for(const s of both) {
      const u=x+s*w/2;
      m.tri([u,y,z+n*run],[u,y,z],[u,t,z],railings?wine:0x988e7b);
      if(railings)m.beam([u,y+.8,z+n*run],[u,t+.8,z],.132,wine);
    }
    return;
  }
  for(let i=0;i<n;i++) {
    const h=t-i*(t-y)/n;
    deck(m,x,z+(i+.5)*run,w,run,railings?Math.max(y-.1,h-.284):y-.19,h,
      tint(railings?0xbcb6a8:granite,.92+.105*random(i+.25*x)));
    const front=z+(i+1)*run;
    m.face([x-w*.5,h-.068,front+.023],[x+w*.5,h-.068,front+.023],[x+w*.5,h,front+.023],
      [x-w*.5,h,front+.023],railings?0xd5c8b1:0xafa79a);
  }
  if(!railings)return;
  for(const s of both) {
    const u=x+s*w/2;
    m.beam([u,t-.18,z-.052],[u,y-.13,z+n*run],.254,0x89382e);
    const p=(j,h,lift=0)=>[u+s*lift,t-(t-y)*j/n+h,z+run*j];
    m.face(p(0,-.262,.142),p(n,-.262,.142),p(n,.329,.142),p(0,.329,.142),0x983a2e);
    m.face(p(0,.329,.142),p(n,.329,.142),p(n,.329,-.084),p(0,.329,-.084),0x803329);
    for(let i=0;i<n;i+=2) {
      m.face(p(i,.034,.195),p(i+2,.034,.195),p(i+2,.238,.195),p(i,.238,.195),pale,ink,rail);
    }
    m.beam(p(0,.815),p(n,.815),.102,0x672f2b);
    for(let i=0;i<=n;i+=2){
      const k=i/n,b=t+(y-t)*k,a=z+run*i-(i?0:.038);
      m.box(u,a,.137,.142,b-.179,b+.843,0xa14432);
      m.box(u,a,.184,.218,b+.709,b+.848,0x86a998);
      if(!i||i===n)m.box(u,a,.156,.156,b+.846,b+.92,pale);
    }
    for(let i=0;i<n;i++)m.rect(u,z+(i+.5)*run,.27,run,t+.85-(t-y)*i/n);
  }
}

// Each pair of numbers is a point in a 16-unit calligraphic grid.
// The two rows on the main temple plaque are read down the right first.
const glyph={
  萬:'1 3 15 2|5 1 5 5|11 1 10 5|4 5 4 9 12 9 13 5 4 5|4 7 12 7|8 5 8 13|2 11 2 15|2 11 14 10 13 15 11 14|4 14 11 13|10 12 11 14',
  歲:'5 2 5 5|9 1 9 5|9 3 13 2|1 5 15 4|4 7 3 13 1 15|4 7 15 6|9 5 10 10 12 14 15 14 15 11|5 9 9 9|7 9 7 14 6 14|5 11 4 13|9 11 9 12|14 8 8 15|12 5 13 6',
  百:'1 3 8 2 15 2|8 2 6 6|4 5 3 15|4 6 12 5 13 6 12 15|4 10 11 9|3 14 12 13',
  祥:'4 1 5 3|1 5 6 4 4 8 1 11|4 8 4 15|5 8 7 10|8 1 10 4|14 1 12 4|7 5 15 4|8 8 14 7|6 11 15 10|11 5 11 15',
  樓:'1 5 6 4|4 1 3 15|3 5 1 11|3 7 6 9|6 5 15 4|7 3 14 2 13 5|8 6 7 9 14 8 14 6 8 6|10 1 10 8|6 11 15 10|10 8 8 12 14 15|13 10 11 13 6 15',
  月:'4 2 4 9 3 13 1 15|4 3 13 1 13 13 12 15 9 13|4 7 11 6|4 11 11 10',
  精:'1 2 3 5|7 2 5 5|1 7 7 6|4 1 4 15|4 7 1 13|4 8 7 11|8 3 14 2|8 5 14 4|7 7 15 6|11 1 11 6|8 9 8 15|8 9 14 8 14 15 12 14|8 11 13 10|8 13 13 12',
  寺:'4 4 12 3|8 1 8 7|1 7 15 6|2 10 15 9|11 7 11 15 8 14|4 11 6 13',
  極:'1 5 6 4|3 1 3 15|3 6 1 11|3 7 5 9|6 2 14 1|10 2 8 5 11 4 11 12 9 11|6 7 6 11 9 10 9 7 6 7|12 5 15 5 14 9 12 12|12 7 15 12|5 15 15 14',
  樂:'7 1 6 3 6 8 10 7 10 3 6 3|7 5 10 5|4 1 1 5 4 4 1 8 5 7|14 1 12 5 15 4 12 8 15 7|1 11 15 10|8 8 8 15|7 11 2 15|9 11 15 14',
  寶:'7 1 9 2|2 3 1 6|2 3 15 2 14 4|3 5 7 5|5 5 5 9|3 7 7 7|2 9 7 8|10 4 8 6 14 5|11 5 11 9|9 7 9 9 14 8 14 6|4 10 4 13 12 13 12 10 4 10|4 11 12 11|6 13 2 15|10 13 14 15',
  殿:'3 2 3 9 1 14|3 2 8 1 8 4 3 5|4 7 9 6|4 10 9 9|5 5 5 10|8 5 8 9|6 11 3 15|7 11 9 14|9 6 11 4 11 2 14 1 14 5 15 5|10 8 15 7 13 12 9 15|10 9 12 12 15 15',
  冥:'2 2 2 5|2 2 14 1 13 4|5 5 5 9 12 8 12 4 5 5|5 7 11 6|7 9 9 11|1 12 15 11|6 12 2 15|10 12 14 15',
  府:'7 1 9 3|3 4 15 3|3 4 3 10 1 15|8 5 4 10|6 8 6 15|8 8 15 7|12 5 12 15 10 14|8 10 10 12',
  水:'8 1 8 15 5 13|1 7 6 6 4 10 1 13|14 4 9 8|8 4 10 9 15 13',
  堂:'8 1 8 5|3 2 5 5|13 1 11 5|1 8 2 6 15 5 14 7|5 7 5 10 12 9 12 7 5 7|8 10 8 15|3 12 13 11|1 15 15 14',
  안:'3 2 7 2 9 5 7 8 3 8 1 5 3 2|12 1 12 11|12 5 15 5|4 10 4 15 13 15',
  악:'3 2 7 2 9 5 7 8 3 8 1 5 3 2|12 1 12 9|12 5 15 5|3 11 12 11 12 15',
  3:'3 4 5 2 10 2 12 4 12 6 9 8 6 8|9 8 12 10 12 13 9 15 5 15 2 13',
  호:'6 1 10 1|2 4 14 4|5 6 11 6 12 8 10 10 6 10 4 8 5 6|8 10 8 14|1 14 15 14',
  분:'3 1 3 7 13 7 13 1|3 4 13 4|1 10 15 10|8 10 8 13|3 12 3 15 13 15',
};

function lettering(m,txt,x,z,y,scale,c) {
  if(!m.near)return;
  for(let j=0;j<txt.length;j++)for(const path of glyph[txt[j]].split('|')) {
    const a=path.split(' ').map(Number);
    for(let i=0;i<a.length-2;i+=2) {
      const dx=a[i+2]-a[i],dy=a[i+3]-a[i+1],len=Math.hypot(dx,dy);
      const w=Math.max(.019,scale*(.039+.009*random(i+j+len)))/len;
      const p=(k,s)=>[x+((a[k]-8)/16+j-(txt.length-1)/2)*scale-dy*w*s,y+(8-a[k+1])*scale/16-dx*w*s,z];
      m.face(p(i,-1),p(i+2,-1),p(i+2,1),p(i,1),c);
    }
  }
}

function plaque(m,x,z,y,rows,size,pale=false) {
  const w=size*(rows[0].length+.34),h=size*(rows.length+.22);
  m.box(x,z,w+.14,.146,y-h/2-.07,y+h/2+.07,0x66371f);
  m.box(x,z+.071,w,.06,y-h/2,y+h/2,pale?0xe3cf9f:0x342720);
  if(m.near)for(let j=0;j<rows.length;j++)
    lettering(m,rows[j],x,z+.136,y+size*((rows.length-1)/2-j),size,pale?0x1f2121:0xf2ebdd);
}


// Quartered granite courses and tapered post shoes catch the light below
// the painted timber. The coping follows the walking plane exactly.
const coldStone=0xb8b5a8, pale=0xf0e9d8, pineGreen=0x255046;
const flower=crop(183,108,28,20),bud=crop(148,107,18,22);
const fret=crop(11,106,52,97),endcap=crop(143,175,10,18);
const across=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);

function dressed(m,x,z,w,d,y,h,rows,base,randomBlocks=false) {
  if(!m.near)return;
  const r=(h-y)/rows;
  for(const side of both)for(const a of [0,1]){
    const span=a?d:w,reach=(a?w:d)/2;
    const n=Math.ceil(span/(randomBlocks?.865:1.542));
    m.frame(x,z,(side<0?PI:0)+a*PI/2,()=>{
      for(let j=0;j<rows;j++){
        const p=y+j*r;
        let left=-span/2;
        for(let i=0;i<n;i++){
          const q=i+7*j+reach+(side<0?6:0);
          const right=i===n-1?span/2:span*((i+1+.32*(j%2-.5)+.28*(random(q)-.5))/n-.5);
          const c=tint(base,.86+.22*random(q*1.27)),z=reach+.033+.034*random(q+11);
          const up=p+r-.014;
          const dx=randomBlocks?.075:.019;
          const a=[left+dx,p,z],b=[right-.016,p,z],e=[left+.015,up,z],f=[right-dx,up,z];
          m.face(a,b,f,e,c);
          m.face(e,f,[f[0],up+.015,reach-.014],[e[0],up+.015,reach-.014],tint(c,1.08));
          m.face(b,[right,p,reach-.005],[f[0]+.015,up,reach-.005],f,tint(c,.79));
          left=right;
        }
      }
    });
  }
}

function plinth(m,x,z,y,r,c,rough=false) {
  if(!m.near)return;
  const n=rough?6:9;
  m.ring(x,z,r,r*.957,y,r*.904,r*.9,y+.101,c,n,null,.19);
  m.ring(x,z,r*.904,r*.9,y+.101,r*.741,r*.767,y+.147,tint(c,1.13),n,c,.19);
}

// A narrow shaded profile for the curved shoe under each bearing block.
// The carved tips project outwards in the local positive Z direction.
function corbel(m,x,z,h,w,l,c,isAnju) {
  const y=h+.108,end=z+l;
  const lobe=(s,u,t,v)=>[x+s*w*u,h+t,end+v];
  for(const s of both) {
    const p=lobe(s,.48,-.048,-l),q=lobe(s,.4,-.036,-.122);
    const a=lobe(s,.43,.039,.017),b=lobe(s,.39,.175,.089);
    const k=lobe(s,.5,.105,-l),t=lobe(s,.5,.13,-.102);
    m.face(p,q,t,k,c);
    m.face(q,a,b,t,tint(c,1.113));
    m.face(lobe(s,.53,.061,-.38),lobe(s,.53,.063,-.094),lobe(s,.46,.154,.037),
      lobe(s,.51,.118,-.187),isAnju?0xaf6147:0xdcbcac);
  }
  const cross=(u,t,z,a,v,q,c)=>{
    m.face(lobe(-1,u,t,z),lobe(1,u,t,z),lobe(1,a,v,q),lobe(-1,a,v,q),c);
  };
  cross(.48,-.048,-l,.4,-.036,-.122,tint(c,.88));
  cross(.4,-.036,-.122,.43,.039,.017,isAnju?ochre:0xdabcaa);
  cross(.43,.039,.017,.39,.175,.089,0xe4d6c1);
  cross(.39,.175,.089,.5,.13,-.102,c);
  cross(.5,.13,-.102,.5,.105,-l,c);
  screen(m,x,end+.091,w*.51,y-.047,y+.045,bud,pale);
}

function bracketBlock(m,x,z,b,w,h,c) {
  const v=(dx,dz,h,r)=>[x+dx*r,b+h,z+dz*r*.87];
  const r=w*.5;
  for(const s of both){
    m.face(v(-1,s,0,r*.64),v(1,s,0,r*.64),v(1,s,h,r),v(-1,s,h,r),c);
    m.face(v(s,-1,0,r*.64),v(s,1,0,r*.64),v(s,1,h,r),v(s,-1,h,r),tint(c,.92));
  }
}

// A row of square flying rafters above the rounded eave members. The
// rear slopes of the two side halls have only the lower set.
function eaveEnds(m,p,q,sign,double,temple) {
  const span=Math.abs(q[0]-p[0]);
  const N=Math.max(1,Math.round(span/(temple?.323:.354)));
  const gap=(q[0]-p[0])/N;
  const lip=double?.384:.288,col=temple?0x81917f:0x22443d;
  const foot=(v,h,z)=>[v[0],v[1]-h,v[2]+sign*z];
  m.face(foot(p,.186,-.024),foot(q,.186,-.024),foot(q,lip,-.047),foot(p,lip,-.047),
    temple?0x842f27:0x39312d);
  m.face(foot(p,lip,-.047),foot(q,lip,-.047),foot(q,.308,-.41),foot(p,.308,-.41),col);
  for(let i=0;i<N;i++) {
    const v=across(p,q,(i+.5)/N);
    const x=(s,h,t)=>[v[0]+gap*s,v[1]-h,v[2]+sign*t];
    const a=x(-.21,.049,.077),b=x(.21,.049,.077),c=x(.14,-.064,.077),d=x(-.14,-.064,.077);
    const left=x(-.498,.064,.058),right=x(.498,.064,.058),v0=x(-.067,.157,.068),v1=x(.067,.157,.068);
    m.face(left,right,v1,v0,temple?0x79776e:0x6d7673);
    m.face(a,b,c,d,tile);
    m.face(d,c,x(.15,-.125,-.34),x(-.15,-.125,-.34),0x8b8984);
    const h=lip-.092;
    if(double) {
      m.face(x(-.23,.214,.091),x(.23,.214,.091),x(.23,.079,.091),x(-.23,.079,.091),0xf5ece3,ink,endcap);
      m.face(x(-.23,.214,.091),x(.23,.214,.091),x(.23,.235,-.14),x(-.23,.235,-.14),col);
    }
    const post=(s,u,k)=>x(s,h+u,k);
    m.face(post(-.228,.068,.042),post(.228,.068,.042),post(.205,-.068,.042),post(-.205,-.068,.042),pale,ink,bud);
    m.face(post(-.228,.069,.041),post(.228,.069,.041),post(.102,.096,.027),post(-.102,.096,.027),temple?0xb6b696:0x6c7463);
    m.face(post(-.229,.079,.029),post(.229,.079,.029),post(.206,.143,-.596),post(-.206,.143,-.596),col);
    if(double)m.face(post(-.227,.104,-.067),post(.227,.104,-.067),post(.206,.129,-.223),post(-.206,.129,-.223),0xd4c5a3,ink,bud);
    for(const s of both)m.face(post(s*.229,-.079,.029),post(s*.229,.079,.029),
      post(s*.206,.143,-.596),post(s*.207,-.009,-.596),tint(col,.881));
  }
}

// The lower timbers of an upturned corner sit under the hip tile.
function risingCorner(m,p,q) {
  const u=[q[0],q[1]-.55,q[2]],v=[p[0],p[1]-.414,p[2]];
  m.beam(u,v,.275,0x763931);
  m.beam(raised(u,.104),raised(v,.104),.334,spruce);
  m.beam(raised(u,-.117),raised(v,-.117),.165,0x315a52);
  const a=Math.atan2(q[0]-p[0],p[2]-q[2]);
  m.frame(v[0],v[2],a,()=>{
    m.box(0,.046,.303,.069,v[1]-.174,v[1]+.141,pineGreen);
    screen(m,0,.108,.253,v[1]-.131,v[1]+.119,flower);
  });
}

// The Anju roofs meet on a common ridge. In the main wing the eastern
// end of every tile row advances across the other roof as it rises.
function canopy(m,w,d,eave,rise,{hip=false,join=0,cross=false,simple=false,singleBack=false,temple=false}={}) {
  const detail=m.near&&!simple,far=!m.near&&!simple;
  const W=w/2,D=d/2,k=.47,run=hip?Math.min(D*.46,W*.43):0;
  const rows=m.near?[0,.205,k,.745,1]:[0,k,1], n=m.near?Math.ceil(w/2.03):far?4:5;
  const colour=hip?0xc8bd9e:0x555452;
  const profile=t=>eave+rise*(.42+.58*t)*t;
  const bow=t=>rise*(hip?.224:.162)*(1-.57*t);
  const edge=a=>cross?Math.max(0,(Math.abs(a)-.72)/.28)**2:a**4;
  const pitch=(a,t,s)=>{
    const r=run*Math.min(t/k,1),left=-W+r,right=W-(join?join*(1-t):r);
    return [left+(a+1)*(right-left)/2,profile(t)+bow(t)*(join&&a>0?0:edge(a)),s*D*(1-t)];
  };
  const end=(a,t)=>[a*D*(1-t),profile(t)+bow(t)*(edge(a)+(1-edge(a))*t/k),W-run*t/k];
  function section(fn,N,R,side=1) {
    for(let i=0;i<N;i++) {
      const a=2*i/N-1,b=2*(i+1)/N-1;
      for(let j=0;j<R;j++){
        const p=fn(a,rows[j]),q=fn(b,rows[j]),u=fn(a,rows[j+1]),v=fn(b,rows[j+1]);
        m.face(p,q,v,u,tint(tile,.93+.056*j),TEX.tile);
        if(m.near)m.face(raised(p,-.284),raised(q,-.284),raised(v,-.284),raised(u,-.284),simple?0xc8ac8d:0xf3d7ae,ink,rafters);
      }
      const p=fn(a,0),q=fn(b,0);
      const painted=detail&&singleBack&&side<0;
      m.face(raised(p,-.34),raised(q,-.34),q,p,painted?0xe2dfce:0x453931,painted?ink:0,ends);
      if(detail)eaveEnds(m,p,q,side,!singleBack||side>0,temple);
      if(m.near){
        m.beam(raised(p,.024),raised(q,.024),.096,0x777873);
        m.beam(raised(p,detail?-.152:-.329),raised(q,detail?-.152:-.329),detail?.047:.079,simple?umber:spruce);
      }
    }
  }
  const cap=(p,q,r)=>{
    if(far) {
      const len=Math.hypot(p[0]-q[0],p[2]-q[2]);
      const dx=(p[2]-q[2])*r*.477/len,dz=(q[0]-p[0])*r*.477/len;
      const strip=(v,s)=>[v[0]+s*dx,v[1]+.019,v[2]+s*dz];
      for(const s of both)m.face(strip(p,s),strip(q,s),raised(q,r*.804),raised(p,r*.804),colour);
      return;
    }
    m.beam(raised(p,.083),raised(q,.083),r,colour);
    if(m.near)m.beam(raised(p,.226),raised(q,.226),r*.56,tile);
  };
  for(const s of both){
    // The main wing meets a valley cut in the western slope of the
    // transverse roof. Both surfaces use the same samples at this seam.
    if(cross&&s>0)for(const side of both) {
      section((a,t)=>{
        const limit=9.34*(1-t)/(W-run*Math.min(t/k,1));
        return pitch(side*(limit+(1-limit)*(a+1)*.5),t,1);
      },m.near?4:2,rows.length-1);
    } else section((a,t)=>pitch(a,t,s),n,rows.length-1,s);
    if(detail&&hip)for(const side of both)if(!join||side<0)
      risingCorner(m,pitch(side,0,s),pitch(side,k,s));
    for(const side of both)for(let j=1;j<rows.length;j++){
      const p=pitch(side,rows[j-1],s),q=pitch(side,rows[j],s);
      if(join&&side>0){if(m.near)m.beam(raised(p,.06),raised(q,.06),.206,tile);}
      else cap(p,q,.235);
    }
  }
  for(let i=0;i<n;i++)cap(pitch(2*i/n-1,1,1),pitch(2*(i+1)/n-1,1,1),.326);
  for(const side of both)if(!join || side===1)m.frame(0,0,side*PI/2,()=>{
    if(hip)section(end,m.near?Math.ceil(d/2.04):4,rows.indexOf(k));
    const z=W-(hip?run:temple?1.267:1.35),start=hip?rows.indexOf(k):0;
    const gable=(a,t)=>[a*D*(1-t),profile(t)+bow(t)*(hip?1:edge(z/W)),z];
    const b=hip?profile(k)+bow(k)-.226:eave-.45;
    const half=D*(1-rows[start]);
    for(const s of both)for(let j=start+1;j<rows.length;j++){
      const p=gable(s,rows[j-1]),q=gable(s,rows[j]);
      m.face([p[0],b,z],[q[0],b,z],q,p,hip?0x914938:0x574033);
      if(m.near)m.beam(raised(p,-.07),raised(q,-.07),.18,hip?0x5a331f:umber);
    }
    if(!far)m.box(0,z,half*2+.23,.24,b-.11,b+.12,simple?umber:spruce);
    if(m.near){
      const N=Math.ceil(half/(hip?.45:.355));
      for(let j=1-N;j<N;j++) {
        const x=j*half/N,y=gable(1,1-Math.abs(x)/D)[1];
        m.box(x,z+.06,.088,.207,b,y-.10,tint(cedar,.81+random(j)*.31));
      }
    }
    if(hip&&far) {
      const top=profile(1)+bow(1);
      m.face([0,top,z-.31],[0,top,z+.22],[0,top+.64,z+.06],[0,top+.79,z-.126],tile);
    } else if(hip){
      const top=profile(1)+bow(1);
      m.beam([0,top+.14,z-.22],[0,top+.52,z+.163],.284,tile);
      m.beam([0,top+.5,z+.16],[0,top+.733,z-.067],.161,0xa99c7c);
      if(m.near)m.disc(0,z-.067,.084,top+.678,top+.802,colour,8);
    }
  });
}

// In Anju each curved support hooks out from below the fascia. Rotate
// the whole section so that the hooks always face the open air.
function balusters(m,x,z,length,angle,y,plain=false) {
  m.frame(x,z,angle,()=>{
    const c=plain?umber:0x84372e;
    m.rect(0,.052,length,plain?.149:.271,y+.86,plain?undefined:y-.33);
    m.box(0,0,length,plain?.158:.236,y+(plain?.037:-.153),y+.285,c);
    m.box(0,.068,length,.107,y+.789,y+.875,plain?cedar:0x642c25);
    if(!m.near)return;
    if(!plain)m.box(0,0,length+.063,.301,y+.255,y+.327,0x9d4837);
    const n=plain?Math.ceil(length/.819):Math.max(1,Math.round(length/.873));
    const gap=length/n;
    for(let i=0;i<n;i++) {
      const a=(i+.5)*gap-length/2;
      if(plain) {
        m.box(a,.034,.103,.13,y+.256,y+.798,cedar);
        continue;
      }
      for(const side of both)m.frame(a,0,side===1?0:PI,()=>{
        screen(m,0,.151,gap-.051,y+.026,y+.221,crop(142,142,54,22),0x8ca6bc);
      });
    }
    if(plain)return;
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*(length-.205),p=(s,h,z)=>[a+s*.067,y+h,z];
      const profile=[[-.186,.037],[.068,.181],[.27,.218],[.534,.224],[.755,.113]];
      for(let j=1;j<profile.length;j++) {
        const [h,d]=profile[j-1],[t,e]=profile[j];
        for(const s of both)m.face(p(s,h,d-.13),p(s,h,d),p(s,t,e),p(s,t,e-.13),tint(c,.89));
        m.face(p(-1,h,d),p(1,h,d),p(1,t,e),p(-1,t,e),0x9b4231);
        if(j>2)m.face(p(-1,h,d-.13),p(1,h,d-.13),p(1,t,e-.13),p(-1,t,e-.13),wine);
      }
      m.box(a,.087,.237,.21,y+.696,y+.817,0x85aa93);
      m.face([a-.082,y+.682,.215],[a+.082,y+.682,.215],[a+.13,y+.789,.215],[a-.13,y+.789,.215],0xd5d4b0);
    }
  });
}

function column(m,x,z,b,h,c,belly=false,aju=false) {
  const r=belly?.22:aju?.287:.234,N=m.near?12:5;
  m.rect(x,z,r*2+.03,r*2+.03,b+h,aju&&b>2?b-.15:undefined);
  if(belly&&m.near) {
    m.ring(x,z,.22,.22,b,.245,.245,b+h*.39,c,N,null);
    m.ring(x,z,.245,.245,b+h*.39,.21,.21,b+h,tint(c,1.04),N,null);
  } else m.ring(x,z,r,r,b,r*(aju?.867:.93),r*(aju?.867:.93),b+h,c,N,null);
  if(!m.near)return;
  if(aju&&b>2){
    const t=b+h;
    const bands=[[.164,.239,0x315749],[.239,.298,0xbf9652],[.298,.354,0x2b544e]];
    for(const [u,v,colour] of bands)m.ring(x,z,.28,.28,t-v,.278,.278,t-u,colour,N,null);
  }else if(belly)plinth(m,x,z,b,.322,coldStone,true);
}

// Woljong has a deep seven-po front and side system. Three raking tips
// alternate with stepped transverse arms. At the back the arms close
// bluntly. The Anju pavilion uses three flower-branch projections.
function bracket(m,x,z,y,kind='short') {
  if(!m.near)return;
  const main=kind==='main',aju=kind==='anju',plain=kind==='back';
  const c=main?0x648578:aju?0x286054:plain?0x514239:0x447469;
  const r=main?.376:.407;
  bracketBlock(m,x,z,y-.133,r,.229,main?0x918c78:0x7e453a);
  const n=main||aju?3:plain?1:2;
  for(let j=0;j<n;j++){
    const p=y+(main?.166:.064)+j*(main?.244:.212),reach=(j+1)*(main?.341:.284);
    const width=main?.284+j*.116:.381+j*.11;
    if(!plain)corbel(m,x,z,p,.177,reach,c,aju);
    else m.box(x,z,.182,.83,p-.027,p+.141,cedar);
    const front=z+reach-.168;
    m.box(x,front,2*width,.18,p+.093,p+.221,c);
    for(const s of both){
      const a=x+s*(width-(main?.083:.106));
      bracketBlock(m,a,front,p+.204,.185,.139,main?0x78a08d:0x3d7765);
      if(main) {
        const f=front+.103;
        screenPlain(m,x+s*(width*.49),f,width-.075,p+.098,p+.181,0xc3b49e);
        screenPlain(m,x+s*(width*.49),f+.022,width-.092,p+.13,p+.167,0x9c5146);
        m.face([a-.048,p+.226,f],[a+.048,p+.226,f],[a+.087,p+.325,f],[a-.087,p+.325,f],pale,ink,bud);
      }
      screen(m,a,front+(main?.163:.116),.157,p+.09,p+.21,bud,main?0xe6f4df:pale);
    }
  }
}

// Dancheong on the beam ends leaves a long mineral-green strip at Anju.
// The little curved boards at Woljong separate the shadowed bracket rows.
function lintel(m,x,z,len,y,kind='short') {
  const main=kind==='main',aju=kind==='anju';
  if(!m.near) {
    screenPlain(m,x,z+.196,len,y-.159,y+.266,main?0x6d8272:0x34574d);
    return;
  }
  m.box(x,z,len,.344,y-.163,y+.175,main?0x6d8272:0x34574d);
  const high=main?.817:aju?.66:.499;
  m.box(x,z+.163,len,.413,y+high-.051,y+high+.112,main?0x76382f:spruce);
  if(!aju)m.box(x,z+.41,len,.31,y+high+.127,y+high+.246,main?0x829487:0x49392e);
  for(const s of both)m.frame(x,z,s===1?0:PI,()=>{
    const wide=len-.138;
    screen(m,0,.2,wide,y-.158,y+.149,lotus,main?0xd0efdc:0xe2cfbc);
    if(!aju)return;
    const a=wide*.583;
    screenPlain(m,0,.225,a,y-.132,y+.128,0x24322f);
    screenPlain(m,0,.245,a-.077,y-.101,y+.098,0x99bcaa);
  });
  if(main)screen(m,x,z+.592,len-.11,y+high+.095,y+high+.255,lotus,0xd4e6c9);
  if(aju) {
    const a=len*.215;
    // A pierced flower board spans the space over the lintel.
    for(const s of both) {
      m.face([x,y+.154,z+.18],[x+s*a,y+.168,z+.18],[x+s*a*.48,y+.419,z+.18],[x,y+.559,z+.18],0x31574c);
      m.face([x,y+.179,z+.21],[x+s*a*.419,y+.228,z+.21],[x+s*a*.169,y+.342,z+.21],[x,y+.505,z+.21],0x9b4934);
    }
    screen(m,x,z+.23,.27,y+.215,y+.442,bud,pale);
  }
}

function screenPlain(m,x,z,w,b,t,c) {
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c);
}

// Low layered pine crowns keep the temple approach open at eye level.
function pine(m,x,z,y,h,angle=0) {
  const bend=Math.min(h*.092,.74),b=y+h*.46;
  m.beam([x,y,z],[x+cos(angle)*bend,b,z+sin(angle)*bend],.35,0x5d493a,7);
  const ox=x+cos(angle)*bend,oz=z+sin(angle)*bend;
  m.rect(x,z,.4,.4,b);
  m.beam([ox,b-.077,oz],[x,y+h*.89,z],.204,0x624936,6);
  const n=m.near?8:3;
  for(let j=0;j<n;j++){
    const a=angle+j*2.4,t=j/(n-1),r=h*(.175-.076*t);
    const u=x+(1-t)*(bend*cos(angle)+h*.182*cos(a)),v=z+(1-t)*(bend*sin(angle)+h*.182*sin(a));
    const e=y+h*(.49+.42*t),c=tint(0x335742,.87+.28*random(j+angle));
    if(m.near)m.beam([ox+(x-ox)*t,e-h*.123,oz+(z-oz)*t],[u,e+.14,v],.137,0x684d37);
    m.ring(u,v,r,r*.86,e,r*.445,r*.65,e+h*.085,c,7);
  }
}

// Evergreen tiers alternate with a leaf range that the seasonal renderer
// drops in winter. Bare branches and the conifer canopy remain visible.
function canopyTree(m,x,z,y,h,a,leafy=false) {
  const r=Math.min(.292,h*.024),seed=a+x-z;
  const to=(k,t,d=0)=>[x+h*t*cos(a+k),y+h*d,z+h*t*sin(a+k)];
  const stem=to(0,.05,.42),fork=to(.3,.044,.695),top=to(1,.061,.947);
  m.rect(x,z,r*2+.21,r*2+.21,y+h*.447);
  const stemCol=tint(leafy?0x62493d:0x594335,.86+.25*random(seed));
  m.beam([x,y-.107,z],stem,2*r,stemCol,m.near?6:4);
  m.beam(raised(stem,-.07),fork,1.45*r,stemCol);
  if(m.near) {
    m.beam(raised(fork,-.085),top,.921*r,stemCol);
    m.rect(stem[0],stem[2],r*1.62,r*1.62,stem[1]+.08,y+.316);
  }
  const count=m.near?9:3;
  for(let i=0;i<count;i++) {
    const t=i/(count-1),k=2.401*i;
    const p=across(stem,top,t*.874),scale=(.156+.062*random(seed+2*i))*(1-.616*t);
    const l=h*scale*(leafy?.992:1.22);
    const q=[p[0]+l*cos(a+k),p[1]+h*(.116+.073*random(i+seed)),p[2]+l*sin(a+k)];
    if(m.near||(leafy&&i!==2)){
      const b=raised(across(p,q,.534),-.214);
      m.beam(p,b,r*.672,stemCol);
      if(m.near) {
        m.beam(raised(b,-.058),q,r*.476,stemCol);
        if(leafy){
          m.beam(b,raised([q[0]+l*.53*sin(a+k),q[1],q[2]-l*.53*cos(a+k)],.47),.062,stemCol);
          m.beam(b,raised([q[0]-l*.31*sin(a+k),q[1],q[2]+l*.31*cos(a+k)],.31),.069,stemCol);
        }
      }
    }
    const radius=h*(leafy?.212:.201)*(1-.477*t)*(m.near?1:1.278);
    const c=tint(leafy?0x5b733c:0x2f533e,.79+.32*random(i*4+seed)+.16*t);
    const draw=()=>{
      const [x,b,z]=q,k=leafy?.58:.326,n=m.near?6:4;
      if(m.near)m.ring(x,z,radius*.48,radius*.49,b-k*radius*.76,radius,radius*.86,b,tint(c,.797),n,null,seed);
      m.ring(x,z,radius,radius*.86,b,radius*.569,radius*.539,b+k*radius,c,n,null,seed);
      for(let j=0;j<n;j++){
        const v=u=>[x+cos(seed+u*TAU/n)*radius*.569,b+k*radius,z+sin(seed+u*TAU/n)*radius*.539];
        m.tri(v(j),v(j+1),[x,b+radius*(k+.166),z],tint(c,1.136));
      }
    };
    if(leafy)m.foliage(draw);else draw();
  }
}

function evergreen(m,x,z,y,r) {
  const c=tint(0x3e592e,.874+.3*random(x+z));
  m.rect(x,z,r*1.62,r*1.62,y+1.288*r);
  const knot=(u,v,s,b,c,n)=>{
    m.ring(u,v,s*.74,s*.734,b,s,s*.95,b+s*.561,c,n,null);
    m.ring(u,v,s,s*.95,b+s*.561,s*.793,s*.716,b+s*1.151,tint(c,1.096),n,null);
    for(let i=0;i<n;i++){
      const p=j=>[u+s*.793*cos(j*TAU/n),b+s*1.151,v+s*.716*sin(j*TAU/n)];
      m.tri(p(i),p(i+1),[u,b+s*1.304,v],tint(c,1.188));
    }
  };
  knot(x,z,r,y,c,m.near?8:5);
  if(!m.near)return;
  for(let i=0;i<5;i++) {
    const a=i*2.145+x;
    knot(x+r*.645*cos(a),z+r*.642*sin(a),r*(.364+.169*random(y+i)),
      y+r*(.385+.262*random(x-i)),tint(c,.85+random(i+z)*.31),5);
  }
}

// Low earth and leaf litter break the outline of the graded rectangles.
// The central circulation areas and the stair landings remain clear.
function verge(m,x,z,len,a,depth,y,green) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    const n=Math.ceil(len/1.42),v=i=>len*(i/n-.5);
    const p=(i,j)=>[v(i),y+(Math.abs(cos(a))>.9?.053:.024),-depth*(.467+.593*random(i+56*z))*j];
    for(let i=1;i<=n;i++) {
      const ground=tint(green?0x888251:0xbbae95,.928+.154*random(i-2*x));
      m.face(p(i-1,0),p(i,0),p(i,.537),p(i-1,.537),ground);
      m.face(p(i-1,.537),p(i,.537),p(i,1),p(i-1,1),tint(green?0xa09970:0xc5b697,.934+.073*random(i*3)));
      if(!green)continue;
      for(let j=0;j<5;j++){
        const u=v(i)-random(i+j*.1)*1.21,r=.102+.164*random(u);
        const z=-depth*.66*random(19*u);
        const c=tint(0x72713f,.846+.391*random(j+i));
        m.tri([u-r*.347,y+.03,z],[u+r*.251,y+.03,z],[u-.109,y+r,z+.036],c);
        m.tri([u,y+.028,z-r*.24],[u,y+.023,z+r*.266],[u+.071,y+r*.861,z-.053],tint(c,.82));
      }
    }
  });
}

function boulder(m,x,z,y,w,d,h,c) {
  const a=1.244*x+z,p=(i,t,r)=>{
    const v=a+i*TAU/6,k=r*(.818+.24*random((i%6)+a));
    return [x+w*k*cos(v),y+h*t*(.791+.214*random((i%6)+.13*a)),z+d*k*sin(v)];
  };
  for(let i=0;i<6;i++) {
    const u=p(i,.79,.86),v=p(i+1,.79,.86);
    m.face(p(i,0,1),p(i+1,0,1),v,u,tint(c,.762+.312*random(a+i)));
    m.tri(u,v,[x,y+h,z],tint(c,1.04));
  }
}

function grove(m,y) {
  verge(m,2.47,-23.973,52.81,PI,4.827,y,true);
  verge(m,28.968,.44,48.79,-PI/2,4.971,y,true);
  verge(m,-23.967,.44,48.82,PI/2,4.78,y,true);
  verge(m,-12.956,24.973,21.824,0,6.778,y,true);
  verge(m,24.5,24.973,8.87,0,5.718,y,true);
  verge(m,2.74,24.972,9.515,0,1.939,y,false);
  if(!m.near)return;
  for(const [x,z,h] of [[-2.244,-16.445,.25],[-4.272,-14.18,.46],[14.661,-16.38,.289],
    [19.448,-12.558,.481],[21.749,-14.33,.372],[-17.762,9.684,.364],[-6.31,17.589,.223],
    [-3.367,14.679,.272],[-19.528,-6.25,.377],[23.616,-6.624,.286]]) {
    boulder(m,x,z,y,h*1.56,h*1.359,h,0x908977);
    boulder(m,x+.592,z+.159,y,h*.982,h*.864,h*.766,0x918664);
  }
  for(let i=0;i<15;i++) {
    const x=-20.11+i*3.216,z=-21.773+.558*sin(2*i);
    boulder(m,x,z,y,1.124,.674,.42+.217*random(i),0x847d69);
  }
}

// A dragon-shaped brace survives in a view looking up from the gallery.
// Its long belly hangs above the south aisle. Placement in this bay and
// the hidden side of the head are inferred from that single photograph.
function dragonBrace(m) {
  if(!m.near)return;
  const points=[
    [0,6.31,0,.224],[0,6.487,.376,.192],[0,6.775,.725,.186],
    [0,6.992,1.258,.183],[0,7.038,1.851,.185],[0,7.014,2.242,.199],
    [0,6.921,2.669,.196],[0,6.831,2.944,.217]
  ];
  const around=([x,y,z,r],t)=>[x+r*cos(t*PI/4),y+r*sin(t*PI/4),z];
  for(let j=1;j<points.length;j++) {
    const a=points[j-1],b=points[j];
    for(let i=0;i<8;i++) {
      const shade=i<4?0x934c34:i===4||i===7?0xdc9f41:0x286763;
      m.face(around(a,i),around(a,i+1),around(b,i+1),around(b,i),tint(shade,1+.114*random(i+j)));
    }
    for(const s of both) {
      const p=(f,d)=>across(around(a,s<0?4-d:d),around(b,s<0?4-d:d),f);
      const q=(f,d)=>{const v=p(f,d);v[0]+=s*.019;return v};
      for(const f of [.25,.75])m.face(q(f-.245,0),q(f,1),q(f+.245,0),q(f,-1),0xe1ad5c);
      m.beam(around(a,s<0?5:7),around(b,s<0?5:7),.042,0x3b9788);
    }
  }
  const red=0xb24632,blue=0x224345;
  m.beam([0,6.885,2.8],[0,6.804,3.128],.37,red,7);
  m.beam([0,6.864,3.07],[0,6.734,3.411],.21,0xc7773f,6);
  m.beam([0,6.764,3.062],[0,6.562,3.371],.164,0x89392a,6);
  m.disc(0,3.392,.147,6.665,6.781,0xd4934b,8);
  for(const s of both) {
    const x=s*.143;
    m.disc(x,3.069,.083,6.852,6.965,pale,7);
    m.disc(x+s*.033,3.113,.046,6.882,6.958,0x292a22,6);
    m.beam([x,6.949,3.158],[s*.238,7.059,2.884],.073,blue);
    m.beam([x,6.987,2.94],[s*.217,7.258,2.664],.085,ochre);
    m.beam([s*.213,7.252,2.673],[s*.259,7.246,2.458],.06,0xe4c596);
    m.beam([s*.146,6.683,3.299],[s*.154,6.579,3.24],.065,pale);
    m.beam([s*.105,6.702,3.404],[s*.235,6.58,3.443],.052,pale);
    m.beam([s*.229,6.583,3.437],[s*.334,6.731,3.293],.043,ochre);
    for(let j=0;j<4;j++){
      const r=2.968-.083*j;
      m.beam([x,6.83,r],[s*(.27+.027*j),6.986-.111*j,r-.257],.097,j%2?blue:0x336c65);
    }
  }
}

// Painted girders span an open upper floor. Larger lotus heads at their
// shoulders flank a repeated well ceiling set well above head height.
function crossbeam(m,x,z,w,h) {
  m.box(x,z,w,.438,h,h+.415,0x4a3d33);
  for(const s of both)m.box(x,z+s*.174,w-.114,.032,h-.035,h+.018,0x994838);
  m.face([x-w/2,h-.026,z-.089],[x+w/2,h-.026,z-.089],
    [x+w/2,h-.026,z+.089],[x-w/2,h-.026,z+.089],0xc7b6a3);
  m.box(x,z,w,.507,h+.377,h+.518,0x306155);
  for(const s of both)m.frame(x,z,s===1?0:PI,()=>{
    const a=w*.5-.67;
    screenPlain(m,0,.244,w-.03,h+.042,h+.349,0x668789);
    for(const t of both)screen(m,t*a,.279,1.15,h+.02,h+.438,lotus);
    screen(m,0,.284,.389,h+.055,h+.378,flower);
  });
}

function well(m,x,z,w,d,h) {
  const nx=Math.round(w/.76),nz=Math.round(d/.77);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++) {
    const p=(a,b)=>[x+w*((i+a)/nx-.5),h,z+d*((j+b)/nz-.5)];
    m.face(p(0,0),p(1,0),p(1,1),p(0,1),tint(0xde9c83,.88+.12*random(i+6*j)),ink,bud);
  }
  for(const s of both)m.box(x,z+s*d/2,w+.1,.153,h-.168,h+.097,0x7a4437);
}

function anjuFrame(m,xs,zs,wing) {
  const y=2.95,cap=6.18,nx=xs.length-1,nz=zs.length-1;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=xs[i],z=zs[j];
    if(wing && i===0 && j>0 && j<nz)continue;
    const boundary=i===0||i===nx||j===0||j===nz;
    if(!boundary&&!m.near)continue;
    plinth(m,x,z,.72,.447,0xc4bdae);
    column(m,x,z,m.near?.85:.72,m.near?1.9:2.05,0x76372c,false,true);
    const inner=m.near&&!wing&&(j===1||j===nz-1)&&(i===1||i===nx-1);
    if(!boundary&&!inner)continue;
    column(m,x,z,y,cap-y,0x8e3b2e,false,true);
    const a=j===0?PI:j===nz?0:i===0?PI/2:-PI/2;
    if(inner)continue;
    m.frame(x,z,a,()=>bracket(m,0,0,cap,'anju'));
    if(m.near&&(i===nx||i===0)&&(j===0||j===nz)) {
      m.frame(x,z,i===0?PI/2:-PI/2,()=>{
        for(let k=0;k<3;k++)corbel(m,0,0,cap+.105+.21*k,.167,(k+1)*.31,spruce,true);
      });
    }
  }
  const X=(xs[nx]+xs[0])/2,Z=(zs[nz]+zs[0])/2;
  const width=xs[nx]-xs[0],depth=zs[nz]-zs[0];
  if(!m.near) {
    m.box(X,Z,width+.33,depth+.38,cap-.185,cap+.873,0x4a3c31);
    return;
  }
  for(const s of both){
    for(let i=1;i<=nx;i++){
      const a=xs[i-1],b=xs[i],z=s===1?zs[nz]:zs[0];
      m.frame((a+b)/2,z,s===1?0:PI,()=>lintel(m,0,0,b-a,cap,'anju'));
    }
    for(let j=1;j<=nz;j++) {
      if(wing && s<0 && j>1 && j<nz)continue;
      const a=zs[j-1],b=zs[j];
      m.frame(s===1?xs[nx]:xs[0],(a+b)/2,-s*PI/2,()=>lintel(m,0,0,b-a,cap,'anju'));
    }
  }
  for(const x of xs) {
    if(!wing&&x===xs[nx])continue;
    m.box(x,Z,.254,depth+.624,cap+.246,cap+.657,0x633d32);
    if(!wing||x!==xs[0])for(const s of both) {
      const r=Z+s*(depth*.5-.743);
      m.frame(x,r,PI/2,()=>{
        for(const t of both)screen(m,0,t*.159,1.279,cap+.282,cap+.595,lotus,0xe9d2bb);
      });
    }
    m.box(x,Z,.306,depth+.485,cap+.628,cap+.778,spruce);
    m.box(x,Z,.357,depth+.583,y-.371,y-.192,umber);
  }
  for(const z of zs){
    const h=cap+(!wing&&z===zs[nz-1]?.741:.133);
    m.box(X+(wing?.14:-.14),z,width+.28,.273,h,h+.246,0x6f4834);
    m.box(X+(wing?.1:-.1),z,width+.2,.439,y-.333,y-.204,0x733d2e);
  }
  if(wing) {
    const w=xs[2]-xs[0]-1.839;
    for(const z of zs.slice(1,-1))crossbeam(m,X,z,w,cap+.373);
    m.frame(X,Z,PI/2,()=>well(m,0,0,15.017,4.102,cap+1.177));
  } else {
    const d=zs[nz-1]-zs[1];
    for(const x of xs.slice(1,-1))m.frame(x,Z,PI/2,()=>crossbeam(m,0,0,d,cap+.497));
    well(m,-5.52,Z,13.277,5.071,cap+1.226);
  }
}

// A central landing splits the wooden stringers and their red side
// panels. The west and north steps also lead under the gallery.
function anjuStairs(m,x,y,t) {
  const w=3.232,h=(y+t)/2,run=.31,z=8.95,mid=z+6*run,landing=.864;
  flight(m,x,z,w,h,t,6,run,true);
  deck(m,x,mid+landing/2,w,landing,h-.269,h,0xb5ac9e);
  for(const s of both){
    const a=x+s*w*.5;
    balusters(m,a,mid+landing/2,landing,-s*PI/2,h);
    m.box(a,mid+landing/2,.183,landing,h-.283,h+.059,0x8a372b);
  }
  flight(m,x,mid+landing,w,y,h,6,run,true);
  if(m.near)for(const s of both) {
    const u=x+s*(w/2-.19);
    m.box(u,mid+landing/2,.19,.19,y,h-.2,0x6e3a2c);
    m.rect(u,mid+landing/2,.225,.226,h);
  }
}

function promenade(m,ground) {
  // From the aerial view the pale forecourt has a low stone lip along
  // the west and a clipped shelter hedge on the side of the approach.
  verge(m,26.971,4.84,49.177,-PI/2,6.005,ground,true);
  verge(m,-25.984,.18,38.523,PI/2,3.225,ground,true);
  verge(m,-.48,-19.151,50.107,PI,4.08,ground,false);
  verge(m,14.116,29.958,25.33,0,5.698,ground,false);
  m.box(-26.41,.3,.73,39.52,ground-.052,ground+.342,0xa6a18f,TEX.stone);
  m.box(-10.96,-19.57,31.63,.691,ground-.067,ground+.356,0xa6a18f,TEX.stone);
  m.rect(-26.41,.3,.73,39.52,ground+.421);
  m.rect(-10.96,-19.57,31.63,.691,ground+.421);
  if(m.near) {
    m.box(-26.41,.3,.812,39.56,ground+.318,ground+.423,0xdfd3bb,TEX.paving);
    m.box(-10.96,-19.57,31.61,.779,ground+.321,ground+.425,0xdfd3bb,TEX.paving);
  }
  for(const [x,z,h,leafy] of [[-24,-13,7.42,true],[-13,-16.5,7.16,false],[18,-15,6.97,true],
    [23,6,7.4,true],[24,13,6.25,false],[-5,-17.43,6.467,true]])canopyTree(m,x,z,ground,h,x*z,leafy);
  for(let i=0;i<10;i++)evergreen(m,22.513+.142*sin(i),-9.15+1.259*i,ground,.64+.098*random(i));
  for(let i=0;i<7;i++)evergreen(m,20.667-i*1.174,22.94+.079*i,ground,.519+.121*random(2*i));

}

// Five by four main bays and six by two transverse bays. The central
// flight is the only opening in the rail of the upper floor.
export function paeksang(m) {
  const ground=.06,base=.72,floor=2.95;
  deck(m,0,5,54,50,-.63,ground,0xc4b8a3);
  const slabs=[[-7.33,1.225,19.96,17.15],[9.195,1.18,13.09,24.24],[-6.6,12.075,6.62,4.55]];
  for(const [x,z,w,d] of slabs) {
    deck(m,x,z,w,d,-.114,base,0xd4ccb9,TEX.paving);
    dressed(m,x,z,w,d,ground,base,3,0xd7cdb9);
  }
  flight(m,-6.6,14.35,5.87,ground,base,4,.47);
  m.frame(-17.31,1.14,PI/2,()=>flight(m,0,0,3.253,ground,base,4,.364));
  m.frame(-6.6,-7.35,PI,()=>flight(m,0,0,3.082,ground,base,4,.365));
  deck(m,-6.755,1.26,19.21,15.38,2.68,floor,0x794231,boards,true);
  deck(m,8.87,1.185,12.04,22.47,2.68,floor,0x794231,boards,true);
  anjuStairs(m,-6.6,base,floor);
  // Keep the trailing camera below the joists when it brushes the steps
  // behind a player crossing underneath the central bay. Keep the two
  // walkable floor plates continuous above these raised volumes.
  for(const z of [3.90,6.11])m.rect(-6.6,z,4.16,1.12,floor,2.579);
  const middle=[-6.01,-2.57,1.14,4.89,8.44];
  anjuFrame(m,[-15.89,-12.24,-8.68,-4.52,-.971,3.28],middle,false);
  anjuFrame(m,[3.28,8.57,14.38],[-9.59,...middle,11.96],true);
  for(const [x,z,l,a] of [
    [-6.76,-6.339,19.14,PI],[-12.228,8.874,8.04,0],[-1.109,8.874,7.75,0],
    [-16.275,1.261,15.32,PI/2],[14.81,1.19,22.42,-PI/2],
    [2.92,-8.15,3.63,PI/2],[2.92,10.61,3.47,PI/2],
    [8.87,-9.976,12,PI],[8.87,12.351,12,0]
  ])balusters(m,x,z,l,a,floor);
  plaque(m,-6.6,9.286,5.992,['樓祥百'],.987,true);
  m.frame(-4.4,1.15,0,()=>canopy(m,26.9,18.68,7.1,3.19,{hip:true,join:6.933}));
  m.frame(9.05,1.15,PI/2,()=>canopy(m,26,13.866,7.1,3.19,{hip:true,cross:true}));
  m.frame(-6.6,8.44,PI,()=>dragonBrace(m));
  promenade(m,ground);
}

// Paired phoenixes between a yellow and a blue dragon at Suwol Hall.
// The corner dragons have a pearl below the mouth and two swept horns.
function carving(m,x,z,y,outer,right) {
  if(!m.near)return;
  const c=outer?(right?0x348595:0xc7893b):0xa34632;
  m.frame(x,z,0,()=>{
    const path=[[0,y-.193,.35],[0,y-.136,.661],[0,y+.064,.828],[0,y+.172,1.035]];
    for(let i=0;i<3;i++)m.beam(path[i],path[i+1],.151,c,5);
    m.beam([0,y+.104,.878],[0,y+.095,1.134],.072,ochre);
    m.beam([0,y+.165,.94],[0,y+.149,1.152],.085,ochre);
    for(const s of both) {
      m.beam([0,y+.083,.873],[s*.102,y+.269,.739],.061,ochre);
      m.disc(s*.083,.927,.036,y+.104,y+.17,0x302621,5);
      if(outer) {
        m.beam([s*.06,y+.091,1.105],[s*.143,y+.021,1.066],.047,pale);
        m.beam([s*.144,y+.022,1.064],[s*.184,y+.112,.925],.039,ochre);
      }else for(let i=0;i<4;i++){
        const a=[0,y-.11,.487],b=[s*(.54-i*.078),y+.047+i*.089,.565-.098*i];
        m.beam(a,b,.083,i%2?0xca9052:0x47776a);
        m.beam(b,raised([b[0]+s*.041,b[1],b[2]-.124],.085),.059,i%2?0x4b786e:0xb44c38);
      }
    }
    if(outer){
      m.ring(0,1.15,.049,.049,y-.099,.089,.089,y-.023,0xd6a355,7,null);
      m.ring(0,1.15,.089,.089,y-.023,.041,.041,y+.05,0xeecd73,7);
    }
  });
}

function blossom(m,x,z,y) {
  if(!m.near)return;
  // Small lotus bud over the arm and a pomegranate flower below it.
  for(const s of both) {
    m.beam([x,y+.307,z+.615],[x+s*.091,y+.408,z+.69],.07,0x70684b);
    m.beam([x+s*.093,y+.407,z+.678],[x,y+.5,z+.649],.074,0xb47564);
    m.beam([x,y+.112,z+.313],[x+s*.084,y+.003,z+.432],.055,0xa65037);
    m.beam([x+s*.074,y+.004,z+.417],[x,y-.043,z+.455],.072,ochre);
  }
}

// Pierced transoms and pale paper behind close vertical bars. The central
// bay has four leaves. The two flanking bays each have a diamond panel.
function paper(m,x,z,w,b,t,base,side=false) {
  if(!m.near)return;
  const stem=side?0x5f776b:0x678c74;
  const up=b+(t-b)*.203;
  const back=tint(side?0xccc8ab:0xccd7c0,.904+.123*random(3*x));
  screenPlain(m,x,z,w,b,t,base);
  screenPlain(m,x,z+.026,w-.099,b+.057,up-.054,tint(base,1.246));
  screenPlain(m,x,z+.028,w-.086,up,t-.044,back);
  const n=Math.floor(w/.095);
  for(let j=1;j<n;j++)screenPlain(m,x+w*(j/n-.5),z+.056,.026,up,t-.049,stem);
  for(const f of [.064,.228,.502,.785,.923]) {
    const a=b+f*(t-b);
    screenPlain(m,x,z+.079,w-.062,a-.032,a+.032,base);
  }
}

function transom(m,x,z,w,b,t) {
  screenPlain(m,x,z,w,b,t,0x334837);
  screenPlain(m,x,z+.024,w-.102,b+.041,t-.039,0xbcc4a9);
  const h=t-b-.08;
  for(const s of both)for(let j=0;j<7;j++) {
    const p=(j-3)*.17;
    const x0=Math.max(-w/2+.043,p-h*.51),x1=Math.min(w/2-.043,p+h*.51);
    if(x1-x0<.088)continue;
    const rail=(v,u)=>[x+v,(b+t)/2+s*(v-p)*.94+u,z+.053];
    m.face(rail(x0,-.031),rail(x1,-.031),rail(x1,.031),rail(x0,.031),0x556e5e);
  }
}

function gateLeaves(m,u,len,front,b,cap,high,i) {
  const n=high?(i===1?4:3):2,w=len*(high?.866:.559);
  const y=b+(high?.243:.218),t=cap-(high?.869:.518);
  const colour=high?0x53736a:0x546856;
  if(!m.near) {
    screenPlain(m,u,front+.12,w,y,t,high?0x7e9589:0x667564);
    return;
  }
  m.box(u,front+.053,w,.118,y,t,high?0x6c8880:0x667564);
  for(let j=0;j<n;j++){
    const x=u+w*((j+.5)/n-.5);
    paper(m,x,front+.156,w/n-.016,y,t,colour,!high);
    m.box(x-w/(2*n),front+.172,.057,.165,y-.038,t+.043,high?0x583931:0x7d4032);
    if(high)transom(m,x,front+.141,w/n-.052,t+.14,cap-.241);
  }
  m.box(u+w/2,front+.172,.079,.16,y-.025,t+.014,cedar);
  m.box(u,front+.132,w+.195,.276,t-.018,t+.151,0x703630);
  m.box(u,front+.149,w+.198,.291,y-.101,y+.024,0x72382a);
  for(const s of both){
    const x=u+s*.056;
    m.beam([x,y+.832,front+.247],[x,y+.909,front+.268],.053,0xa77f46);
    if(high&&i!==1)for(const p of both)
      m.beam([u,(y+t)*.5+s*.432,front+.27],[u+p*.408,(y+t)*.5,front+.27],.057,0x563932);
  }
}

function pointedPanel(m,x,z,cap,w,painted) {
  const y=cap+.158,zf=z+.216;
  for(const s of both){
    const u=x+w*.384*s;
    m.face([x,y,zf],[u,y,zf],[x+w*.176*s,y+.204,zf],[x,y+.303,zf],painted?0xd9be94:0xd8be98);
    m.beam([u,y,zf+.081],[x+w*.174*s,y+.198,zf+.081],.048,0x8a4837);
    m.beam([x+w*.174*s,y+.194,zf+.081],[x,y+.31,zf+.081],.048,0x48615d);
  }
  if(painted)screen(m,x,zf+.085,.163,y+.04,y+.222,flower,pale);
}

// The corner posts carry a 2.5 m eave overhang. The post heads meet
// the first hip timber. Stone shoes remain above the raised platform.
function cornerSupports(m,b,eave,rise) {
  for(const s of both)for(const f of both) {
    const x=s*7.079,z=f*4.935,t=eave+rise*.169;
    plinth(m,x,z,b,.314,coldStone,true);
    m.ring(x,z,.129,.129,b,.115,.115,t,0x6f3d2f,m.near?10:5,null);
    m.rect(x,z,.321,.321,t);
    if(!m.near)continue;
    m.box(x,z,.293,.327,t-.115,t+.078,0x4e4536);
    m.beam([x,t-.232,z],[x-s*.38,t+.058,z-f*.395],.125,0x7b4032);
  }
}

function sideWall(m,len,base,cap,high,portal) {
  if(!m.near)return;
  m.box(0,.073,len,.166,base+.12,base+.267,cedar);
  m.box(0,.096,len,.143,cap-.901,cap-.748,cedar);
  if(!high)return;
  for(const s of both) {
    const width=portal&&s>0?len*.229:len*.403;
    const x=portal&&s>0?len*.149:s*len*.25;
    screenPlain(m,x,.091,width,base+.301,cap-.919,0x683d2f);
    screenPlain(m,x,.114,width-.068,base+.349,cap-.967,0xe0c39f);
  }
  if(portal) {
    const x=len*.365;
    screenPlain(m,x,.143,.883,base+.184,cap-.843,0x573328);
    screen(m,x,.173,.756,base+.432,cap-1.001,fret,0xd9debe);
    screenPlain(m,x,.209,.746,base+.224,base+.515,0x718b6b);
  }
}

function worship(m,name,grid,d,b,h,rise) {
  const high=name==='main',west=name==='west';
  const n=grid.length-1,w=grid[n]-grid[0],front=d/2,cap=b+h,eave=cap+(high?1.15:.826);
  m.box(0,0,w,d,b,cap-.11,0xd9bb94);
  m.box(0,0,w-.057,d-.07,cap-.12,eave+.378,high?0x634336:0x52382d);
  m.rect(0,0,w+.208,d+.603,eave+rise);
  const rows=high?2:3;
  for(const s of both) {
    const z=s*front;
    const kind=high&&s>0?'main':s<0?'back':'short';
    for(let i=0;i<=n;i++){
      const x=grid[i];
      column(m,x,z,b,h,high?0x884432:wine,true);
      m.frame(x,z,s===1?0:PI,()=>bracket(m,0,0,cap,kind));
      if(s===1) {
        if(west)carving(m,x,z,cap+.122,i===0||i===n,i===n);
        if(!high&&!west)blossom(m,x,z,cap);
        if(high&&m.near) {
          // Weathered black vertical boards. The text is too small in
          // the field views to reconstruct individual characters.
          m.box(x,z+.229,.162,.044,b+.893,cap-.331,0x40342d);
          for(const s of both)screenPlain(m,x+s*.069,z+.274,.023,b+.941,cap-.379,0xa28a68);
          for(let k=0;k<7;k++) {
            const q=b+1.014+k*.241;
            const v=x+.029*(random(x+k)-.5);
            screenPlain(m,v,z+.28,.037,q,q+.043+.072*random(k),0x938575);
            m.face([v-.057,q+.066,z+.303],[v+.038,q+.091,z+.303],
              [v+.035,q+.121,z+.303],[v-.051,q+.096,z+.303],0xbbaa8d);
          }
        }
      }
    }
    for(let i=0;i<n;i++){
      const a=grid[i],len=grid[i+1]-a,u=a+len/2;
      m.frame(u,z,s===1?0:PI,()=>lintel(m,0,0,len,cap,kind));
      if(s>0)gateLeaves(m,u,len,z,b,cap,high,i);
      else if(west&&m.near)m.frame(u,z,PI,()=>paper(m,0,.108,.941,b+.314,cap-.729,0x525844,true));
      if(!m.near||!high)continue;
      const slots=i===1?4:3;
      for(let j=1;j<slots;j++)
        m.frame(a+j*len/slots,z,s===1?0:PI,()=>bracket(m,0,0,cap,kind));
      if(s>0)for(let j=0;j<slots;j++)pointedPanel(m,a+(j+.5)*len/slots,z,cap,len/slots,true);
    }
    for(let i=1;i<rows;i++)column(m,s*w/2,d*(i/rows-.5),b,h,cedar,true);
    m.frame(s*w/2,0,-s*PI/2,()=>{
      sideWall(m,d,b,cap,high,s<0);
      if(!high)return;
      const step=d/6;
      lintel(m,0,0,d,cap,'main');
      if(!m.near)return;
      for(let i=0;i<7;i++) {
        const u=step*(i-3);
        if(i===0||i===6){
          for(let j=0;j<3;j++)corbel(m,u,0,cap+.068+j*.25,.162,(j+1)*.309,0x638678,false);
        }else bracket(m,u,0,cap,'main');
        if(i<6)pointedPanel(m,u+step/2,0,cap,step,false);
      }
    });
    if(m.near)m.box(0,s*front,w,.223,b+.014,b+.192,cedar);
  }
  if(high) {
    cornerSupports(m,b,eave,rise);
    plaque(m,0,front+1.199,cap+.027,['寶極','殿樂'],.572);
    if(m.near)for(const s of both) {
      screen(m,0,front+1.329,1.462,cap+.677*s-.063,cap+.677*s+.06,lotus,pale);
      screen(m,s*.699,front+1.368,.089,cap-.658,cap+.694,bud,pale);
    }
  }else plaque(m,0,front+.854,cap-.184,[west?'堂月水':'殿府冥'],.432,!west);
  canopy(m,w+(high?5:2.7),d+(high?5:3.18),eave,rise,{hip:high,singleBack:!high,temple:true});
}

function manse(m,y,ground) {
  const w=11.72,d=6.02,t=y+1.5,cap=t+2.864;
  deck(m,0,0,13.71,8.3,-.32,y,0xa59a85,TEX.paving);
  deck(m,0,0,w+.97,d+.93,y+1.2,t,0x63503d,boards);
  flight(m,0,3.475,1.946,ground,t,10,.313);
  for(const s of both) {
    const z=s*d/2;
    for(let i=0;i<=5;i++) {
      const x=(i-2.5)*w/5;
      m.ring(x,z,.326,.313,y,.297,.285,y+1.228,tint(0xaaa293,.83+random(i*s)*.277),m.near?6:4,null,.161);
      m.rect(x,z,.596,.569,y+1.2);
      column(m,x,z,t,cap-t,cedar);
      m.frame(x,z,s===1?0:PI,()=>bracket(m,0,0,cap));
      if(i===5)continue;
      const u=x+w/10;
      m.frame(u,z,s===1?0:PI,()=>lintel(m,0,0,w/5,cap));
      if(s>0)continue;
      const full=i===0||i===4;
      m.box(u,z,w/5,.17,t,full?cap:t+.705,0x664132);
      if(!full) {
        m.box(u,z,w/5,.173,cap-.523,cap,0x664132);
        for(const f of both)m.box(u+f*.871,z,.62,.172,t+.705,cap-.523,0x6c4231);
      }
      m.rect(u,z,w/5,.19,full?cap:t+.705);
      if(!m.near)continue;
      for(let j=-4;j<=4;j++) {
        const h=full||Math.abs(j)>=3;
        m.box(u+j*.238,z-.092,.041,.048,t,h?cap:t+.688,0x53372e);
      }
      m.box(u,z-.04,w/5,.186,t+.59,t+.721,0x513126);
      if(!full)m.box(u,z-.036,w/5,.184,cap-.545,cap-.459,0x4d3023);
    }
    m.box(s*w/2,0,.173,d,t,cap,0x563c2c);
    m.rect(s*w/2,0,.386,d,cap);
    m.box(s*w/2,0,.55,.56,y,y+1.2,ash);
    column(m,s*w/2,0,t,cap-t,cedar);
    m.frame(s*w/2,0,-s*PI/2,()=>lintel(m,0,0,d,cap));
    balusters(m,s*3.62,3.209,5.204,0,t,true);
    if(m.near) {
      m.box(s*w/2,0,.305,d,t+.791,t+.944,umber);
      m.box(s*w/2,0,.305,d,cap-.631,cap-.478,umber);
      for(let j=0;j<22;j++)m.box(s*(w/2+.097),d*((j+.5)/22-.5),.058,.042,t,cap,0x6e4232);
    }
  }
  if(m.near)for(let i=0;i<=5;i++) {
    const x=(i-2.5)*w/5;
    m.box(x,0,.239,d+.786,cap+.17,cap+.367,cedar);
    m.box(x,0,.315,d+.526,y+1.04,y+1.27,umber);
    if(i<5)for(let j=0;j<7;j++) {
      const z=(j-3)*.58,p=(u,v)=>[x+u,cap+.68,z+v];
      m.face(p(.134,-.286),p(2.211,-.286),p(2.211,.286),p(.134,.286),0xb3aba5,ink,lotus);
    }
  }
  m.frame(0,0,PI,()=>plaque(m,0,d/2+.854,cap-.213,['寺精月'],.574,true));
  plaque(m,0,d/2+.857,cap-.335,['樓歲萬'],.493,true);
  canopy(m,14.42,9.42,cap+.841,2.24,{temple:true});
}

// The retreat to the northwest and the small building beside the tomb
// have no surveyed facade here. Keep the timber and plaster restrained.
function house(m,w,d,nx,base,h,hip=false) {
  const W=w-2.7,D=d-3.124,t=base+h;
  m.box(0,0,W,D,base,t+.38,0xdaccaa);
  m.rect(0,0,W+.165,D+.17,t+1.95);
  for(const s of both) {
    for(let j=0;j<=nx;j++) {
      const x=W*(j/nx-.5);
      m.box(x,s*D/2,.198,.203,base,t,cedar);
      if(s>0 && j<nx){
        const u=x+W/(2*nx),b=base+(j===Math.floor(nx/2)?.07:.64),span=.66*W/nx;
        m.box(u,D/2+.059,span,.102,b,t-.63,0x34413d);
        if(m.near)for(const p of both)screen(m,u+p*span/4,D/2+.136,span/2,b,t-.673,lattice,0xe0c7b1);
      }
    }
    m.box(0,s*D/2,W+.384,.276,t-.542,t-.13,wine);
    m.box(s*W/2,0,.274,D+.17,t-.542,t-.13,cedar);
    m.box(s*W/2,0,.205,.227,base,t,cedar);
  }
  canopy(m,w,d,t,hip?1.938:1.84,{hip,simple:true});
}

// The autumn view shows four smooth bell forms, two set close together
// at centre. The stones have round shoulders with no projecting roof.
function stupas(m,y) {
  const b=y+.361;
  deck(m,0,0,10.8,3.21,y-.18,b,0x8a8166);
  dressed(m,0,0,10.8,3.21,y,b,2,0xaaa08c,true);
  flight(m,1.62,1.605,1.497,y,b,2,.295);
  const stones=[[-4.096,.163,1.186,.382,0x79796c],[-1.79,-.266,1.457,.474,0x6d7064],
    [-.405,-.171,1.407,.482,0x747267],[3.727,.133,1.559,.519,0x696b58]];
  for(const [i,[x,z,h,r,c]] of stones.entries()) {
    const n=m.near?13:7;
    m.rect(x,z,r*2.18,r*2.1,b+h);
    const profile=m.near?[[.083,.747],[.171,.907],[.378,1],[.676,.974],[.85,.794],[.956,.521],[1,.253]]:
      [[.112,.772],[.578,1],[.9,.75],[1,.28]];
    const p=(j,t,w)=>{
      const a=TAU*(j%n)/n+1.623*i;
      const u=r*w*(1+.067*random(a+4*i));
      return [x+u*cos(a)+h*t*(i===3?.115:-.032),b+h*t,z+u*sin(a)*.935];
    };
    for(let j=0;j<n;j++) {
      let a=p(j,0,.582),d=p(j+1,0,.582);
      for(const [t,w] of profile) {
        const e=p(j,t,w),f=p(j+1,t,w);
        m.face(a,d,f,e,tint(c,.751+.203*t+.172*random(j+i+7*t)));
        a=e;d=f;
      }
      m.tri(a,d,p(0,1.021,0),tint(c,1.031));
    }
    if(m.near)for(let j=0;j<9;j++) {
      const a=TAU*j/9;
      const u=x+r*.784*cos(a),v=z+r*.894*sin(a);
      m.ring(u,v,.132,.161,b,.073,.088,b+.076+.058*random(i*13+j),0x64634f,5);
    }
  }
  m.frame(-4.31,3.17,.25,()=>{
    m.box(0,0,1.534,1.041,y,y+.268,0x968c79,TEX.stone);
    m.box(0,0,1,.44,y+.268,y+2.61,0xaba38e,TEX.stone,1,.746);
    m.rect(0,0,1.468,.866,y+2.957);
    const a=(x,f)=>[x,y+2.67+.099*(x/.685)**4,f*.469];
    const c=(x,f)=>[x,y+2.869+.068*(x/.685)**4,f*.041];
    const n=m.near?6:2;
    m.box(0,0,1.213,.543,y+2.581,y+2.713,0x756d5b);
    for(const s of both)for(let i=0;i<n;i++) {
      const x=1.38*(i/n-.5),u=x+1.38/n;
      const p=a(x,s),q=a(u,s);
      m.face(p,q,c(u,s),c(x,s),0x666960);
      m.face(raised(p,-.131),raised(q,-.131),q,p,0x595e53);
      if(m.near)m.beam(raised(p,-.067),raised(q,-.067),.047,0x838578);
      if(!i) {
        const v=.69*s;
        m.face(a(v,-1),a(v,1),c(v,1),c(v,-1),0x585c52);
      }
    }
    m.box(0,0,.924,.163,y+2.853,y+2.996,0x535452);
    if(m.near) {
      for(let j=0;j<3;j++)lettering(m,'月精寺'[j],0,.254,y+2.083-j*.283,.253,0x835340);
      for(let j=0;j<6;j++){
        const x=(random(2.51*j)-.5)*.724;
        screenPlain(m,x,.241,.043,y+.347,y+.518+random(j)*.173,0x8e846d);
      }
    }
  });
}

// A forked stone flag holder, including the open socket and the small
// horizontal holes through its cheeks.
function socket(m,x,z,y,a) {
  m.frame(x,z,a,()=>{
    const c=0x918e80;
    m.rect(0,0,.535,.422,y+.943);
    m.box(0,0,.537,.431,y,y+.332,c);
    if(!m.near){
      for(const s of both)m.box(s*.168,0,.169,.392,y+.332,y+.93,c);
      return;
    }
    for(const s of both) {
      // Build the cheeks in four bands to leave an actual pin hole.
      const u=s*.171;
      m.box(u,0,.173,.407,y+.323,y+.631,tint(c,1.062));
      for(const f of both)m.box(u,f*.121,.174,.164,y+.631,y+.726,tint(c,.942));
      m.box(u,0,.171,.403,y+.726,y+.869,c);
      m.ring(u,0,.124,.248,y+.859,.079,.218,y+.95,tint(c,1.086),4,0xa09c8a,PI*.25);
      for(const f of both)m.beam([s*.104,y+.348,f*.187],[s*.077,y+.613,f*.175],.058,0x757265);
    }
  });
}

// White information stand visible in the photograph of the south gable.
// The small lettering cannot be read reliably. The grey rules carry no quotation.
function marker(m,x,z,y) {
  m.frame(x,z,-.074,()=>{
    m.rect(0,0,1.37,.544,y+1.473);
    m.box(0,0,1.284,.159,y+.441,y+1.396,0xd2cfbd);
    m.box(0,0,1.42,.422,y+1.376,y+1.466,0x73766e);
    if(!m.near)return;
    for(const s of both) {
      m.box(s*.519,0,.078,.127,y+.129,y+.633,0x5b5955);
      m.box(s*.593,0,.043,.229,y+.447,y+1.426,0x73746f);
    }
    for(let j=-1;j<=1;j++)m.box(j*.43,0,.413,.407,y,y+.257,0xc8c3af);
    for(let i=0;i<6;i++) {
      const b=y+.562+i*.093;
      screenPlain(m,-.031,.099,.91+.085*random(i),b,b+.028,0x9e9c93);
    }
  });
}

function rubble(m,x,z,w,d,y,h) {
  m.box(x,z,w,d,y-.13,y+h,0x8d856f,TEX.stone,.655,.291);
  m.rect(x,z,w,d,h+y);
  if(!m.near)return;
  const rows=Math.ceil(h/.298),n=Math.ceil(w/.644);
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
    const key=i+5.61*j,a=x-w/2+w*(i+.469+.224*(j%2))/n;
    const b=z+d*.482+.037*random(key);
    const size=w/n*(.531+.143*random(key));
    const stone=tint(0xaca38c,.806+.302*random(key*5));
    if(j===rows)boulder(m,a,b-.128,y+h-.035,size,.217,.123,stone);
    else boulder(m,a,b,y+(j-.066)*h/rows,size,.186+.06*random(key),h/rows*1.314,stone);
  }
}

// The outer gate and the three halls frame the courtyard. The 13.81 m
// Suwol footprint includes its 4.33 m south bay. The three glazed bays
// and southern gable are visible in both summer and winter photographs.
export function woljong(m) {
  const y=.081;
  deck(m,2.5,.5,53,49,-1.247,y,0xcabda2);
  grove(m,y);
  m.frame(5.7,1.2,0,()=>{
    m.frame(0,-14.32,0,()=>{
      const t=y+1;
      deck(m,0,0,15.22,11.46,y-.16,t,granite,TEX.paving);
      dressed(m,0,0,15.22,11.46,y,t,3,0xbfb5a3);
      flight(m,0,5.73,1.81,y,t,6,.341);
      worship(m,'main',[-5.325,-2.13,2.13,5.325],6.4,t,3.26,3.018);
    });
    for(const s of both) {
      m.box(s*3.717,-7.106,5.122,2.32,y-.127,y+.173,0x8d8b62,TEX.stone,.574,.248);
      m.rect(s*3.717,-7.106,5.122,2.32,y+.448);
      dressed(m,s*3.717,-7.106,5.122,2.32,y,y+.197,1,0xada18d,true);
      for(let i=0;i<4;i++)evergreen(m,s*(1.954+i*1.107),-7.12,y+.173,.421+.124*random(i*5));
    }
    evergreen(m,3.06,-5.921,y,.964);
    m.frame(11.91,-2.83,PI/2,()=>{
      deck(m,0,0,11.36,10.11,y-.17,.701,0xb5a995,TEX.paving);
      dressed(m,0,0,11.36,10.11,y,.701,2,0xaba18e,true);
      flight(m,0,5.055,1.977,y,.701,4,.338);
      worship(m,'east',[-4.705,-1.57,1.57,4.705],7.36,.701,2.896,2.198);
    });
    marker(m,10.868,3.719,y);
    m.frame(-12.3,-1.77,-PI/2,()=>{
      deck(m,.34,0,15.512,9.113,y-.19,.553,0xa39883,TEX.paving);
      dressed(m,.34,0,15.512,9.113,y,.553,2,0xb2a797,true);
      flight(m,2.481,4.5565,8.516,y,.553,3,.379);
      m.frame(2.165,0,0,()=>worship(m,'west',[-4.74,-1.58,1.58,4.74],6.25,.553,2.818,2.227));
    });
    m.frame(-11.86,-9.866,PI,()=>flight(m,0,0,2.467,y,.553,3,.357));
    m.frame(-17.8,-18.06,0,()=>{
      deck(m,0,0,10.621,7.64,y-.19,.636,ash,TEX.paving);
      flight(m,.863,3.82,1.74,y,.636,3,.374);
      house(m,10.38,7.244,3,.636,3.122);
    });
    m.frame(.95,12.53,PI,()=>manse(m,.208,y));
    rubble(m,.95,16.721,13.87,.606,y,.797);
    rubble(m,-25.57,5.47,4.23,.671,y,.622);
    rubble(m,-17.67,5.47,7.011,.671,y,.622);
    m.frame(-27.36,-4.706,PI/2,()=>rubble(m,0,0,19.741,.59,y,.818));
    m.frame(-16.91,10.66,-.177,()=>stupas(m,y));
    for(const [x,z,a] of [[-5.92,-5.4,.062],[4.737,-5.525,-.114],[-6.035,1.16,PI/2]])
      socket(m,x,z,y,a);
    if(m.near)for(const s of both)for(let j=0;j<7;j++){
      boulder(m,s*(1.534+j*.672),-5.958,y,.362,.156,.145+.074*random(j+s),0xa29980);
    }
    for(const [x,z,h,l] of [
      [-24,11,7.1,true],[-23,15,6.47,true],[-15.8,16.72,7.45,true],[-10,17,7.6,false],
      [16,13,7.451,true],[20,4,6.62,true],[-10,-20.47,7.16,false],[16.45,-17.2,7.962,true],
      [-3.4,-22.23,8.274,false],[3.39,-22.7,8.151,true],[11,-21.34,7.991,false],
      [-25.8,-20.67,8.021,true],[19.76,-9.07,6.96,false],[-19.16,21.215,6.88,true],
      [7.94,18.741,6.793,true],[-24.177,-7.955,7.44,false],
      [-11.381,-15.987,7.285,false],[10.385,-15.826,7.974,true],[-8.866,-22.964,7.37,true],
      [-18.885,8.853,7.523,true]
    ])canopyTree(m,x,z,y,h,x+z,l);
  });
}

// The excavated square barrow measured about 30 by 33 m. NAHF records
// that the restored mound is larger. The soft shoulders, turf colours,
// crest and estimated 7.5 m rise are based on the exterior views.
function barrow(m,y) {
  const n=m.near?72:24,rx=17.8,rz=19.42;
  const ring=(i,r,h)=>{
    const a=TAU*i/n,c=cos(a),s=sin(a),p=4.76-.93*(1-r);
    const q=r/(Math.abs(c)**p+Math.abs(s)**p)**(1/p);
    const j=(.043*sin(a*3)+.017*cos(a*7))*(1-r);
    return [rx*c*q+.24*(1-r),h+j,rz*s*q-.49*(1-r)];
  };
  const rows=m.near
    ? [[1.015,y-.061],[1,.179],[.943,.539],[.867,1.13],[.742,2.041],[.58,3.31],
      [.412,4.64],[.292,5.62],[.18,6.59],[.104,7.18],[.05,7.396]]
    : [[1.015,y-.061],[.867,1.13],[.58,3.31],[.18,6.59],[.05,7.396]];
  for(let i=0;i<n;i++) {
    for(let j=1;j<rows.length;j++){
      const c=tint(0x77954b,.927+.038*random(i*6.77+j)+.153*j/rows.length);
      m.face(ring(i,...rows[j-1]),ring(i+1,...rows[j-1]),ring(i+1,...rows[j]),ring(i,...rows[j]),c);
    }
    m.tri(ring(i,...rows.at(-1)),ring(i+1,...rows.at(-1)),[.24,7.5,-.49],0x8c9f4e);
  }
  m.block(Array.from({length:24},(_,j)=>{
    const [x,,z]=ring(j*n/24,.994,y);
    return [x,z];
  }),7.5);
  if(!m.near)return;
  for(let i=0;i<242;i++) {
    const a=TAU*random(i+27),p=ring(a*n/TAU,.989+.026*random(i),y+.077);
    const u=[p[0]-.136*sin(a),p[1]-.095,p[2]+.136*cos(a)];
    const v=[p[0]+.117*sin(a),p[1]-.094,p[2]-.117*cos(a)];
    m.tri(u,v,raised(p,.211*random(i+.77)),tint(0x6c8841,.79+.43*random(i*.485)));
  }
}

// Three separate monuments beside the south trail. Use only the
// undisputed site name, with the finer lines treated as incisions.
function tablets(m,y) {
  const marble=0xd1cfc0,light=0xe9e3d6,brass=0xba914d;
  m.box(0,0,2.66,1.14,y,y+.159,marble);
  m.box(0,-.088,2.44,.875,y+.159,y+.697,0xb8b9ae);
  m.box(0,-.088,2.644,.997,y+.697,y+.779,light);
  m.box(0,-.097,2.13,.398,y+.779,y+2.195,marble);
  m.rect(0,0,2.54,1.041,y+2.195);
  lettering(m,'안악3호분',0,.141,y+1.933,.294,0x443b3a);
  if(m.near)for(let j=0;j<9;j++){
    const w=1.74-.317*random(37+j),b=y+1.657-j*.088;
    m.box(-.866+w/2,.119,w,.037,b,b+.033,j<2?0x96594f:0x797573);
  }
  m.box(2.108,0,.486,.46,y,y+.071,light);
  m.box(2.108,0,.269,.255,y+.071,y+1.128,marble);
  m.ring(2.108,0,.188,.18,y+1.128,.133,.131,y+1.193,light,4,light,PI/4);
  m.rect(2.108,0,.34,.32,y+1.193);
  if(m.near)for(let i=0;i<7;i++)
    m.box(2.108,.139,.072,.034,y+.177+i*.119,y+.237+i*.119,brass);

  const x=3.879;
  m.box(x,0,1.27,.524,y,y+.156,0xc6bfae);
  m.box(x,0,1.099,.207,y+.156,y+1.574,light);
  m.rect(x,0,1.21,.47,y+1.574);
  if(!m.near)return;
  for(let i=0;i<16;i++) {
    const p=a=>[x+.217*cos(a),y+1.208+.215*sin(a),.133];
    m.beam(p(i*PI/8),p((i+1)*PI/8),.044,brass);
  }
  for(let j=0;j<6;j++) {
    const b=y+.821-j*.092;
    m.box(x,.122,.722+.105*random(j),.047,b,b+.036,brass);
  }
}

export function anak(m) {
  const y=.081;
  deck(m,0,11.5,50,71,-.68,y,0x759151);
  m.frame(0,-.87,0,()=>barrow(m,y));
  deck(m,0,24.907,49.96,4.17,y-.114,y+.061,0xbaa995,TEX.paving);
  deck(m,-11.61,30.096,4.072,6.215,y-.112,y+.061,0xbaa995,TEX.paving);
  for(const s of both)m.box(0,24.907+s*2.094,49.96,.142,y,y+.121,0xc4bfaa);
  m.frame(8.02,20.338,-.175,()=>tablets(m,y));
  // The small southwestern building faces the footpath. Its footprint
  // replaces w1097691095. The passage to the mural rooms is not open.
  m.frame(-11.45,39.78,PI-3.51*DEG,()=>{
    deck(m,0,0,14.55,11.64,y-.19,.454,0xb8b2a1,TEX.paving);
    stairs(m,0,5.82,3.097,y+.061,.454,2,.426);
    house(m,14.33,11.43,3,.454,2.874,true);
  });
  for(const [x,z,h] of [
    [-22,-18,6.731],[-14,-22.476,6.17],[-8,-22.58,6.24],[6,-22.197,6.72],[14,-22.702,6.13],
    [20,-17.547,7.187],[22.5,-13.19,6.34],[22,-6.94,6.71],[21.3,8.3,7.02],[22.5,16,6.65],
    [-22.8,-11,6.173],[-21.99,-4.27,6.742],[-22.31,6.12,7.176],[-23,14,6.95],[-22.47,39.11,6.89],
    [20.5,36.22,6.33],[13.433,42.1,6.72],[6,43.7,7.13]
  ])pine(m,x,z,y,h,x-z);
}
