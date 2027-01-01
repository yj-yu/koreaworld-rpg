// Exterior leisure sites in Pyongyang. Dimensions are local metres.
// The park follows the uphill path from the front arch. The other two
// sites are aligned to their long walls. Axles and ride timing are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, sin, cos, hypot, abs, min, max, round, mix, TEX, tint } from './model-kit.mjs';

const pair=[-1,1],white=0xffffff,ivory=0xf2ebdb,cream=0xe1d9c6,pearl=0xd7dfe1;
const grey=0x888f93,iron=0x42525e,ink=0x253846,steel=0x6f858d,bronze=0x916448;
const stone=0xc3bcb1,granite=0xb9b2a5,ash=0x887f72,sand=0xc8b99a,clay=0xc58870;
const pine=0x396041,leaf=0x538249,lawn=0x8aab66,jade=0x268379,mint=0x86bbb0;
const orange=0xf89721,gold=0xeab24c,lemon=0xf9d437,red=0xc6443f,rose=0xd25883;
const sky=0x85b9d4,blue=0x3276a9,navy=0x244f82,azure=0x59accc,teal=0x209ba9;
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const row=(w,n)=>each(n,i=>w*((i+.5)/n-.5));
const atlas=TEX.clock;
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const tile=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const archSign=tile(2.51,2.59,119.51,46.98),poolSign=tile(126.6,2.57,125.3,26.52);
const wave=tile(126.84,33.97,124.82,21.733),shipSign=tile(3.514,89.678,91.117,33.459);
const blossom=tile(102.41,88.663,48.057,35.42),stripe=tile(156.44,89.769,95.411,34.247);
const pools=tile(2.512,129.776,122.138,70.324),floorTile=tile(130.31,128.818,68.826,72.647);
const prismTile=tile(203.133,128.183,48.321,71.286),glass=each(5,i=>tile(i*51.2+2.562,206.137,45.791,46.163));
const glow=each(8,i=>tile(32*i+7.719,60.717,16.117,2.588)),bulbs=each(8,i=>tile(32*i+3.111,67.174,25.773,15.557));
const point=(x,z,r,t,y)=>[x+r*cos(t),y,z+r*sin(t)];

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
  if(!m.near)return;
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
function guard(m,w,h,c=pearl,n=1.694){
  const ticks=max(2,round(w/n));
  m.rect(0,0,w,.125,h+.953);
  m.box(0,0,w,.086,h+.914,h+1.019,c);
  if(m.near){
    m.box(0,0,w,.073,h+.398,h+.472,c);
    for(let i=0;i<=ticks;i++)m.box(w*(i/ticks-.5),0,.088,.088,h-.048,h+.952,c);
  }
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
  if(m.near)for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>panel(m,0,.238,.324,y+h-.082,.332,white,glow[7]));
}


// Chongnyu Restaurant. The parapets step back on the long east-west
// volume. At its western end, eight narrow white uprights project through
// the smaller drum, separately from the columns under the first balcony.
const sea=0x5aab93,malachite=0x3a826e,reed=0x76bda6;
function octagon(r){
  return each(8,i=>[r*cos(PI/8-i*PI/4),r*sin(PI/8-i*PI/4)]);
}
function diningTower(m){
  for(const [r,b,t,c] of [[10.281,5.346,12.498,sea],[9.516,12.474,14.533,malachite],
    [11.103,14.468,20.531,sea],[8.072,20.482,25.483,malachite]]){
    const ring=octagon(r);
    base(m,ring,b,t,c,tint(c,.716),true);
    edges(ring,(a,d,i)=>span(m,a,d,w=>{
      m.box(0,.079,w+.137,.237,b-.04,b+.492,reed);
      m.box(0,.117,w+.232,.312,t-.388,t+.053,sea);
      if(b===14.468){
        windows(m,w-.361,b+.984,4.072,6,0xd5f0e5,i);
        if(m.near)for(const x of row(w-.3,3))m.box(x,.146,.131,.201,b+.842,t-.464,pearl);
      }else if(b<10)windows(m,w-.594,b+1.162,3.557,5,0xcee2de,i+3);
      else if(b>20&&m.near){
        for(const y of [21.173,24.467])panel(m,0,.044,w-.143,y,.153,reed);
        for(const x of row(w,6))panel(m,x,.049,.035,21.342,3.061,sea);
      }
    }));
  }
  for(const [i,[x,z]] of octagon(7.914).entries()){
    m.frame(x,z,-PI*.375-i*PI*.25,()=>m.box(0,0,.571,.606,20.004,26,pearl));
  }
  for(const [x,z] of [[-4.422,-8.179],[-4.417,8.092],[-8.929,-3.794],[-8.949,3.546]]){
    block(m,x,z,.579,.607,-.731,12.517,pearl);
    m.box(x,z,.803,.808,.027,.436,granite);
  }
  m.disc(0,0,4.662,25.355,25.574,steel,12);
}
function copperPanels(m){
  m.box(0,.049,9.493,.182,.086,.512,granite);
  for(const u of row(8.914,5)){
    panel(m,u,.073,1.628,.932,3.767,0x915f3a);
    panel(m,u,.105,1.443,1.038,3.522,0xc08953);
    for(let j=0;j<3;j++)panel(m,u-.466+.47*j,.131,.054,1.231,3.12,0x925e38);
  }
  m.box(0,.094,9.529,.322,4.942,5.241,bronze);
}
function longHall(m){
  block(m,6.112,0,72.288,38.772,-1.084,5.51,sea);
  block(m,-34.899,0,9.583,20.232,-1.116,5.473,malachite);
  block(m,.311,0,83.886,42.826,5.473,12.499,sea);
  m.box(.31,0,81.742,40.582,12.453,14.02,malachite,0,1,1,0x6c897e);
  m.box(.321,0,84.357,43.093,12.147,12.572,reed);
  m.box(.313,0,82.173,40.984,13.67,14.116,sea);
  for(const s of pair){
    block(m,-34.771,s*14.87,9.494,9.389,-.838,5.536,0xac7545);
    if(m.near){
      m.frame(-34.772,19.591*s,s>0?0:PI,()=>copperPanels(m));
      m.frame(-39.542,14.877*s,PI/2,()=>copperPanels(m));
    }
    m.frame(.313,s*21.428,s>0?0:PI,()=>{
      m.box(0,.217,83.941,.69,5.463,6.271,malachite);
      m.box(0,.39,84.236,.439,6.138,6.357,reed);
      windows(m,83.482,6.858,4.24,43,0xc9e7d9,s+6);
      if(!m.near)return;
      for(const u of row(82.63,14)){
        m.box(u,.16,.178,.367,6.282,12.218,reed);
        panel(m,u,.364,.062,6.546,5.564,pearl);
      }
      for(let i=0;i<4;i++)panel(m,0,.081,83.764,11.23+i*.266,.037,malachite);
    });
    m.frame(6.141,s*19.411,s>0?0:PI,()=>{
      m.box(0,.107,72.399,.348,-.752,.564,granite);
      for(const [i,u] of row(72.017,11).entries()){
        if(s===1&&(i===8||i===9))continue;
        m.frame(u,.082,0,()=>windows(m,5.688,1.064,3.48,4,0xddf8eb,i+s+3));
        if(m.near)m.box(u-3.026,.216,.334,.399,.517,5.552,malachite);
      }
      if(s<0)doors(m,5.372,.331,4.581,.183,3.883,4);
      for(const v of [4.87,5.27])m.box(0,.349,72.773,.846,v,v+.221,reed);
    });
    m.frame(s*41.953,0,-s*PI/2,()=>{
      m.frame(0,s*.381,0,()=>windows(m,41.564,6.846,4.217,21,0xc3ded4,3));
      if(s===1)m.frame(0,.349,0,()=>windows(m,37.716,.95,3.736,18,white,8));
      if(m.near)for(const x of row(40.816,7))m.box(x,s*.484,.177,.381,6.183,12.276,reed);
    });
  }
  m.frame(-39.735,0,PI/2,()=>{
    windows(m,15.799,.637,3.976,9,0xc6e3db,3);
    doors(m,0,.218,4.94,.129,4.363,4);
    if(m.near){
      m.box(0,.612,6.376,1.379,4.444,4.958,sea);
      for(const u of [-2.113,0,2.113])panel(m,u,1.329,.871,4.608,.124,white,glow[7]);
    }
  });
  m.box(21.073,-19.613,7.788,6.904,5.436,15.556,malachite);
  m.box(21.041,-19.627,8.121,7.157,15.261,15.627,reed);
  if(m.near)for(const u of row(7.124,7))panel(m,21.065+u,-23.119,.763,6.862,7.268,iron);
  for(const x of [-20.151,3.157,17.695]){
    m.box(x,-8.674,5.198,3.263,13.827,14.467,steel);
    if(m.near)for(const u of row(4.876,9))m.box(x+u,-8.675,.142,3.224,14.416,14.616,granite);
  }
}
function riverEntrance(m){
  const y=.873;
  doors(m,29.261,19.962,7.478,y,3.674,6);
  pad(m,29.274,21.531,9.824,3.332,y,stone);
  paving(m,29.271,21.531,9.743,3.243,y+.026);
  stairs(m,29.271,23.178,9.793,2.732,y,.046,5,granite);
  // Keep the service loop uninterrupted under the porte cochere.
  block(m,29.283,28.023,7.822,12.389,4.912,5.712,malachite);
  m.box(29.281,28.012,8.169,12.697,5.357,5.829,reed);
  m.box(29.276,28.022,7.661,12.231,5.79,5.89,steel);
  for(const x of [25.958,32.591]){
    for(const z of [22.791,33.519]){
      const b=z<25?y:0;
      block(m,x,z,.498,.463,b-.349,5.146,ivory);
      m.box(x,z,.674,.633,b+.009,b+.461,granite);
      m.box(x,z,.722,.707,4.574,4.961,stone);
    }
    if(m.near)for(const z of [24.163,27.947,31.661]){
      m.box(x,z,.68,.83,4.768,4.951,iron);
      panel(m,x,z+.452,.518,4.785,.119,white,glow[7]);
    }
  }
  for(const s of pair){
    const x=29.27+s*5.017;
    m.frame(x,24.259,PI*.5,()=>guard(m,2.044,y-.044,granite));
  }
  // Short steps on the river side connect to the bypass around the tower.
  m.frame(-54.45,-25.103,1.456,()=>stairs(m,0,0,3.214,13.906,.192,-.904,9,stone));
}
function riverPavilion(m){
  const h=1.121,roof=0x445c58;
  pad(m,0,0,6.703,6.717,h,granite,-1.33);
  paving(m,0,0,6.682,6.647,h+.027,sand,.867);
  stairs(m,0,3.339,3.124,3.146,h,.014,7,stone);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(const x of [-2.608,0,2.608]){
      if(!i&&!x)continue;
      if(x<=0){
        post(m,x,2.599,.178,h-.051,4.124,0x8d4938,true,10);
        m.disc(x,2.599,.26,h-.033,h+.29,cream,8);
        m.box(x,2.602,.736,.547,3.866,4.149,reed);
      }
    }
    m.box(0,2.601,6.276,.287,4.042,4.328,0x844638);
    if(i){
      block(m,0,2.739,5.273,.187,h-.007,h+.694,stone);
      m.box(0,2.74,5.343,.297,h+.609,h+.812,cream);
      if(m.near)for(const u of row(4.862,5))panel(m,u,2.863,.756,h+.11,.475,white,blossom);
    }
    const p=(u,t,drop=0)=>[u*(4.317-3.979*t),4.393+2.051*t*t+.497*Math.pow(u,4)*(1-t)-drop,4.317-3.979*t];
    const n=m.near?18:8,k=m.near?4:2;
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1;
      for(let r=0;r<k;r++)m.face(p(a,r/k),p(b,r/k),p(b,(r+1)/k),p(a,(r+1)/k),r%2?roof:0x4a6660);
      m.face(p(a,0),p(b,0),p(b,0,.23),p(a,0,.23),cream);
      m.face(p(a,0,.221),p(b,0,.221),p(b,.411,.265),p(a,.411,.265),malachite);
      if(m.near){
        m.beam(p(a,0),p(a,.257),.069,0x6c8175,5);
        m.beam(p(a,0,.218),p(a,.41,.246),.087,0x936347);
      }
    }
    for(let j=0;j<k;j++)m.beam(p(1,j/k),p(1,(j+1)/k),.203,0x76877a);
    m.beam(p(1,0),[4.634,5.206,4.623],.202,roof);
    if(m.near)panel(m,0,2.758,4.966,4.112,.12,white,stripe);
  });
  m.box(0,0,5.923,5.931,4.164,4.614,0x764935);
  m.ring(0,0,.625,.618,6.343,.194,.19,6.794,roof,8);
  m.rect(0,0,7.918,7.889,6.796,4.118);
}
export function chongnyuHall(m){
  m.frame(0,0,.01183,()=>longHall(m));
  m.frame(-37.374,-.347,.01183,()=>diningTower(m));
  riverEntrance(m);
  paving(m,-16.813,23.609,59.417,3.791,.043,stone,1.467);
  paving(m,-50.333,6.314,4.18,38.164,.046,granite,1.16);
  m.frame(-58.461,-11.072,-.057,()=>riverPavilion(m));
  for(const [x,z] of [[-38.933,34.782],[-14.883,36.892],[8.794,33.147],[48.19,22.45],
    [-30.427,-25.268],[5.191,-25.618],[32.413,-25.46]]){
    tree(m,x,z,0,6.794+.632*sin(x),1.866,cos(x)>-.231);
    for(const s of pair)bush(m,x+s*1.946,z+.574,.029,1.29,1.531,pine);
    m.rect(x,z,5.946,2.196,1.576);
  }
  for(const [x,z] of [[-56.947,14.764],[-27.908,26.241],[8.894,27.996],[46.562,26.155]])streetLamp(m,x,z,.022);
}

