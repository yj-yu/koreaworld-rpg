// Four visitor sites. The local +Z side faces the main frontage. The
// studio street uses its own surveyed origin and rotation inside the site.
// Roof heights without OSM building parts are estimates from photographs.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, sin, cos, hypot, abs, min, max, round, mix, TEX, tint } from './model-kit.mjs';

const pair=[-1,1],white=0xffffff,ivory=0xf2ebdb,cream=0xe1d9c6,pearl=0xd7dfe1;
const grey=0x888f93,iron=0x42525e,ink=0x253846,steel=0x6f858d,bronze=0x916448;
const stone=0xc3bcb1,granite=0xb9b2a5,ash=0x887f72,sand=0xc8b99a;
const pine=0x396041,leaf=0x538249,lawn=0x8aab66;
const gold=0xeab24c,red=0xc6443f,rose=0xd25883;
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const row=(w,n)=>each(n,i=>w*((i+.5)/n-.5));
const atlas=TEX.clock;
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const tile=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const mountain=tile(2.712,3.072,94.83,148.25),diaper=tile(101.28,2.733,85.74,48.116);
const bloom=tile(191.79,2.515,59.993,48.813),title=tile(100.763,54.341,152.293,26.192);
const leaves=tile(102.274,82.628,150.417,34.812),ashlar=tile(101.387,120.966,151.873,33.622);
const glass=each(5,i=>tile(i*51.2+2.823,158.721,45.262,46.193));
const sign=each(6,i=>tile(i*256/6+2.626,211.044,37.147,41.948));
const softGlow=tile(56.815,177.624,10.372,18.58);

function panel(m,x,z,w,y,h,c,uvs){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,uvs?atlas:0,uvs);
}
function span(m,[x,z],[u,v],fn){
  m.frame((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z)));
}
function edges(points,fn){
  for(let i=0;i<points.length;i++)fn(points[i],points[(i+1)%points.length],i);
}
function top(m,poly,y,c){
  const at=i=>[poly[i][0],y,poly[i][1]];
  const ring=poly.map(([x,z])=>new Vector2(x,z));
  for(const [a,b,d] of ShapeUtils.triangulateShape(ring,[]))m.tri(at(a),at(b),at(d),c);
}
function base(m,poly,b,h,c,roof=c,solid=false){
  edges(poly,([x,z],[u,v])=>m.face([x,b,z],[u,b,v],[u,h,v],[x,h,z],c));
  if(roof!==null)top(m,poly,h,roof);
  if(b>.084)top(m,poly,b,tint(c,.776));
  if(solid)m.block(poly,h,b>1?b:undefined);
}
function block(m,x,z,w,d,y,h,c,cap=c){
  m.box(x,z,w,d,y,h,c,0,1,1,cap);
  m.rect(x,z,w,d,h,y>1?y:undefined);
}
function post(m,x,z,r,y,h,c,solid=false,n=10){
  if(m.near)m.disc(x,z,r,y,h,c,n);
  else m.box(x,z,r*1.731,r*1.731,y,h,c);
  if(solid)m.rect(x,z,r*1.946,r*1.946,h,y>1?y:undefined);
}
function pad(m,x,z,w,d,h,c=stone,y=-.721){
  m.box(x,z,w,d,y,h,c);m.tread(x,z,w,d,h);
}
function paving(m,x,z,w,d,h,c=stone,size=1.473){
  if(!m.near){
    m.face([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],[x+w/2,h,z-d/2],[x-w/2,h,z-d/2],tint(c,.941));
    return;
  }
  m.wall([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],[x-w/2,h,z-d/2],[x+w/2,h,z-d/2],c,TEX.paving,w/size,d/(size*.711));
}
function stairs(m,x,z,w,d,h,y,count,c=granite){
  if(!m.near){
    m.face([x-w/2,h,z],[x+w/2,h,z],[x+w/2,y,z+d],[x-w/2,y,z+d],c);
    for(const s of pair)m.tri([x+s*w*.5,y,z],[x+s*w*.5,h,z],[x+s*w*.5,y,z+d],stone);
    return;
  }
  for(let i=0;i<count;i++){
    const k=h+(y-h)*i/count,v=z+d*(i+.5)/count;
    pad(m,x,v,w,d/count,k,c,y-.421);
    panel(m,x,v+d/(2*count)+.021,w-.016,k-.058,.041,tint(c,1.134));
    for(const u of row(w,max(1,round(w/1.825))))panel(m,x+u,v+d/(2*count)+.022,.032,k-.126,.116,ash);
  }
}
function windows(m,w,y,h,n,colour=white,seed=0){
  const a=w/n;
  panel(m,0,.038,w,y,h,iron);
  for(const [i,u] of row(w,n).entries()){
    if(m.near)panel(m,u,.083,a-.112,y+.084,h-.176,colour,glass[(i*7+seed)%5]);
    if(!m.near||a<1.076)continue;
    panel(m,u-a*.5,.107,.085,y+.036,h-.097,pearl);
    panel(m,u,.106,a-.054,y+h*.771,.071,cream);
  }
  if(m.near)m.box(0,.122,w+.136,.37,y-.086,y+.097,stone);
}
function doors(m,x,z,w,y,h,n){
  m.rect(x,z+.092,w+.156,.203,y+h+.123);
  m.frame(x,z,0,()=>{
    windows(m,w,y,h,n,white,3);
    if(!m.near)return;
    for(const u of row(w,n)){
      m.box(u,.136,w/n-.031,.111,y+.095,y+.228,steel);
      m.box(u+(u<0?1:-1)*w/n*.331,.154,.063,.16,y+.923,y+1.534,gold);
    }
    m.box(0,.146,w+.386,.469,y+h-.034,y+h+.127,pearl);
  });
}
function bush(m,x,z,y,r,h,c=leaf){
  const n=m.near?9:6;
  m.ring(x,z,r*.611,r*.611,y-.09,r,r,y+.396*h,tint(c,.812),n,null,x);
  m.ring(x,z,r,r,y+.396*h,r*.57,r*.57,y+h,c,n,tint(c,1.09),x);
}
function tree(m,x,z,y,h,r,conifer=false){
  const bark=0x715242;
  post(m,x,z,.026*h,y-.775,y+h*.611,bark,true,6);
  if(conifer){
    const n=m.near?4:1;
    for(let i=0;i<n;i++){
      const d=r*(1-.562*i/n),b=y+h*(.208+.621*i/n);
      m.ring(x,z,d,d,b,.062,.065,b+h*(n===1?.78:.349),i%2?0x3d664b:pine,8,null,.722*i);
    }
  }else if(m.near){
    for(let i=0;i<4;i++){
      const a=x+i*2.391,u=x+r*.449*cos(a),v=z+r*.417*sin(a),b=y+h*(.334+.084*i);
      m.beam([x,y+.226*h,z],[u,b+.211*h,v],h*.029,bark,5);
      bush(m,u,v,b,.724*r,h*.391,i%2?leaf:pine);
    }
  }else bush(m,x,z,y+.365*h,r,.623*h,leaf);
}
function streetLamp(m,x,z,y,h=4.141){
  post(m,x,z,.123,y-.612,y+h,iron,true,6);
  m.box(x,z,.416,.436,y+h-.152,y+h+.354,stone);
  m.ring(x,z,.456,.457,y+h+.328,.123,.126,y+h+.621,steel,7);
  if(m.near)for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>panel(m,0,.238,.324,y+h-.082,.332,white,softGlow));
}

