// Songdowon International Children's Camp aquarium.
// The two curved plans follow the mapped parts w718369130 and w718369131.
// The height, ticket porch and the walk through the tanks are reconstructions.
import { sin, cos, PI, TAU, DEG, tint } from './model-kit.mjs';
import { pair, edge, panel, patch, stairs, shrub, white, steel } from './sport-kit.mjs';

const pearl=0xf1f0df, cloud=0xdfebe5, rim=0xaac1bf, silver=0x828f94;
const reef=0x278083, ocean=0x174759, sea=0x115465, pool=0x1f838f;
const tile=0x7f959c, azur=0x56c6c6, slate=0x596468, sand=0xe3cb96;
const deck=.324, axis=.318, cz=-9.999, h=8.422;
const nose=[[-27.78,15],[-22.37,20.06],[-16.02,23.89],[-8.97,26.33],[-1.54,27.28],
  [5.97,26.7],[13.24,24.61],[19.96,21.09],[25.85,16.31]];
function arc(p,a,r){
  return [p[0]+r*sin(a),p[1]+r*cos(a)];
}
const core=[axis,cz];
// The entrance looks towards the paved fork on the north side of the ring.
function skin(m,points,base,top,color,cap){
  const lo=points.map(([x,z])=>[x,base,z]);
  const hi=points.map(([x,z])=>[x,top,z]);
  for(let i=0;i<lo.length;i++){
    const j=(i+1)%lo.length;
    m.face(lo[i],lo[j],hi[j],hi[i],color);
    if(i>0&&j>0){
      m.tri(hi[0],hi[i],hi[j],cap);
      if(base>0)m.tri(lo[0],lo[j],lo[i],tint(color,.65));
    }
  }
}
function apron(m){
  const inner=[-44.02,-33.34,-22.33,-11.87,.45,11.93,23.54,35.57,46.46].map(a=>arc(core,DEG*a,19.27));
  for(let i=0;i<nose.length-1;i++){
    const a=nose[i],b=nose[i+1],c=inner[i+1],d=inner[i];
    const base=[a,b,c,d];
    skin(m,base,-1.19,6.104,cloud,rim);
    if(!m.near)continue;
    roofTile(m,base,6.104,-1.19);
    m.beam([a[0],6.127,a[1]],[d[0],6.127,d[1]],.086,rim);
    edge(m,a,b,w=>{
      m.box(0,.024,w+.17,.196,-.216,.594,slate);
      m.box(0,.095,w+.214,.334,5.413,5.637,reef);
      m.box(0,.066,w+.189,.272,5.646,5.915,pearl);
      m.box(0,.074,w+.21,.288,5.895,6.103,rim);
      m.box(-w/2,.108,.327,.265,.483,5.516,pearl);
      patch(m,0,.061,w-.63,1.354,4.792,white,1,3,1);
      m.box(0,.158,w-.213,.29,1.182,1.369,pearl);
      for(const s of pair)m.box(s*w/6,.123,.153,.22,1.268,4.885,pearl);
      panel(m,0,.098,w-.684,.646,1.146,white,2);
    });
  }
}