// Kaeson Youth Park. All y values are relative to the centre of the site,
// including those on the 4 percent grade. Keep the axis of the entrance,
// tower promenade and the uphill paths clear of bases and railings.
const hill=z=>-.04*z;
const candy=[0xe65536,orange,lemon,0x60b660,azure,blue,0x915caa];
const creamYellow=0xf5ce69,orchid=0x8964b7;
function festive(m,x,z,h,r,n=7){
  if(!m.near)return;
  for(let i=0;i<n;i++)m.frame(x,z,TAU*i/n,()=>{
    let prev=[0,h,0];
    for(let j=1;j<=5;j++){
      const f=j/5,a=[f*r,h+r*(1.639*f-1.715*f*f),0];
      m.beam(prev,a,.052,steel);
      const [u,y]=a;
      m.face([u-.116,y-.129,.078],[u+.104,y-.129,.078],[u+.104,y+.071,.078],[u-.116,y+.071,.078],
        white,atlas,glow[(i+j)%7]);
      prev=a;
    }
  });
}
function archBooth(m,x,w,h){
  m.frame(x,0,0,()=>{
    m.box(0,0,w,6.408,h-1.083,h+3.396,pearl);
    m.rect(0,0,w,6.408,h+3.396);
    for(const t of [0,PI])m.frame(0,0,t,()=>{
      m.frame(0,3.216,0,()=>windows(m,w-1.456,h+1.174,1.608,9,0xc4dde4));
      m.box(0,3.39,w-.75,.614,h+1.042,h+1.192,grey);
      panel(m,0,3.674,w+.691,h+3.657,.879,white,stripe);
      if(m.near)for(const [i,u] of row(w,10).entries())panel(m,u,3.706,.128,h+3.165,.128,white,glow[i%7]);
    });
    m.box(0,0,w+.819,7.348,h+3.127,h+3.701,ivory);
    m.face([-w/2,h+3.127,-3.661],[w/2,h+3.127,-3.661],[w/2,h+3.127,3.661],[-w/2,h+3.127,3.661],cream);
    m.box(0,0,w+.631,7.126,h+3.629,h+4.591,teal);
    m.rect(0,0,w+.819,7.348,h+4.591,h+3.127);
    if(!m.near)return;
    for(const u of pair){
      const v=u*(w*.5-.351);
      m.box(v,0,.66,6.861,h-.952,h+3.336,ivory);
      for(const t of pair)m.frame(v,4.795*t,PI*.5,()=>guard(m,2.923,h+.086,pearl,.917));
      post(m,u*2.371,0,.081,h+4.578,h+7.983,grey);
      festive(m,u*2.371,0,h+7.925,1.678);
    }
  });
}
function kaesonGate(m,h){
  archBooth(m,-15.133,12.277,h);
  archBooth(m,15.31,13.61,h);
  const n=m.near?42:19;
  const arc=(i,r,z)=>{
    const a=.219+(PI-.438)*i/n;
    return [r*cos(a),h+.164+r*1.111*sin(a),z];
  };
  for(let i=0;i<n;i++){
    const ix=[0,1,2,3,3,5,3,3,2,1,0][Math.floor(11*i/n)];
    for(const s of pair){
      const z=1.877*s;
      m.face(arc(i,10.96,z),arc(i,12.062,z),arc(i+1,12.062,z),arc(i+1,10.96,z),pearl);
      m.face(arc(i,11.085,z+s*.046),arc(i,11.931,z+s*.046),
        arc(i+1,11.931,z+s*.046),arc(i+1,11.085,z+s*.046),white,atlas,bulbs[ix]);
      if(m.near){
        m.beam(arc(i,10.087,z),arc(i+1,10.087,z),.106,iron);
        m.beam(arc(i,10.087,z),arc(i,12.124,z),.087,steel);
        m.beam(arc(i,12.124,z),arc(i+1,12.124,z),.086,ivory);
      }
    }
    if(m.near){
      m.beam(arc(i,10.96,-1.898),arc(i,10.96,1.898),.107,pearl);
      if(i%2===0)m.beam(arc(i,12.056,-1.898),arc(i,12.056,1.898),.092,pearl);
      for(const z of [-.685,.685])m.beam(arc(i,10.96,z),arc(i+1,10.96,z),.112,steel);
    }else m.face(arc(i,12.062,-1.877),arc(i+1,12.062,-1.877),arc(i+1,12.062,1.877),arc(i,12.062,1.877),ivory);
  }
  for(const s of pair){
    if(m.near)for(const i of [-1,0,1])m.box(0,s*1.807,16.482-i*.869,.089,h+9.884+i*.443,h+9.968+i*.443,steel);
    const polygon=[[-3.141,h+8.766],[3.141,h+8.766],[4.14,h+10.78],[1.912,h+11.731],
      [0,h+11.949],[-1.912,h+11.731],[-4.14,h+10.78]];
    m.frame(0,1.922*s,s<0?PI:0,()=>{
      for(let i=1;i<polygon.length-1;i++){
        const to=([x,y])=>[x,y,.242];
        m.tri(to(polygon[0]),to(polygon[i]),to(polygon[i+1]),ivory);
      }
      edges(polygon,([x,y],[u,v])=>{
        m.face([x,y,.242],[u,v,.242],[u,v,-.242],[x,y,-.242],steel);
        if(m.near)m.beam([x,y,.25],[u,v,.25],.102,gold);
      });
      panel(m,0,.279,6.126,h+8.983,2.521,white,archSign);
      if(m.near)for(const d of pair)m.beam([d*1.936,h+11.666,.006],[d*1.936,h+12.678,.006],.078,pearl);
    });
  }
  if(m.near)for(const s of pair){
    const x=s*6.362;
    m.frame(x,-.737,0,()=>guard(m,4.733,h+.157,pearl,.927));
    m.box(x-s*2.399,-.719,.472,.526,h-.118,h+1.412,ivory);
    m.rect(x-s*2.399,-.719,.472,.526,h+1.412);
  }
  m.rect(0,0,16.287,4.414,h+13.572,h+7.149);
  for(const s of pair)m.rect(8.817*s,0,1.428,3.853,h+10.064,h+4.012);
}
function circle(m,x,z,r,h,c,trim,rail=true){
  const n=m.near?24:12;
  const rim=each(n,i=>[x+r*cos(TAU*i/n),z+r*sin(TAU*i/n)]);
  m.disc(x,z,r,h-1.654,h,c,n);
  m.block(rim,h+(rail?1.134:.561));
  if(!rail)return;
  edges(rim,(a,b,i)=>span(m,a,b,w=>{
    if(!m.near)return;
    m.box(-w/2,0,.085,.107,h,h+1.08,trim);
    m.box(0,0,w,.091,h+.975,h+1.078,trim);
    m.box(0,0,w,.074,h+.192,h+.25,trim);
    for(const u of row(w,4))m.box(u,0,.054,.057,h+.241,h+.989,i%2?trim:pearl);
  }));
}
function seat(m,w,h,c){
  m.box(0,0,w,.597,h,h+.229,c);
  m.box(0,-.261,w,.178,h+.158,h+.956,c);
  if(!m.near)return;
  for(const s of pair){
    const u=s*(w/2-.061);
    m.beam([u,h+.912,-.164],[u,h+.564,.264],.077,ink);
    m.beam([u,h+.564,.264],[u,h+.126,.308],.072,ink);
  }
}
function dropRing(m,h){
  const n=m.near?24:12;
  m.disc(0,0,2.829,h-.431,h-.046,red,n);
  for(let i=0;i<n;i++)m.frame(0,0,TAU*i/n,()=>{
    if(m.near){
      m.frame(0,2.803,0,()=>seat(m,.644,h-.059,i%2?orange:red));
      m.box(0,2.721,.481,.514,h-.413,h-.041,steel);
      m.beam([0,h+1.397,1.747],[0,h-.32,2.917],.112,pearl);
      panel(m,0,2.945,.495,h-.263,.128,white,glow[1]);
    }else m.box(0,2.834,1.318,.684,h-.117,h+.936,orange);
  });
}
function fallTower(m,h){
  circle(m,0,0,6.147,h+.712,grey,sky);
  m.disc(0,0,3.878,h+.632,h+1.083,ivory,16);
  const top=47.863;
  if(!m.near)m.box(0,0,2.096,2.096,h+.879,top,creamYellow);
  else{
    for(const u of pair)for(const v of pair)post(m,u*1.146,v*1.146,.182,h+.861,top,ivory);
    m.box(0,0,.841,.841,h+1.042,top,iron);
    for(let j=0;j<4;j++)m.frame(0,0,j*PI*.5,()=>{
      for(let i=0;i<19;i++){
        const y=h+1.054+i*(top-h-1.054)/19,t=h+1.054+(i+1)*(top-h-1.054)/19;
        m.box(0,1.164,2.278,.158,y,y+.145,steel);
        for(const s of pair){
          m.beam([s*1.139,y,1.147],[-s*1.139,t,1.147],.095,ivory);
          panel(m,s*1.159,1.344,.192,y+.177,t-y-.31,white,bulbs[2]);
        }
      }
      m.box(0,1.237,.317,.131,h+1.017,top,creamYellow);
      for(let i=0;i<7;i++)panel(m,0,1.346,.174,h+1.179+i*6.699,6.316,white,glow[1]);
    });
  }
  m.disc(0,0,1.966,top-.381,top+.293,gold,16);
  m.ring(0,0,2.456,2.456,top+.234,2.004,2.004,top+1.458,ivory,18);
  m.ring(0,0,2.014,2.014,top+1.436,.249,.249,top+2.388,red,18);
  post(m,0,0,.099,top+2.219,51.58,gold);
  // A zero period moves the ring vertically along its tower.
  m.moving([0,34.711,0],[0,1,0],0,()=>dropRing(m,34.711));
}
// The moving parts are built in their own coordinate systems. A row of
// outward-facing seats follows the pitch of the dish at the chosen stop.
function wheel(m,o,slope,r,depth,n,col,glints){
  const [x,y,z]=o,a=cos(slope),b=sin(slope);
  const p=(theta,u,d)=>[x+a*u*cos(theta)-b*d,y+b*u*cos(theta)+a*d,z+u*sin(theta)];
  const count=m.near?n:round(n/2);
  for(let i=0;i<count;i++){
    const t=TAU*i/count,v=TAU*(i+1)/count,u=(v+t)*.5;
    const c=i%2?col:creamYellow;
    m.tri(o,p(t,r,0),p(v,r,0),c);
    m.tri(p(t,r,-depth),p(v,r,-depth),p(u,0,-depth),i%2?sky:navy);
    m.face(p(t,r,-depth),p(v,r,-depth),p(v,r,0),p(t,r,0),navy,atlas,bulbs[glints]);
    if(!m.near)continue;
    const d=min(.174,1.372/r)*.5;
    const box=(u0,u1,b,t,c)=>{
      const l=u-d,k=u+d;
      m.face(p(l,u1,b),p(k,u1,b),p(k,u1,t),p(l,u1,t),c);
      m.face(p(l,u0,b),p(k,u0,b),p(k,u0,t),p(l,u0,t),c);
      m.face(p(l,u0,t),p(k,u0,t),p(k,u1,t),p(l,u1,t),tint(c,1.11));
      for(const v of [k,l])m.face(p(v,u0,b),p(v,u1,b),p(v,u1,t),p(v,u0,t),tint(c,.889));
    };
    box(r-.752,r-.163,.012,.234,col);
    box(r-.266,r-.123,.127,1.026,orange);
    for(const v of [u-d,u+d])m.beam(p(v,r-.179,.776),p(v,r-.633,.238),.084,ink);
  }
}
function halfPipe(m,h){
  const n=m.near?30:16,r=17.972,theta=-.361;
  const p=(a,v,d=0)=>[(r-d)*sin(a),h+1.652+r-(r-d)*cos(a),v];
  m.box(0,0,34.473,10.793,h-2.12,h+.537,0x709575);
  m.rect(0,0,34.473,10.793,h+1.963);
  for(let i=0;i<n;i++){
    const t=-1.129+2.258*i/n,v=t+2.258/n;
    for(const s of pair){
      const z=1.02*s;
      m.beam(p(t,z),p(v,z),.312,lemon,6);
      if(m.near){
        m.beam(p(t,z*.667,-.765),p(v,z*.667,-.765),.179,orange);
        m.beam(p(t,z),p(v,z*.667,-.765),.164,lemon);
        m.face(p(t,z*1.157),p(v,z*1.157),p(v,z*1.157,-.277),p(t,z*1.157,-.277),
          white,atlas,glow[abs(i-n/2)<8?6:4]);
      }
    }
    if(m.near)m.beam(p(t,-1.03),p(t,1.03),.185,orange);
  }
  for(const s of pair)for(const z of pair){
    for(const q of [.463,.817,1.103]){
      const [u,t,v]=p(q*s,z*.825,-.677);
      m.beam([u*.884,h+.489,z*2.061],[u,t,v],.457,blue,6);
      if(q>.65)m.beam([u*.68,h+.489,z*1.825],[u,t,v],.322,lemon);
    }
    if(m.near && z>0)m.frame(16.574*s,0,PI/2,()=>guard(m,10.504,h+.568,sky));
  }
  if(m.near)for(const s of pair)m.frame(0,s*5.331,0,()=>guard(m,34.365,h+.541,sky,.923));
  const [x,y,z]=p(theta,0,1.384);
  m.beam(p(theta,0,.033),[x,y,z],1.227,blue,8);
  m.moving([x,y,z],[-sin(theta),cos(theta),0],8.7,()=>{
    wheel(m,[x,y,z],theta,4.73,.519,24,blue,1);
  });
}