const limestone=0xcdc7b9,marble=0xdedacb,lead=0x74877f,verdigris=0x48847c;
const glaze=0x537c77;
const oak=0x80482e,mahogany=0x57342a,cast=0x57483b,walnut=0x51332a;
function trimmed(m,x,z,w,y,h,c,edge,patch){
  m.frame(x,z,0,()=>{
    panel(m,0,.059,w,y,h,c,patch);
    if(!m.near)return;
    for(const s of pair){
      m.box(s*(w*.5+.034),.051,.088,.149,y-.095,y+h+.095,edge);
      m.box(0,.051,w+.091,.154,s<0?y-.097:y+h,s<0?y:y+h+.096,edge);
    }
  });
}
function gates(m,x,z,w,y,h,n,c=oak){
  m.box(x,z,w+.262,.334,y,y+h+.143,mahogany);
  m.rect(x,z,w+.38,.531,y+h+.435);
  for(const offset of row(w,n)){
    const u=x+offset;
    panel(m,u,z+.192,w/n-.053,y+.084,h-.124,c);
    if(!m.near)continue;
    for(const s of pair){
      const p=u+s*(w/(2*n)-.083);
      m.box(p,z+.203,.067,.07,y+.045,y+h+.066,tint(c,1.192));
      panel(m,u,z+.22,w/n-.339,y+(s>0?.454:.082)*h,h*(s>0?.463:.269),tint(c,.882));
      panel(m,u,z+.25,w/n-.412,y+(s>0?.473:.1)*h,h*(s>0?.422:.236),tint(c,1.072));
    }
    const knob=u+(offset<0?1:-1)*(w/(2*n)-.224);
    m.box(knob,z+.267,.076,.14,y+1.019,y+1.413,gold);
  }
  m.box(x,z+.086,w+.616,.529,y+h+.091,y+h+.243,cream);
  m.box(x,z+.147,w+.873,.671,y+h+.20,y+h+.354,stone);
  if(m.near)for(const u of row(w+.473,max(3,round(w/.185))))m.box(x+u,z+.388,.116,.121,y+h+.076,y+h+.164,ivory);
}
function archWindow(m,x,z,r,y,h,c,inset=true){
  m.frame(x,z,0,()=>{
    const n=m.near?16:8;
    const p=(i,r,v)=>[r*cos(PI*i/n),y+h+r*sin(PI*i/n),v];
    panel(m,0,.042,2*r,y,h,c);
    for(let i=0;i<n;i++){
      m.tri([0,y+h,.042],p(i,r,.042),p(i+1,r,.042),c);
      m.face(p(i,r,.11),p(i,r+.167,.11),p(i+1,r+.167,.11),p(i+1,r,.11),i%2?marble:limestone);
      if(m.near)m.face(p(i,r,.11),p(i+1,r,.11),p(i+1,r,0),p(i,r,0),ash);
    }
    for(const s of pair)m.box(s*(r+.076),.094,.171,.148,y,y+h+.022,marble);
    m.box(0,.137,2*r+.516,.333,y-.172,y+.081,cream);
    if(!m.near || !inset)return;
    panel(m,0,.087,2*r-.186,y+.089,h-.13,white,glass[0]);
    panel(m,0,.111,2*r-.041,y+h-.108,.143,bronze);
    for(let i=1;i<=3;i++)m.beam([0,y+h,.105],p(i*n/4,r,.105),.048,iron);
  });
}
function fieldStone(m,w,y,h,cols=5,rows=2){
  const a=w/cols,b=h/rows;
  for(const u of row(w,cols))for(const v of row(h,rows)){
    panel(m,u,.043,a+.008,y+h*.5+v-b*.5,b+.009,white,ashlar);
  }
}
// A static, dark bronze group above the central bay, with a simplified
// drape and joined hands. The figures have no portraits or moving parts.
function cinemaGroup(m){
  m.box(0,34.076,4.677,2.583,12.497,13.364,stone);
  m.box(0,34.076,4.814,2.661,13.271,13.499,cream);
  m.box(0,34.076,4.481,2.465,13.471,13.585,cast);
  for(const [x,z,s] of [[-1.069,34.266,.937],[0,34.282,1.101],[1.07,34.206,.913]]){
    m.frame(x,z,-x*.214,()=>{
      const y=13.569,h=k=>y+s*k;
      for(const v of pair){
        m.box(v*.287,.079,.275,.612,y,h(.147),cast);
        m.beam([v*.286,h(.064),0],[v*.188,h(1.461),.069],.327,cast,6);
      }
      m.ring(0,0,.479,.319,h(1.258),.519,.351,h(1.989),cast,8);
      m.ring(0,0,.512,.348,h(1.954),.356,.284,h(2.346),tint(cast,1.098),8);
      m.ring(0,0,.214,.206,h(2.272),.281,.238,h(2.612),cast,8);
      m.ring(0,0,.279,.235,h(2.592),.122,.151,h(2.868),tint(cast,.821),8);
      if(!m.near)return;
      for(const d of pair){
        const raised=x===0?d>0:d===-Math.sign(x);
        const elbow=[.641*d,h(raised?1.978:1.622),.228];
        m.beam([.295*d,h(2.145),0],elbow,.261,cast,6);
        m.beam(elbow,[.513*d,h(raised?2.327:1.061),.332],.204,cast,6);
      }
      m.beam([-.418,h(1.378),.228],[.317,h(2.168),.273],.076,tint(cast,1.382));
    });
  }
}
function theatreColumn(m,x,z,pier=false){
  m.frame(x,z,0,()=>{
    const a=pier?2.791:1.666,d=pier?2.616:1.666;
    m.box(0,0,a,d,.946,1.309,limestone);
    if(pier){
      m.box(0,0,a-.391,d-.367,1.249,9.503,limestone);
      if(m.near){
        for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
          const u=i%2?(a-.391)/2:(d-.367)/2;
          trimmed(m,0,u,1.447,1.793,6.212,0xbab3a6,marble);
          panel(m,0,u+.122,1.337,1.877,6.065,limestone);
          panel(m,0,u+.151,1.851,8.886,.528,white,leaves);
        });
      }
    }else{
      m.ring(0,0,.729,.729,1.267,.653,.653,8.506,marble,8,marble,PI/8);
      m.ring(0,0,.691,.691,8.421,.913,.913,8.835,limestone,8,cream,PI/8);
      if(m.near){
        for(const [r,y,h] of [[.839,1.283,.136],[.779,1.425,.115],[.697,8.241,.119],[.749,8.393,.121],[.949,8.804,.116]]){
          m.ring(0,0,r,r,y,r,r,y+h,cream,8,marble,PI/8);
        }
        for(let i=0;i<8;i++)m.frame(0,0,PI*i/4,()=>{
          panel(m,0,.888,.663,8.517,.314,white,bloom);
        });
      }
    }
    m.box(0,0,a+.145,d+.179,8.897,9.394,marble);
    m.box(0,0,a+.292,d+.327,9.277,9.559,limestone);
    m.rect(0,0,a,d,9.812);
  });
}
// The upper temple-like cornice dips gently at the middle of each slope
// and rises again at the verge. The ridge, fascia and tile rolls follow
// the same profile on both sides of the gable.
function highGable(m){
  const n=m.near?29:8;
  const p=(u,y,z)=>{
    const f=abs(u);
    return [u*13.416,19.701-5.58*f+1.732*f*f+.69*f**12+y,z];
  };
  const end=31.931;
  for(const s of pair){
    for(let i=0;i<n;i++){
      const u=i*s/n,v=(i+1)*s/n;
      m.face(p(u,0,8.281),p(v,0,8.281),p(v,0,end),p(u,0,end),lead);
      m.face(p(u,-.62,end),p(v,-.62,end),p(v,0,end),p(u,0,end),glaze);
      m.face(p(u,-.62,end),p(v,-.62,end),p(v,-.62,end-1.888),p(u,-.62,end-1.888),ash);
      const a=p(u,-.57,30.33),b=p(v,-.57,30.33);
      m.face([a[0],12.377,a[2]],[b[0],12.377,b[2]],b,a,limestone);
      const c=p(u,-.57,8.373),d=p(v,-.57,8.373);
      m.face([c[0],12.397,c[2]],[d[0],12.397,d[2]],d,c,limestone);
      if(!m.near)continue;
      m.beam(p(u,-.421,end+.073),p(v,-.421,end+.073),.107,cream);
      m.beam(p(u,-.029,end+.061),p(v,-.029,end+.061),.164,verdigris);
      m.beam(p(u,-.838,30.439),p(v,-.838,30.439),.183,cream);
      for(let j=0;j<2;j++){
        if(i===0 && j===0 && s===-1)continue;
        const f=(i+j*.5)*s/n;
        m.beam(p(f,.061,8.223),p(f,.061,end+.133),.131,tint(verdigris,j?1.113:.965),5);
      }
      if(i || s===1)m.beam(p(u,-.68,end-.078),p(u,-.68,end-1.611),.108,sand);
    }
    const a=p(s,-.62,end),b=p(s,-.62,8.281);
    m.face(a,b,p(s,0,8.281),p(s,0,end),verdigris);
    m.box(12.89*s,19.409,.754,21.82,12.119,a[1]+.096,limestone);
    m.box(12.947*s,19.401,1.257,22.071,14.91,15.424,cream);
  }
  m.box(0,19.137,25.663,22.192,12.097,14.892,limestone);
  m.beam([0,19.776,8.183],[0,19.776,32.119],.346,lead,7);
  for(const u of [-12.536,0,12.536]){
    const h=p(u/13.416,.083,31.986)[1];
    const y=u===0?20.74:h+.822;
    m.ring(u,31.574,.534,.316,h-.181,.291,.231,y-.131,lead,8,null);
    m.ring(u,31.574,.292,.229,y-.147,.065,.063,y,steel,8);
  }
  if(!m.near)return;
  for(let i=0;i<23;i++){
    const a=.121+(PI-.242)*i/23,b=.121+(PI-.242)*(i+1)/23;
    const p=(u,r,v)=>[cos(u)*r,11.158+sin(u)*r,30.333+v];
    for(const r of [5.169,5.429,6.373,6.571])m.beam(p(a,r,.184),p(b,r,.184),.088,ash);
    m.face(p(a,5.513,.129),p(b,5.513,.129),p(b,6.311,.129),p(a,6.311,.129),white,atlas,bloom);
  }
}

function cinemaEntablature(m){
  const n=m.near?56:16;
  m.box(0,34.384,36.877,10.986,9.445,10.707,limestone);
  m.box(0,34.432,37.222,11.279,10.647,10.892,cream);
  m.box(0,34.442,37.49,11.596,10.844,11.064,stone);
  m.rect(0,34.571,37.431,11.774,11.197,9.436);
  for(const s of pair){
    for(const v of [36.334,29.432,20.127,11.734]){
      m.box(s*17.182,v,2.896,6.395,9.267,10.851,limestone);
      if(m.near)m.frame(s*18.678,v,-s*PI/2,()=>panel(m,0,0,4.86,9.585,.976,white,leaves));
    }
    m.box(s*17.338,19.225,2.972,21.178,9.761,11.704,marble);
    m.box(s*17.338,38.276,3.148,3.324,10.331,11.378,limestone);
    m.box(s*17.338,38.276,3.324,3.467,11.311,11.563,pearl);
    m.box(s*16.921,37.717,2.794,2.901,12.134,13.144,limestone);
    m.box(s*16.921,37.717,2.158,2.149,13.078,13.419,cream);
    m.frame(s*16.921,37.717,0,()=>{
      m.box(0,0,1.031,.718,13.392,14.416,stone);
      if(m.near){
        panel(m,0,.402,.978,13.417,.853,white,bloom);
        for(const d of pair){
          for(let i=0;i<4;i++)m.beam([d*(.152+.101*i),13.414,.018],[d*(.784+.132*i),14.955-.211*i,.102],.17,ash,5);
        }
      }
    });
  }
  const q=(t,d,z)=>[t*19.301,11.676+.47*t**12+d,z];
  for(let i=0;i<n;i++){
    const u=i*2/n-1,v=(i+1)*2/n-1;
    m.face(q(u,0,41.065),q(v,0,41.065),q(v,.764,34.462),q(u,.764,34.462),verdigris);
    m.face(q(u,-.36,41.063),q(v,-.36,41.063),q(v,0,41.063),q(u,0,41.063),steel);
    m.face(q(u,-.36,41.064),q(v,-.36,41.064),q(v,-.36,39.226),q(u,-.36,39.226),ash);
    if(!m.near)continue;
    m.beam(q(u,.032,41.112),q(v,.032,41.112),.145,glaze);
    m.beam(q(u,-.246,41.114),q(v,-.246,41.114),.102,cream);
    for(let j=0;j<3;j++){
      const t=u+j*(v-u)/3;
      m.beam(q(t,.106,41.227),q(t,.77,34.279),.132,lead,5);
    }
    m.beam(q(u,-.474,40.922),q(u,-.474,39.403),.158,ivory);
  }
  m.box(0,21.449,37.799,26.514,11.568,12.479,stone);
  m.box(0,33.759,33.138,2.267,12.219,12.558,limestone);
  if(m.near){
    for(const u of row(30.437,7)){
      if(abs(u)<.2)continue;
      trimmed(m,u,39.894,3.044,9.649,.879,white,cream,leaves);
    }
    for(const u of row(29.72,6))panel(m,u,39.968,1.162,9.642,.878,white,bloom);
    for(const u of row(32.947,54))m.box(u,34.812,.137,.198,12.367,12.959,cream);
    m.box(0,34.838,33.126,.381,12.821,13.046,stone);
  }
  m.box(0,40.103,4.717,.271,9.283,10.52,bronze);
  panel(m,0,40.271,4.472,9.417,.971,white,title);
  m.box(0,24.151,28.417,22.35,11.725,12.612,limestone);
  m.frame(0,3.791,0,()=>highGable(m));
  m.box(0,39.036,4.754,2.714,11.778,12.514,stone);
  m.frame(0,4.974,0,()=>cinemaGroup(m));
}
function cinemaPorch(m){
  const h=1.025;
  pad(m,0,34.601,37.034,7.708,h,limestone);
  paving(m,0,34.614,36.99,7.645,h+.024,stone,1.364);
  stairs(m,0,38.455,21.183,2.644,h,.041,6,limestone);
  for(const s of pair){
    m.box(s*14.556,38.475,7.624,2.596,-.692,h,stone);
    m.rect(s*14.556,38.475,7.624,2.596,h);
    m.box(s*14.543,38.522,7.892,2.682,h-.208,h+.056,cream);
    m.frame(18.517*s,34.239,-s*PI/2,()=>stairs(m,0,0,3.691,2.556,h,.054,6,limestone));
    theatreColumn(m,16.848*s,37.893,true);
    theatreColumn(m,16.914*s,31.046,true);
    if(m.near){
      for(const [x,z] of [[10.619*s,40.219],[17.271*s,39.963]]){
        m.box(x,z,.49,.227,-.181,1.029,stone);
        m.rect(x,z,.49,.227,1.029);
      }
    }
  }
  for(const u of row(28.249,6))theatreColumn(m,u,37.359);
  for(const u of row(23.409,5)){
    archWindow(m,u,31.139,1.033,6.386,1.531,abs(u)>8.1?0xbeb6a7:ink,abs(u)<8.1);
    trimmed(m,u,31.151,2.191,4.944,.885,white,cream,leaves);
    if(abs(u)>8.1)trimmed(m,u,31.154,2.328,1.497,2.739,limestone,cream);
    else gates(m,u,31.153,2.243,h+.016,3.119,2,mahogany);
  }
  m.box(0,31.339,2.316,.214,4.812,5.923,bronze);
  for(const s of pair)panel(m,s*.541,31.486,.984,4.919,.817,red);
  if(m.near){
    for(let i=0;i<6;i++){
      const u=-13.93+i*5.563;
      m.box(u,31.223,.33,.247,h,9.711,stone);
      m.box(u,31.466,.289,.268,3.964,4.984,bronze);
      panel(m,u,31.618,.172,4.062,.833,white,softGlow);
    }
    for(const u of row(26.77,8))m.box(u,34.6,.829,7.718,9.119,9.469,limestone);
    for(const v of [33.914,36.043])m.box(0,v,31.018,.317,9.256,9.511,cream);
  }
}
function cinemaBack(m){
  m.box(0,20.541,34.621,21.141,-.892,12.112,limestone);
  m.rect(0,20.541,34.621,21.141,18.463);
  m.box(0,-12.829,43.925,45.477,-.987,13.159,limestone);
  m.rect(0,-12.829,43.925,45.477,15.147);
  m.box(0,-36.963,34.621,4.719,-.916,10.419,stone);
  m.rect(0,-36.963,34.621,4.719,10.419);
  m.box(0,-12.818,44.617,45.899,12.617,13.377,cream);
  m.box(0,-12.818,44.961,46.207,13.307,13.622,steel);
  m.box(0,-12.834,26.274,46.211,13.581,15.072,verdigris);
  for(const s of pair){
    m.face([22.481*s,13.58,-35.923],[13.063*s,15.071,-35.923],[13.063*s,15.071,10.286],[22.481*s,13.58,10.286],lead);
    for(const z of [-34.952,8.937]){
      const x=s<0&&z>0?-20.55:21.021*s;
      m.box(x,z,4.18,4.417,-.694,13.496,stone);
      m.rect(x,z,4.18,4.417,13.496);
      m.box(x,z,4.367,4.612,12.891,13.722,cream);
    }
    for(const [x,z,w,n] of [[21.966,-12.826,38.937,8],[17.329,20.44,17.335,4]]){
      m.frame(x*s,z,-s*PI/2,()=>{
        m.box(0,.046,w,.167,.079,.893,stone);
        m.box(0,.119,w,.284,4.264,4.61,marble);
        for(const [j,u] of row(w,n).entries()){
          if(j===2 && n===4)gates(m,u,0,1.734,.102,2.782,2);
          else trimmed(m,u,0,w/n*.523,1.717,1.774,white,cream,glass[(j+2)%5]);
          if(m.near){
            archWindow(m,u,.045,.957,6.116,1.862,stone,x<19);
            m.box(u-w/(2*n),.086,.449,.243,.694,10.968,marble);
            panel(m,u,.159,2.71,10.516,.88,white,leaves);
          }
        }
      });
    }
  }
  m.frame(0,-39.335,PI,()=>{
    for(const [i,u] of row(31.64,8).entries()){
      if(i===2||i===5)gates(m,u,0,2.14,.139,2.799,2);
      else trimmed(m,u,0,1.828,1.369,1.793,white,marble,glass[i%5]);
      if(m.near)trimmed(m,u,0,1.766,6.491,2.619,white,marble,glass[(i+1)%5]);
    }
  });
}
export function taedongCinema(m){
  m.frame(-2.016,0,0,()=>{
    cinemaBack(m);
    cinemaPorch(m);
    cinemaEntablature(m);
    paving(m,0,47.807,48.712,16.782,.092,stone,1.864);
    tree(m,25.931,53.854,-.091,7.946,2.597);
  });
}