const radial=(a,r,h)=>[sin(a)*r,h,cos(a)*r];
// Each pair of opposite eaves bounds a four-corner landing. A nonzero
// lower bound keeps the walk below it clear of the roof query.
function roofTile(m,quad,top,low){
  (m.lofts??=[]).push(m.obstacles.length);
  m.block(quad,top,low);
}
function landing(m,r,top,low){
  const n=16;
  const bank=(i,s)=>{
    const a=(i+.5)*PI/n;
    return [s*r*sin(a),r*cos(a)];
  };
  for(let i=1;i<n;i++){
    roofTile(m,[bank(i-1,-1),bank(i-1,1),bank(i,1),bank(i,-1)],top,low);
  }
}
function rotunda(m){
  const n=m.near?32:16;
  if(!m.near)m.disc(0,0,20.354,-1.26,7.462,cloud,n);
  for(let i=0;m.near&&i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    const side=(r,y,t,c,k=0)=>{
      m.face(radial(a,r,y),radial(b,r,y),radial(b,r,t),radial(a,r,t),c,k);
    };
    // Leave an opening two bays wide. The same chord bounds the lintel.
    const entry=i===0||i===n-1;
    if(!entry){
      side(20.345,-1.27,7.485,pearl);
      side(20.389,-.52,.751,slate);
      side(20.398,.837,1.149,reef);
      if(i<=11||i>=20){
        side(20.409,1.258,4.658,white,3);
        side(20.42,4.794,5.325,white,2);
        side(20.421,5.63,6.914,white,4);
      }
      edge(m,arc([0,0],a,20.355),arc([0,0],b,20.355),w=>{
        m.box(-w/2,0,.226,.32,.342,7.417,rim);
        m.box(0,.086,w+.128,.277,5.371,5.619,cloud);
        m.rect(0,-.238,w+.226,.787,7.432);
      });
    }else{
      side(20.345,4.697,7.491,pearl);
      side(20.376,5.614,6.854,white,4);
    }
  }
  m.ring(0,0,20.47,20.47,7.404,21.174,21.174,7.822,pearl,n);
  m.disc(0,0,21.174,7.822,h,reef,n);
  m.ring(0,0,13.99,13.99,h,10.31,10.31,9.272,rim,n);
  m.disc(0,0,10.316,9.258,10.63,ocean,n);
  m.ring(0,0,10.94,10.94,10.63,4.638,4.638,12.04,cloud,n);
  m.disc(0,0,4.677,12.04,12.614,reef,n);
  if(!m.near)return;
  for(const [r,y,b] of [[21.18,h,7.399],[13.99,9.272,h],[10.934,10.665,9.272],[7.93,11.517,10.661],[4.666,12.614,11.512]]){
    landing(m,r,y,b);
  }
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    m.frame(0,0,a,()=>{
      m.box(0,10.331,.164,.227,9.229,10.64,pearl);
      m.beam([0,10.641,10.836],[0,12.116,4.501],.081,steel);
      if(i%2===0)m.beam([0,8.452,13.729],[0,9.353,10.19],.092,steel);
    });
  }
}

function porch(m){
  m.box(0,21.171,13.781,5.775,4.746,5.056,cloud);
  m.box(0,21.202,14.016,5.899,5.032,5.222,reef);
  for(const s of pair)m.disc(s*5.578,22.958,.313,-.58,4.765,pearl,10);
  if(!m.near)return;
  m.loft(0,21.202,14.016,5.899,5.222,4.726);
  forecourt(m);
  stairs(m,0,19.367,10.38,4.461,2,.494,.162);
  for(const s of pair){
    const a=s*5.578;
    m.disc(a,22.958,.454,-.67,.693,slate,12);
    m.disc(a,22.958,.421,.693,.831,reef,12);
    m.disc(a,22.958,.409,4.391,4.776,rim,12);
    m.rect(a,22.958,.821,.821,4.735);
    m.box(s*3.58,19.715,1.068,1.343,.16,4.768,pearl);
    m.rect(s*3.58,19.715,1.068,1.343,4.751);
    m.box(s*2.862,19.835,.581,.447,deck,4.071,steel);
    m.rect(s*2.862,19.835,.581,.447,4.071);
    // Open double doors with narrow brass handles on both faces.
    m.frame(s*2.66,19.832,0,()=>{
      m.box(0,1.061,.178,2.12,deck,3.851,sea);
      for(const side of pair){
        m.box(side*.099,1.061,.05,1.921,.813,3.693,pool);
        m.box(side*.203,1.939,.074,.073,1.196,2.032,sand);
      }
      m.rect(0,1.061,.21,2.12,3.842);
    });
  }
  m.box(0,19.868,6.964,.657,3.803,4.839,ocean);
  m.loft(0,19.868,6.964,.657,4.839,3.803);
  m.box(0,23.933,7.51,.498,4.387,5.871,pearl);
  m.loft(0,23.933,7.51,.498,5.871,4.387);
  panel(m,0,24.214,7.372,4.457,5.811,white,5);
  for(const x of [-4.557,-2,0,2,4.557])m.box(x,21.751,.397,1.581,4.654,4.762,white,6);
}