function triangleLeg(m,x,z,h,k,v,c){
  m.beam([x,h,z],[0,k,v],.391,c,m.near?8:5);
  if(!m.near)return;
  const a=[x,h,z+Math.sign(z)*.224],b=[0,k,v+Math.sign(v)*.224];
  for(let i=0;i<9;i++){
    const s=mix(a,b,(i+.097)/9),t=mix(a,b,(i+.916)/9);
    const f=([x,y,z],d)=>[x+d,y,z];
    m.face(f(s,-.094),f(s,.094),f(t,.094),f(t,-.094),white,atlas,bulbs[i%3?1:2]);
  }
}
function swingBoat(m,h){
  const lake=[[-14.72,0],[-12.368,-6.385],[10.72,-6.29],[14.602,0],[11.154,6.54],[-11.972,6.47]];
  base(m,lake,h-1.429,h+.544,grey,azure,true);
  edges(lake,(a,b)=>span(m,a,b,w=>{
    m.box(0,0,w+.134,.329,h+.468,h+.754,ivory);
    if(m.near)guard(m,w,h+.74,sky,1.068);
  }));
  const k=h+14.645;
  for(const s of pair){
    for(const u of pair){
      triangleLeg(m,u*10.861,s*3.519,h+.596,k,s*2.629,creamYellow);
      m.box(10.861*u,3.519*s,1.962,1.491,h+.432,h+1.01,pearl);
      m.beam([u*5.64,h+4.191,s*1.941],[0,k,s*2.091],.231,bronze);
      if(m.near)m.beam([u*6.993,h+5.187,s*1.917],[0,k,s*2.091],.092,ivory);
    }
    m.frame(0,s*2.932,s>0?0:PI,()=>{
      m.box(0,-.106,6.971,.195,k-.063,k+2.529,bronze);
      panel(m,0,.024,6.853,k+.022,2.459,white,shipSign);
    });
  }
  m.beam([0,k,-2.89],[0,k,2.89],.736,steel,12);
  m.beam([0,h+3.241,0],[0,k,0],.401,bronze,6);
  const n=m.near?16:8;
  const p=(x,y,z)=>[x,h+y+2.14*(x/8.2)**4,z*(1-.392*(x/8.2)**4)];
  for(let i=0;i<n;i++){
    const a=16.4*(i/n-.5),b=a+16.4/n;
    for(const s of pair){
      m.face(p(a,1.754,0),p(b,1.754,0),p(b,2.675,s*1.913),p(a,2.675,s*1.913),red);
      m.face(p(a,2.675,s*1.913),p(b,2.675,s*1.913),p(b,3.467,s*2.023),p(a,3.467,s*2.023),bronze);
      m.face(p(a,3.467,s*2.023),p(b,3.467,s*2.023),p(b,3.691,s*2.041),p(a,3.691,s*2.041),white,atlas,bulbs[2]);
      if(!m.near)continue;
      m.beam(p(a,3.696,s*2.042),p(b,3.696,s*2.042),.122,lemon);
      m.beam(p(a,2.892,s*1.97),p(b,2.892,s*1.97),.115,orange);
      if(i%2===0)m.beam(p(a,2.731,s*1.947),p(a,3.641,s*2.082),.113,gold);
    }
    m.face(p(a,3.413,-2.01),p(a,3.413,2.01),p(b,3.413,2.01),p(b,3.413,-2.01),clay);
  }
  for(const s of pair){
    m.beam(p(8.112*s,2.244,0),p(8.612*s,4.272,0),.693,gold,6);
    for(const v of pair)m.face(p(8.2*s,1.758,0),p(8.2*s,2.672,v*1.914),p(8.2*s,3.611,v*2.033),p(8.2*s,3.611,0),red);
    if(m.near)for(const u of [1.399,2.654,3.91,5.172,6.387]){
      const t=p(u,3.619,0)[1];
      m.box(u*s,0,.691,3.32,t-.213,t+.191,creamYellow);
      m.box((u+.247)*s,0,.135,3.281,t+.128,t+.669,red);
    }
  }
}
function pendulum(m,h){
  const k=h+19.018;
  circle(m,0,0,12.833,h+.846,0x6a99a7,sky);
  for(const s of pair){
    for(const u of pair){
      triangleLeg(m,u*10.405,s*6.404,h+.834,k,s*1.834,creamYellow);
      if(m.near)m.box(u*10.374,s*6.418,1.528,1.312,h+.724,h+1.423,lemon);
    }
    m.beam([0,k,s*2.373],[0,k,s*1.449],1.896,red,m.near?12:7);
    m.beam([0,k,s*1.162],[0,h+6.294,s*.583],.584,orange,7);
  }
  m.beam([0,k,-2.415],[0,k,2.415],1.046,iron,7);
  m.disc(0,0,1.333,h+4.518,h+6.99,ivory,12);
  m.moving([0,h+4.721,0],[0,1,0],-9.4,()=>{
    wheel(m,[0,h+4.721,0],0,5.173,.764,24,red,2);
    if(m.near)for(let i=0;i<10;i++){
      m.beam(point(0,0,1.111,i*PI*.2,h+6.417),point(0,0,3.752,i*PI*.2,h+4.691),.184,gold);
    }
  });
}
function tripleRide(m,h){
  circle(m,0,0,10.218,h+.771,tint(blue,.91),sky);
  m.ring(0,0,2.034,2.034,h+.732,1.287,1.287,h+3.099,orange,12);
  m.ring(0,0,1.371,1.371,h+2.932,.566,.566,h+5.354,creamYellow,12);
  m.moving([0,h+2.392,0],[0,1,0],13.6,()=>{
    for(let i=0;i<3;i++)m.frame(0,0,TAU*i/3,()=>{
      const y=h+[2.127,3.421,4.891][i];
      m.beam([0,h+2.392,0],[6.009,y-.423,0],.756,ivory,6);
      for(const s of pair)m.beam([0,h+4.445,s*.494],[6.003,y-.37,s*.837],.195,gold);
      wheel(m,[6.022,y,0],.127,3.245,.457,12,[teal,blue,rose][i],i*2);
      post(m,6.022,0,.584,y-.011,y+.745,ivory);
      m.ring(6.022,0,1.127,1.127,y+.674,.186,.186,y+1.349,red,12);
    });
  });
}
// A centripetal-looking rail made from cubic spans with shared tangents.
// Each sample stores a cross-section perpendicular to the centreline.
function curve(points,n,loop=false){
  const out=[],len=points.length,at=i=>points[loop?(i+len)%len:min(len-1,max(0,i))];
  for(let i=0;i<(loop?len:len-1);i++){
    const p=at(i-1),a=at(i),b=at(i+1),q=at(i+2);
    for(let j=0;j<n;j++){
      const t=j/n,v=1-t;
      out.push(a.map((x,k)=>x*v*v*(1+2*t)+b[k]*t*t*(1+2*v)+
        .5*(b[k]-p[k])*v*v*t-.5*(q[k]-x)*t*t*v));
    }
  }
  if(!loop)out.push(points[len-1]);
  return out.map(([x,y,z],i)=>{
    const prev=out[i?i-1:loop?out.length-1:i],next=out[i+1]||out[loop?0:i];
    const dx=next[0]-prev[0],dy=next[1]-prev[1],dz=next[2]-prev[2];
    const len=hypot(dx,dz),r=hypot(len,dy),a=dx/len,b=dz/len;
    return (s=0,d=0)=>[x+b*s-a*d*dy/r,y+d*len/r,z-a*s-b*d*dy/r];
  });
}
function coaster(m,h){
  const points=[[9,2.418,0],[9,2.418,9.941],[8.246,2.881,16.136],[4.48,3.319,20.267],
    [-1.66,3.63,21.267],[-7.583,3.782,18.083],[-9.574,4.826,11.655],[-9.616,8.19,3.74],
    [-9.47,16.473,-11.03],[-7.565,18.11,-17.553],[-2.87,18.52,-21.269],
    [3.473,18.247,-20.357],[7.126,17.3,-15.884],[7.323,15.137,-6.731],[6.552,12.938,5.314],
    [4.67,12.172,10.211],[-.665,11.176,12.24],[-5.147,10.415,9.314],[-6.472,9.674,4.049],
    [-4.129,8.473,-.067],[.98,7.751,-1.74],[5.886,6.871,.585],[6.637,6.094,5.934],
    [3.863,5.671,11.277],[-.761,5.113,12.206],[-5.361,4.226,8.265],[-5.841,4.132,.771],
    [-4.92,5.278,-9.322],[-3.829,5.849,-14.041],[-.213,5.821,-15.831],[3.831,5.527,-14.572],
    [7.888,3.119,-8.853]];
  const n=m.near?4:2;
  const rail=curve(points.map(([x,y,z])=>[x,y+h,z]),n,true);
  m.box(0,0,24.721,46.713,h-2.168,h+1.087,steel,0,1,1,0x709569);
  if(m.near){
    m.box(0,0,24.881,46.893,h+.818,h+1.043,pearl);
    for(const u of row(24.721,12))panel(m,u,23.413,1.945,h-.722,1.482,cream,prismTile);
  }
  m.rect(0,0,24.721,46.713,h+2.494);
  edges(rail,(a,b,i)=>{
    for(const s of pair){
      m.beam(a(s*.686),b(s*.686),.228,orange,m.near?6:4);
      if(m.near){
        m.beam(a(s*.497,-.472),b(s*.497,-.472),.124,lemon);
        if(i%2===0)m.beam(a(s*.718),b(s*.498,-.477),.103,orange);
      }
    }
    if(m.near || i%2===0)m.beam(a(-.741),a(.741),.144,lemon);
  });
  for(const [i,x,z] of [[0,9,0],[1,9,10],[3,4.48,20.27],[5,-7.58,18.08],[6,-9.57,11.66],
    [7,-9.62,3.74],[8,-9.47,-11.03],[9,-7.57,-17.55],[10,-2.87,-21.27],[11,3.47,-20.36],
    [12,10.78,-16.81],[13,10.893,-6.731],[14,11.408,5.33],[15,4.671,15.28],[16,-.665,15.286],
    [17,-7.934,9.314],[19,-2.441,1.875],[20,.98,-1.74],[21,4.011,-1.53],[23,3.863,11.277],
    [25,-5.361,8.265],[27,-4.92,-9.322],[29,-.213,-15.831],[31,7.888,-8.85]]){
    const [u,t,v]=rail[i*n](0,-.58);
    m.beam([x,h+1.06,z],[x,t,z],.499,navy,m.near?8:4);
    if(hypot(x-u,z-v)>.4){
      m.beam([x,t,z],[u,t,v],.364,navy);
      if(m.near)m.beam([x,t-1.789,z],[u,t,v],.212,navy);
    }
    if(m.near)post(m,x,z,.512,h+1.053,h+1.412,grey);
  }
  m.box(11.345,3.152,2.163,13.465,h+1.031,h+2.711,stone);
  m.box(11.027,3.152,3.188,13.547,h+5.611,h+5.965,teal);
  for(const v of [-2.774,2.858,9.132])post(m,11.904,v,.131,h+2.686,h+5.675,white);
  if(!m.near)return;
  for(const s of pair){
    m.frame(s*12.304,0,PI/2,()=>guard(m,46.634,h+1.085,sky,1.943));
    m.frame(0,s*23.324,0,()=>guard(m,24.57,h+1.085,sky,1.943));
  }
  for(let i=0;i<4;i++){
    const z=.862+i*2.127;
    m.box(9,z,1.73,1.961,h+2.563,h+3.07,i%2?gold:red);
    for(const s of pair)m.frame(9+s*.397,z,0,()=>seat(m,.745,h+3.059,blue));
  }
}

function arcade(m,h){
  const w=15.586,d=39.666;
  m.box(0,0,w,d,h-2.066,h+8.092,ivory);
  m.rect(0,0,w,d,h+8.35);
  m.box(0,0,w+.973,d+.973,h+7.941,h+8.476,teal);
  m.box(0,0,w+.674,d+.674,h+4.188,h+4.689,cream);
  for(const s of pair){
    for(const [x,z,a,b] of [[s*w*.5,0,-s*PI*.5,d],[0,s*d*.5,s>0?0:PI,w]])m.frame(x,z,a,()=>{
      const count=round(b/4.273);
      for(const [i,u] of row(b,count).entries()){
        m.frame(u,0,0,()=>{
          const y=h-.04*u*sin(a)-z*.04;
          if(i===1 || i===count-2)doors(m,0,0,b/count-.632,y+.063,3.116,3);
          else windows(m,b/count-.459,y+.586,2.541,3);
          windows(m,b/count-.551,h+5.148,1.941,3);
          panel(m,0,.519,b/count-.038,h+8.118,.203,white,glow[i%7]);
          if(m.near){
            m.box(b/count*.5,.137,.237,.371,y-.158,h+7.946,pearl);
            panel(m,0,.368,b/count-.143,h+4.664,.331,white,bulbs[i%7]);
          }
        });
      }
    });
  }
}
function kiosks(m,h){
  const n=8;
  m.disc(0,0,6.428,h-.911,h+3.981,ivory,n);
  m.block(each(n,i=>[6.428*cos(i*PI/4),6.428*sin(i*PI/4)]),h+4.406);
  m.ring(0,0,7.836,7.836,h+3.78,3.137,3.137,h+5.231,teal,n);
  m.ring(0,0,3.178,3.178,h+5.219,.126,.126,h+6.417,ivory,n);
  if(!m.near)return;
  for(let i=0;i<n;i++)m.frame(0,0,PI/8+i*PI/4,()=>{
    m.frame(0,5.956,0,()=>windows(m,4.381,h+1.19,1.82,4));
    panel(m,0,6.062,4.664,h+3.19,.423,white,stripe);
    m.box(0,6.146,4.613,.614,h+1.032,h+1.201,stone);
    m.face([-2.917,h+3.814,7.256],[2.917,h+3.814,7.256],
      [1.991,h+4.463,5.327],[-1.991,h+4.463,5.327],i%2?pearl:sky);
  });
}
function bumperHall(m,h){
  const w=19.246,d=27.953;
  m.box(0,0,w,d,h-1.426,h+.781,grey,0,1,1,iron);
  m.rect(0,0,w,d,h+2.383);
  m.box(0,0,w+.588,d+.617,h+5.646,h+6.379,navy);
  m.box(0,0,w+.716,d+.728,h+6.269,h+6.563,teal);
  for(const s of pair){
    for(const [x,z,a,b] of [[s*w*.5,0,-s*PI*.5,d],[0,s*d*.5,s>0?0:PI,w]])m.frame(x,z,a,()=>{
      const n=round(b/4.152);
      for(let j=0;j<n;j++){
        post(m,b*(j/n-.5),-.108,.151,h+.682,h+5.862,ivory);
        panel(m,b*((j+.5)/n-.5),.328,b/n-.156,h+5.884,.247,white,bulbs[j%7]);
      }
      if(m.near)guard(m,b-.216,h+.816,sky,1.031);
    });
  }
  if(!m.near)return;
  for(const x of row(w,7))m.box(x,0,.06,d,h+5.446,h+5.657,pearl);
  for(const z of row(d,9))m.box(0,z,w,.073,h+5.209,h+5.518,steel);
  for(let i=0;i<17;i++){
    const x=-7.02+(i%5)*3.594+sin(i*.82)*.582,z=-11.881+Math.floor(i/5)*5.276+cos(i*3.883)*1.125;
    m.frame(x,z,i*2.894,()=>{
      m.ring(0,0,.934,1.347,h+.824,.986,1.379,h+1.159,ink,10);
      m.ring(0,0,.864,1.256,h+1.138,.691,.911,h+1.516,candy[i%7],10);
      m.box(0,-.436,1.046,.307,h+1.422,h+1.943,iron);
      m.beam([.604,h+1.32,-.681],[.604,h+5.268,-.681],.046,grey);
      for(const s of pair)panel(m,s*.451,1.137,.288,h+1.169,.167,white,glow[7]);
    });
  }
}
function parkPath(m,a,b,w,c){
  const [x,z]=a,[u,v]=b,r=w/(2*hypot(u-x,v-z)),dx=(v-z)*r,dz=(x-u)*r;
  const q=([x,z],s)=>[x+s*dx,hill(z+s*dz)+.121,z+s*dz];
  m.wall(q(a,-1),q(a,1),q(b,-1),q(b,1),c,TEX.paving,w/1.617,hypot(u-x,v-z)/1.751);
}
export function kaesonPark(m){
  const path=[[-18.482,159.706],[-16.409,32.867]];
  const upper=[[-16.391,4.272],[-11.76,-113.647],[-13.419,-124.121],[-9.081,-160.116],[-6.642,-175.972]];
  const loop=each(28,i=>[-14.097+14.334*cos(i*PI/14),18.426+14.334*sin(i*PI/14)]);
  parkPath(m,...path,10.711,cream);
  parkPath(m,[-11.76,-113.647],[19,-112.98],5.346,sand);
  parkPath(m,[-13.419,-124.121],[-31,-134],4.834,sand);
  parkPath(m,[-14.502,-42.902],[-27.15,-42.21],4.622,sand);
  for(let i=1;i<upper.length;i++)parkPath(m,upper[i-1],upper[i],8.357,cream);
  edges(loop,(a,b)=>parkPath(m,a,b,5.611,stone));
  const ride=(x,z,angle,fn)=>m.frame(x,z,angle,()=>fn(m,hill(z)));
  ride(-18.171,156.611,-.036,kaesonGate);
  ride(-13.73,16.76,0,fallTower);
  ride(-39.74,121.4,-.749,halfPipe);
  ride(-35.03,68.99,.231,tripleRide);
  ride(-.25,103,1.392,swingBoat);
  ride(-41.44,-95.48,.144,pendulum);
  ride(4.67,-146.78,.083,coaster);
  ride(3.81,-28.217,.052,arcade);
  ride(6.348,-67.31,.052,bumperHall);
  ride(-32.509,-60.288,.011,kiosks);
  ride(.241,68.482,.019,kiosks);
  for(const [x,z,h] of [[-47.314,146.324,9.2],[-36.167,139.153,8.646],[-27.933,102.775,8.313],[-45.079,95.071,8.915],
    [-39.556,86.514,8.58],[-42.831,51.314,11.345],[-31.538,47.258,8.922],[-32.157,33.074,9.95],[-37.81,29.764,11.35],
    [-35.158,15.292,8.339],[-34.372,-4.823,10.09],[-32.565,-11.657,8.456],[-25.359,-26.422,8.421],
    [5.869,143.874,7.645],[8.515,127.241,7.416],[13.946,114.731,9.518],[10.522,92.117,7.917],
    [9.932,79.392,8.475],[11.612,59.916,8.945],[2.736,49.771,9.179],[6.273,37.125,7.536],
    [8.427,21.84,8.672],[7.522,6.633,7.368],[16.28,-9.862,11.425],[17.261,-24.331,9.673],
    [21.319,-44.614,8.732],[23.451,-68.729,9.527],[21.606,-89.21,8.938],[5.67,-98.249,8.146],
    [-28.56,-76.294,8.552],[-23.742,-90.761,11.986],[-22.969,-107.229,10.276],
    [-32.168,-118.626,9.438],[-23.682,-126.598,11.89],[-19.616,-136.258,10.92],[-18.265,-146.59,10.76],
    [-24.741,-145.343,8.8],[28.335,-128.552,11.694],[26.147,-139.483,10.837],[26.116,-163.738,12.558]]){
    tree(m,x,z,hill(z),h,h*.324,sin(z)<-.522);
  }
  if(!m.near)return;
  for(const [x,z] of [[-26.724,148],[-9.695,146.962],[-25.574,132.245],[-10.524,121.964],[-24.661,110.172],
    [-10.812,84.251],[-24.048,75.541],[-9.884,53.321],[-24.127,41.74],[-8.137,37.651],[-31.454,23.298],
    [-7.731,-5.447],[-22.129,-17.175],[-7.749,-32.451],[-20.624,-52.008],[-7.261,-65.567],
    [-19.639,-74.524],[-6.774,-93.936],[-18.647,-106.114],[-19.862,-119.253],[-17.381,-152.117]]){
    const h=hill(z);
    streetLamp(m,x,z,h,5.253);
    if(z>32 || z<0){
      m.box(x,z,1.456,1.448,h-.419,h+.437,cream);
      m.rect(x,z,1.456,1.448,h+.568);
      bush(m,x,z,h+.343,.766,.691);
    }
  }
}