// The relief at the railway museum is modelled on the two granite panels
// at opposite ends of the building. Raise the shoulders of the pine boughs
// and the mountain ridge above the incised pattern in the stone.
function mountainRelief(m){
  trimmed(m,0,.24,9.22,3.916,14.8,white,limestone,mountain);
  if(!m.near)return;
  const v=(x,y,z)=>[(x-50)*.09723,18.716-(y-3.072)*.09983,z];
  for(const [x,y,w,h,n,a] of [
    [84.137,50.212,11.501,33.74,4,.34],[70.441,65.479,11.924,25.845,4,.36],
    [24.281,52.869,19.435,68.514,8,.391],[36.169,77.311,31.764,66.243,7,.436],
    [15.137,100.819,10.601,42.58,5,.476]
  ]){
    for(let j=0;j<n;j++){
      const b=y+j*.914*h/n,d=(.231+.745*j/n)*w;
      for(const s of pair){
        const p=v(x,b+.531,.302),q=v(x+s*d*.481,b+7.457,a),r=v(x+s*d,b+7.105,.311);
        const t=v(x+s*d*.739,b+11.238,.317),u=v(x,b+11.662,.305);
        m.tri(p,q,u,0xc9bcaa);m.tri(q,t,u,0xb0a38e);m.tri(q,r,t,0xd6c8b2);
        m.beam(p,q,.036,cream);m.beam(q,r,.038,marble);
      }
    }
  }
  const ridge=[[6,42],[13,39],[17,40],[26,36],[31,38],[38,33],[48,35],[54,31],[59,29],[74,34],[79,37],[84,36],[94,39]];
  for(let i=1;i<ridge.length;i++)m.beam(v(...ridge[i-1],.376),v(...ridge[i],.376),.11,cream);
}
function railWing(m){
  if(m.near)fieldStone(m,21.413,.62,19.51,3,8);
  for(const x of [-7.713,7.713]){
    for(const [y,h] of [[2.077,3.491],[8.143,11.065]]){
      const n=m.near?round(h/2.826):1;
      for(let i=0;i<n;i++)panel(m,x,.165,4.474,y+h*i/n,h/n,white,m.near?diaper:undefined);
    }
    m.box(x,.124,4.597,.487,5.502,5.967,cream);
    m.box(x,.135,4.554,.425,7.717,8.182,cream);
    if(m.near)trimmed(m,x,.09,4.518,6.36,.986,white,limestone,leaves);
    for(const s of pair)m.box(x+s*2.562,.223,.676,.746,1.834,19.875,marble);
  }
  m.box(0,.01,10.396,.402,2.043,19.83,limestone);
  mountainRelief(m);
  if(m.near){
    for(const x of row(20.48,5)){
      panel(m,x,.148,3.026,.217,.794,iron);
      panel(m,x,.183,2.762,.353,.546,pearl,glass[0]);
    }
    for(const x of row(19.1,3)){
      m.box(x,.415,.402,.513,1.758,2.384,cream);
      m.box(x,.674,.136,.068,1.928,2.411,ivory);
    }
  }
  m.box(0,.248,21.114,.914,1.093,2.003,marble);
}
function railBay(m,i,w){
  const sliver=0x898677;
  // The upper gallery is set back several metres. The exposed sides of
  // the piers remain visible from the side road near the entrance.
  m.box(-w/2,20.158,.874,4.397,7.222,20.557,marble);
  panel(m,0,18.81,w-.806,7.764,11.87,sliver);
  m.box(0,18.952,2.344,.287,7.919,19.174,limestone);
  for(const y of [8.469,14.247])m.frame(0,19.092,0,()=>windows(m,1.886,y,3.737,2,cream,i));
  trimmed(m,0,19.192,1.95,12.565,1.307,white,marble,bloom);
  if(m.near){
    m.box(0,18.956,2.036,.387,14.007,14.23,stone);
    for(const s of pair){
      m.box(s*1.061,19.128,.141,.324,8.125,19.02,cream);
      m.box(s*(w*.5-.598),20.017,.149,3.493,7.802,19.38,limestone);
      m.box(-w*.5+s*.168,22.39,.096,.084,7.913,19.106,ivory);
    }
    for(let j=0;j<4;j++)m.box((j-1.5)*1.25,21.745,.193,1.037,18.58,19.225,stone);
    for(const s of pair)panel(m,s*w*.248,21.387,w*.497,1.021,5.486,white,ashlar);
  }
  m.box(0,21.478,3.697,.289,.023,5.964,limestone);
  if(i===3||i===5)doors(m,0,21.612,3.492,.117,4.3,4);
  else{
    m.frame(0,21.617,0,()=>windows(m,2.386,1.521,3.351,3,white,i));
    if(m.near){
      m.box(0,21.74,2.577,.39,4.794,4.999,stone);
      for(const x of row(2.508,3))m.box(x,21.797,.081,.135,1.531,4.801,cream);
    }
  }
  m.box(-w/2,21.56,.892,.848,-1.147,6.158,marble);
  m.box(-w/2,21.647,1.14,1.086,5.326,6.057,cream);
  if(m.near){
    trimmed(m,-w/2,22.23,.694,5.381,.572,white,stone,bloom);
    m.box(-w/2,21.684,1.107,.868,.016,.348,stone);
  }
}
function railCanopy(m){
  const x=-1.571;
  pad(m,x,25.35,26.289,8.257,.117,granite,-1.693);
  paving(m,x,25.35,26.17,8.242,.143,pearl);
  stairs(m,-2.571,29.478,17.414,5.736,.117,-.779,6,stone);
  block(m,x,24.612,26.49,5.816,6.312,7.425,marble,stone);
  m.box(x,24.882,25.894,5.157,5.735,6.393,limestone);
  m.box(x,24.781,25.245,4.799,5.603,5.886,granite);
  for(const s of pair){
    const u=x+11.413*s;
    block(m,u,27.169,1.712,.519,.081,5.983,iron);
    m.box(u,27.137,1.968,.688,5.359,6.063,limestone);
    for(const v of [-.712,0,.712]){
      m.box(u+v,27.194,.297,.631,.109,5.625,steel);
      m.box(u+v,27.216,.395,.692,5.153,5.86,pearl);
      if(m.near){
        panel(m,u+v,27.562,.126,.514,4.209,ink);
        panel(m,u+v,27.592,.166,5.207,.543,ivory);
      }
    }
    if(m.near){
      const a=u+s*.959;
      m.box(a,27.45,.15,.253,2.153,3.204,cream);
      panel(m,a,27.613,.123,2.21,.887,white,softGlow);
    }
  }
  if(!m.near)return;
  for(const u of row(23.843,8)){
    m.box(x+u,24.821,.206,4.846,5.516,5.746,stone);
    m.box(x+u+1.414,24.708,.714,.777,5.501,5.691,cream);
    const a=x+u+1.414;
    m.face([a-.269,5.479,24.448],[a+.269,5.479,24.448],[a+.269,5.479,24.96],[a-.269,5.479,24.96],white,atlas,softGlow);
  }
}
function clippedPine(m,x,z,b){
  const p=[x,b+.381,z],q=[x+.182,b+1.919,z-.164];
  m.beam(p,q,.239,walnut,6);
  for(let i=0;i<6;i++){
    const a=i*2.399,z1=z+sin(a)*.632,x1=x+cos(a)*(i===0||i===3?1.335:.88),h=b+1.643+.192*i;
    m.beam([x,b+.991,z],[x1,h+.117,z1],.154,walnut,5);
    bush(m,x1,z1,h,.91,.792,i%2?pine:0x467346);
  }
  bush(m,q[0],q[2],b+2.511,1.119,.925,pine);
}
function railPlanting(m){
  for(const s of pair){
    const x=-2.571+s*11.013;
    block(m,x,31.768,4.396,4.594,-1.147,.047,limestone,lawn);
    m.box(x,31.768,4.461,4.612,-.054,.146,cream,0,1,1,lawn);
    if(m.near){
      clippedPine(m,x,31.699,.148);
      for(const u of row(4.211,5))for(const v of row(1.286,2)){
        bush(m,x+u,33.124+v,.129,.474,.438,leaf);
        bush(m,x+u,33.102+v,.372,.341,.271,v>0?red:rose);
      }
      for(let i=0;i<6;i++)panel(m,x-1.601+.637*i,34.102,.026,-.754,.737,ash);
    }else bush(m,x,31.774,0,1.662,3.336,pine);
    const u=-2.571+s*17.777;
    block(m,u,34.057,8.882,3.196,-1.224,-.46,stone,lawn);
    if(m.near){
      for(const a of row(8.147,7))bush(m,u+a,34.069,-.497,1.435,1.55,pine);
      streetLamp(m,u+s*4.254,34.624,-.419);
    }else m.box(u,34.057,8.669,2.984,-.516,.795,pine);
    for(const z of [48.483,65.914]){
      const b=s*32.847;
      block(m,b,z,6.866,4.418,-1.368,-.635,stone,lawn);
      tree(m,b+s*1.584,z,-.621,3.471,1.496,true);
      if(m.near)for(const v of row(3.541,4))bush(m,b+v-s*1.309,z,-.652,.995,.879);
    }
  }
}
export function railMuseum(m){
  const rear=[[49.091,-22.522],[25.144,-22.272],[25.098,-18.038],[12.314,-17.9],[12.367,-24.141],[-11.366,-23.903],[-11.414,-17.783],[-24.063,-17.658],[-24.037,-21.752],[-49.082,-21.508]];
  const body=[[-49.364,22.454],[-27.44,21.513],[-27.44,18.729],[27.44,18.729],[27.44,21.415],[49.091,21.497],...rear];
  base(m,body,-1.371,21.637,limestone,grey,true);
  block(m,0,19.977,54.946,2.717,-1.308,7.857,stone);
  m.box(0,20.287,55.715,4.248,5.86,7.612,marble);
  m.box(0,20.154,55.187,4.55,7.402,7.869,cream);
  m.box(0,20.171,55.124,4.299,19.018,21.718,marble);
  for(const [i,x] of row(54.52,9).entries())m.frame(x,0,0,()=>railBay(m,i,54.52/9));
  m.box(27.26,20.158,.874,4.397,7.222,20.557,marble);
  for(const [a,b] of [[body[0],body[1]],[body[4],body[5]]])span(m,a,b,()=>railWing(m));
  for(let i=5;i<body.length;i++){
    const a=body[i],b=body[(i+1)%body.length];
    span(m,a,b,w=>{
      m.box(0,.031,w,.381,.003,.872,ash);
      m.box(0,.065,w,.428,6.443,6.814,marble);
      m.box(0,.075,w,.447,20.713,21.737,cream);
      if(w<7.55)return;
      const n=round(w/5.419);
      for(const [j,x] of row(w-.96,n).entries()){
        if(m.near)m.box(x,.025,2.784,.189,1.324,18.296,stone);
        for(const y of [1.583,8.738,14.109]){
          if(m.near)m.frame(x,.119,0,()=>windows(m,2.275,y,3.567,2,pearl,i+j));
          else panel(m,x,.083,2.395,y,3.567,iron);
        }
        if(m.near)panel(m,x,.147,2.385,12.789,1.018,white,leaves);
      }
    });
  }
  // Continuous overhanging cornice and its double stone brackets.
  m.box(-.124,21.598,99.126,3.017,20.934,22.34,marble,0,1,1,stone);
  m.box(-.124,21.709,98.361,2.214,19.097,20.098,cream);
  if(m.near){
    m.box(-.124,21.668,98.556,2.029,20.033,20.993,iron);
    for(const x of row(97.171,194))m.box(x,22.736,.224,.312,20.179,20.959,stone);
    for(const x of row(96.864,17))for(const s of pair){
      m.box(x+s*.187,22.407,.255,1.477,18.916,20.444,marble);
    }
    for(const s of pair)m.box(s*48.879,-.183,.521,43.914,21.587,21.948,cream);
    for(const x of [-29.489,29.52])m.box(x,-9.382,6.613,4.832,21.589,22.235,stone,0,1,1,marble);
  }
  railCanopy(m);railPlanting(m);
}