// Local +X is the direction of travel. A narrow peduncle connects each
// body to the two tips of its tail. Use the same sections for both flanks.
function body(m,profile,n,ink){
  const loop=([x,y,ry,rz])=>Array.from({length:n},(_,k)=>{
    const a=k*TAU/n;
    return [x,y+ry*cos(a),rz*sin(a)];
  });
  let last=loop(profile[0]);
  for(let j=1;j<profile.length;j++){
    const next=loop(profile[j]);
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      m.face(last[i],last[k],next[k],next[i],ink(i,j));
    }
    last=next;
  }
}
function animal(m,where,s,draw){
  const tr=([x,y,z])=>[where[0]+s*x,where[1]+s*y,where[2]+s*z];
  return draw({
    face:(a,b,c,d,ink)=>m.face(tr(a),tr(b),tr(c),tr(d),ink),
    tri:(a,b,c,ink)=>m.tri(tr(a),tr(b),tr(c),ink),
    pupil:(x,y,z,r,c)=>{
      const [u,v,w]=tr([x,y,z]);
      m.box(u,w,s*r,s*r*.729,v-s*r/2,v+s*r/2,c);
    }
  });
}
function fish(m,pt,length,color,bar){
  animal(m,pt,length,f=>{
    const top=tint(color,.71),under=tint(color,1.113);
    body(f,[[-.322,0,0,0],[-.261,0,.042,.029],[-.101,.007,.171,.089],
      [.03,.014,.192,.095],[.141,.016,.167,.086],[.262,-.006,.104,.057],[.355,0,0,0]],6,
      (i,j)=>j===bar?ocean:i===0||i===5?top:i===2||i===3?under:color);
    f.face([-.268,.027,0],[-.558,.169,0],[-.497,.018,0],[-.27,-.016,0],top);
    f.face([-.268,-.019,0],[-.548,-.164,0],[-.498,.022,0],[-.27,.011,0],color);
    f.tri([.128,.139,0],[-.163,.272,0],[-.208,.071,0],top);
    for(const side of pair){
      f.tri([.128,.044,.081*side],[-.04,-.131,.157*side],[.06,-.035,.097*side],under);
      f.pupil(.213,.044,side*.078,.057,0xf5d888);
      f.pupil(.219,.048,side*.088,.034,0x132c35);
    }
  });
}
function turtle(m){
  animal(m,[0,1.97,0],1.604,t=>{
    // Rounded carapace, pale plastron, olive scutes and a pair of long foreflippers.
    const shell=[0x536645,0x758043,0x485637,0x738755];
    body(t,[[-.536,0,0,0],[-.405,.045,.114,.193],[-.234,.084,.171,.281],
      [.02,.127,.212,.329],[.238,.113,.183,.293],[.359,.072,.123,.19],[.394,.051,0,0]],12,
      (i,j)=>i>3&&i<8?0xb8b37c:shell[(i+3*j)%4]);
    body(t,[[.274,.038,0,0],[.369,.059,.092,.106],[.462,.082,.114,.108],[.577,.066,.084,.087],[.646,.052,0,0]],8,
      i=>i>1&&i<6?0xd6c884:0x879661);
    for(const side of pair){
      const z=v=>v*side;
      t.face([.338,.043,z(.158)],[.22,.01,z(.18)],[.117,-.127,z(.457)],[.278,-.086,z(.467)],0x9eae71);
      t.tri([.117,-.127,z(.457)],[.278,-.086,z(.467)],[-.029,-.307,z(.721)],0x6c8258);
      t.tri([-.206,.036,z(.231)],[-.358,.064,z(.196)],[-.526,-.096,z(.356)],0x939857);
      t.pupil(.547,.111,z(.083),.041,0x142823);
      t.pupil(.552,.12,z(.096),.019,0xf1d890);
    }
  });
}
function shoals(m){
  m.frame(-5.054,3.372,.736,()=>turtle(m));
  // Keep all orbits clear of the walkway. The third set crosses above
  // the arch and is visible through it from both ends.
  const swim=(x,y,z,period,slopes,rows)=>{
    m.moving([x,y,z],slopes,period,()=>{
      for(const [a,r,dy,length,ink,bar] of rows){
        m.frame(x,z,-a+(period<0?PI:0),()=>{
          fish(m,[0,y+dy,Math.sign(period)*r],length,ink,bar);
        });
      }
    });
  };
  const gold=0xfad362,coral=0xee915f,sky=0x7bded8,blue=0x4c94bc;
  swim(-5.514,2.411,-2.236,27,[0,1,0],[
    [0,1.834,.057,.712,gold,3],[.479,1.492,-.381,.549,coral,0],[.87,1.944,.093,.488,gold,3],
    [1.32,1.643,-.127,.696,gold,3],[2.121,1.784,.28,.658,coral,0],[4.924,1.897,.309,.811,gold,3],
    [5.187,1.497,-.108,.617,coral,0],[5.5,1.895,-.415,.572,gold,3]
  ]);
  swim(5.865,1.977,2.815,-34,[0,1,0],[
    [0,2.033,.246,.778,sky,0],[.498,1.805,-.227,.632,blue,5],[.89,2.067,.177,.874,sky,0],
    [2.7,1.986,.461,.647,blue,5],[3.367,1.885,.214,.774,blue,5],[4.01,2.118,-.227,.539,sky,0]
  ]);
  swim(0,5.711,0,42,[0,1,0],[
    [-.361,5.421,.205,.944,sky,0],[.03,4.958,.073,1.253,blue,0],[.431,5.306,.178,.847,sky,0],
    [2.663,5.043,.12,1.552,0x839f9a,0],[3.089,5.445,-.099,1.126,sky,0],
    [3.534,4.822,.345,1.164,sky,0],[4.417,4.483,-.213,.931,blue,0]
  ]);
}