const facade=0x94c6e4;

// Munsu Water Park. Pool shorelines and building parts simplified from
// OpenStreetMap way geometry in site coordinates. The two river sections
// meet below the rock garden. The footbridges cross both coping strips.
const basins=[
  [592782242,[
    [-70.12,-3.25],[-68.61,1.69],[-65.49,6.81],[-60.87,11.8],[-53.4,15.47],[-42.13,16.0],[-34.39,17.46],
    [-28.98,19.35],[-20.72,24.12],[-18.44,26.76],[-17.01,30.14],[-16.29,33.75],[-17.72,39.39],[-17.85,41.05],
    [-17.1,42.53],[-15.69,43.45],[-14.0,43.55],[-12.47,42.81],[-11.53,41.43],[-11.74,37.74],[-9.58,36.75],
    [-7.23,42.19],[-5.79,47.49],[-4.48,55.78],[-1.99,63.52],[2.79,70.06],[7.66,74.45],[15.0,78.56],
    [23.34,80.02],[31.8,78.66],[39.5,75.54],[45.77,70.25],[50.64,64.23],[53.25,56.41],[53.85,51.96],
    [53.61,48.26],[52.54,43.33],[50.52,37.55],[46.25,30.42],[48.58,28.66],[49.69,29.95],[51.31,30.51],
    [53.0,30.2],[54.32,29.1],[54.91,27.51],[54.61,25.85],[53.5,24.57],[50.04,23.04],[45.85,20.31],
    [44.74,18.48],[43.81,15.2],[43.75,12.13],[46.48,7.17],[48.63,4.68],[58.38,-3.93],[62.2,-9.15],
    [63.14,-11.37],[64.48,-17.76],[65.63,-25.95],[61.71,-25.84],[60.32,-17.96],[57.66,-11.34],[54.67,-7.29],
    [45.03,1.17],[42.37,4.23],[38.85,10.68],[37.84,18.11],[40.02,29.14],[40.99,31.74],[45.82,39.49],
    [48.58,49.01],[48.79,51.86],[48.29,55.38],[46.24,61.95],[42.13,66.81],[36.89,71.37],[30.45,73.89],
    [23.4,75.11],[16.78,73.95],[10.71,70.47],[6.6,66.74],[2.51,61.28],[0.48,54.65],[-0.79,46.43],
    [-2.39,40.56],[-4.88,34.78],[-8.65,29.12],[-12.87,24.23],[-17.88,19.96],[-26.86,14.8],[-32.99,12.65],
    [-41.48,11.06],[-52.03,10.53],[-57.71,7.75],[-61.36,3.8],[-63.91,-0.37],[-65.01,-4.02],[-64.61,-19.78],
    [-63.34,-25.11],[-58.74,-31.53],[-52.45,-36.38],[-44.98,-38.12],[-22.1,-38.64],[-9.45,-40.37],[7.36,-47.06],
    [17.37,-52.75],[22.57,-55.05],[25.98,-55.72],[32.2,-55.72],[32.47,-59.6],[26.03,-59.67],[21.08,-58.75],
    [15.76,-56.45],[2.04,-48.21],[0.83,-48.79],[0.19,-52.0],[-1.17,-53.34],[-3.05,-53.82],[-4.93,-53.33],
    [-11.38,-46.93],[-17.3,-44.2],[-25.95,-43.43],[-45.58,-43.07],[-54.62,-40.93],[-58.87,-38.16],[-62.46,-34.91],
    [-67.95,-27.25],[-69.16,-23.99],[-69.69,-20.21]
  ]],
  [592782247,[
    [32.2,-55.72],[40.97,-54.14],[47.87,-51.16],[53.17,-46.49],[58.26,-39.88],[60.73,-34.85],[61.71,-25.84],
    [65.63,-25.95],[64.72,-36.0],[61.77,-42.0],[56.21,-49.21],[50.13,-54.56],[42.22,-57.98],[32.47,-59.6]
  ]],
  [592782248,[
    [67.94,18.97],[89.2,18.87],[89.26,5.9],[68.01,6.0]
  ]],
  [592782249,[
    [67.75,81.42],[89.33,81.18],[89.22,31.48],[67.65,31.72]
  ]],
  [592782250,[
    [-74.06,-53.9],[-71.18,-50.15],[-64.45,-55.12],[-67.32,-58.87]
  ]],
  [627407823,[
    [-5.94,21.3],[-4.79,23.24],[-2.97,24.58],[-0.75,25.14],[1.53,24.83],[3.53,23.67],[4.87,23.48],
    [5.51,23.92],[6.67,26.94],[8.07,27.88],[9.76,28.01],[11.31,27.29],[12.29,25.92],[15.43,25.56],
    [15.02,23.21],[17.48,21.74],[19.29,19.55],[20.23,16.89],[20.18,14.09],[19.17,11.48],[17.29,9.38],
    [15.78,8.57],[13.78,5.26],[12.86,4.45],[11.25,3.87],[8.34,4.39],[7.24,4.16],[5.38,2.14],
    [3.69,1.5],[1.89,1.78],[0.47,2.9],[-0.52,5.51],[-2.98,8.03],[-3.7,11.11],[-6.03,13.1],
    [-4.26,15.09],[-5.66,16.89],[-6.25,19.06]
  ]],
  [627407824,[
    [4.56,-31.59],[5.87,-27.32],[7.78,-22.97],[12.32,-16.39],[15.14,-13.05],[22.42,-6.6],[28.61,-2.77],
    [31.49,-1.45],[35.88,-0.24],[36.97,0.04],[38.3,-0.27],[38.25,-7.82],[39.49,-14.99],[40.79,-19.26],
    [43.12,-23.69],[49.63,-30.88],[49.82,-32.14],[49.33,-32.85],[48.43,-32.66],[46.76,-33.67],[40.15,-38.53],
    [38.54,-40.42],[37.22,-44.11],[36.43,-44.53],[32.78,-41.73],[24.93,-36.78],[23.04,-35.98],[16.69,-34.23],
    [8.95,-33.44],[4.56,-33.58]
  ]],
  [627407826,[
    [9.71,59.46],[10.78,62.05],[12.56,64.25],[14.9,65.85],[17.62,66.73],[20.48,66.84],[24.12,65.65],
    [26.36,66.53],[28.64,66.84],[29.42,64.15],[31.04,64.21],[34.19,63.42],[36.99,61.81],[39.23,59.48],
    [40.7,56.64],[41.31,53.52],[40.99,50.37],[39.78,47.44],[38.47,45.83],[38.78,42.76],[38.43,40.08],
    [36.99,38.13],[32.8,37.5],[29.94,34.64],[27.44,32.9],[25.7,32.38],[24.56,34.07],[21.1,33.89],
    [17.95,34.68],[15.15,36.29],[12.92,38.62],[11.44,41.46],[10.83,44.58],[11.15,47.73],[9.44,49.61],
    [11.49,51.16],[9.96,53.91],[9.42,56.67]
  ]],
  [627407827,[
    [18.94,-69.62],[35.45,-68.43],[36.71,-83.22],[20.2,-84.41]
  ]],
  [627407828,[
    [-25.53,-3.83],[-24.77,-1.59],[-23.31,0.28],[-21.3,1.57],[-18.97,2.16],[-16.56,1.97],[-14.33,1.03],
    [-12.53,-0.57],[-11.36,-2.65],[-10.93,-4.98],[-11.3,-7.31],[-12.43,-9.4],[-14.19,-11.0],[-16.39,-11.96],
    [-18.8,-12.16],[-21.15,-11.57],[-23.18,-10.29],[-24.68,-8.43],[-25.5,-6.2]
  ]],
  [627407829,[
    [-18.36,-23.37],[-17.64,-21.78],[-16.43,-20.52],[-14.87,-19.71],[-13.11,-19.43],[-11.36,-19.73],[-9.79,-20.57],
    [-8.58,-21.84],[-7.85,-23.45],[-7.68,-25.17],[-8.09,-26.87],[-9.03,-28.32],[-10.41,-29.41],[-12.09,-30.0],
    [-13.9,-30.01],[-15.63,-29.45],[-17.07,-28.35],[-18.08,-26.86],[-18.53,-25.14]
  ]],
  [627407830,[
    [-38.24,-19.23],[-37.19,-16.56],[-35.31,-14.38],[-32.81,-12.92],[-29.94,-12.32],[-27.04,-12.66],[-24.38,-13.9],
    [-22.27,-15.91],[-20.93,-18.47],[-20.49,-21.3],[-21.01,-24.12],[-22.43,-26.61],[-24.6,-28.51],[-27.29,-29.63],
    [-30.29,-29.83],[-33.19,-29.04],[-35.67,-27.36],[-37.46,-24.98],[-38.35,-22.17]
  ]],
  [627407831,[
    [-29.94,-12.32],[-27.36,-9.76],[-25.88,-12.47],[-25.26,-11.52],[-23.18,-10.29],[-21.15,-11.57],[-18.8,-12.16],
    [-16.39,-11.96],[-14.19,-11.0],[-12.43,-9.4],[-13.53,-12.23],[-13.23,-15.53],[-12.0,-17.97],[-8.58,-21.84],
    [-9.79,-20.57],[-11.36,-19.73],[-13.11,-19.43],[-14.87,-19.71],[-16.43,-20.52],[-17.96,-22.48],[-20.59,-21.85],
    [-20.93,-18.47],[-22.27,-15.91],[-24.38,-13.9],[-27.04,-12.66]
  ]],
  [627407832,[
    [-38.39,-13.42],[-37.75,-11.4],[-36.08,-9.23],[-34.45,-8.19],[-32.37,-7.52],[-30.55,-7.79],[-28.0,-9.02],
    [-27.36,-9.76],[-29.94,-12.32],[-32.81,-12.92],[-35.31,-14.38],[-38.18,-14.29]
  ]],
  [627407833,[
    [-39.97,-18.63],[-38.18,-14.29],[-35.31,-14.38],[-37.19,-16.56],[-38.24,-19.23],[-38.35,-22.17],[-37.46,-24.98],
    [-38.93,-23.79],[-39.79,-22.1],[-40.18,-20.34]
  ]],
  [627411785,[
    [-94.18,-4.04],[-77.66,-4.12],[-77.51,-34.27],[-94.05,-34.2]
  ]],
  [627413705,[
    [-65.38,36.9],[-64.61,38.91],[-62.97,40.88],[-60.72,42.17],[-58.15,42.63],[-55.57,42.21],[-53.29,40.95],
    [-51.57,39.0],[-50.63,36.6],[-50.58,34.04],[-51.42,31.64],[-53.06,29.65],[-55.3,28.35],[-57.86,27.88],
    [-60.44,28.3],[-62.4,29.28],[-63.98,30.79],[-65.06,32.66],[-65.54,34.77]
  ]],
  [627413707,[
    [-40.93,55.26],[-40.15,57.26],[-38.51,59.23],[-36.26,60.52],[-33.69,60.99],[-31.12,60.56],[-28.83,59.3],
    [-27.11,57.36],[-26.17,54.96],[-26.13,52.4],[-26.96,49.99],[-28.6,48.01],[-30.84,46.71],[-33.41,46.24],
    [-35.99,46.65],[-37.94,47.64],[-39.53,49.14],[-40.6,51.02],[-41.08,53.12]
  ]],
  [627413710,[
    [-64.61,38.91],[-63.9,40.73],[-62.63,42.27],[-62.45,45.62],[-57.16,48.26],[-59.46,52.09],[-58.0,53.06],
    [-55.56,50.09],[-55.18,50.42],[-59.0,55.28],[-56.86,57.25],[-51.93,53.39],[-51.52,53.87],[-54.01,55.78],
    [-53.08,57.23],[-49.53,54.79],[-46.91,59.02],[-44.78,63.41],[-30.01,63.61],[-29.36,62.91],[-29.96,59.93],
    [-31.12,60.56],[-33.69,60.99],[-36.26,60.52],[-38.51,59.23],[-40.15,57.26],[-40.93,55.26],[-41.08,53.12],
    [-40.6,51.02],[-39.53,49.14],[-37.94,47.64],[-35.99,46.65],[-33.94,46.32],[-33.45,42.8],[-34.46,38.62],
    [-35.65,36.68],[-39.25,33.32],[-43.81,32.06],[-46.92,32.35],[-46.31,33.76],[-46.85,33.93],[-48.44,30.31],
    [-51.42,31.64],[-50.58,34.04],[-50.63,36.6],[-51.57,39.0],[-53.29,40.95],[-55.57,42.21],[-58.15,42.63],
    [-60.72,42.17],[-62.97,40.88]
  ]],
  [627413714,[
    [72.7,-52.07],[81.11,-52.38],[80.77,-64.47],[72.36,-64.16]
  ]],
  [627413716,[
    [81.86,-11.93],[89.55,-12.14],[89.38,-22.04],[81.69,-21.85]
  ]],
  [627537813,[
    [-22.7,-59.53],[-21.69,-57.53],[-20.1,-56.02],[-18.11,-55.1],[-15.9,-54.86],[-13.73,-55.33],[-11.82,-56.45],
    [-10.37,-58.11],[-9.55,-60.13],[-9.43,-62.3],[-10.03,-64.39],[-11.27,-66.17],[-13.05,-67.45],[-15.16,-68.11],
    [-17.38,-68.07],[-19.53,-67.29],[-21.31,-65.86],[-22.51,-63.94],[-22.99,-61.74]
  ]],
  [1222964780,[
    [-40.49,-75.1],[-14.64,-75.34],[-14.64,-82.94],[-40.49,-82.71]
  ]],
];
const poolHalls=[
  [1222964697,10,facade,[
    [-141.07,110.21],[-129.53,110.2],[-129.57,113.77],[-134.07,117.22],[-132.32,118.94],[-135.22,122.37],[-137.39,126.29],
    [-132.05,128.45],[-133.06,131.63],[-133.42,134.94],[-133.12,138.25],[-132.15,141.42],[-130.57,144.36],[-128.43,146.92],
    [-125.83,149.02],[-122.84,150.58],[-119.6,151.55],[-116.22,151.86],[-112.84,151.53],[-109.58,150.56],[-107.4,155.81],
    [-103.39,153.7],[-99.86,150.89],[-98.11,152.61],[-91.3,147.58],[-85.27,144.39],[-78.81,142.16],[-72.09,140.95],
    [-10.61,140.7],[-6.13,140.2],[-1.86,138.74],[1.97,136.4],[5.19,133.28],[7.61,129.54],[9.14,125.38],
    [9.68,120.99],[9.22,116.61],[7.76,112.45],[5.39,108.72],[2.24,105.6],[-1.56,103.27],[-5.8,101.81],
    [-10.27,101.33],[-14.75,101.82],[-19.02,103.28],[-23.64,103.29],[-23.36,70.66],[-51.81,70.7],[-55.82,66.81],
    [-56.32,65.24],[-58.82,60.73],[-62.19,56.77],[-66.28,53.56],[-72.31,50.81],[-87.47,36.1],[-87.14,-2.04],
    [-103.83,-2.01],[-103.78,-7.81],[-126.69,-7.57],[-127.06,-9.07],[-128.54,-10.83],[-130.68,-11.78],[-133.03,-11.73],
    [-135.14,-10.68],[-136.58,-8.85],[-136.88,-7.46],[-144.59,-7.38],[-144.54,30.44],[-147.91,30.47],[-147.93,44.41],
    [-149.32,46.42],[-149.5,47.53],[-149.15,49.51],[-147.97,52.58],[-140.72,69.51]
  ]],
  [627411778,6,facade,[
    [-144.59,-7.38],[-136.88,-7.46],[-135.14,-10.68],[-130.68,-11.78],[-128.54,-10.83],[-126.69,-7.57],[-119.01,-7.64],
    [-119.96,-12.16],[-122.27,-15.57],[-127.56,-18.71],[-133.71,-19.35],[-137.86,-17.94],[-141.31,-15.24],[-143.64,-11.58]
  ]],
  [627411780,6,facade,[
    [-127.56,-18.71],[-122.27,-15.57],[-119.96,-12.16],[-119.01,-7.64],[-103.78,-7.81],[-103.52,-37.3],[-108.72,-40.49],
    [-111.97,-40.36],[-124.66,-46.27],[-128.06,-40.83]
  ]],
  [1222964628,6,facade,[
    [-155.6,53.68],[-154.6,57.14],[-140.89,89.23],[-140.72,69.51],[-149.15,49.51],[-147.89,40.43],[-152.48,43.59],
    [-154.5,46.62]
  ]],
  [627411774,3.5,facade,[
    [-119.09,-70.53],[-115.82,-65.48],[-112.89,-63.9],[-106.3,-64.06],[-101.31,-68.32],[-100.26,-74.69],[-103.63,-80.2],
    [-106.55,-81.78],[-112.69,-81.79],[-117.35,-78.55],[-118.75,-76.08]
  ]],
  [627411776,3,facade,[
    [-129.25,-68.45],[-126.97,-68.61],[-125.42,-64.53],[-118.0,-67.93],[-119.34,-73.32],[-117.35,-78.55],[-125.7,-81.44],
    [-126.97,-76.25],[-129.21,-76.24]
  ]],
  [1222964602,3,facade,[
    [-124.52,-81.03],[-117.35,-78.55],[-112.69,-81.79],[-107.84,-81.97],[-115.61,-91.7],[-121.23,-87.26]
  ]],
  [1222964603,3,facade,[
    [-123.74,-45.84],[-113.14,-40.87],[-108.94,-49.95],[-109.59,-63.41],[-112.89,-63.9],[-118.0,-67.93],[-124.47,-64.97],
    [-121.05,-57.07],[-120.63,-53.19]
  ]],
  [1222964668,10,facade,[
    [-23.64,103.29],[-8.37,101.53],[-8.12,72.06],[-10.92,70.03],[-23.36,70.66]
  ]],
  [627411804,6,clay,[
    [3.3,135.1],[70.73,135.03],[70.94,110.61],[6.63,110.68],[9.22,116.61],[9.14,125.38],[7.61,129.54]
  ]],
  [627411806,7,ivory,[
    [137.37,44.71],[157.75,44.66],[157.86,39.81],[156.22,39.79],[156.37,31.11],[139.28,31.06],[139.14,39.67],
    [137.46,39.66]
  ]],
  [627411812,10,facade,[
    [70.73,135.03],[83.04,135.02],[83.0,139.89],[152.01,139.81],[148.62,139.3],[143.15,135.39],[141.11,129.06],
    [143.26,122.73],[148.8,118.82],[155.59,118.81],[159.0,120.68],[159.25,89.9],[133.06,89.98],[132.93,105.57],
    [83.29,105.62],[83.25,110.59],[70.94,110.61]
  ]],
  [627411815,7,sky,[
    [91.46,103.97],[124.46,103.93],[124.61,86.68],[91.61,86.72]
  ]],
  [1110616526,14,pearl,[
    [129.57,81.13],[133.11,82.6],[131.37,84.9],[133.08,86.6],[131.35,88.29],[133.06,89.98],[160.48,89.4],
    [161.0,88.2],[159.27,86.51],[161.02,84.81],[159.3,82.51],[162.68,81.03],[161.9,78.64],[160.62,78.24],
    [162.7,76.76],[162.71,75.43],[160.64,73.97],[162.73,72.48],[162.74,71.16],[160.68,69.69],[161.96,69.29],
    [162.77,66.9],[160.7,65.42],[162.79,63.94],[162.01,61.56],[160.73,61.16],[162.81,59.66],[162.82,58.35],
    [160.75,56.88],[162.04,56.47],[162.85,54.08],[159.49,52.62],[161.24,49.74],[159.53,48.04],[161.27,46.34],
    [160.77,45.14],[132.13,45.23],[131.61,46.44],[133.34,48.13],[131.59,49.82],[133.31,52.69],[129.75,54.18],
    [129.73,55.5],[131.81,56.97],[129.72,58.45],[129.71,59.77],[131.77,61.24],[129.69,62.72],[129.68,64.05],
    [131.75,65.51],[129.66,67.0],[129.66,68.32],[131.72,69.79],[130.44,70.19],[129.63,72.58],[131.7,74.06],
    [129.61,75.54],[129.6,76.86],[131.66,78.32],[130.38,78.74]
  ]],
  [1222964700,9,facade,[
    [104.24,-23.65],[107.7,-19.78],[107.69,-7.84],[116.47,-7.91],[116.49,-21.1],[118.25,-19.06],[119.42,-20.21],
    [121.52,-26.76],[118.79,-33.08],[116.5,-31.41],[116.51,-44.91],[107.73,-44.84],[107.71,-32.59],[104.25,-28.67]
  ]],
];