// Front-facing moulded disc with a contrasting rim and edge visible at
// oblique angles. Used for the emblem and the street's round shop windows.
function roundel(m,x,z,y,rx,ry,rim,c,edge,n=m.near?32:12){
  function at(i,k=0,d=0){return [x+(rx+k)*cos(i*TAU/n),y+(ry+k)*sin(i*TAU/n),z+d];}
  for(let i=0;i<n;i++){
    m.tri([x,y,z],at(i),at(i+1),c);
    m.face(at(i),at(i,rim,.116),at(i+1,rim,.116),at(i+1),edge);
    if(m.near)m.face(at(i,rim,.116),at(i,rim,-.14),at(i+1,rim,-.14),at(i+1,rim,.116),tint(edge,.746));
  }
}
const alabaster=0xe0e0da,silver=0xbfc3c4,fog=0xcfd2d2;
function facing(m,w,y,h,pitch=2.478,blockH=.919){
  if(!m.near)return;
  const nx=round(w/pitch),ny=round(h/blockH);
  for(let j=1;j<ny;j++)panel(m,0,.035,w,y+h*j/ny,.032,silver);
  for(let i=1;i<nx;i++)panel(m,w*(i/nx-.5),.061,.034,y,h,silver);
}
function giftEmblem(m){
  m.frame(1.378,46.627,0,()=>{
    const brass=0x956342,light=0xc89665,dark=0x71452e;
    roundel(m,0,.273,12.239,1.327,1.583,.147,brass,dark);
    if(!m.near)return;
    for(const s of pair){
      for(let j=0;j<11;j++){
        const t=-1.236+j*.24,k=t+.24;
        const p=(a,f,d)=>[s*f*1.18*cos(a),12.239+1.408*f*sin(a),d];
        m.beam(p(t,1,.384),p(k,.702,.473),.092,light,5);
        m.beam(p(t,1,.372),p(k,1.033,.39),.084,light,4);
      }
    }
    for(let i=0;i<10;i++){
      const a=i*PI*.2,b=(i+1)*PI*.2;
      const p=(v,r)=>[r*sin(v),13.116+r*cos(v),.46];
      m.tri([0,13.116,.599],p(a,i%2?.126:.309),p(b,i%2?.309:.126),i%2?light:brass);
    }
    m.tri([-.747,12.154,.365],[-.243,12.757,.464],[.111,12.175,.349],light);
    m.tri([-.085,12.187,.417],[.348,12.628,.405],[.74,12.149,.358],light);
    for(let i=0;i<4;i++)m.box(0,.349,1.62-i*.139,.167,11.558+i*.154,11.623+i*.154,i%2?dark:light);
    m.box(0,.36,1.473,.223,11.191,11.418,brass);
    m.box(0,.149,.639,.321,16.57,16.816,silver);
    panel(m,0,.343,.547,16.591,.19,white,softGlow);
  });
}
function giftRibbon(m,w,front=false,end=false){
  facing(m,w,5,12,front?1.63:2.347,.807);
  for(const y of [6.875,14.866]){
    panel(m,0,.107,w,y,.706,silver);
    if(m.near){
      panel(m,0,.134,w,y+.641,.054,grey);
      panel(m,0,.133,w,y,.038,fog);
    }
  }
  if(end){
    for(let j=0;j<6;j++){
      const y=8.023+j*1.117;
      panel(m,0,.102,4.786,y,.526,grey);
      if(m.near){
        for(const t of row(4.861,4))panel(m,t,.136,.061,y,.52,silver);
        for(const v of [0,.26])m.box(0,.119,4.813,.177,y+v,y+v+.074,steel);
      }
    }
  }
  m.box(0,.002,w+.021,.303,4.905,5.306,fog);
  if(m.near){
    m.box(0,.048,w,.279,5.492,5.662,pearl);
    m.box(0,.049,w,.332,16.671,16.798,silver);
  }
}
function giftMass(m){
  // OSM parts distinguish a recessed first level, curved upper apron,
  // higher main core, two rooftop housings and the deep lintel over the bow.
  const front=[[-33.394,42.358],[-21.448,42.358],[-17.21,43.796],[-12.63,45.051],
    [-8.451,45.696],[-2.237,46.646],[5.029,46.64],[11.18,45.699],[15.328,45.046],
    [19.845,43.788],[24.03,42.352],[35.976,42.352]];
  const curve=[...front,[34.016,-41.647],[22.013,-41.645],[23.669,29.191],[14.676,29.196],
    [14.722,31.302],[-13.187,31.312],[-13.239,29.199],[-22.061,29.196],[-23.717,-41.64],[-35.354,-41.642]];
  base(m,curve,5,17,alabaster,silver,true);
  edges(curve,(a,b,i)=>{
    if(i<13||i>19)span(m,a,b,w=>giftRibbon(m,w,i<=10,i===0||i===10));
  });
  const core=[[-23.983,-52.861],[-22.061,29.196],[-13.239,29.199],[-13.187,31.312],
    [14.722,31.302],[14.676,29.196],[23.669,29.191],[21.751,-52.857]];
  base(m,core,-1.276,21.5,fog,silver,true);
  const cap=[[-15.821,29.197],[-15.718,33.576],[17.56,33.567],[17.463,29.195],
    [14.676,29.196],[14.722,31.302],[-13.187,31.312],[-13.239,29.199]];
  base(m,cap,19,21.5,alabaster,fog,true);
  span(m,cap[1],cap[2],w=>{
    facing(m,w,19,2.5,1.694,.896);
    m.box(0,.086,w+.263,.396,21.226,21.5,silver);
    m.box(0,.048,w+.157,.316,19.017,19.206,pearl);
  });
  for(const [x,z,w,d] of [[-16.958,15.246,8.524,9.882],[18.108,15.254,8.517,9.882],[-.378,-21.163,45.721,9.827]]){
    m.frame(x,z,-.022,()=>{
      m.box(0,0,w,d,21.488,23,alabaster,0,1,1,grey);
      if(m.near)for(const s of pair){
        m.frame(0,d*.5*s,s===1?0:PI,()=>{
          facing(m,w,21.5,1.49,2.232,.745);
          m.box(0,0,w+.062,.392,22.781,23,silver);
          if(w<10.3)for(let i=0;i<3;i++)panel(m,0,.108,w*.731,21.721+i*.273,.176,steel);
        });
      }
    });
  }
  for(const [i,j] of [[0,1],[6,7],[7,0]])span(m,core[i],core[j],w=>{
    facing(m,w,i===7?0:17,i===7?21.5:4.5);
    m.box(0,.037,w,.339,20.861,21.312,silver);
    if(i===7){
      for(const y of [5.033,10.973,16.775])m.box(0,.016,w,.267,y,y+.666,silver);
      if(m.near)for(const x of row(w-6,6)){
        for(let i=0;i<4;i++)panel(m,x,.122,2.911,2.21+i*.41,.194,steel);
      }
    }
  });
  const side=[[-38.683,9.153],[-38.427,22.987],[-31.842,22.987],[-32.186,9.153]];
  base(m,side,-1.21,5,stone,pearl,true);
  for(const [a,b] of [[side[0],side[1]],[side[1],side[2]]])span(m,a,b,w=>{
    facing(m,w,0,4.952);
    for(const x of row(w-1,max(1,round(w/4))))m.frame(x,0,0,()=>windows(m,2.658,1.198,2.835,2,pearl));
  });
  giftEmblem(m);
}
function giftEntrance(m){
  const lower=[[-33.347,-41.64],[-31.449,40.032],[-23.278,40.032],[-23.252,40.853],[-20.845,40.857],
    [-19.648,41.415],[-18.857,41.544],[-18.075,41.41],[-16.922,40.857],[-14.521,40.854],[-14.539,40.025],
    [-10.961,40.036],[-10.934,40.857],[13.451,40.848],[13.439,40.026],[17.011,40.03],[17.037,40.851],
    [19.444,40.854],[20.636,41.406],[21.432,41.541],[22.215,41.407],[23.362,40.848],[25.769,40.852],
    [25.751,40.023],[33.907,40.023],[31.995,-41.648],[22.013,-41.645],[23.669,29.191],
    [17.463,29.195],[17.56,33.567],[-15.718,33.576],[-15.821,29.197],[-22.061,29.196],[-23.717,-41.64]];
  base(m,lower,-1.161,5,silver,null,true);
  for(const i of [0,24])span(m,lower[i],lower[i+1],w=>{
    facing(m,w,0,5);
    for(const [j,x] of row(w-1,13).entries()){
      panel(m,x,.068,3.359,1.312,2.366,iron);
      if(m.near)m.frame(x,.066,0,()=>windows(m,3.295,1.325,2.341,3,fog,j));
    }
    m.box(0,0,w,.294,-.31,.615,grey);
  });
  const x=1.254;
  m.frame(x,40.854,0,()=>{
    facing(m,24.345,.11,4.85);
    for(const s of pair){
      const p=s*11.305;
      m.box(p,.205,1.752,.677,-.813,5,pearl);
      for(let j=0;j<5;j++)panel(m,p,.569,1.044,.88+.787*j,.179,iron);
      for(const u of [4.429,9.672]){
        const a=s*u;
        m.box(a,.197,1.079,.73,.092,4.998,grey);
        for(let j=0;j<6;j++)m.box(a,.213,1.23,.784,.417+j*.754,.941+j*.754,fog);
      }
      m.box(s*9.698,.644,.456,.275,2.214,3.48,steel);
      panel(m,s*9.698,.808,.251,2.375,.919,white,softGlow);
    }
    for(const [u,w,n] of [[-6.994,3.113,2],[0,7.287,6],[6.994,3.113,2]]){
      m.box(u,.149,w+.653,.309,.653,4.65,iron);
      gates(m,u,.264,w,.741,3.236,n,0xad764d);
    }
    for(const u of row(21.277,7)){
      m.box(u,2.085,.703,.695,4.788,5.009,silver);
      if(m.near)m.face([u-.244,4.776,1.835],[u+.244,4.776,1.835],[u+.244,4.776,2.35],[u-.244,4.776,2.35],white,atlas,softGlow);
    }
  });
  for(const s of pair){
    const u=x+s*20.124;
    m.box(u,41.047,1.805,1.011,-.66,5,fog);
    for(const a of [-3.644,3.644]){
      m.box(u+a,40.915,1.716,.271,-.55,5,alabaster);
      for(let i=0;i<5;i++)panel(m,u+a,41.081,1.182,.791+i*.818,.217,iron);
    }
    if(m.near){
      for(let i=0;i<4;i++)m.box(u,41.474,1.428,.464,.75+i*.804,1.353+i*.804,i%2?fog:silver);
    }
    roundel(m,x+s*28.164,40.176,2.183,2.298,1.901,.224,iron,fog);
    if(m.near)for(const v of row(4.034,5)){
      const h=1.835*Math.sqrt(1-v*v/(2.287*2.287));
      m.box(x+s*28.164+v,40.241,.083,.109,2.183-h,2.183+h,steel);
    }
  }
  pad(m,x,42.104,20.818,2.858,.741,fog,-.762);
  paving(m,x,42.104,20.753,2.808,.771,white);
  stairs(m,x,43.533,20.818,3.15,.741,.026,5,fog);
  for(const s of pair){
    const a=x+s*10.572;
    block(m,a,43.746,.512,5.911,-.778,.914,silver);
    m.box(a,43.743,.621,5.988,.804,1.038,pearl);
  }
}
function giftGarden(m){
  const x=2.942,z=67.06,w=13.794,drop=2.496,rise=.111;
  pad(m,x,62.577,w,8.966,rise,stone,-2.691);
  paving(m,x,62.577,w-.106,8.933,rise+.032,fog);
  stairs(m,x,z,w,10.607,rise,-2.47,15,silver);
  for(const s of pair){
    const u=x+s*14.829;
    block(m,u,62.046,15.606,10.03,-2.768,.204,silver,lawn);
    // Continuous sloping lawn and two runs of retaining stone framing
    // the broad staircase. The three sections climb from the lower court.
    const y0=.204,y1=y0-drop,t0=67.061,t1=77.72;
    const a=u-7.803,b=u+7.803;
    m.face([a,y0,t0],[b,y0,t0],[b,y1,t1],[a,y1,t1],lawn);
    m.face([a,y1,t1],[b,y1,t1],[b,-2.78,t1],[a,-2.78,t1],silver);
    for(const v of [a,b]){
      m.face([v,y0,t0],[v,y1,t1],[v,-2.736,t1],[v,-2.736,t0],silver);
      m.beam([v,y0+.15,t0],[v,y1+.16,t1],.319,pearl);
      m.box(v,62.159,.31,9.912,-2.782,.469,pearl);
    }
    m.rect(u,72.324,15.608,10.616,.317);
    m.beam([a,y1,t1],[b,y1,t1],.198,pearl);
    for(const j of [-1,1]){
      const p=u-j*2.014;
      for(const [i,d] of [60.145,64.465,70.965].entries()){
        const h=d<t0?y0:y0-drop*(d-t0)/(t1-t0);
        tree(m,p+j*(i===2?1.792:.626),d,h,i===1?4.739:3.611,1.466,true);
      }
    }
    if(m.near){
      for(const v of row(13.973,10))bush(m,u+v,58.562,.169,.873,.944);
      for(const v of row(9.496,7))bush(m,u+v,65.707,.192,.855,.834);
    }
    for(const [q,t] of [[6.911,58.576],[6.911,65.949],[8.469,77.411]]){
      const p=x+s*q;
      const h=t>70?-2.432:.262;
      streetLamp(m,p,t,h,3.13);
      if(m.near)for(const d of pair){
        const r=p+d*.672;
        m.beam([p,h+2.35,t],[r,h+2.756,t],.064,steel);
        m.box(r,t,.347,.356,h+2.747,h+3.09,cream);
        for(const dir of pair)m.frame(r,t,dir<0?0:PI,()=>panel(m,0,.198,.298,h+2.78,.261,white,softGlow));
      }
    }
    for(const v of [-14,-2,12,28])tree(m,1.4+s*44.5,v,.008,7.145,2.437,true);
  }
}
function giftGate(m){
  const y=-2.472,x=3.343,z=109.858;
  for(const s of pair){
    const p=x+s*10.49;
    // Fluted gateposts with a flower relief on the public side.
    block(m,p,z,2.067,1.93,y-.553,y+4.167,silver);
    for(const [v,w,h,c] of [[-.182,2.425,.537,grey],[.289,2.381,.204,fog],[3.213,2.26,.313,fog],[3.468,2.584,.34,alabaster],[4.01,2.253,.217,pearl]]){
      m.box(p,z,w,w*.939,y+v,y+v+h,c);
    }
    for(const dir of pair)m.frame(p,z,dir<0?0:PI,()=>{
      for(const a of pair)m.box(a*.569,.974,.912,.19,y+.479,y+3.251,fog);
      if(m.near)trimmed(m,0,1.109,.946,y+1.995,.871,white,pearl,bloom);
    });
    const a=x+s*20.611;
    block(m,a,z,17.739,.422,y-.472,y+.398,pearl);
    m.rect(a,z,17.738,.331,y+2.424);
    const wrought=0x873638;
    for(const t of [.62,1.84,2.329])m.box(a,z,17.686,.139,y+t,y+t+.104,wrought);
    const count=m.near?56:18;
    for(const [j,v] of row(17.731,count).entries()){
      const u=a+v,h=y+(j%7===0?2.833:2.537);
      m.box(u,z,j%7===0?.149:.064,.083,y+.32,h,wrought);
      if(m.near){
        m.ring(u,z,.118,.12,h-.063,.036,.036,h+.15,wrought,5,null);
        const t=y+2.149;
        for(const d of pair)m.beam([u,t+.235,z+.069],[u+d*.16,t,z+.069],.044,wrought);
        if(j%7===0)roundel(m,u,z+.113,y+1.354,.201,.25,.072,bronze,wrought,10);
      }
    }
    block(m,a,114.234,17.515,7.945,y-.788,y+.134,grey,lawn);
    for(const [j,u] of row(16.263,4).entries())tree(m,a+u,114.167,y+.128,4.022+j*.39,1.712,true);
    if(m.near)for(const u of row(15.554,11))bush(m,a+u,116.819,y+.126,1.084,.871);
  }
}
export function giftHall(m){
  giftMass(m);giftEntrance(m);giftGarden(m);giftGate(m);
}