// The dry path stays level through the turn at the back of the gallery.
// The two tanks include the space above the tunnel between them.
function rib(m,z){
  const n=20;
  const point=i=>[3.08*cos(i*PI/n),1.39+3.08*sin(i*PI/n),z];
  for(let j=0;j<n;j++)m.beam(point(j),point(j+1),.083,0x9bbcb1,5);
}
function lintel(m,z,rise){
  const n=20;
  for(let j=0;j<n;j++){
    const a=PI*j/n,b=PI*(j+1)/n;
    const u=3.097*cos(a),v=3.097*cos(b);
    m.face([v,1.39+3.097*sin(b),z],[u,1.39+3.097*sin(a),z],[u,rise,z],[v,rise,z],0x466a73);
  }
  for(const s of pair)m.box(s*6.226,z,6.264,.326,-.861,rise,0x223e49);
  m.loft(0,z,6.19,.331,rise,4.465);
}

// A short bench faces the fork on each side of the entrance, back from
// the recorded footpath. Shrubs fit in low stone tubs outside the steps.
function forecourt(m){
  for(const s of pair){
    const x=s*7.469,z=20.909;
    m.disc(x,z,.949,-.48,.394,slate,12);
    m.ring(x,z,.949,.949,.383,1.018,1.018,.513,pearl,12,0x584936);
    m.rect(x,z,1.641,1.641,.527);
    shrub(m,x,z,.628,.823,s+2);
    m.frame(s*10.412,19.324,s*.472,()=>{
      for(let i=0;i<5;i++){
        const wood=i%2?0x9b683b:0xba8658;
        m.box(0,i*.136-.246,2.423,.104,.389,.469,wood);
        if(i<3)m.box(0,-.308-i*.028,2.423,.074,.58+.135*i,.681+.135*i,wood);
      }
      for(const end of [-.96,.96]){
        m.box(end,0,.091,.693,.317,.399,steel);
        for(const leg of [-.266,.268])m.box(end,leg,.076,.077,-.417,.412,ocean);
        m.beam([end,.248,-.363],[end,1.013,-.448],.058,ocean);
      }
      m.rect(0,-.058,2.423,.763,1.019);
    });
  }
}
function starfish(m,x,z,r,a){
  const tip=i=>[x+cos(i*PI/5+a)*r*(i%2?.421:1),.307,z+sin(i*PI/5+a)*r*(i%2?.421:1)];
  for(let k=0;k<10;k++)m.tri(tip(k),[x,.413,z],tip(k+1),k%2?0xcf7451:0xf59559);
}
function reefBranch(m,x,z,k){
  const stem=[x,.293,z],joint=[x+.052,.979,z-.138];
  const c=k%2?0xe59262:0xde6463;
  m.beam(stem,joint,.095,tint(c,.72));
  for(let j=0;j<5;j++){
    const a=TAU*(j*.2+k*.033),b=sin(a)*.296,d=cos(a)*.385;
    const p=[joint[0]+b,1.134+sin(2*a)*.103,joint[2]+d];
    m.beam(joint,p,.078,c,4);
    m.beam(p,[p[0]+b*.38,p[1]+.172+.194*cos(2.43*a),p[2]+d*.49],.058,tint(c,1.135),4);
    m.beam(p,[p[0]-d*.393,p[1]+.227,p[2]+b*.247],.05,tint(c,1.212),4);
  }
}
function tunnelTrim(m){
  // The arcs read as a rounded inner edge even against the dark portals.
  for(const z of [-10.394,10.394]){
    for(let j=0;j<16;j++){
      const a=j*PI/16,b=(j+1)*PI/16;
      const v=(p,r)=>[r*cos(p),1.391+r*sin(p),z];
      m.face(v(a,3.096),v(a,3.399),v(b,3.399),v(b,3.096),0x4a817e);
      m.beam(v(a,3.317),v(b,3.317),.042,0xc5fbe6);
    }
  }
  for(const s of pair)m.frame(0,0,s*PI/2,()=>{
    for(let i=0;i<4;i++){
      const x=-7.5+i*5;
      m.box(x,2.875,.083,.129,.396,1.402,steel);
      panel(m,x,2.776,3.796,.583,.998,white,7);
      for(let j=0;j<2;j++){
        const a=.419+.041*j,y=1.391+3.084*sin(a),z=3.084*cos(a);
        m.face([x-2.41,y,z],[x+2.357,y+.043,z],[x+1.263,y+.063,z],[x-1.944,y+.027,z],j?0x5c8390:0x719b9f);
      }
    }
  });
}