const cuba=0x50c4d9,foam=0xc9edf1,brick=0xc4866d,bisque=0xd8ac90,fern=0x65a462;
function surface(m,poly,y,c,patch){
  const X=poly.map(([x])=>x),Z=poly.map(([,z])=>z);
  const x0=min(...X),z1=max(...Z),w=max(...X)-x0,d=z1-min(...Z);
  const t=i=>[X[i],y,Z[i]];
  const v=i=>[patch[0][0]+(patch[1][0]-patch[0][0])*(X[i]-x0)/w,
    patch[0][1]+(patch[3][1]-patch[0][1])*(z1-Z[i])/d];
  for(const [a,b,f] of ShapeUtils.triangulateShape(poly.map(([x,z])=>new Vector2(x,z)),[])){
    m.tri(t(a),t(b),t(f),c,atlas,[v(a),v(b),v(f)]);
  }
}
function fillPools(m){
  const rims=new Set();
  for(const [id,poly] of basins){
    const river=id===592782242 || id===592782247;
    const h=river?.286:.261;
    surface(m,poly,h,river?0xd1f2e9:white,pools);
    m.block(poly,.757);
    edges(poly,([x,z],[u,v],i)=>{
      if(!m.near)return;
      const key=x<u || x===u&&z<v?[x,z,u,v].join(','):[u,v,x,z].join(',');
      if(rims.has(key))return;
      rims.add(key);
      const len=hypot(u-x,v-z);
      if(river && len<4.167 && (x>60 && z>-26 && z<-24 || x>32 && x<33 && z<-55))return;
      const a=(v-z)/len,b=(x-u)/len;
      const p=(x,z,y)=>[x+.133*a,y,z+.133*b],q=(x,z,y)=>[x-.133*a,y,z-.133*b];
      m.face(p(x,z,-.166),p(u,v,-.166),p(u,v,.456),p(x,z,.456),sky);
      m.face(p(x,z,.456),p(u,v,.456),q(u,v,.456),q(x,z,.456),ivory);
      m.face(q(x,z,-.057),q(u,v,-.057),q(u,v,.456),q(x,z,.456),0x8599ab);
      if(!river || i%2)return;
      m.beam(p(x,z,.454),p(u,v,.454),.061,white);
    });
  }
}
function poolBridge(m,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const len=hypot(dx,dz),run=(len-2.016)/2,w=3.626,h=1.939;
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(-dx,dz),()=>{
    pad(m,0,0,w,2.016,h,bisque,.873);
    for(const s of pair){
      m.frame(0,0,s>0?0:PI,()=>{
        const n=11;
        for(let i=0;i<n;i++){
          const y=h*(n-i)/12,z=1.008+run*(i+.5)/n;
          if(m.near){
            pad(m,0,z,w,run/n,y,i%2?bisque:0xe4bb96,y-.279);
            panel(m,0,z+run/(2*n)+.014,w-.151,y-.057,.044,ivory);
          }
        }
        if(!m.near){
          m.face([-w/2,h,1.008],[w/2,h,1.008],[w/2,.02,len/2],[-w/2,.02,len/2],bisque);
        }
        m.box(0,1.417+run*.898,w,.752,-.203,.157,pearl);
      });
      const x=s*1.827;
      const pt=(t,d,v=0)=>{
        const f=abs(t),q=1-f*f;
        return [x+s*v,.046+q*(h+.162-.373*f)+d,t*len*.5];
      };
      const segments=m.near?18:8;
      for(let i=0;i<segments;i++){
        const u=i*2/segments-1,v=(i+1)*2/segments-1;
        m.face(pt(u,-.861),pt(v,-.861),pt(v,.106),pt(u,.106),pearl);
        if(!m.near){
          m.face(pt(u,.519),pt(v,.519),pt(v,.824),pt(u,.824),ivory);
          continue;
        }
        m.beam(pt(u,.782),pt(v,.782),.219,ivory,5);
        m.face(pt(u,.048,.027),pt(v,.048,.027),pt(v,.202,.027),pt(u,.202,.027),sky);
        m.beam(pt(u,.051),pt(u,.725),.136,ivory);
        m.beam(pt(u,.434),pt(v,.434),.084,pearl);
      }
      m.rect(x,0,.177,len,h+1.639);
      for(const s of pair){
        m.box(x,s*(len*.5-.16),.361,.423,-.152,1.247,pearl);
        m.box(x,s*(len*.5-.16),.42,.47,1.226,1.352,white);
      }
    }
  });
}
function poolCrossings(m){
  for(const [x,z,u,v] of [[37.5,6,48.3,11.6],[-28.1,-46.6,-27.7,-34.8],
    [-34.6,9.1,-36.9,20.7],[34.9,69.6,41.2,79.7]])poolBridge(m,[x,z],[u,v]);
}
// A fifth raised walkway winds over the two tunnels of the rockery.
// Continuous landings at each bend keep the entrances off the water.
function cliffWalk(m){
  const path=[[22.922,-45.557],[25.263,-51.637],[32.998,-52.021],[36.011,-56.413],[40.827,-58.79],
    [45.488,-58.456],[51.479,-55.209],[57.646,-49.511],[62.346,-41.972],[63.588,-37.331],
    [63.271,-32.25],[61.015,-30.951],[54.838,-33.087],[52.614,-29.561],[55.057,-21.19],[53.246,-17.071]];
  const h=5.831,w=2.637;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],rise=i<=2||i>=14;
    const up=i<=2;
    span(m,a,b,len=>{
      if(rise){
        const n=i===1||i===15?14:20;
        const y=i===1||i===15?0:14*h/34;
        const t=y+h*n/34;
        if(!m.near){
          const p=[-len/2,up?y:t,-w/2],q=[len/2,up?t:y,-w/2];
          m.face(p,q,[q[0],q[1],w/2],[p[0],p[1],w/2],cream);
          for(const s of pair)m.face([p[0],p[1],s*w/2],[q[0],q[1],s*w/2],[q[0],-.015,s*w/2],[p[0],-.015,s*w/2],stone);
          return;
        }
        for(let j=0;j<n;j++){
          const u=(j+.5)*len/n-len*.5,k=y+(up?j+1:n-j)*h/34;
          pad(m,u,0,len/n+.037,w,k,j%2?stone:granite);
          if(m.near)for(const s of pair)m.box(u,w*.49*s,len/n,.129,k-.013,k+.362,pearl);
        }
        for(const s of pair){
          const z=w*.49*s;
          const p=[-len/2,(up?y:t)+1.061,z],q=[len/2,(up?t:y)+1.061,z];
          m.beam(p,q,.141,ivory);
          m.rect(0,z,len-.236,.15,t+1.07);
          if(m.near)for(let j=0;j<=4;j++){
            const [x,k]=mix(p,q,j/4);
            m.box(x,z,.101,.137,k-.988,k,white);
          }
        }
      }else{
        pad(m,0,0,len+.237,w,h,stone,h-.594);
        for(const s of pair)m.frame(0,s*w*.5,0,()=>guard(m,len-.211,h,pearl));
      }
    });
  }
}
function crag(m,x,z,r,h,seed){
  const n=m.near?8:4,top=seed*.173;
  const strata=[[-.56,1.16,0x605f60],[h*.372,1,0x6d7071],[h*.816,.729,0x898f95],[h,.317,0xc6cdd3]];
  let before;
  for(const [j,[y,w,c]] of strata.entries()){
    if(j===1 && !m.near)continue;
    const pts=each(n,i=>{
      const a=TAU*i/n+top,s=w*r*(1+.177*sin(a*4.729+seed));
      return [x+s*cos(a)+.204*j*sin(seed),y+r*.137*cos(a*3.133+seed),z+s*sin(a)+.167*j*cos(seed)];
    });
    if(before)edges(pts,(a,b,i)=>{
      m.face(before[i],before[(i+1)%n],b,a,tint(c,1+.156*sin(i*5.416+top)));
      if(j===3)m.tri(a,b,[x,y+.396,z],0xd4dadd);
    });
    before=pts;
  }
  m.rect(x,z,1.768*r,1.768*r,h);
}
function waveCliff(m){
  cliffWalk(m);
  for(const [i,[x,z,r,h]] of [
    [29.273,-46.91,2.5,5.116],[32.106,-47.113,2.619,7.011],[36.942,-47.861,3.169,9.418],
    [40.539,-49.019,3.96,10.789],[44.882,-48.611,4.272,12.654],[49.0,-46.647,3.851,9.542],
    [50.732,-42.473,4.412,8.603],[52.305,-37.774,3.195,8.174],[54.818,-36.265,1.815,6.331],
    [28.615,-43.176,2.134,4.326],[27.061,-40.692,1.785,3.91],[23.719,-38.022,2.794,4.369],
    [21.652,-36.572,1.734,3.893],[18.524,-35.313,1.842,2.567],[16.22,-34.437,1.492,2.647],
    [47.358,-33.892,1.486,4.762],[45.338,-31.166,1.229,3.588],[44.21,-29.739,1.122,3.073],
    [36.721,-62.884,2.832,7.371],[42.437,-64.239,2.895,6.232],[46.523,-63.063,2.131,6.731],
    [53.351,-60.26,2.712,8.533],[57.778,-56.061,2.789,9.514],[62.311,-52.044,2.911,9.06],
    [65.038,-46.481,2.018,6.418],[67.39,-40.216,1.601,6.915],[67.751,-34.284,1.892,4.355],
    [56.748,-27.097,1.645,4.176],[59.731,-23.779,1.812,3.421],
  ].entries())crag(m,x,z,r,h,i*.815);
  m.frame(37.287,-36.541,.52,()=>{
    m.box(0,0,18.681,6.312,.113,5.678,sky,0,1,1,grey);
    for(const [i,u] of row(18.612,4).entries()){
      panel(m,u,3.176,4.649,1.799,3.621,white,wave);
      if(m.near){
        m.box(u,3.195,4.523,.243,.369,1.664,iron);
        for(const t of row(4.3,13))m.box(u+t,3.333,.105,.131,.331,1.626,steel);
        m.box(u,3.412,4.636,.591,5.427,5.667,ivory);
        const x=u+sin(i*3.883);
        m.ring(x,.767,1.498,1.771,5.598,.814,.876,6.378+sin(i)*.718,grey,7,pearl);
      }
    }
  });
  if(m.near)for(const [x,z,w] of [[29,-50.8,2],[51,-44,3],[61,-36,2],[55,-30,3]]){
    m.box(x,z,w,1.629,.043,5.283,grey);
  }
}