// West lawn and L-shaped building at the film studio.
const parchment=0xe2d4b8,painted=0x566962;
function studioWindow(m,w,y,j){
  if(!m.near){panel(m,0,.143,w,y,1.943,iron);return;}
  panel(m,0,.183,w+.177,y-.061,2.066,painted);
  panel(m,0,.208,w,y,1.937,white,glass[(j*2+5)%5]);
  panel(m,0,.235,.074,y,1.424,ivory);
  panel(m,0,.231,w+.076,y+1.395,.089,cream);
  for(const s of pair)panel(m,s*(w*.5+.057),.241,.123,y-.074,2.053,ivory);
  m.box(0,.202,w+.327,.409,y-.108,y+.045,limestone);
}
function studioMain(m){
  const outer=[[-27.641,15.884],[28.361,15.971],[28.348,2.686],[25.498,2.684],[25.487,-17.032],[.342,-17.058],[.353,1.496],[-27.648,1.448]];
  base(m,outer,-1.384,13.674,parchment,grey,true);
  edges(outer,(a,b,i)=>span(m,a,b,w=>{
    m.box(0,.041,w,.291,-.379,.331,grey);
    m.box(0,.016,w,.317,12.828,13.027,stone);
    m.box(0,.062,w,.337,13.529,13.843,limestone);
    if(m.near){
      for(let j=0;j<7;j++)panel(m,0,.046,w,.885+1.882*j,.034,0xc9bda9);
    }
    if(i!==0){
      if(w<3.119)return;
      const count=max(1,round(w/4.531));
      for(const [j,x] of row(w-1.491,count).entries()){
        if(m.near)m.box(x,.034,2.335,.136,.875,11.749,tint(parchment,.942));
        for(let k=0;k<3;k++)m.frame(x,0,0,()=>studioWindow(m,1.756,.947+3.856*k,j+k+i));
      }
      return;
    }
    for(const s of pair){
      for(let i=0;i<=6;i++){
        const x=s*(3.583+i*3.654);
        m.box(x,.122,.944,.366,.251,13.627,cream);
        if(m.near){
          panel(m,x,.343,.124,.391,12.696,granite);
          for(const t of pair)m.box(x+t*.461,.21,.123,.313,.338,13.598,parchment);
        }
      }
      for(let i=0;i<6;i++){
        const u=s*(5.41+i*3.654);
        for(const t of pair){
          m.frame(u+t*.704,0,0,()=>{
            for(const [k,y] of [.958,4.814,8.67].entries())studioWindow(m,1.046,y,i+k+(s<0?1:0));
            panel(m,0,.159,1.179,11.874,.487,iron);
            if(m.near){
              for(let j=0;j<6;j++)panel(m,-.49+.191*j,.201,.058,11.863,.497,steel);
              panel(m,0,.183,1.26,11.784,.096,limestone);
            }
          });
        }
      }
    }
    for(const [j,u] of row(6.748,4).entries())m.frame(u,0,0,()=>{
      for(const y of [4.813,8.672])studioWindow(m,.719,y,j);
      if(m.near)m.box(-.786,.141,.195,.281,4.262,13.258,limestone);
    });
    for(const x of [-2.223,0,2.223])doors(m,x,.063,1.994,.534,2.853,2);
    m.box(0,.117,6.759,.277,3.361,4.105,iron);
    if(m.near)for(const x of row(6.577,12))panel(m,x,.279,.429,3.441,.591,white,glass[0]);
    // The outline of the rooftop sign is visible in multiple photographs.
    // Keep its painted supports and broken strokes without reproducing a slogan.
    for(const [j,x] of row(45.876,14).entries()){
      const w=j===13?.192:1.26;
      if(m.near){
        for(const s of pair){
          const u=x+s*w*.291;
          m.box(u,-.593,.074,.084,13.53,15.26,steel);
          m.beam([u,13.729,-1.495],[u,15.178,-.664],.052,iron);
        }
        m.box(x,-.513,w,.173,14.021,14.136,stone);
        const dx=[.323,-.297,.36,.087,-.312][j%5];
        m.box(x+dx*w,-.453,.162,.127,14.149+(j%4)*.134,15.398,red);
        if(j===13)continue;
        m.box(x,-.424,w*(.581+.147*(j%3)),.114,14.804,14.944,red);
        if(j%4!==1)m.box(x-.114,-.458,w*.826,.122,14.248,14.405,red);
        m.box(x-dx*w,-.431,.152,.124,14.273+.125*(j%5),15.148+.182*(j%2),red);
        if(j%3===0)m.box(x-.078,-.431,.638,.125,15.189,15.345,red);
      }else m.box(x,-.472,w,.159,14.217,15.298,0x994737);
    }
    block(m,0,1.839,11.819,4.102,3.727,4.61,cream,granite);
    m.box(0,1.941,12.259,4.312,4.365,4.653,marble);
    m.box(0,3.968,9.788,.733,3.738,4.259,limestone);
    panel(m,0,4.36,9.417,3.819,.343,0xa38956);
    if(m.near){
      for(const x of row(9.219,25)){
        panel(m,x,4.401,.282,3.882,.221,0x593b2f);
        for(const j of [0,1])panel(m,x,4.403,.113,3.827+j*.283,.044,ivory);
      }
      for(const x of row(9.187,6)){
        m.box(x,1.974,.495,1.042,3.498,3.832,fog);
        m.face([x-.165,3.476,1.542],[x+.165,3.476,1.542],[x+.165,3.476,2.398],[x-.165,3.476,2.398],white,atlas,softGlow);
      }
    }
    for(const s of pair){
      for(const v of [-.395,.395]){
        const x=s*4.225+v;
        block(m,x,2.957,.587,.638,-.361,3.912,limestone);
        m.box(x,2.957,.751,.741,3.266,3.873,cream);
        m.box(x,2.957,.735,.732,-.243,.784,stone);
        if(m.near)panel(m,x,3.304,.119,.792,2.385,marble);
      }
    }
    pad(m,0,.933,7.042,2.073,.534,granite);
    paving(m,0,.933,7.01,2.016,.561,pearl);
    stairs(m,0,1.969,7.042,1.707,.534,-.086,4,stone);
  }));
}
function lawnY(z){
  return z<29?-.181-.019*(z-25):z<37?-.257-.034*(z-29):-2.092-.037*(z-79.61);
}
function lawnSquare(m,a,b,z,v,c){
  const y=t=>lawnY(t)+(c===0x809a52?.083:.053);
  if(m.near&&c!==0x809a52)m.wall([a,y(z),z],[b,y(z),z],[a,y(v),v],[b,y(v),v],c,TEX.paving,(b-a)*1.108,(v-z)*1.34);
  else m.face([a,y(z),z],[b,y(z),z],[b,y(v),v],[a,y(v),v],c);
  if(!m.near)return;
  for(const x of [a,b])m.face([x,y(z),z],[x,y(v),v],[x,y(v)-.402,v],[x,y(z)-.399,z],ash);
  for(const j of [z,v])if(j!==29&&j!==37)m.face([a,y(j),j],[b,y(j),j],[b,y(j)-.376,j],[a,y(j)-.378,j],ash);
}
function studioLawn(m){
  const trace=v=>7.68-.0117*(v-21.87);
  const b=0x9a614d;
  for(const [a,d] of [[25.713,29],[29,37],[37,65.338],[70.206,93.062],[98.101,108.391]]){
    for(const [x,u] of [[-24.755,3.623],[11.21,42.097]])lawnSquare(m,x,u,a,d,0x809a52);
    lawnSquare(m,4.841,9.692,a,d,b);
  }
  for(const [i,z] of [67.751,95.595].entries()){
    lawnSquare(m,-24.742,42.099,z-1.795,z+1.795,b);
    for(const x of [3.731,10.667])streetLamp(m,x,z-3.526,lawnY(z-3.526),3.378+i*.14);
  }
  for(const u of [-10.446,26.642]){
    for(const z of [31.254,81.317]){
      const a=lawnY(z);
      block(m,u,z,12.373,2.037,a-.298,a+.827,pine,leaf);
      if(m.near){
        for(const v of row(12.166,12))bush(m,u+v,z,a+.589,.693,.539,leaf);
      }
    }
    for(const z of [39.347,55.431,87.889])tree(m,u+(u<0?-9.284:9.194),z,lawnY(z),5.017,1.914,true);
    for(const z of [63.223,72.33,90.391]){
      const n=m.near?7:4;
      for(const v of row(23.517,n)){
        const p=u+v,h=lawnY(z);
        bush(m,p,z,h+.062,.864,1.258,pine);
        m.rect(p,z,1.316,1.328,h+1.267);
      }
    }
  }
  if(!m.near)return;
  for(const s of pair){
    for(let i=0;i<10;i++){
      const z=27.618+i*3.346,x=trace(z)+s*4.923,h=lawnY(z);
      bush(m,x,z,h+.049,.822,1.09,pine);
      m.rect(x,z,1.332,1.367,h+1.07);
    }
    for(const v of [28.965,45.734,79.321])streetLamp(m,trace(v)+s*3.112,v,lawnY(v),3.041);
    for(const x of row(19.951,4)){
      const u=s*16.392+x;
      tree(m,u,18.168,-.087,3.096,1.264,true);
    }
  }
}
// Local footprints of the fifteen street sets. Suffixes through 989 are
// w986061xxx, the remaining five are w986062xxx. This survey frame is
// offset from the lawn, so the two areas can share a small district pack.
const streetRoofs=[
  [977,[[-5.994,-16.141],[15.408,-18.604],[14.927,-24.512],[-6.511,-22.57]]],
  [978,[[-26.387,-13.194],[-7.862,-16.016],[-8.606,-21.688],[-21.029,-19.803],[-21.377,-22.5],[-27.471,-21.569]]],
  [982,[[-68.401,-5.088],[-66.065,-4.33],[-61.096,-5.501],[-60.969,-6.363],[-43.146,-10.742],[-42.878,-9.604],[-41.246,-9.776],[-38.587,-11.496],[-36.371,-14.192],[-37.689,-19.874],[-52.041,-17.073],[-51.465,-14.83],[-59.574,-12.606],[-63.196,-15.066],[-69.95,-13.521],[-69.219,-6.88]]],
  [983,[[-73.627,20.932],[-71.64,22.275],[-69.636,21.804],[-52.005,33.074],[-49.606,31.428],[-48.686,25.731],[-46.599,25.263],[-50.593,8.224],[-72.568,14.756],[-74.044,16.305],[-74.834,18.858]]],
  [984,[[-38.198,17.336],[-32.581,15.907],[-33.747,10.939],[-27.005,9.23],[-28.628,2.296],[-40.987,5.435]]],
  [985,[[-9.319,14.473],[-2.911,13.133],[-3.785,8.471],[-5.756,8.885],[-5.25,11.564],[-9.687,12.49]]],
  [986,[[-24.856,8.492],[-20.166,7.511],[-20.314,6.707],[-6.688,3.865],[-7.823,-2.188],[-23.392,1.059],[-23.237,1.886],[-25.984,2.461]]],
  [987,[[-11.836,12.939],[-5.25,11.564],[-6.688,3.865],[-13.274,5.24]]],
  [988,[[-21.009,29.312],[-14.412,28.088],[-15.243,22.983],[-21.847,24.199]]],
  [989,[[-32.71,31.794],[-26.123,30.229],[-28.264,20.409],[-34.845,21.982]]],
  [12,[[-1.93,6.427],[12.33,6.925],[12.673,1.063],[-1.588,0.565]]],
  [13,[[21.125,15.532],[26.516,15.614],[27.125,0.296],[15.464,0.116],[15.244,5.644],[21.513,5.741]]],
  [14,[[47.042,21.816],[54.115,22.976],[56.314,11.309],[60.478,8.363],[71.051,10.1],[72.789,0.883],[66.492,-0.149],[66.163,1.609],[57.479,0.196],[55.338,0.449],[51.636,2.642],[50.381,4.412]]],
  [15,[[44.329,27.674],[59.365,30.145],[60.522,24.031],[45.487,21.56]]],
  [73,[[18.249,-20.971],[32.41,-20.331],[32.347,-19.378],[34.077,-19.298],[34.004,-18.235],[40.292,-17.951],[40.365,-19.014],[42.095,-18.934],[42.164,-19.892],[56.124,-19.257],[56.418,-23.453],[42.457,-24.088],[42.593,-26.075],[32.846,-26.519],[32.71,-24.532],[18.549,-25.172]]]
];