function reefRocks(m,x,z,k){
  const r=.428+.211*(k%3),p=k*.63;
  const stone=k%2?0x5e7566:0x55675d;
  m.ring(x,z,r,.713*r,.13,r*.714,r*.582,.326+r*.421,stone,6,null,p);
  m.ring(x,z,r*.714,r*.582,.326+r*.421,.337*r,.346*r,.354+r*.72,tint(stone,.852),6,tint(stone,1.161),p);
  if(k%3===1)return;
  for(let j=0;j<4;j++){
    const a=cos(k+j),b=sin(k-j),h=.872+.61*sin(k*3+j);
    const c=[0x4f9771,0x33795d,0x76b65f,0x448665][j];
    const t=x+r*.694*a,u=z+r*.856*b;
    m.face([t-.072,.254,u],[t+.062,.262,u],[t+.192,h+.497,u+b*.061],[t+.036,h+.509,u+b*.092],c);
    m.tri([t+.197,h+.45,u+b*.061],[t+.027,h+.452,u+b*.082],[t-.152,h+.977,u+b*.163],tint(c,1.124));
  }
}
function tunnel(m){
  const extent=9.25;
  for(const s of pair){
    m.frame(0,0,s<0?PI:0,()=>{
      // Back wall of the tank and a light shaft under the water surface.
      m.frame(extent,0,PI/2,()=>panel(m,0,0,20.345,0,7.11,white,8));
      m.box(6.22,0,6.266,20.28,-.39,.261,0x788668,0,3,3,0x94aa84);
      m.rect(6.22,0,6.566,20.297,7.368);
      for(let k=0;k<16;k++){
        reefRocks(m,7.039+1.296*sin(k*2.538),-9.102+1.187*k,k+3*s+7);
      }
      for(let i=0;i<5;i++)reefRocks(m,4.258+.393*sin(i*2),-8.88+4.507*i,i+3);
      m.box(3.059,0,.343,20.332,-.345,1.28,0x49666a);
      m.box(3.059,0,.451,20.369,1.225,1.408,0x365762);
      m.box(3.059,0,.501,20.377,1.391,1.475,0x88b2ac);
      m.box(2.863,0,.04,20.394,.456,.526,cloud,6);
      m.rect(3.058,0,.51,20.444,1.475);
      for(let i=-4;i<=4;i++)m.box(2.871,i*2.07,.079,.094,.396,1.293,0x778c87);
      for(let i=0;i<3;i++){
        m.frame(2.752,i*6-5.889,PI/2,()=>{
          m.box(0,0,1.172,.13,1.064,1.629,0x375757);
          panel(m,0,.089,1.057,1.108,1.57,white,s<0?9+i:i===1?10:11);
          m.rect(0,0,1.172,.173,1.629);
        });
      }
    });
  }
  m.face([-9.265,6.951,10.323],[9.265,6.951,10.323],[9.265,6.951,-10.323],[-9.265,6.951,-10.323],white,12);
  m.loft(0,0,18.531,20.624,7.407,6.935);
  for(const z of [-10,-5,0,5,10])rib(m,z);
  // Uprights and reveals at the dry ends.
  for(const z of [-10.196,10.196]){
    lintel(m,z,7.396);
    for(const s of pair){
      m.box(s*3.052,z,.352,.401,deck,1.501,rim);
      m.rect(s*3.052,z,.352,.401,1.501);
    }
  }
  for(const s of pair){
    for(let i=0;i<4;i++){
      reefBranch(m,s*(5.963+.47*cos(i*3)),i*4.54-7.121,2*i+(s===1?1:0));
      starfish(m,s*(4.395+.48*cos(i)),i*4.46-8.205,.336+.066*(i%2),s*.413);
    }
  }
  tunnelTrim(m);
  shoals(m);
}
function drySide(m,deep){
  const a=deep?10.34:-16.505,b=deep?19.952:-10.295,d=b-a;
  const w=deep?7.784:10.423;
  const y=deep?4.701:4.836;
  m.box(0,(a+b)/2,w,d,y,y+.214,0x354957);
  m.loft(0,(a+b)/2,w,d,y+.214,y);
  for(const s of pair){
    m.box(s*(w+.185)/2,(a+b)/2,.373,d+.156,-.252,y+.075,slate);
    m.rect(s*(w+.185)/2,(a+b)/2,.373,d+.156,y+.106);
    m.frame(s*(w/2-.132),(a+b)/2,s*PI/2,()=>{
      panel(m,0,.099,d,deck,y,white,deep?13:14);
      m.box(0,.158,d,.181,deck,deck+.187,rim);
      m.box(0,.19,d-.166,.188,y-.443,y-.305,pearl,6);
    });
  }
  if(!deep){
    m.box(0,a,10.79,.272,-.231,4.852,slate);
    panel(m,0,a+.155,10.438,deck,4.819,white,15);
    m.rect(0,a,10.79,.272,4.852);
  }
  for(const u of [-1.483,0,1.483])m.box(u,(a+b)/2,.217,d-.443,y-.081,y+.034,white,6);
}
function gallery(m){
  m.box(0,1.3865,6.083,35.961,-.713,deck,0x597481);
  m.tread(0,1.3865,6.083,35.961,deck);
  for(const [a,b,w] of [[-16.594,-10.23,10.512],[10.238,19.367,7.943]]){
    for(const s of pair){
      m.box(s*(w+6.083)/4,(a+b)/2,(w-6.083)/2,b-a,-.68,deck,0x597481);
      m.tread(s*(w+6.083)/4,(a+b)/2,(w-6.083)/2,b-a,deck);
    }
  }
  for(const s of pair)m.box(s*2.117,.437,.101,32.8,deck-.058,deck+.019,azur,6);
  for(let j=0;j<39;j++)m.box(0,-15.568+.897*j,5.734,.041,deck-.043,deck+.016,0x405a67);
  tunnel(m);
  drySide(m,true);
  drySide(m,false);
}
export function songdowonAquarium(m){
  apron(m);
  m.frame(axis,cz,PI,()=>{
    rotunda(m);
    porch(m);
    if(m.near)gallery(m);
  });
}