function skyPyramid(m){
  // Four truncated faces around a square ventilation cap. The lattice
  // tapers by rows, with roughly square glass bays even near the ridge.
  const side=t=>20.577-18.929*t;
  m.box(0,0,41.448,40.49,9.884,10.494,cream);
  for(let j=0;j<4;j++)m.frame(0,0,PI*j/2,()=>{
    const p=(u,t,offset=0)=>[u*side(t),10.414+19.586*t,side(t)*(j%2?1:.982)+offset];
    const rows=m.near?6:2;
    for(let r=0;r<rows;r++){
      const t=r/rows,v=(r+1)/rows,cols=max(1,round(2*side(v)/3.466));
      for(let i=0;i<cols;i++){
        const a=2*i/cols-1,b=2*(i+1)/cols-1;
        m.face(p(a,t),p(b,t),p(b,v),p(a,v),j===1?0xc3d1e1:0xddded6,atlas,prismTile);
        if(m.near && i>0)m.beam(p(a,t,.037),p(a,v,.037),.081,steel);
      }
      if(m.near)m.beam(p(-1,t,.046),p(1,t,.046),.096,steel);
    }
    m.beam(p(-1,0),p(-1,1),.471,pearl);
    m.frame(0,1.668,0,()=>{
      panel(m,0,.038,3.013,30.414,2.055,iron);
      if(m.near)for(let i=0;i<6;i++)panel(m,0,.089,3.001,30.471+i*.312,.122,steel);
    });
  });
  m.box(0,0,3.306,3.306,29.902,32.828,grey);
  m.box(0,0,3.713,3.713,32.748,33,pearl);
}
function munsuEntrance(m){
  const n=m.near?28:14;
  const arc=(i,r,h)=>{
    const t=(2*i/n-1)*1.337;
    return [r*sin(t),h,r*cos(t)];
  };
  for(let i=0;i<n;i++){
    const fill=abs((2*i+1)/n-1)>.384;
    const wall=(r,y,t,c,patch)=>m.face(arc(i,r,y),arc(i+1,r,y),arc(i+1,r,t),arc(i,r,t),c,patch?atlas:0,patch);
    const slab=(r,u,y,c)=>m.face(arc(i,r,y),arc(i+1,r,y),arc(i+1,u,y),arc(i,u,y),c);
    if(fill){
      wall(25.352,-.715,5.989,facade);
      slab(17.061,25.352,5.989,pearl);
      wall(25.394,.628,2.314,white,wave);
      const p=(j,r)=>{const [x,,z]=arc(j,r,0);return [x,z];};
      m.block([p(i,17),p(i+1,17),p(i+1,25.35),p(i,25.35)],6.298);
      if(m.near)wall(25.421,5.511,5.724,pearl);
    }else{
      slab(17.196,18.673,6.016,ivory);
      slab(24.201,25.321,6.016,ivory);
      slab(18.673,24.201,6.177,0x88bac6);
      if(m.near){
        m.beam(arc(i,18.653,6.064),arc(i,24.221,6.064),.112,blue);
        for(let u=0;u<=4;u++)m.beam(arc(i,18.617+1.398*u,6.042),arc(i+1,18.617+1.398*u,6.042),.109,0x4582ac);
        wall(25.344,6.337,6.506,stone);
      }
    }
    wall(25.346,5.982,6.812,pearl);
    wall(20.227,6.118,8.476,facade);
    slab(16.977,20.227,8.476,ivory);
    if(m.near){
      wall(20.265,7.812,8.149,cream);
      wall(17.294,8.475,9.902,sky);
    }
  }
  const half=1.337*(m.near?10:6)/n;
  for(const s of pair)m.frame(0,0,-s*half,()=>{
    const x=s*.082;
    m.box(x,20.993,.235,8.767,-.119,6.061,facade);
    m.rect(x,20.993,.235,8.767,6.061);
    m.box(x-s*.125,20.991,.081,8.729,.472,1.273,pearl);
    m.box(x-s*.176,20.979,.091,8.712,1.118,1.326,sky);
    if(m.near)for(const z of [18.466,23.298]){
      m.box(x-s*.136,z,.142,.29,2.938,4.127,white);
      m.frame(x-s*.229,z,s*PI/2,()=>panel(m,0,0,.271,2.993,1.093,white,glow[7]));
    }
  });
  m.box(0,16.731,16.766,1.639,-.447,6.231,facade);
  m.rect(0,16.731,16.766,1.639,6.231);
  m.rect(0,20.213,16.287,9.561,6.82,5.98);
  pad(m,0,19.772,14.571,4.815,.884,stone);
  paving(m,0,19.771,14.54,4.797,.911,ivory,1.071);
  stairs(m,0,22.18,14.591,3.261,.884,.039,5,pearl);
  doors(m,0,17.566,7.664,.928,3.021,8);
  for(const s of pair){
    m.frame(s*5.832,17.596,0,()=>windows(m,3.483,.953,3.024,3));
    post(m,s*4.002,17.883,.339,.881,4.121,facade,true,12);
    if(m.near)for(let j=0;j<8;j++)m.disc(s*4.002,17.883,.351,1.137+j*.36,1.177+j*.36,sky,12);
  }
  m.box(0,17.891,16.24,1.017,3.958,4.232,ivory);
  m.box(0,17.884,16.232,.806,4.226,6.093,0x507fa2);
  if(m.near)for(let j=0;j<7;j++)m.box(0,18.316,15.977,.086,4.276+j*.23,4.311+j*.23,steel);
  panel(m,0,18.421,5.857,4.379,1.176,white,poolSign);
  if(m.near)for(let j=0;j<11;j++){
    const p=t=>[1.512*cos(t),5.303+.574*sin(t),18.472];
    m.beam(p(j*PI/11),p((j+1)*PI/11),.125,j<5?orange:red);
  }
}
function poolDaylight(m,id,h,c,outline){
  const main=id===1222964697,ridge=id===1110616526;
  base(m,outline,-1.549,h,c,id===627411809||ridge?blue:cream,true);
  let signed=0;
  edges(outline,([x,z],[u,v])=>signed+=x*v-z*u);
  edges(outline,(a,b,i)=>{
    if(main && i>=7&&i<=18)return;
    const [p,q]=signed<0?[a,b]:[b,a];
    span(m,p,q,w=>{
      if(!m.near){
        panel(m,0,.044,w,h-.927,.741,pearl);
        if(w>7||ridge)panel(m,0,.059,w*.876,h*.436,1.673,steel);
        return;
      }
      panel(m,0,.038,w,.045,.531,0x6094b9);
      if(h>=6){
        panel(m,0,.067,w,h-.947,.824,ivory);
        panel(m,0,.08,w,h-.149,.243,white);
        panel(m,0,.059,w,h-1.241,.297,0x5183a6);
      }
      if(h<5||w<1.864)return;
      if(w<5.387){
        for(let j=0;j<(ridge?4:1);j++){
          panel(m,0,.067,w-.381,h-(ridge?3.855+2.972*j:3.588),1.845,white,glass[(i+j)%5]);
        }
      }else{
        const count=max(1,round(w/8.411));
        for(const [j,x] of row(w,count).entries()){
          const u=w/count;
          m.frame(x,.046,0,()=>{
            if(h>8)windows(m,u-.64,h-3.927,1.944,max(2,round(u/2.217)),0xd9edf0,j);
            m.box(u*.5-.261,.098,.291,.256,-.283,h-.114,pearl);
            if((j+2*i)%5===2){
              panel(m,0,.142,3.894,.119,2.871,white,glass[1]);
              panel(m,0,.206,4.137,2.937,.283,ivory);
            }else if(main){
              panel(m,0,.121,u-.169,1.159,2.72,white,wave);
            }else windows(m,u-.828,.771,2.418,max(2,round(u/2.316)),0xd9e2e5,j+1);
          });
        }
      }
      if(h>8){
        panel(m,0,.199,w,h-4.443,.417,ivory);
        panel(m,0,.133,w,.547,.184,pearl);
      }
    });
  });
}
function waterHalls(m){
  for(const part of poolHalls)poolDaylight(m,...part);
  for(const [x,z] of [[-117.298,18.801],[-108.713,78.412],[-45.043,92.101]])m.frame(x,z,.007,()=>skyPyramid(m));
  m.frame(-116.279,134.768,.7985,()=>munsuEntrance(m));
  const rise=12;
  m.disc(152.116,129.061,10.99,-.711,rise,facade,20);
  m.block(each(20,i=>[152.116+10.99*cos(i*PI/10),129.061+10.99*sin(i*PI/10)]),rise);
  m.ring(152.116,129.061,11.116,11.116,11.837,7.271,7.271,12.926,blue,20);
  if(m.near)for(let i=0;i<20;i++)m.frame(152.116,129.061,i*PI/10+PI/20,()=>{
    m.frame(0,10.897,0,()=>windows(m,3.046,6.473,3.174,3));
    panel(m,0,10.962,3.391,10.214,1.113,white,wave);
  });
  // Outboard bays above the colonnade and the terrace tile pattern.
  const canopy=[[-8.32,95.177],[-4.9,95.917],[-2.44,94.491],[-2.44,91.691],[0,90.206],
    [0,87.368],[-2.637,84.882],[-.163,83.427],[-.16,80.603],[-4.99,75.556],[-5.14,73.138],[-7.816,71.79]];
  base(m,canopy,9.214,10,ivory,stone,true);
  for(const [x,z] of [[-4.19,93.78],[-1.831,88.465],[-1.729,81.933],[-6.478,74.447]])post(m,x,z,.277,-.665,9.41,pearl,true);
  if(!m.near)return;
  edges(canopy,(a,b)=>span(m,a,b,w=>m.box(0,0,w,.176,10,10.702,ivory)));
  for(const x of row(14.272,3))for(const z of row(28.291,6)){
    const p=[[-2.376,2.36],[2.376,2.36],[2.376,-2.36],[-2.376,-2.36]].map(([u,v])=>[x+u-15.962,10.042,z+v+86.577]);
    m.face(...p,white,atlas,floorTile);
  }
  m.box(-37.514,70.569,27.797,.291,9.891,10.746,ivory);
  m.box(-17.218,70.283,12.722,.271,9.935,10.741,ivory);
}