export function filmStudio(m){
  studioMain(m);studioLawn(m);
  m.frame(-329.22,-94.51,-52.044*PI/180,()=>studioStreet(m));
}

// Approximate 34.829 m street level in the model's local vertical frame.
const street=13.213,plaster=0xb5a791,umber=0x806246,stucco=0x9b9284;
const brick=0xa95b4c,ochre=0xe2aa60,bottle=0x729d94,soot=0x48515b;
function band(m,w,h,c,d=.281,t=.214,z=.063){
  if(!m.near&&d<.6)panel(m,0,z+d*.504,w,street+h-t,t,c);
  else m.box(0,z,w,d,street+h-t,street+h,c);
}
function framedPane(m,x,y,w,h,c,j,lintel=false,z=.043){
  const b=street+y;
  panel(m,x,z,w,b,h,iron);
  if(!m.near)return;
  panel(m,x,z+.029,w-.103,b+.069,h-.129,0xe6e0d7,glass[(j+10)%5]);
  for(const s of pair){
    panel(m,x+s*w*.5,z+.061,.117,b,h,c);
    panel(m,x,z+.048,w+.147,b+(s>0?h-.041:-.033),.092,c);
  }
  panel(m,x,z+.056,.064,b,h,walnut);
  panel(m,x,z+.058,w,b+h*.76,.073,walnut);
  if(lintel)m.box(x,z+.056,w+.299,.31,b-.123,b+.056,c);
}
function oldDoor(m,x,w,h,y=.143,z=.031,c=mahogany){
  const b=street+y;
  panel(m,x,z,w,b,h,c);
  m.rect(x,z+.106,w+.218,.312,b+h);
  if(!m.near)return;
  for(const s of pair){
    const u=x+s*w*.252;
    m.box(x+s*w*.515,z+.057,.144,.186,b-.067,b+h+.086,cream);
    panel(m,u,z+.067,w*.397,b+.194,h*.281,oak);
    panel(m,u,z+.068,w*.409,b+h*.452,h*.472,pearl,glass[2]);
    m.box(x+s*.115,z+.112,.066,.121,b+.963,b+1.318,gold);
  }
  m.box(x,z+.132,w+.382,.464,b+h,b+h+.157,marble);
}
function enamel(m,x,z,y,w,h,j){
  const b=street+y;
  if(m.near)m.box(x,z,w+.122,.177,b-.052,b+h+.063,walnut);
  panel(m,x,z+.127,w,b,h,white,sign[j]);
}
function hanging(m,x,h,w,j){
  if(!m.near)return;
  const b=street+h;
  m.box(x,.912,.087,1.894,b+.137,b+.218,walnut);
  m.beam([x,b+.176,1.542],[x,b+.964,.018],.064,iron);
  for(const d of pair){
    m.box(x,.921+d*w*.351,.076,.052,b-.122,b+.195,iron);
    m.frame(x+d*.057,.921,-d*PI/2,()=>panel(m,0,.031,w,b-1.582,1.575,white,sign[j]));
  }
  m.box(x,.921,.108,w+.097,b-1.635,b+.036,walnut);
}
function shopBalcony(m,x,y,w,d,c=walnut){
  const b=street+y;
  m.box(x,d*.5,w+.469,d+.183,b-.318,b,limestone);
  m.rect(x,d*.5,w+.469,d+.183,b+1.106,b-.318);
  m.box(x,d,w,.158,b+.954,b+1.067,c);
  if(!m.near)return;
  const n=round(w/.249);
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),d,.075,.088,b,b+1.053,c);
  for(const s of pair)m.box(x+s*w*.5,d*.5,.127,d+.139,b+.957,b+1.063,c);
}
function stepsAtShop(m,x,w,baseZ=.146,y=.672,count=4,depth=1.739){
  pad(m,x,baseZ+.443,w,1.03,street+y,granite,street-.319);
  stairs(m,x,baseZ+.958,w,depth,street+y,street+.005,count,stone);
}
function roofOfSet(m,x,z,w,d,h,rise,flared=false){
  m.frame(x,z,0,()=>{
    const count=m.near?4:2,tip=flared?.818:.203;
    function v(side,t,f){
      const a=w*.5-d*.401*f,b=d*.5*(1-f);
      const u=side===0?t*a:side===1?a:side===2?-t*a:-a;
      const q=side===0?b:side===1?-t*b:side===2?-b:t*b;
      const h0=street+h+rise*(.471*f+.529*f*f);
      return [u,h0+tip*(1-f)*(t*t*t*t),q];
    }
    for(let i=0;i<4;i++){
      const n=i%2?(m.near?5:2):(m.near?12:4);
      for(let j=0;j<n;j++){
        const a=j*2/n-1,b=(j+1)*2/n-1;
        for(let k=0;k<count;k++){
          const f=k/count,g=(k+1)/count;
          const p=v(i,a,f),q=v(i,b,f),r=v(i,b,g),s=v(i,a,g);
          if(k===count-1 && i%2)m.tri(p,q,r,soot);
          else m.face(p,q,r,s,(k+j)%2?soot:0x56616a);
          if(!m.near||i%2)continue;
          m.beam(p,s,.073,steel);
          m.beam(mix(p,q,.506),mix(s,r,.506),.071,steel);
        }
        const p=v(i,a,0),q=v(i,b,0);
        m.face(p,q,[q[0],q[1]-.263,q[2]],[p[0],p[1]-.263,p[2]],flared?mahogany:umber);
        if(m.near)m.beam(p,q,.121,0x869291);
      }
      for(let k=0;k<count;k++)m.beam(v(i,1,k/count),v(i,1,(k+1)/count),.227,steel);
      if(m.near&&flared){
        const [u,b,c]=v(i,1,0);
        m.beam([u,b,c],[u*1.024,b+.492,c*1.085],.19,soot);
      }
    }
    m.beam(v(0,-1,1),v(0,1,1),.327,soot);
  });
}
function streetHouse(m,w,h,c,j){
  const n=max(1,round(w/3.117));
  band(m,w,.691,ash,.157,.831,.023);
  band(m,w,h,cream,.423,.214);
  if(h>6.26)band(m,w,3.834,stone,.351,.272);
  for(const [k,x] of row(w-.371,n).entries()){
    if(k===0)oldDoor(m,x,1.325,2.596);
    else framedPane(m,x,.84,1.774,1.818,c,j+k,true);
    if(h>6.26)framedPane(m,x,4.306,1.374,1.854,c,j+k+2,true);
    if(h>9.924)framedPane(m,x,7.863,1.351,1.769,c,j+k+3);
  }
  if(m.near&&w>6.2)hanging(m,w*.341,4.251,1.123,j%6);
}
function towerCorner(m){
  const x=-39.309,z=-13.084,b=street,r=2.827;
  m.frame(x,z,PI/8,()=>{
    const poly=each(8,j=>[r*cos(-j*PI/4),r*sin(-j*PI/4)]);
    base(m,poly,b-.437,b+16.11,bottle,fog,true);
    const colors=[0x9eb5a5,cream,plaster];
    for(const [y,d,c] of [[3.176,.412,silver],[7.081,.246,cream],[10.682,.614,plaster],[15.757,.692,limestone]]){
      m.ring(0,0,r+.166,r+.166,b+y,r+.166,r+.166,b+y+d,c,8);
    }
    edges(poly,(a,v,i)=>span(m,a,v,w=>{
      m.box(0,.058,w-.088,.189,b+16.23,b+17.447,colors[i%3]);
      panel(m,0,.184,.549,b+16.595,.571,iron);
      if(i<=1||i>=5){
        if(i===7){
          oldDoor(m,0,1.555,2.692,.217,.267);
          enamel(m,0,.456,3.572,1.428,1.592,2);
        }else{
          framedPane(m,0,.44,1.327,2.231,cream,i,true,.198);
        }
        m.box(0,.114,w+.271,.963,b+2.926,b+3.193,plaster);
        for(const s of pair)m.box(s*(w*.5-.091),.141,.151,.398,b-.108,b+2.974,limestone);
        if(m.near)m.box(-w*.439,.104,.257,.327,b+3.637,b+15.733,0xb9c7b9);
        for(const h of [3.984,7.716])framedPane(m,0,h,.939,2.343,cream,i,true);
        if(m.near)archWindow(m,0,.012,.569,b+11.895,2.26,ink);
        else panel(m,0,.073,1.102,b+11.911,2.582,iron);
      }
    }));
  });
}
function cornerPub(m,w,i){
  const b=street,small=w<4.027;
  const colors=[0x84b3a6,0xb09375,0x8e684b];
  const clr=colors[i%3];
  m.box(0,.066,w+.047,.348,b+6.59,b+8.713,bottle);
  for(const t of [3.128,5.981,6.849,7.21,8.681])band(m,w+.139,t,t>6?0xc4bea8:ochre,.716,t<6?.216:.143,.149);
  m.box(0,.121,w,.32,b+2.861,b+3.939,0x8c5547);
  m.box(0,.245,w+.07,.652,b+2.629,b+2.871,0xb16852);
  if(small){
    if(i===9)oldDoor(m,0,min(1.51,w*.679),2.446,.188,.061);
    else framedPane(m,0,.486,min(1.87,w*.674),2.03,plaster,i,true);
    framedPane(m,0,4.107,min(.929,w*.595),1.758,walnut,i);
    if(i!==10)enamel(m,0,.329,3.217,min(w*.624,.873),.619,(i+1)%6);
  }else{
    for(const [k,u] of row(w-.37,max(2,round(w/1.521))).entries()){
      framedPane(m,u,.539,.828,1.842,plaster,k,true);
      if(!k)roundel(m,u,.254,b+5.07,.512,.527,.096,iron,ivory,14);
      else framedPane(m,u,4.052,.724,1.692,walnut,k+1);
    }
    const n=round(w/2.4);
    for(const [k,x] of row(w-.483,n).entries())enamel(m,x,.355,3.237,1.384,.613,(i+k)%6);
  }
  if(i===10||i===8)roundel(m,0,.358,b+7.963,.424,.437,.082,ink,cream,14);
  if(m.near){
    for(const x of row(w,round(w/.873)))m.box(x,.246,.044,.074,b+7.35,b+8.444,clr);
    m.box(-w*.5,.138,.271,.479,b+.006,b+6.397,plaster);
  }
}
function greyCafe(m,w){
  // Round windows at a rendered corner, white surrounds, gold string
  // courses, an offset pair of projecting advertisements and a shallow roof.
  const b=street;
  band(m,w,.436,ash,.228,.561,.018);
  band(m,w,3.66,ochre,.388,.194);
  band(m,w,7.384,ochre,.541,.214);
  band(m,w,8.153,granite,.37,.247);
  for(const x of [-4.889,-2.124,.617]){
    framedPane(m,x,4.245,2.092,2.362,ivory,1,true);
    framedPane(m,x,.682,2.232,2.193,marble,4,true);
  }
  oldDoor(m,4.991,1.399,2.621,.218,.063);
  for(const x of [3.303,5.253]){
    roundel(m,x,.127,b+5.666,.713,.711,.124,iron,marble,20);
    if(m.near)for(const s of pair)m.beam([x-.522,b+5.666+s*.381,.202],[x+.522,b+5.666-s*.381,.202],.064,steel);
  }
  roundel(m,2.885,.149,b+1.696,.651,.656,.116,iron,marble,16);
  enamel(m,5.628,.463,3.746,1.578,2.755,1);
  enamel(m,3.976,.398,3.695,1.412,2.058,5);
  m.box(5.122,.594,4.215,1.713,b+2.932,b+3.194,marble);
  m.box(5.115,.399,4.129,.471,b+3.512,b+3.736,ochre);
  if(m.near){
    hanging(m,6.677,3.769,1.247,1);
    for(const x of [-6.529,-3.514,-.863,1.928,6.874]){
      m.box(x,.13,.207,.282,b+.083,b+3.486,ash);
    }
  }
}
function oldCinema(m,w){
  // The main doorway projects out of a symmetrical three-part front.
  const b=street;
  m.box(0,.114,w,.266,b+.043,b+8.899,0x969284);
  band(m,w+.37,8.921,granite,.571,.313,.196);
  band(m,w+.28,7.063,sand,.619,.196,.23);
  band(m,w+.28,3.859,ochre,.674,.296,.196);
  for(const x of [-1.307,0,1.307]){
    if(m.near)archWindow(m,x,.331,.512,b+4.551,1.513,ink);
    else panel(m,x,.373,1.071,b+4.62,1.941,ink);
  }
  roundel(m,0,.314,b+7.936,.329,.344,.139,iron,cream,18);
  for(const s of pair){
    for(const h of [.18,3.697,7.412]){
      m.box(s*w*.451,.269,.505,.659,b+h,b+h+1.216,ash);
    }
    m.box(s*w*.461,.389,.236,.548,b+.476,b+8.633,stone);
  }
  m.box(0,.439,4.575,.618,b+.341,b+3.919,stucco);
  oldDoor(m,0,2.527,2.678,.863,.799);
  m.box(0,.769,5.169,1.228,b+3.737,b+4.102,stone);
  for(const x of [-1.732,1.732])m.box(x,.771,.677,.619,b+.844,b+3.924,ash);
  m.box(0,.712,4.75,.163,b+4.062,b+5.579,ochre);
  enamel(m,0,.828,4.113,1.414,1.397,0);
  if(m.near){
    for(const s of pair){
      for(const v of row(1.301,4))m.box(s*1.383+v,.838,.141,.156,b+4.442,b+5.175,bronze);
      for(let j=0;j<7;j++)m.box(s*1.74,.967,.685,.303,b+1.078+j*.347,b+1.231+j*.347,stone);
    }
    for(const x of row(4.607,14))panel(m,x,1.417,.184,b+3.801,.164,white,softGlow);
  }
  stepsAtShop(m,0,5.836,.79,.863,5,2.378);
}
function cinemaFlank(m,w,i){
  const b=street;
  band(m,w,8.378,granite,.551,.266);
  band(m,w,7.062,ochre,.598,.145);
  band(m,w,3.954,sand,.534,.184);
  band(m,w,.499,ash,.291,.698);
  for(const [k,x] of row(w-.629,4).entries()){
    framedPane(m,x,4.458,1.923,2.023,cream,i+k,true);
    if(k===0)oldDoor(m,x,1.435,2.787,.284);
    else framedPane(m,x,.881,2.584,2.21,marble,i+k+1,true);
    if(m.near){
      for(const s of pair)panel(m,x+s*1.249,.114,.066,b+4.527,2.177,granite);
      m.box(x,.184,2.953,.436,b+6.498,b+6.685,limestone);
    }
  }
  if(m.near){
    for(const v of row(w,round(w/.499)))m.box(v,.176,.221,.182,b+7.842,b+8.174,stone);
    m.box(0,.197,w,.784,b+3.292,b+3.531,limestone);
  }
}