export function munsuWater(m){
  fillPools(m);
  poolCrossings(m);
  waterHalls(m);
  waveCliff(m);
  racingSlide(m);
  bowls(m);
  twinSlides(m);
  northernSlides(m);
  poolToys(m);
  raceLanes(m);
  summerKiosks(m);
  poolGardens(m);
}

// Open lattice platforms support the coloured flumes. The access stairs
// and unoccupied launches are scenery. The bridge decks are walkable.
const spice=0xf69631,flamingo=0xe25c76,waterBlue=0x62bcd8,turquoise=0x35bbbd;
const redPipe=0xe02f35,mango=0xf2bc24,cyanPipe=0x6eced1;
function launch(m,w,d,h,c=blue){
  m.rect(0,0,w,d,h+3.414);
  m.box(0,0,w,d,h-.434,h,pearl);
  const count=round(h/2.961),scaled=(h-.216)/count;
  const margin=.348;
  for(const s of pair)for(const t of pair){
    const x=s*(w/2-margin),z=t*(d/2-margin);
    post(m,x,z,.191,-.522,h+2.599,white,false,6);
    if(m.near){
      m.disc(x,z,.486,-.324,.424,mint,7);
      for(let i=0;i<count;i+=2){
        const y=i*scaled+.172;
        m.beam([x,y,z],[-x,min(y+2*scaled,h-.21),z],.114,pearl);
        m.beam([x,y,z],[x,min(y+2*scaled,h-.21),-z],.112,pearl);
      }
    }
  }
  if(m.near){
    for(let i=0;i<count;i++){
      const y=scaled*i+.063,t=y+scaled,s=i%2?-1:1,u=min(2.112,w*.365);
      const a=[-u*s,y,0],b=[u*s,t,0];
      m.box(0,0,w-.517,d-.578,y-.182,y,pearl);
      for(const v of pair){
        const z=v*.68;
        m.beam([a[0],y,z],[b[0],t,z],.176,grey);
        m.beam([a[0],y+.818,z],[b[0],t+.818,z],.08,white);
      }
      const n=round(scaled/.278);
      for(const [j,x] of row(2*u,n).entries()){
        const k=y+scaled*j/n;
        m.box(s*x,0,2*u/n,1.421,k-.141,k,ivory);
      }
    }
    for(const s of pair){
      m.frame(s*(w/2-.134),0,PI/2,()=>guard(m,d-.137,h,white,.779));
      m.frame(0,s*(d/2-.134),0,()=>guard(m,w-.137,h,white,.779));
    }
  }
  const n=m.near?6:3;
  for(let i=0;i<n;i++){
    const p=(j,z)=>[w*.532*cos(PI*j/n),h+2.368+.754*sin(PI*j/n),z*d*.545];
    m.face(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),i%2?c:tint(c,1.164));
    if(m.near){
      m.beam(p(i,-1),p(i,1),.069,ivory);
      for(const s of pair)m.beam(p(i,s),p(i+1,s),.097,white);
    }
  }
}
function flumePost(m,x,z,h,r=.162){
  if(h<.604)return;
  post(m,x,z,r,-.277,h,white,true,6);
  if(m.near){
    m.disc(x,z,r*2.58,-.139,.377,mint,8);
    m.disc(x,z,r*1.389,h-.223,h,pearl,7);
  }
}
function tube(m,path,r,colours,open=false,n=3){
  const samples=curve(path,m.near?n:1);
  const s=m.near?(open?6:9):(open?3:5),arc=open?3.661:TAU;
  const p=(fn,i,u=r)=>{
    const a=arc*(i/s-.5);
    return fn(sin(a)*u,-cos(a)*u);
  };
  for(let j=1;j<samples.length;j++){
    const a=samples[j-1],b=samples[j],c=colours[Math.floor((j-1)/(m.near?n:1))%colours.length];
    for(let i=0;i<s;i++){
      const shade=tint(c,1-.072*cos(arc*((i+.5)/s-.5)));
      m.face(p(a,i),p(a,i+1),p(b,i+1),p(b,i),shade);
      if(!m.near || ![1,samples.length-1].includes(j) && (j-1)%(2*n)!==0)continue;
      const t=j===samples.length-1?b:a;
      m.face(p(t,i,r-.049),p(t,i+1,r-.049),p(t,i+1,r+.057),p(t,i,r+.057),tint(c,.746));
    }
    if(!m.near || !open)continue;
    for(const v of [0,s])m.face(p(a,v,r-.038),p(b,v,r-.038),p(b,v,r+.038),p(a,v,r+.038),tint(c,1.239));
    if(j%2===0){
      const d=r*.23;
      m.face(a(-d,-r+.053),a(d,-r+.053),b(d,-r+.053),b(-d,-r+.053),0x98d8ea);
    }
  }
}
function racingSlide(m){
  m.frame(-86.106,-92.583,.009,()=>launch(m,14.133,5.378,15.391));
  const profile=[[-86.114,15.621,-90.327],[-86.063,15.311,-87.419],[-85.994,9.362,-79.511],
    [-85.973,8.447,-74.651],[-85.97,9.964,-68.521],[-85.932,9.771,-65.86],
    [-85.921,5.14,-57.739],[-85.91,4.705,-53.763],[-85.89,5.886,-47.574],
    [-85.86,5.012,-43.619],[-85.806,1.123,-36.572],[-85.792,.838,-33.217],[-85.734,.425,-27.803]];
  const samples=curve(profile,m.near?4:1);
  const lane=[spice,redPipe,0x3797d0,0x5fcde0,cuba,lemon],width=2.152;
  for(let j=1;j<samples.length;j++){
    const a=samples[j-1],b=samples[j];
    for(let i=0;i<6;i++){
      const x=(i-3)*width,t=x+width,h=i===0?1.149:.537,c=lane[i];
      m.face(a(x),a(t),b(t),b(x),c);
      m.face(a(x),b(x),b(x,h),a(x,h),i===0?mango:tint(c,1.218));
      if(i===5)m.face(a(t),b(t),b(t,1.149),a(t,1.149),mango);
      if(!m.near)continue;
      m.face(a(x+.324,.027),a(t-.324,.027),b(t-.324,.027),b(x+.324,.027),i<2?tint(c,1.177):foam);
      m.face(a(x-.062,h),a(x+.142,h),b(x+.142,h),b(x-.062,h),i===0?lemon:ivory);
    }
  }
  for(const [x,y,z] of profile.slice(1,11)){
    m.box(x,z,13.18,.281,y-.539,y-.083,pearl);
    for(const s of pair){
      flumePost(m,x+s*5.84,z,y-.143,.21);
      if(m.near && y>3.8)m.beam([x+s*5.84,y-3.477,z],[x+s*2.31,y-.44,z],.149,ivory);
    }
  }
  m.rect(-85.934,-60.91,13.281,52.664,3.174);
  for(let i=0;i<7;i++){
    const x=-92.141+i*2.096;
    m.box(x,-18.42,.153,26.667,.322,.506,i%2?ivory:sky);
    if(m.near)for(const u of row(26.431,7))m.box(x,-18.42+u,.17,1.448,.506,.583,i%2?blue:redPipe);
  }
}
function whirlBowl(m,x,z,r,y,c,d){
  const count=m.near?28:10;
  const sections=[[.188,-.302],[.251,.128],[.538,.387],[.848,.793],[.977,1.72],[1,2.85]];
  for(let i=0;i<count;i++){
    const a=TAU*i/count,b=a+TAU/count,u=(i>>1)%2?c:d;
    const pt=(s,t)=>point(x,z,r*s[0],t,y+s[1]);
    for(let j=1;j<sections.length;j++){
      const p=sections[j-1],q=sections[j];
      m.face(pt(p,a),pt(p,b),pt(q,b),pt(q,a),tint(u,1.128-.028*j));
    }
    if(m.near)m.beam(pt(sections[5],a),pt(sections[5],b),.111,ivory);
  }
  for(let i=0;i<6;i++){
    const [u,,v]=point(x,z,r*.738,TAU*i/6,0);
    flumePost(m,u,v,y+.701,.164);
    if(m.near)m.beam([u,y*.5,v],[x,y-.242,z],.117,pearl);
  }
  m.ring(x,z,r*.122,r*.122,.345,r*.195,r*.195,y-.114,c,12,null);
  m.rect(x,z,r*.377,r*.377,y);
}
function bowls(m){
  m.frame(-39.96,-78.591,.018,()=>launch(m,7.077,8.11,15.412,blue));
  const pink=[[-42.397,16.112,-80.722],[-49.332,15.573,-80.719],[-58.091,11.661,-79.916],
    [-64.737,9.621,-79.714],[-72.619,8.712,-78.191],[-76.422,8.026,-74.913],
    [-77.477,7.047,-70.937],[-76.571,6.483,-66.919],[-73.293,6.219,-62.311],[-68.974,5.917,-60.471]];
  tube(m,pink,1.199,[flamingo,spice],false,5);
  whirlBowl(m,-68.7,-67.223,7.967,4.351,flamingo,spice);
  const green=[[-36.735,15.915,-76.229],[-34.336,15.071,-71.223],[-30.184,12.789,-65.971],
    [-29.761,10.488,-60.023],[-27.164,8.566,-56.162],[-22.381,7.193,-54.317],
    [-16.386,6.068,-55.225],[-12.674,5.267,-59.611],[-12.734,4.405,-63.119],[-14.21,4.134,-65.329]];
  tube(m,green,1.009,[jade,mango],false,4);
  whirlBowl(m,-17.159,-62.339,4.864,2.677,jade,lemon);
  for(const [x,y,z] of [pink[1],pink[3],pink[5],green[1],green[3],green[7]])flumePost(m,x,z,y-.845);
  for(const x of [-34.119,-28.618,-23.276]){
    m.beam([x,3.729,-78.061],[x,.463,-79.283],1.018,orange,7);
  }
}
function twinSlides(m){
  m.frame(-57.649,-25.977,-.132,()=>launch(m,6.852,5.633,15.438));
  for(const s of pair){
    const r=s>0?6.128:8.689;
    const path=[[s>0?-56.193:-59.063,15.632,-24.922]];
    for(let i=0;i<=28;i++){
      const a=-2.536+i*TAU/13;
      const [x,y,z]=point(-49.335,-14.121,r,a,14.794-.414*i);
      path.push([x,y,z]);
      if(i%3===1 && s<0)flumePost(m,x,z,y-.556,.143);
    }
    path.push([-40.04,2.269,-21.606+s*1.376],[-34.759,1.126,-21.917+s*1.382],[-29.674,.891,-22+s*1.381]);
    tube(m,path,.798,[s>0?turquoise:lemon],true,3);
  }
}
function northernSlides(m){
  m.frame(50.143,-107.637,-.059,()=>launch(m,8.068,5.68,17.22,blue));
  m.frame(79.383,-92.443,-.059,()=>launch(m,6.323,6.639,15.492,blue));
  for(const s of pair){
    const r=s>0?5.654:8.244;
    const path=[[49.856+1.542*s,17.698,-105.261]];
    for(let j=0;j<=22;j++){
      const a=4.949-j*TAU/10;
      path.push(point(44.974,-95.367,r,a,16.983-.471*j));
      if(j%4===2 && j<20 && s<0)flumePost(m,path.at(-1)[0],path.at(-1)[2],path.at(-1)[1]-.55);
    }
    path.push([35.884+s*1.163,4.464,-90.292],[30.21+s*1.374,1.562,-84.13],[29.238+s*1.464,.806,-78.129]);
    tube(m,path,.887,s>0?[cyanPipe,white]:[mango,lemon],false,3);
  }
  const mixPath=[[80.718,15.812,-89.662],[85.824,14.834,-84.693],[92.916,12.974,-83.756],
    [96.732,11.44,-79.159],[94.617,9.789,-72.419],[87.145,8.152,-69.926],
    [79.652,7.247,-71.351],[75.267,5.583,-68.641],[74.882,2.756,-64.383],[76.923,1.203,-58.827]];
  tube(m,mixPath,1.106,[blue,spice,navy,lemon],false,5);
  for(const [x,y,z] of [mixPath[1],mixPath[3],mixPath[5],mixPath[7]])flumePost(m,x,z,y-.98,.195);
  const wide=[[77.071,15.421,-89.563],[72.601,14.057,-85.766],[72.476,11.159,-78.717],[73.939,5.164,-71.651],[78.861,2.075,-66.914],[79.621,1.061,-59.438]];
  tube(m,wide,1.157,[waterBlue,foam],true,5);
  flumePost(m,72.476,-78.717,10.287);
  m.frame(95.297,-20.142,.017,()=>launch(m,4.378,4.947,7.483,teal));
  tube(m,[[96.671,7.974,-21.185],[97.538,7.147,-25.37],[94.12,5.264,-28.733],
    [88.824,4.37,-27.773],[86.161,1.582,-22.38],[86.096,.877,-17.066]],.927,[blue,white],true,6);
  flumePost(m,94.12,-28.733,4.556);
}

function splashHouse(m,y){
  for(const [i,[x,z,h,r]] of [[-2.48,1.31,5.576,1.471],[1.234,.727,4.166,1.372],[3.369,-2.162,5.793,1.156],
    [1.168,-4.875,4.741,.956],[-2.446,-2.556,6.661,1.239]].entries()){
    const c=[redPipe,spice,waterBlue,lemon,redPipe][i];
    for(const s of pair)for(const t of pair){
      const u=x+s*r,v=z+t*r;
      post(m,u,v,.104,y,y+h+1.776,redPipe,false,5);
      if(m.near){
        m.beam([u,y+h+1.761,v],[x,y+h+3.107,z],.122,c);
        if(s===1)m.box(x,v,2*r,.092,y+h+.759,y+h+.866,redPipe);
        if(t===1)m.box(u,z,.092,2*r,y+h+.773,y+h+.895,redPipe);
      }
    }
    m.box(x,z,2*r+.211,2*r+.211,y+h-.177,y+h,c);
    m.ring(x,z,1.633*r,1.633*r,y+h+1.689,.085,.085,y+h+3.115,c,4,c,PI/4);
    if(m.near){
      for(const s of pair)for(const a of row(2*r,5)){
        m.box(x+a,z+s*r,.067,.073,y+h,y+h+.699,i%2?lemon:flamingo);
        m.box(x+s*r,z+a,.073,.067,y+h,y+h+.717,redPipe);
      }
    }
  }
  const redSpout=[[-3.847,6.317,1.546],[-5.276,6.121,3.201],[-6.774,4.432,5.182],
    [-6.177,3.459,7.552],[-3.327,2.948,8.997],[.174,2.533,8.418],
    [1.411,1.969,6.517],[-.181,1.488,5.494],[-4.568,1.146,4.846],[-8.626,.81,4.041]];
  tube(m,redSpout,.645,[redPipe],true);
  const goldSpout=[[2.721,4.854,1.381],[5.433,4.427,2.031],[8.069,4.039,1.528],
    [11.264,3.583,1.741],[12.775,3.141,4.247],[11.654,2.84,6.937],
    [8.562,2.334,7.421],[7.203,1.856,5.754],[8.651,1.483,4.118],[11.814,.911,3.854]];
  tube(m,goldSpout,.677,[spice,mango],true);
  if(!m.near)return;
  for(const [x,h,z] of [redSpout[2],redSpout[4],redSpout[6],goldSpout[2],goldSpout[4],goldSpout[6]]){
    post(m,x,z,.121,y,h-.372,redPipe);
  }
  for(let i=0;i<14;i++){
    const z=-6.989+i*.387,h=.261+i*.289;
    m.box(5.476,z,1.277,.418,h-.146,h,i%2?redPipe:blue);
  }
  for(const s of pair)m.beam([5.476+s*.601,1.231,-7.119],[5.476+s*.601,4.978,-1.857],.084,orange);
  m.beam([-2.452,8.464,-2.553],[-2.452,10.412,-2.553],.072,ivory);
  m.tri([-2.452,10.368,-2.553],[-1.346,10.176,-2.553],[-2.452,9.953,-2.553],redPipe);
}
function shade(m,x,z,h,r,c){
  post(m,x,z,.116,-.336,h,white,true,6);
  const n=m.near?10:7;
  m.ring(x,z,r,r,h-.476,r*.188,r*.188,h+.013,c,n,null,x);
  if(!m.near)return;
  m.ring(x,z,r*.22,r*.22,h+.012,.071,.071,h+.259,tint(c,1.186),8);
  m.ring(x,z,r,r,h-.669,r,r,h-.476,tint(c,.847),n,null,x);
  for(let j=0;j<n;j+=2)m.beam([x,h-.028,z],point(x,z,r,x+TAU*j/n,h-.531),.061,ivory);
}
function poolToys(m){
  m.frame(25.681,48.038,-.281,()=>splashHouse(m,.241));
  for(const [x,z,h,r,c] of [[-56.324,34.151,2.241,1.618,spice],[-34.063,53.929,2.756,1.753,mango],
    [17.129,41.326,2.191,1.273,waterBlue],[33.675,44.815,2.671,1.463,lemon],[10.041,8.464,2.617,1.883,rose]]){
    shade(m,x,z,h,r,c);
  }
  for(const [x,z,a] of [[-46.728,41.298,.29],[3.928,14.997,-.317]]){
    m.frame(x,z,a,()=>{
      const w=4.227;
      for(const u of [-1.797,1.797])for(const v of [-1.797,1.797])post(m,u,v,.102,.217,4.647,blue);
      m.box(0,0,w,w,2.378,2.737,redPipe);
      m.ring(0,0,3.443,3.442,4.655,.161,.161,6.257,x<0?cuba:spice,4,red,PI/4);
      for(const s of pair){
        tube(m,[[s*.813,3.256,2.008],[s*.87,2.874,3.659],[s*.896,1.029,6.617],[s*.901,.823,8.369]],
          .667,[s<0?redPipe:lemon],true);
        if(m.near)m.beam([s*1.784,3.566,1.754],[s*1.784,3.566,-1.749],.107,lemon);
      }
    });
  }
}
function raceLanes(m){
  for(let i=0;i<=8;i++){
    const x=68.761+2.452*i;
    m.box(x,56.482,.087,49.027,.317,.397,mango);
    if(m.near)for(const j of row(48.813,18)){
      m.box(x,56.482+j,.163,1.134,.327,.451,abs(j)>19.023?red:blue);
    }
  }
  for(let i=0;i<8;i++){
    const x=69.981+i*2.452;
    m.box(x,31.076,.691,.631,.031,.873,ivory);
    m.box(x,31.076,.784,.798,.842,.985,blue);
    m.rect(x,31.076,.811,.821,1.044);
  }
  // The stands face across the lanes. The centre aisle is lower than
  // the white slab roof visible from the play-tower pool.
  m.rect(101.166,56.701,10.679,47.623,5.458);
  for(let j=0;j<8;j++){
    const x=96.38+j*1.297,h=.612+j*.583;
    m.box(x,56.688,1.294,47.617,-.663,h,j%2?sky:pearl);
    if(m.near)for(const z of [38.233,50.71,63.229,75.565]){
      m.box(x-.261,z,.497,9.386,h,h+.333,j%2?blue:0x59abcf);
      m.box(x+.036,z,.164,9.386,h+.288,h+.794,j%2?waterBlue:blue);
    }
  }
  for(const z of row(46.135,8)){
    const v=56.69+z;
    post(m,105.977,v,.177,3.124,9.279,ivory);
    m.beam([105.891,6.882,v],[98.862,8.67,v],.244,ivory);
    m.beam([105.891,9.332,v],[95.749,8.318,v],.379,ivory);
  }
  m.beam([96.238,8.432,56.687],[105.81,9.41,56.687],.262,pearl);
  const p=(x,v)=>[x,8.681+.099*(x-96.213),v];
  m.face(p(95.388,32.656),p(106.488,32.656),p(106.488,80.641),p(95.388,80.641),0x86b7d1);
  m.box(95.418,56.673,.397,48.13,8.219,8.689,ivory);
  m.rect(95.418,56.673,.397,48.13,8.689,8.219);
  for(const [x,h] of [[71.089,3.739],[77.089,5.42],[83.091,2.242]]){
    block(m,x,4.048,.721,1.247,-.132,h,pearl);
    m.box(x,5.761,1.716,5.286,h-.213,h+.071,white);
    if(m.near)for(const s of pair)m.frame(x+s*.861,4.653,PI/2,()=>guard(m,3.124,h+.02,steel,.814));
  }
}
function summerKiosks(m){
  for(const [i,[x,z]] of [[-10.531,43.611],[-13.352,45.224],[-16.481,44.927],[-18.738,42.842],[-19.659,40.017],[-19.551,36.977]].entries()){
    shade(m,x,z,3.459,1.417,i%2?0xd3dc67:mango);
  }
  shade(m,54.693,26.123,4.103,3.614,cuba);
  for(const [x,z,w,d] of [[-4.52,-8.991,2.767,3.393],[-44.872,19.829,3.895,2.881],[-23.26,31.147,2.987,3.452],
    [-8.691,49.448,2.34,3.311],[30.507,85.731,3.355,2.648]]){
    m.frame(x,z,.146,()=>{
      block(m,0,0,w,d,-.661,2.817,facade);
      m.ring(0,0,w*.827,d*.864,2.779,.637,.632,3.447,blue,4,white,PI/4);
      for(const s of pair)m.frame(0,s*d*.5,s>0?0:PI,()=>windows(m,w-.477,1.084,1.087,2));
    });
  }
  if(!m.near)return;
  for(let i=0;i<7;i++){
    const [x,z]=[-101.314+.263*cos(i*.84),-39.173+5.16*i];
    shade(m,x,z,3.113,2.357,i%2?red:spice);
  }
  for(const [x,z,r,c] of [[-6.538,63.268,2.13,mango],[-2.216,64.602,2.22,0xc9d467],[1.889,65.773,1.974,lemon],
    [58.204,36.528,2.298,rose],[57.71,46.372,2.071,teal],[58.733,58.184,2.269,mango],
    [-63.778,19.838,1.926,flamingo],[-70.739,19.837,2.091,spice],[13.774,-56.791,1.875,rose]]){
    shade(m,x,z,3.247,r,c);
  }
}

// Red walks, clipped lawns and coloured shades are prominent in the
// elevated views. Keep the walking strips low enough for ground actors.
function poolGardens(m){
  const walks=[
    [[-75.311,-96.477],[-75.571,-44.716],[-75.982,-2.715],[-82.91,-2.87],[-98.773,-2.97],[-98.622,-96.522]],
    [[-75.571,-44.716],[-48.21,-48.69],[-12.879,-54.01],[-7.91,-60.281],[-6.72,-70.815]],
    [[-82.91,-2.87],[-82.62,11.16],[-79.86,19.61],[-76.15,23.82],[-53.06,24.11],[-36.5,28.41],[-28.619,36.78],[-23.07,47.99],[-15.2,54.32],[-12.532,67.649]],
    [[-52.423,60.079],[-48.063,66.618],[-12.532,67.649],[-8.118,68.49],[9.39,88.26],[13.78,90.04],[44.202,89.792],[53.711,89.201],[64.138,84.791],[93.297,84.706],[92.164,-4.421],[78.132,-6.755],[73.639,-10.262]],
    [[64.138,84.791],[63.702,4.517],[79.582,-21.58],[78.915,-48.842],[71.979,-50.16],[69.436,-52.886],[68.619,-99.724],[58.206,-105.395]],
    [[44.202,89.792],[41.2,79.7]],[[33.671,67.642],[34.9,69.6]],
    [[37.5,6],[35.419,4.846]],[[48.3,11.6],[64.121,15.573]],[[63.968,26.713],[92.403,26.107]],
    [[-59.02,27.4],[-39.079,27.422],[-36.9,20.7]],[[-34.6,9.1],[-25.61,-9.846]],
    [[-27.7,-34.8],[-27.618,-32.175]],[[-28.1,-46.6],[-27.304,-69.638],[-6.72,-70.815],[36.614,-66.035],[39.404,-81.534],[68.926,-79.003]],
    [[-55.48,-21.586],[-57.11,-3.301],[-54.917,2.29],[-51.397,4.392],[-27.836,7.339],[-14.282,16.095],[4.513,34.81],[5.811,50.001],[10.692,64.499],[17.312,69.633],[29.19,69.589],[41.903,59.832],[44.878,51.787]],
    [[-37.763,-28.436],[-34.657,-31.536],[-18.913,-32.213],[7.016,-37.628],[20.769,-41.938],[22.922,-45.557]],
    [[-13.308,16.892],[2.994,-4.699]],[[4.513,34.81],[22.137,23.694]],
    [[23.594,11.417],[34.119,6.21],[39.678,-.006],[45.423,-13.771],[53.246,-17.071]],
  ];
  const lawns=[
    [[-96.233,-92.137],[-76.922,-92.833],[-77.276,-34.019],[-95.779,-33.961]],
    [[-72.341,-87.411],[-42.213,-90.717],[-33.827,-70.476],[-42.344,-54.809],[-62.294,-53.661],[-68.721,-56.893]],
    [[-65.621,-6.264],[-64.19,-20.81],[-59.942,-35.027],[-47.546,-38.534],[-31.988,-38.331],[-41.697,-18.369],[-40.116,.694],[-45.523,4.378],[-56.373,2.742]],
    [[-68.319,13.844],[-54.739,17.218],[-31.391,21.373],[-22.844,29.292],[-20.332,42.183],[-18.908,52.382],[-37.788,33.291],[-51.627,26.311],[-69.719,25.799]],
    [[-10.947,37.313],[-9.882,30.726],[5.438,36.216],[10.441,61.393],[24.359,68.42],[38.431,63.427],[31.515,72.641],[19.388,74.941],[7.264,68.166],[-3.069,54.338]],
    [[-10.079,50.731],[6.781,75.839],[21.028,81.614],[41.021,77.447],[53.184,60.423],[48.787,23.028],[62.416,15.039],[62.291,81.341],[54.337,87.997],[12.419,87.164],[-6.721,65.268]],
    [[-39.972,61.773],[-35.577,66.069],[-15.341,65.963],[-20.314,51.539],[-31.217,42.718]],
    [[13.629,-91.562],[40.937,-120.863],[82.083,-112.497],[103.669,-74.606],[91.504,-49.742],[65.539,-49.626],[50.677,-61.625],[15.463,-64.041]],
  ];
  for(const p of lawns)top(m,p,.057,0x779959);
  for(const [i,path] of walks.entries()){
    const width=i===3 || i===4?4.841:3.813;
    const sides=path.map(([x,z],k)=>{
      const [u,v]=path[max(0,k-1)],[a,b]=path[min(path.length-1,k+1)];
      const scale=width*.5/hypot(b-v,a-u);
      return t=>[x+t*(b-v)*scale,.097+.018*(i%3),z+t*(u-a)*scale];
    });
    for(let j=1;j<sides.length;j++){
      const a=sides[j-1],b=sides[j];
      m.face(a(-1),a(1),b(1),b(-1),i%2?0xbe735c:brick);
      if(!m.near)continue;
      for(const t of pair)m.face(a(t),a(t*1.067),b(t*1.067),b(t),ivory);
    }
  }
  if(!m.near)return;
  for(const [x,z] of [[-66.271,29.597],[-64.391,59.482],[-24.348,62.58],[-11.658,58.027],
    [-2.647,59.583],[3.19,71.532],[16.627,84.341],[33.703,82.821],[56.979,77.472],[61.073,61.991],
    [60.569,33.48],[68.645,23.925],[76.692,-34.295],[-79.984,-16.966],[-78.993,-58.437],
    [-71.889,-38.446],[-16.647,-42.881],[-7.213,-46.117],[14.631,-34.939],[-2.103,-28.087],
    [-1.519,-15.476],[-48.146,8.477],[-23.043,15.847],[52.57,-13.842]]){
    post(m,x,z,.082,-.213,3.319,0x376851,true,6);
    m.disc(x,z,.334,-.127,.288,grey,7);
    m.ring(x,z,.214,.214,3.164,.41,.41,3.518,pearl,8,null);
    m.ring(x,z,.411,.411,3.512,.171,.171,3.761,white,8);
    for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>panel(m,0,.364,.39,3.422,.149,white,glow[7]));
  }
  for(const [x,z] of [[-124.991,-99.312],[-133.736,-89.944],[-141.588,-73.813],[-141.826,-45.238],
    [-146.116,102.18],[-150.317,113.471],[-149.362,127.847],[-153.226,131.712],[-79.421,146.088],
    [-72.427,146.795],[-63.851,146.916],[-47.134,146.517],[-29.713,145.536],[114.771,79.663],
    [111.736,66.927],[114.386,51.347],[113.731,40.836],[117.426,31.831],[109.371,-76.874],[112.571,-90.161],
    [104.341,-105.151],[-6.347,-95.782],[5.413,-97.531],[.496,-88.441]]){
    const h=6.125+1.46*sin(x);
    tree(m,x,z,0,h,h*.324,x>20);
  }
}