function streetEaves(m,w,j){
  const b=street,rust=0x873832;
  band(m,w,7.391,umber,.494,.239);
  band(m,w,4.038,rust,.744,.371,.222);
  band(m,w,.524,ash,.368,.597);
  const number=j===978?6:5;
  for(const [i,x] of row(w-.775,number).entries()){
    if(i===2||i===0)oldDoor(m,x,1.491,2.482,.211,.097);
    else framedPane(m,x,.788,1.502,2.014,cream,i+1);
    framedPane(m,x,4.319,1.434,2.086,cream,i+2,true);
    if(m.near){
      const u=x+(w-.775)/number*.452;
      m.box(u,.168,.228,.421,b-.126,b+7.396,rust);
      for(const y of [3.459,6.99])m.box(u,.176,.412,.47,b+y,b+y+.268,0xb39358);
      for(const k of [-1,1])panel(m,x+k*.388,.218,.049,b+4.361,1.951,walnut);
    }
  }
  if(j===978){
    // Keep a second walkable surface at the balcony. The old shopfront
    // and its posts remain accessible underneath the open upper flight.
    const start=2.677,end=8.612,v=1.307,left=-8.261;
    const mid=(start+left)*.5,span=start-left,deck=b+3.652;
    m.box(mid,1.019,span+.04,2.128,deck-.323,deck,limestone);
    m.loft(mid,1.019,span+.04,2.128,deck,deck-.323);
    m.box(mid,2.037,span,.115,deck+.927,deck+1.039,walnut);
    m.box(left,1.021,.133,2.083,deck+.927,deck+1.039,walnut);
    m.rect(mid,2.037,span,.121,deck+1.046,deck-.131);
    m.rect(left,1.021,.139,2.071,deck+1.047,deck-.127);
    enamel(m,-1.414,2.133,3.849,1.216,1.513,4);
    if(m.near){
      for(const x of row(span,38))m.box(mid+x,2.037,.082,.088,deck,deck+.988,walnut);
      for(const z of row(1.914,7))m.box(left,1.019+z,.076,.084,deck,deck+.988,walnut);
      const n=19;
      for(let i=0;i<n;i++){
        const x=start+(end-start)*(i+.5)/n,t=b+3.652*(1-i/n),d=(end-start)/n+.023;
        m.box(x,v,d,1.519,t-.434,t,stone);
        m.loft(x,v,d,1.519,t,t-b>2.451?t-.434:b-.141);
        m.box(x,v+.728,.088,.092,t,t+.963,walnut);
      }
      m.beam([start,b+4.653,v+.728],[end,b+1.03,v+.728],.108,walnut);
      m.box(start,v+.728,.16,.167,b+3.549,b+4.787,walnut);
    }else m.beam([start,b+3.652,v],[end,b+.159,v],.678,limestone);
    m.rect((start+end)*.5,v+.728,end-start+.054,.107,b+4.638,b+.781);
    for(const x of [-7.78,-1.521])post(m,x,1.028,.124,b-.323,b+3.612,rust,true,6);
    m.box(0,.461,5.494,.459,b+6.548,b+7.589,ochre);
    panel(m,0,.723,5.175,b+6.651,.881,white,leaves);
  }else{
    if(m.near){
      m.box(0,.226,w+.334,.685,b+3.845,b+4.083,walnut);
      for(const x of row(w,26))m.box(x,.604,.114,.692,b+3.552,b+3.839,umber);
      hanging(m,5.71,4.467,1.203,3);
    }
    roofOfSet(m,0,-.989,w+.712,4.377,3.899,.897,true);
    enamel(m,-3.345,.605,5.317,1.324,1.986,1);
  }
  roofOfSet(m,0,-2.842,w+1.303,7.332,7.288,2.013,true);
}
function lowGate(m,w){
  const b=street;
  band(m,w,.773,ash,.313,.88);
  band(m,w,3.756,walnut,.232,.276);
  roofOfSet(m,0,-2.933,w+.742,7.227,3.914,1.352);
  for(const [i,x] of row(w-.617,6).entries()){
    if(i===1||i===4)oldDoor(m,x,1.694,2.586,.265,.094);
    else framedPane(m,x,.938,2.253,1.78,umber,i,true);
    if(m.near){
      m.box(x+1.644,.12,.193,.333,b-.31,b+3.737,umber);
      m.box(x,.238,2.945,.186,b+2.81,b+3.097,brick);
      for(const s of pair)panel(m,x+s*.567,.156,.071,b+1.009,1.688,walnut);
    }
  }
  m.frame(-w*.31,0,0,()=>{
    for(const s of pair){
      const x=s*1.872;
      block(m,x,.313,.744,1.286,b-.397,b+5.484,brick);
      for(const v of [0,1.216,3.655,4.629])m.box(x,.381,.877,1.296,b+v,b+v+.263,limestone);
      post(m,x,.367,.182,b+5.46,b+5.884,cream);
    }
    oldDoor(m,0,2.631,3.229,.177,.645,oak);
    m.box(0,.382,4.268,1.326,b+3.495,b+5.374,plaster);
    m.box(0,.414,4.622,1.593,b+5.32,b+5.594,limestone);
    m.box(0,.729,4.482,1.106,b+3.619,b+3.963,stone);
    panel(m,0,1.073,3.408,b+4.16,.93,white,leaves);
  });
  enamel(m,4.982,.478,2.976,1.148,1.039,4);
  if(m.near)hanging(m,6.833,3.492,1.021,4);
}
function brickRow(m,w,n,j){
  const h=10.983;
  band(m,w,.774,ash,.216,.976);
  band(m,w,3.537,limestone,.563,.213);
  band(m,w,7.319,cream,.448,.216);
  band(m,w,h,stone,.409,.351);
  for(const [i,x] of row(w-.512,n).entries()){
    if(i===1)oldDoor(m,x,1.562,2.694,.249,.15);
    else framedPane(m,x,.942,1.422,1.901,ash,i+1,true);
    for(const v of [4.118,7.986])framedPane(m,x,v,1.393,1.944,stone,i+j,true);
    if(!m.near)continue;
    const u=x+(w-.512)/n*.49;
    m.box(u,.12,.187,.336,street+.162,street+h-.036,0x8c483e);
    for(const v of [.514,3.132,6.991,10.293])m.box(u,.166,.326,.476,street+v,street+v+.203,cream);
    for(const v of row(1.18,3))m.box(x+v,.127,.178,.134,street+9.853,street+10.147,stucco);
  }
  if(m.near&&w>9.296){
    enamel(m,w*.314,.254,3.883,1.55,2.756,j===1?3:4);
    hanging(m,-w*.289,4.518,1.119,1);
  }
}
function stoneStreetHall(m,w){
  const b=street;
  for(const h of [.719,4.593,8.747,10.143])band(m,w+.246,h,h<1?ash:cream,.769,.439,.112);
  for(const x of row(w-.585,5)){
    for(const h of [1.119,5.261]){
      if(m.near)archWindow(m,x,.873,.785,b+h,1.974,iron);
      else panel(m,x,.231,1.623,b+h,2.751,iron);
    }
    const p=x+(w-.585)/10;
    m.box(p,.227,.588,.606,b+.471,b+9.906,stucco);
    if(m.near){
      for(const h of [1.125,4.281,8.342,9.473])m.box(p,.346,.791,.759,b+h,b+h+.34,limestone);
      for(const s of pair)panel(m,p+s*.163,.548,.082,b+1.713,6.257,cream);
      panel(m,x,.151,2.749,b+9.026,.603,white,leaves);
      post(m,p,.253,.162,b+9.842,b+10.45,cream);
    }
  }
  oldDoor(m,0,2.152,3.016,.297,.967);
  m.box(0,1.181,5.357,2.347,b+3.318,b+3.785,0x8b4738);
  m.tri([-2.787,b+3.764,2.331],[2.787,b+3.764,2.331],[0,b+5.239,2.331],ochre);
  for(const s of pair){
    m.face([0,b+5.248,2.345],[s*2.798,b+3.752,2.345],[s*2.798,b+3.752,.337],[0,b+5.248,.337],lead);
    m.beam([0,b+5.248,2.415],[s*2.798,b+3.752,2.415],.257,marble);
    block(m,s*2.034,1.915,.39,.383,b-.513,b+3.716,cream);
  }
  roundel(m,0,2.36,b+4.165,.321,.34,.078,walnut,marble,14);
}
function ochreShop(m,w){
  band(m,w,.818,soot,.289,.957);
  band(m,w,7.587,marble,.417,.319);
  for(const x of row(w-.319,5)){
    framedPane(m,x,4.177,1.243,2.134,umber,1);
    if(abs(x)<2)oldDoor(m,x,1.662,2.834);
    else framedPane(m,x,1.046,1.187,1.455,stone,2);
  }
  shopBalcony(m,0,3.828,w*.891,1.451);
  enamel(m,-w*.362,.271,5.189,1.287,1.643,2);
  enamel(m,w*.367,.284,4.938,1.328,1.696,3);
  if(m.near)hanging(m,-w*.422,4.101,1.129,4);
}
function buildSet(m,j,poly){
  const h=({977:3.926,978:7.404,982:10.97,983:9.998,984:7.549,985:4.14,986:7.391,987:6.864,
    988:4.218,989:7.741,12:8.112,13:7.447,14:6.685,15:4.439,73:8.302})[j];
  const c=({977:parchment,978:0xc69c65,982:brick,983:stucco,984:0xb79768,985:ash,986:cream,987:plaster,
    988:ochre,989:brick,12:0x888272,13:0x999280,14:0x998570,15:0xcbbba2,73:stucco})[j];
  base(m,poly,street-.542,street+h,c,soot,true);
  edges(poly,(a,b,i)=>span(m,a,b,w=>{
    if(j===977&&i===0)return lowGate(m,w);
    if((j===978&&i===0)||(j===986&&i===4))return streetEaves(m,w,j);
    if(j===982&&i===3)return brickRow(m,w,6,1);
    if(j===982&&[4,5,6,7,8].includes(i)){
      for(const v of [.774,3.537,7.319,10.983])band(m,w+.089,v,v<1?ash:cream,.443,.213);
      if(w>3.619)for(const y of [.788,4.168,7.951])framedPane(m,0,y,1.461,2.013,cream,i,true);
      return;
    }
    if(j===983&&i===7)return stoneStreetHall(m,w);
    if(j===983&&i===6)return brickRow(m,w,5,2);
    if(j===984&&i===4)return ochreShop(m,w);
    if(j===12&&i===2)return greyCafe(m,w);
    if(j===14&&i>=7)return cornerPub(m,w,i);
    if(j===73&&i===4)return oldCinema(m,w);
    if(j===73&&i>0&&i<8){
      band(m,w+.062,.753,ash,.183,.872);
      for(const v of [3.954,7.062,8.378])band(m,w+.059,v,v>8?granite:ochre,.467,.162);
      if(m.near&&w>1.272){
        m.box(0,.093,.873,.229,street+.91,street+7.952,granite);
        for(let k=0;k<10;k++)panel(m,0,.239,.859,street+1.051+k*.662,.052,ash);
      }
      return;
    }
    if(j===73&&(i===0||i===8))return cinemaFlank(m,w,i);
    if((j===13&&(i===1||i===2))||(j===14&&i===5)||(j===982&&i===1)||
      (j===984&&(i===3||i===5))||(j===987&&i===1)||(j===15&&i===0)||
      (j===988&&i===2)||(j===989&&(i===2||i===3)))return streetHouse(m,w,h,limestone,j+i);
    if(w<3.184||!m.near)return;
    const n=round(w/4.832);
    if(n<1)return;
    for(const x of row(w-.466,n)){
      for(let y=1.181;y<h-1.481;y+=3.492){
        if(y<2.519||w>5.764)panel(m,x,.043,1.239,street+y,1.474,pearl,glass[(i+j)%5]);
      }
    }
    band(m,w,h+.096,tint(c,.817),.219,.245);
  }));
  if(j===982)towerCorner(m);
  if(j===985||j===987||j===988||j===989||j===15){
    const [a,b]=j===989?[poly[3],poly[0]]:[poly[0],poly[1]];
    span(m,a,b,w=>roofOfSet(m,0,-(j===985?1.029:2.588),w+.721,j===985?2.65:5.877,h-.07,1.119));
  }
}
function setSidewalks(m){
  // Leave the mapped service lanes and their intersections clear. Narrow
  // strips of small paving blocks sit just outside the generated roadway.
  const runs=[
    [[-66.4,-2.491],[-44.1,-7.95],2.362], [[-26.4,-10.233],[-9.851,-12.833],2.275],
    [[-5.41,-13.732],[14.81,-14.965],2.412],[[19.517,-16.517],[55.45,-14.887],2.544],
    [[-67.531,10.446],[-52.227,6.017],2.632], [[-40.514,3.231],[-29.051,.446],2.132],
    [[-24.561,-.857],[-8.433,-4.376],2.336], [[-1.641,-1.812],[12.881,-1.306],2.847],
    [[15.701,-2.288],[27.371,-2.108],2.219], [[30.368,.116],[28.681,15.61],2.482],
    [[47.313,3.611],[44.33,20.627],2.882], [[55.74,-2.549],[72.55,-1.391],2.526]
  ];
  for(const [a,b,d] of runs)span(m,a,b,w=>{
    if(!m.near)return paving(m,0,0,w,d,street+.071,0xb8ae99);
    m.box(0,0,w,d,street-.368,street+.044,granite);
    paving(m,0,0,w-.092,d-.099,street+.071,0xb8ae99,.632);
    for(const s of pair){
      m.box(0,s*(d*.5-.088),w,.149,street+.028,street+.088,ash);
      for(const x of row(w,round(w/2.413)))panel(m,x,s*(d*.5+.019),.078,street-.039,.118,limestone);
    }
  });
}
function setPoles(m){
  const poles=[[-57.486,5.669],[-29.693,-.421],[-4.186,-3.223],[23.714,-2.664],[50.949,-2.675],[71.63,-2.491]];
  for(const [x,z] of poles){
    post(m,x,z,.139,street-.551,street+8.335,walnut,true,7);
    m.box(x,z,2.484,.156,street+7.924,street+8.073,walnut);
    if(!m.near)continue;
    m.box(x,z,2.538,.16,street+7.423,street+7.597,walnut);
    m.box(x,z,2.611,.168,street+6.934,street+7.111,walnut);
    for(const u of [-.918,-.269,.269,.918])for(const y of [6.977,7.499,8.023]){
      m.box(x+u,z,.149,.143,street+y,street+y+.236,soot);
      m.box(x+u,z,.119,.111,street+y+.178,street+y+.282,stone);
    }
    for(const s of pair)m.beam([x,street+6.844,z],[x+s*.837,street+7.46,z],.079,iron);
  }
  if(!m.near)return;
  for(let i=1;i<poles.length;i++){
    const [x,z]=poles[i-1],[u,v]=poles[i];
    for(const [h,dx] of [[7.756,-.918],[8.289,.918]]){
      const p=t=>[x+dx+(u-x)*t,street+h-2.732*t*(1-t),z+(v-z)*t];
      for(let j=0;j<8;j++)m.beam(p(j/8),p((j+1)/8),.044,soot);
    }
  }
}
function studioStreet(m){
  for(const [j,p] of streetRoofs)buildSet(m,j,p);
  setSidewalks(m);setPoles(m);
  const x=4.818,z=-15.73,b=street;
  m.rect(x,z,.441,.483,b+3.441);
  if(!m.near){
    m.box(x,z,.278,.271,b-.299,b+3.237,walnut);
    bush(m,x+.762,z,b+2.936,1.418,1.563,pine);
    return;
  }
  const joint=[x-.149,b+2.415,z+.09],elbow=[x+.694,b+2.824,z-.287];
  m.beam([x,b-.342,z],joint,.284,walnut,5);
  m.beam(joint,elbow,.198,walnut,5);
  for(const [u,v,h,r] of [[-.962,.023,2.491,.67],[-.201,-.038,2.964,.834],[.804,-.013,3.473,.989],[1.694,.097,2.933,.883],[2.406,.162,2.58,.652]]){
    m.beam(u<0?joint:elbow,[x+u,b+h+.252,z+v],.137,walnut,5);
    bush(m,x+u,z+v,b+h,r,.702,pine);
  }
}
