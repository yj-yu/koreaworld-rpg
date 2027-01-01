// Inner Kumgang. The gate rock, lion pillars and two-level guardian plinth
// follow their recorded dimensions. Eroded surfaces, fine cuts, approach
// steps and the vegetation around the surviving stones are interpretations.
import { TEX, PI, TAU, sin, cos, min, max, abs, round, mix, tint } from './model-kit.mjs';

const sides=[-1,1], index=n=>Array.from({length:n},(_,i)=>i);
const noise=i=>sin(31.813*i+cos(53.91*i+.17)*13.101);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const cell=TEX.dorm, split=patch(5,5,131,97), dressed=patch(146,5,104,98);
const sand=patch(5,113,130,69), cuts=patch(145,178,76,38), curls=patch(201,112,50,58);
const grey=0xbab6ad, edge=0xd2cbbd, shadow=0x948676, seam=0x655749;
const natural=0xbfb9ac, relief=0xd3c7b7;
const up=([x,y,z],h)=>[x,y+h,z];

function plate(m,pts,c,p=dressed) {
  if(Array.isArray(c)){
    for(const i of [0,1,3,1,2,3])m.vertex(pts[i],c[i],cell,p[i]);
  }else if(pts.length===4)m.face(...pts,c,cell,p);
  else m.tri(...pts,c,cell,p);
}

// An open chisel bed, measured outwards from the backing plane. All the
// shallow incisions sample the surface beneath them, including the cheeks.
function chisel(m,base,scale=1) {
  const pt=(x,y,z)=>[scale*x,base+scale*y,scale*z];
  function carve(rows,c,n=8,lift=()=>0,skin=dressed) {
    const at=(x,y)=>{
      const k=rows.findIndex(r=>r[0]>=y);
      const [,u,w,v,r]=k<0?rows.at(-1):k===0?rows[0]:
        mix(rows[k-1],rows[k],(y-rows[k-1][0])/(rows[k][0]-rows[k-1][0]));
      return v+r*Math.sqrt(max(0,1-abs((x-u)/w)**3.2))+lift(x,y);
    };
    // Keep the outer end of a taper broad enough to survive 2 cm packing.
    const sections=rows.map(([y,u,w])=>{
      const count=min(n,max(2,Math.floor(w*scale/.013)));
      return index(count+1).map(i=>{
        const x=u+w*(2*i/count-1);
        return pt(x,y,at(x,y));
      });
    });
    const tex=(t,j)=>mix(mix(skin[0],skin[1],t),mix(skin[3],skin[2],t),j/(rows.length-1));
    for(let j=1;j<rows.length;j++){
      const a=sections[j-1],b=sections[j],p=a.length-1,q=b.length-1;
      for(let i=0,k=0;i<p||k<q;){
        const stain=.798+.211*Math.sin(PI*(i+.46)/(p+.81));
        const col=tint(c,stain+.032*noise(i+5*j));
        if((i+1)*q<=(k+1)*p){
          m.tri(a[i],a[i+1],b[k],col,cell,[tex(i/p,j-1),tex((i+1)/p,j-1),tex(k/q,j)]);
          i++;
        }else{
          m.tri(a[i],b[k+1],b[k],col,cell,[tex(i/p,j-1),tex((k+1)/q,j),tex(k/q,j)]);
          k++;
        }
      }
    }
    for(const row of [sections[0],sections.at(-1),sections.map(r=>r[0]),sections.map(r=>r.at(-1))]){
      const back=([x,y])=>[x,y,-.024];
      for(let i=1;i<row.length;i++){
        const a=row[i-1],b=row[i];
        m.face(a,b,back(b),back(a),tint(c,.684));
      }
    }
    return at;
  }
  function groove(z,path,width=.046,c=shadow,lip=true,bias=0) {
    let prev;
    for(let j=0;j<path.length;j++){
      const [x,y]=path[j],a=path[max(0,j-1)],b=path[min(path.length-1,j+1)];
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const p=(t,d)=>pt(x-t*sin(angle)/scale,y+t*cos(angle)/scale,z(x,y)+(d+bias)/scale);
      const row=[p(-width*.5,.018),p(width*.5,.026),p(width*1.21,.046)];
      if(prev){
        m.face(prev[0],row[0],row[1],prev[1],c);
        if(lip)m.face(prev[1],row[1],row[2],prev[2],0xded3bd);
      }
      prev=row;
    }
  }
  function stud(x,y,z,w,h,d,c,n=7) {
    const center=pt(x,y,z+d),points=index(n).map(i=>pt(x+w*cos(i*TAU/n),y+h*sin(i*TAU/n),z));
    for(let i=0;i<n;i++)m.tri(points[i],points[(i+1)%n],center,c);
  }
  return {pt,carve,groove,stud};
}

function head(m,k,crowned) {
  const {carve,groove,stud}=k;
  // Broad, square lower jaw, short neck and pronounced folded lids.
  carve([[2.66,0,.183,.077,.098],[2.77,0,.218,.085,.146],[2.93,0,.239,.087,.189],[3.045,0,.195,.081,.173]],0xc9b8a1,6);
  const z=carve([[2.938,0,.128,.13,.17],[2.997,0,.246,.111,.212],
    [3.103,0,.296,.108,.232],[3.207,0,.323,.114,.236],
    [3.331,0,.309,.108,.242],[3.439,0,.293,.12,.216],[3.516,0,.215,.11,.17]],
    0xddcfbe,10,(x,y)=>.035*cos(9.1*x)*cos(11*y-1)*sin(4.7*x)**2);
  for(const s of sides){
    carve([[3.012,.307*s,.043,.057,.086],[3.188,.341*s,.063,.074,.134],
      [3.282,.329*s,.058,.074,.114],[3.331,.317*s,.043,.061,.084]],0xc1b39e,3);
    if(!crowned){
      groove(()=>.194,[[.352*s,3.269],[.323*s,3.182],[.319*s,3.107]],.037,shadow,false);
      groove(z,[[.067*s,3.292],[.129*s,3.333],[.194*s,3.338],[.252*s,3.295]],.037);
    }
    groove(z,[[.068*s,3.189],[.131*s,3.201],[.191*s,3.204],[.245*s,3.19]],
      crowned?.033:.041,seam,!crowned,.009);
  }
  carve([[3.108,0,.069,.312,.078],[3.157,0,.078,.347,.088],
    [3.242,0,.044,.344,.041],[3.296,0,.048,.334,.02]],0xcfbeaa,3);
  groove(z,[[-.106,3.05],[-.05,3.035],[.036,3.036],[.1,3.05]],.035,0x775b4f,!crowned,.006);
  if(crowned){
    carve([[3.389,0,.3,.096,.281],[3.463,0,.322,.1,.271],[3.515,0,.249,.12,.212],
      [3.653,0,.137,.081,.113],[3.7,0,.066,.09,.095]],0xb1a48e,7);
    stud(0,3.533,.313,.1,.123,.098,edge,6);
    for(const s of sides)stud(.187*s,3.549,.268,.074,.111,.068,0xd3c3ab,6);
  }else{
    carve([[3.372,0,.31,.132,.214],[3.445,0,.337,.118,.26],[3.531,0,.286,.117,.217],
      [3.618,0,.184,.121,.164],[3.673,0,.125,.101,.128],[3.7,0,.068,.093,.076]],
      0xb6aba0,9,undefined,curls);
    stud(0,3.532,.314,.073,.068,.072,0xe1d0b5);
  }
}

function gesture(k,raised,crowned) {
  const {carve,groove,stud}=k;
  // The left hand joins thumb and middle finger in front of the robe.
  const z=carve([[1.983,.437,.086,.183,.083],[2.049,.395,.128,.189,.115],
    [2.164,.25,.245,.224,.123],[2.237,.244,.213,.221,.137],[2.29,.254,.08,.202,.087]],
    0xbfac98,6);
  const hand=carve([[2.085,.097,.106,.284,.068],[2.142,.094,.166,.293,.086],
    [2.206,.071,.161,.301,.079],[2.259,.036,.092,.312,.061]],
    0xd7c8b0,5);
  groove(z,[[.336,2.054],[.427,2.124],[.436,2.218]],.039,shadow,!crowned);
  stud(.002,2.179,.387,.06,.051,.024,0x7d6958,6);
  if(!crowned)groove(hand,[[.11,2.16],[.179,2.157],[.221,2.18]],.032,seam,false);
  if(raised){
    carve([[2.102,-.43,.064,.184,.092],[2.179,-.451,.135,.187,.125],
      [2.339,-.478,.132,.181,.15],[2.53,-.522,.092,.186,.143]],0xb6a48c,5);
    const palm=carve([[2.403,-.502,.082,.264,.103],[2.514,-.514,.129,.278,.108],
      [2.628,-.519,.126,.283,.107],[2.754,-.547,.095,.276,.066],
      [2.807,-.544,.062,.25,.04]],0xddcbb0,6);
    groove(palm,[[-.452,2.473],[-.521,2.553],[-.59,2.574]],.034,0x907962,false);
    groove(palm,[[-.531,2.632],[-.533,2.71],[-.548,2.766]],.034,shadow,false);
    stud(-.422,2.599,.364,.057,.112,.083,0xd9c6ae,6);
  }else{
    const drape=carve([[1.604,-.543,.078,.127,.076],[1.806,-.523,.115,.176,.083],
      [2.069,-.465,.138,.195,.121],[2.33,-.406,.148,.171,.106],
      [2.5,-.399,.121,.099,.107]],0xc2b29d,6);
    groove(drape,[[-.395,2.316],[-.418,2.111],[-.441,1.954],[-.502,1.816]],.042,shadow,!crowned);
    const palm=carve([[1.39,-.562,.067,.118,.055],[1.457,-.569,.105,.156,.098],
      [1.573,-.556,.114,.181,.112],[1.697,-.527,.08,.186,.091],
      [1.781,-.516,.068,.141,.056]],0xd5c5ae,5);
    groove(palm,[[-.61,1.56],[-.561,1.592],[-.506,1.621]],.037,0x806f5c,!crowned);
  }
}

function standing(m,x,y,w,raised=false,crowned=false) {
  m.frame(x,0,0,()=>{
    const k=chisel(m,y,w),{carve,groove,stud}=k;
    const body=carve([[.305,.026,.383,.033,.156],[.486,.028,.477,.056,.142],
      [.641,.014,.489,.046,.156],[.803,-.016,.466,.038,.145],
      [1.24,-.033,.396,.046,.153],[1.6,-.02,.376,.042,.17],
      [1.993,-.05,.429,.047,.183],[2.237,0,.492,.051,.181],
      [2.525,0,.57,.049,.184],[2.688,0,.565,.042,.173],
      [2.757,.008,.481,.029,.141],[2.825,.01,.215,.033,.107]],
      relief,10,(x,y)=>.018*cos(x*25-y*2.1));
    head(m,k,crowned);
    const lower=carve([[.014,-.027,.354,.05,.104],[.068,-.042,.475,.04,.155],
      [.177,-.04,.527,.053,.128],[.213,-.03,.488,.048,.083]],0xb8aa92,7);
    for(const s of sides){
      const d=.176*s-.063;
      carve([[.135,d-.037,.163,.132,.057],[.22,d-.038,.174,.141,.107],
        [.318,d+.016,.157,.127,.121],[.448,d+.035,.119,.061,.135]],0xd4c4aa,4);
      const shawl=carve([[.531,.552*s,.087,.061,.085],[.711,.441*s,.192,.08,.128],
        [.935,.387*s,.178,.097,.154],[1.411,.366*s,.131,.112,.147],
        [1.94,.358*s,.148,.122,.165],[2.283,.351*s,.161,.146,.127],
        [2.678,.341*s,.117,.14,.126],[2.799,.286*s,.065,.119,.108]],
        0xc5b69e,5);
      for(let j=0;j<(crowned?1:2);j++){
        const off=j*.107;
        groove(shawl,[[s*(.315+off),2.698],[s*(.258+off),2.323],[s*(.294+off),1.918],
          [s*(.298+off),1.471],[s*(.331+off),1.142],[s*(.412+off),.878],[s*(.548+off*.6),.711]],
          .04,shadow,!crowned);
      }
    }
    for(let i=-2;i<=2;i++){
      const a=i*.173-.041;
      groove(lower,[[a-.067,.154],[a,.067],[a+.065,.156]],.033,shadow,false);
    }
    for(let i=0;i<(crowned?2:3);i++){
      const y=.399+i*.139;
      groove(body,[[-.399,y+.1],[-.283,y+.087],[-.15,y+.146],[-.052,y+.058],
        [.049,y],[.156,y+.01],[.325,y+.135],[.4,y+.084]],.039,shadow,!crowned,.003);
    }
    // V-shaped folds on the central robe. The attendants wrap it diagonally.
    for(let i=0;i<3;i++){
      const y=1.022+i*.283;
      groove(body,raised?[[-.244,y+.265],[-.13,y+.144],[.013,y],[.109,y+.093],[.233,y+.307]]:
        [[-.264,y+.224],[-.146,y+.114],[.024,y+.044],[.143,y],[.227,y+.018]],.039);
    }
    groove(body,[[-.246,2.034],[-.153,1.997],[.004,1.969],[.179,1.978],[.261,2.028]],.042);
    groove(body,[[-.241,2.719],[-.14,2.704],[.003,2.675],[.11,2.689],[.244,2.716]],.037);
    if(crowned){
      stud(.006,2.486,.243,.086,.136,.106,0xd1b991);
    }else{
      // Small incised manji on the breast.
      for(let j=0;j<4;j++){
        const a=j*PI/2;
        groove(body,[[0,0],[.081,0],[.081,.073]].map(([x,y])=>
          [x*cos(a)-y*sin(a),2.478+x*sin(a)+y*cos(a)]),.031,0x776959,false);
      }
    }
    gesture(k,raised,crowned);
  });
}

// Lower relief on the opposite face. The tablet is a curved set of tiny
// raised seats, so that it is also legible when seen from along the path.
function seats(m) {
  for(let j=0;j<4;j++)for(let i=0;i<15;i++){
    const x=(i-7)*.43, y=.79+j*.498+.018*noise(i+j*3);
    const h=.39+.011*noise(i), d=.073+.014*noise(j+7*i);
    const p=(u,v)=>[x+(.194-.152*v**7-.021*sin(v*TAU))*u,y+h*v,.012+(1-u*u*.91)*d*(1-.42*abs(2*v-1))];
    const t=(u,v)=>uv(168.5+u*(24-17*v**7),172-v*61);
    const a=[-1,-.48,0,.48,1],b=[0,.29,.61,.868,1];
    for(let k=1;k<b.length;k++)for(let l=1;l<a.length;l++){
      const r=a[l-1],s=a[l],q=b[k-1],v=b[k];
      plate(m,[p(r,q),p(s,q),p(s,v),p(r,v)],tint(0xd7cbb9,1+.043*noise(i+j*15)),
        [t(r,q),t(s,q),t(s,v),t(r,v)]);
    }
    for(const s of sides){
      for(let k=1;k<b.length;k++){
        const a=p(s,b[k-1]),c=p(s,b[k]);
        m.face(a,c,[c[0],c[1],-.018],[a[0],a[1],-.018],0x9b8e7c);
      }
    }
    for(const v of [0,1])for(let k=1;k<a.length;k++){
      const b=p(a[k-1],v),c=p(a[k],v);
      m.face(b,c,[c[0],c[1],-.018],[b[0],b[1],-.018],0x877e6f);
    }
  }
}

// The two stones form a gate. Only the larger eastern stone has the deep
// rectangular recess. Keep the continuous bevel between it and the floor.
function gateStone(m) {
  const q=(a,b,c,d,col=natural,p=split)=>plate(m,[a,b,c,d],col,p);
  const tri=(a,b,c,col=natural)=>plate(m,[a,b,c],col,split);
  const f=[[-4.23,6.57,1.57],[-3.89,7.58,2.375],[-3.1,7.424,2.48],[-1.139,6.42,2.605],
    [.813,5.32,2.558],[2.302,4.013,1.971],[3.551,2.629,1.463],[4.726,1.113,.646]];
  const r=[[-4.23,5.883,-1.552],[-3.752,6.64,-2.151],[-2.68,6.107,-2.344],[-1.243,5.693,-2.43],
    [.742,4.424,-2.392],[2.517,3.64,-2.458],[3.47,2.863,-2.43],[4.726,1.399,-.758]];
  const crest=[[-4.23,6.823,.24],[-3.89,7.841,.512],[-3.158,8,.814],[-1.227,6.957,.301],
    [.853,5.721,.648],[2.402,4.437,.282],[3.53,3.19,-.383],[4.726,1.491,-.113]];
  const front=[[-4.23,1.214,1.57],[-3.89,1.214,2.492],[.813,1.214,2.492],
    [2.302,1.214,2.078],[3.551,1.214,1.913],[4.726,.561,1.138]];
  const foot=[[-3.52,-.653,1.29],[-3.275,-.653,1.871],[.749,-.653,2.202],
    [2.466,-.653,1.945],[3.624,-.653,1.802],[4.382,-.653,.981]];
  const topA=[-3.89,5.32,2.558],topB=f[4];
  const leftA=[-4.23,1.214,-1.552],leftB=[-4.23,4.368,-1.552],leftC=[-4.23,4.368,1.57];
  const back=[[-3.752,.584,-2.43],[3.47,.584,-2.43],[3.47,2.863,-2.43],[-3.752,2.863,-2.43]];
  const sole=[[-3.714,-.653,-1.44],[-3.483,-.653,-2.107],[3.494,-.653,-2.236],[4.326,-.653,-.915]];
  for(let j=1;j<f.length;j++){
    q(f[j-1],f[j],crest[j],crest[j-1],tint(0xc4b9a4,.992+.08*noise(j)));
    q(crest[j-1],crest[j],r[j],r[j-1],tint(0xa9a186,.993+.096*noise(j+2)));
  }
  const A=front[1],B=front[2];
  for(let i=1;i<foot.length;i++){
    q(foot[i-1],foot[i],front[i],front[i-1],i===2?0xd3c9bb:0xaaa090,i===2?cuts:split);
  }
  q(front[0],A,topA,leftC);
  q(leftC,topA,f[1],f[0],0xafa692);
  tri(topA,f[2],f[1]);tri(topA,f[3],f[2],0xb9b3ac);tri(topA,f[4],f[3],0xb4aea4);

  // The back wall of the recess is sunk 46 cm, leaving the heads in
  // shadow and enough stone at the foot to support the tilted lotuses.
  const a=[-3.759,1.287,2.069],b=[.725,1.287,2.069];
  const c=[.725,5.19,2.069],d=[-3.759,5.19,2.069];
  q(A,B,b,a,0xa29a8b);
  q(B,topB,c,b,0x82766a);q(topB,topA,d,c,0x71685c);q(topA,A,a,d,0x8e8173);
  q(a,b,c,d,0xa79a88,dressed);
  m.frame(-1.517,2.069,0,()=>{
    if(m.near){
      for(let j=-1;j<=1;j++)standing(m,j*1.438,1.319+.018*j,1,j===0);
    }else{
      const {carve}=chisel(m,1.321);
      for(let i=-1;i<=1;i++){
        const x=i*1.438;
        carve([[0,x,.51,.053,.175],[1.354,x,.418,.051,.166],[2.614,x,.596,.073,.228],
          [2.891,x,.2,.081,.21],[3.216,x,.35,.119,.235],[3.7,x,.107,.072,.106]],relief,4);
      }
    }
  });
  // The place name alone is legible here. The other incision marks are
  // deliberately too worn to suggest a transcription.
  const edge=[front[2],front[3],f[5],topB];
  q(...edge,0xbeb19d);
  if(m.near){
    const p=(x,y)=>mix(mix(edge[0],edge[1],x),mix(edge[3],edge[2],x),y);
    for(let i=0;i<3;i++){
      const y=.693-i*.306,v=y+.259;
      const pt=(x,y)=>{const [a,b,c]=p(x,y);return [a+.014,b,c+.043];};
      q(pt(.17,y),pt(.79,y),pt(.79,v),pt(.17,v),0xaba592,patch(5+i*47,189,34,28));
    }
  }
  q(front[3],front[4],f[6],f[5],0xb1aa9c);
  q(front[4],front[5],f[7],f[6],0xbfb3a3);
  const small=[4.726,.561,-.983];
  q(foot[5],sole[3],small,front[5],0x938c7a);
  q(front[5],small,r[7],f[7]);tri(f[7],r[7],crest[7]);

  q(foot[0],sole[0],leftA,front[0],0xafa393);
  q(front[0],leftA,leftB,leftC,0xbab09e,dressed);
  q(leftA,sole[0],sole[1],back[0],0xa59989);
  q(leftB,leftA,back[0],back[3]);q(r[0],leftB,back[3],r[1],0xa2998a);
  q(leftC,leftB,r[0],f[0]);tri(f[0],r[0],crest[0]);
  if(m.near)m.frame(-4.23,.014,PI/2,()=>{
    for(const s of sides)standing(m,s*.665,1.477,2.3/3.7,false,true);
  });
  q(sole[1],sole[2],back[1],back[0],0x948b7a);
  q(...back,0xbbb4a4,dressed);
  if(m.near)m.frame(0,-2.43,PI,()=>seats(m));
  for(let j=2;j<=5;j++)tri(back[3],r[j-1],r[j],j%2?0xb1ab9e:0xa9a699);
  tri(back[3],r[5],back[2]);q(sole[2],sole[3],small,back[1],0x998e7f);
  q(back[1],small,r[7],back[2],0xa19b8a);
  if(m.near)patina(m,f,r,crest);
  m.block([[-4.27,-1.592],[-3.791,-2.607],[3.543,-2.607],[4.76,-1.052],[4.76,1.208],
    [3.61,1.96],[.84,2.57],[-3.924,2.57],[-4.27,1.65]],8);
}

export function samburam(m) {
  gateStone(m);
  stoneGrove(m);
}

// Fieldstone edges have a different profile on each side. The large
// blocks and tree trunks collide, tufts and small chips are decorative.
function rocks(m,x,z,w,d,y,h,key,c=natural) {
  const n=m.near?8:5;
  const bands=m.near?[[-.52,1],[.284,1],[.803,.749],[1,.373]]:[[-.52,1],[.78,.727],[1,.28]];
  const v=cos(key)*.153,a=sin(key*.731)*.227;
  const rings=bands.map(([u,f],j)=>index(n).map(i=>{
    const b=TAU*i/n+key, r=f*(1+.144*noise(i+key*3)+.059*noise(j*11+i));
    return [x+w*(.5*r*cos(b)+v*u),y+h*(u+.081*noise(key+j+i*7))-(j?0:.22),
      z+d*(.5*r*sin(b)+a*u)];
  }));
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,p=rings[j-1],q=rings[j];
    const col=tint(c,.764+.107*j+.08*noise(i+key));
    plate(m,[p[i],p[k],q[k],q[i]],col,split);
    if(j===rings.length-1)plate(m,[q[i],q[k],[x+w*v,y+h*1.043,z+d*a]],tint(c,.885),dressed);
  }
  if(h>.23){
    const radius=h>1.672?.598:.537;
    m.block(index(8).map(i=>[x+w*(v*.497+radius*cos(i*PI/4)),z+d*(a*.497+radius*sin(i*PI/4))]),y+max(.746,h));
  }
}

function spray(m,x,z,y,w,h,key,c,branch=false) {
  const n=m.near?6:5;
  const p=(i,u,r)=>{
    const a=TAU*i/n+key, d=w*r*(1+.212*noise(i*7+key));
    return [x+cos(a)*d,y+h*(u+.122*noise(key*17+i)),z+sin(a)*d];
  };
  const bottom=[x,y-.389*h,z],top=[x,y+.789*h,z];
  const rim=branch?-.117:-.472;
  for(let i=0;i<n;i++){
    const a=p(i,rim,1),b=p((i+1)%n,rim,1);
    if(branch)m.tri(bottom,a,b,tint(c,.628));
    if(m.near){
      const u=p(i,.467,.681),v=p((i+1)%n,.467,.681);
      const lit=j=>1.078+.14*noise(j+key);
      const q=(i+1)%n;
      for(const [p,f] of [[a,.796],[b,.807],[u,lit(i)],[b,.807],[v,lit(q)],[u,lit(i)],
        [v,lit(q)],[u,lit(i)],[top,1.221]]){
        m.vertex(p,tint(c,f),0,[.51,.51]);
      }
    }else m.tri(a,b,top,c);
  }
}

function pine(m,x,z,y,h,key,red=false) {
  const crown=(...args)=>red?m.foliage(()=>spray(m,...args)):spray(m,...args);
  const s=h/9, lean=.76*noise(key);
  const at=t=>[x+t*lean,y+t*h,z+sin(key)*.52*t];
  const bark=red?0x714d39:0x52443a,leaves=red?
    [0x5d8039,0x516a2d,0x638e3b,0x567130,0x59722b,0x788b36]:
    [0x3d623b,0x4f733e,0x315339,0x356047,0x486431,0x588342];
  m.beam(at(-.19),at(.823),max(.136,.251*s),bark,m.near?6:3);
  m.rect(x,z,max(.25,.391*s),max(.25,.391*s),y+h*.81);
  if(!m.near){
    const [u,b,v]=at(.706);
    if(red)for(let i=0;i<5;i++) {
      const a=key+i*2.407;
      m.beam(at(.36+.084*i),[u+1.65*s*cos(a),b+(.75*i-1.14)*s,v+1.65*s*sin(a)],.154*s,bark,3);
    }
    crown(u,v,b,2.28*s,h*.553,key,leaves[1],true);
    return;
  }
  for(let i=0;i<4;i++){
    const a=key+i*TAU/4;
    m.beam(at(.087),[x+.83*s*cos(a),y-.18,z+.83*s*sin(a)],.119*s,tint(bark,.91));
  }
  const layers=red?7:8;
  for(let i=0;i<layers;i++){
    const f=i/(layers-1),t=.402+f*.465,a=key+i*2.407;
    const [u,b,v]=at(t),r=s*(1.544-.951*f+.321*noise(key+i));
    const p=[u+cos(a)*r,b+s*(.563+.256*noise(i)),v+sin(a)*r];
    m.beam(at(t-.079),p,.147*s,bark,4);
    if(red)for(const sign of [-1,1]){
      const u=a+.68*sign;
      m.beam(p,[p[0]+.72*s*cos(u),p[1]+s*(1.03+.25*sign),p[2]+.72*s*sin(u)],.067*s,bark,3);
    }
    crown(p[0],p[2],p[1],s*(1.836-.812*f),s*(red?1.75:1.24),key+i,leaves[i%6],true);
    if(i%3!==2){
      const q=[p[0]-.893*s*sin(a),p[1]-.352*s,p[2]+.893*s*cos(a)];
      m.beam(at(t),q,.096*s,bark,3);
      crown(q[0],q[2],q[1],s*(1.282-.477*f),.918*s,key+2*i+.31,leaves[(i+3)%6],true);
    }
  }
}

function thicket(m,x,z,y,r,n,seed,flowers=false) {
  if(!m.near)return;
  const colors=[0x8a9a49,0x557131,0x526032,0x768d4d,0x758347,0x406433];
  for(let i=0;i<n;i++){
    const a=seed+2.4113*i,b=r*Math.sqrt((i+.33)/n);
    const u=x+cos(a)*b,v=z+sin(a)*b,h=.144+.079*noise(i+seed);
    for(let j=0;j<5;j++){
      const t=1.321*j+a,w=.147+.071*noise(i+3*j),c=colors[(j+3*i)%6];
      const p=(l,d,k)=>[u+w*l*cos(t)-d*sin(t),y+k*h,v+w*l*sin(t)+d*cos(t)];
      m.tri(p(.43,-.044,-.2),p(.47,.042,-.2),p(1.722,0,.823+.22*sin(t)),c);
      m.tri(p(1.14,-.055,-.19),p(1.19,.058,-.19),p(2.14,.052,.546),tint(c,.78));
    }
    if(flowers&&i%3===1){
      const p=[u+.041,y+.782*h+.017,v+.012];
      m.beam([u,y-.13,v],p,.035,0x506436,3);
      for(let j=0;j<5;j++){
        const t=TAU*j/5;
        const petal=a=>[p[0]+.091*cos(a),p[1]+.016,p[2]+.091*sin(a)];
        m.tri(p,petal(t-.5),petal(t+.5),i%2?0xeaca93:0xebebe1);
      }
      m.tri([p[0]-.043,p[1]+.017,p[2]],up(p,.029),[p[0]+.038,p[1]+.015,p[2]+.035],0xe5a53b);
    }
  }
}

function marker(m,x,z,y,yaw,id) {
  if(!m.near)return;
  const [w,h,u,k]=[[.926,.489,3,56],[1.361,.462,62,89],[1.513,.455,154,99]][id];
  m.frame(x,z,yaw,()=>{
    for(const s of sides){
      m.box(w*.338*s,0,.088,.097,y-.23,y+.871,0x534335);
      m.box(w*.338*s,0,.14,.156,y-.15,y+.083,0x848074);
    }
    m.box(0,.064,w+.052,.081,y+.462,y+h+.514,0x574838);
    plate(m,[[-w/2,y+.488,.125],[w/2,y+.488,.125],[w/2,y+.488+h,.125],[-w/2,y+.488+h,.125]],
      0xffffff,patch(u,222,k,30));
    m.rect(0,.036,w+.052,.18,y+h+.536);
  });
}

const earth=0xd8c9b7, grass=0x849362;
function blend(a,b,t) {
  const col=n=>round((a>>n&255)+(b>>n&255)*t-(a>>n&255)*t);
  return col(16)<<16|col(8)<<8|col(0);
}

// An irregular grassy margin beyond a level, continuously supported tread.
// The route is expressed as the distance from a patch of worn earth.
function clearing(m,x,z,w,d,y,base,distance) {
  const n=m.near?round(w*.723):3,k=m.near?round(d*.693):3;
  const grid=index(k+1).map(j=>index(n+1).map(i=>[
    x+w*(i/n-.5)+(i&&i<n?.347*noise(i+23*j):0), y,
    z+d*(j/k-.5)+(j&&j<k?.372*noise(j+19*i):0)
  ]));
  for(let j=1;j<=k;j++)for(let i=1;i<=n;i++){
    const p=[grid[j-1][i-1],grid[j-1][i],grid[j][i],grid[j][i-1]];
    const [x,,z]=mix(p[0],p[2],.5),t=noise(117*i+j*11);
    const c=blend(earth,grass,min(1,max(0,distance(x,z)+.167*t)));
    const colors=p.map(([u,,v])=>{
      const grain=noise(3.128*u+2.711*v);
      const worn=min(1,max(0,distance(u,v)*.78+.18*grain+.091));
      return tint(blend(earth,grass,worn),1+.069*grain);
    });
    plate(m,p,colors,sand);
    if(m.near&&distance(x,z)>.652&&t>.14)thicket(m,x,z,y,.772,2,70+i*7+j);
    if(m.near)for(let a=0;a<4;a++){
      const [u,h,v]=mix(mix(p[0],p[1],.5+.402*noise(i+a*11)),mix(p[3],p[2],.499+.418*noise(i+a)),.5+.415*noise(3*j+a));
      m.tri([u-.033,h+.018,v],[u+.011,h+.022,v+.043],[u+.062,h+.018,v-.036],tint(c,a%3===1?.628:1.066));
    }
  }
  for(const side of [grid[0],grid[k],grid.map(a=>a[0]),grid.map(a=>a[n])]){
    const toe=side.map(([u,,v],i)=>[u+(u-x)*(.099+.048*noise(i+u)),base,v+(v-z)*(.079+.029*noise(i+v))]);
    for(let i=1;i<side.length;i++){
      plate(m,[toe[i-1],toe[i],side[i],side[i-1]],tint(grass,.829+.12*noise(i)),sand);
    }
  }
  m.tread(x,z,w,d,y);
}

// Height pairs at each natural bend follow the graded 10 m terrain
// grid. These short soil strips finish flush with the village paths.
function footpath(m,points) {
  if(!m.near)return;
  const rows=points.map(([x,z,w,l,r],i)=>{
    const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)];
    const angle=Math.atan2(b[0]-a[0],b[1]-a[1]);
    return sides.map(s=>[x+w*s*cos(angle),(s<0?l:r)+.052,z-w*s*sin(angle)]);
  });
  for(let i=1;i<rows.length;i++){
    const [a,b]=rows[i-1],[c,d]=rows[i];
    plate(m,[a,b,d,c],tint(earth,.97+noise(i)*.039),sand);
    for(const [x,z] of [[a,c],[b,d]]){
      plate(m,[x,z,up(z,-.316),up(x,-.316)],0x918267,sand);
    }
  }
}

// The companion stone on the stream side is much smaller. Its south
// flank has shallow horizontal ledges rather than a second deep niche.
function companion(m) {
  const toe=[[-13.92,-.72,.413],[-12.71,-.72,1.521],[-9.18,-.72,1.379],[-8.48,-.72,.611],
    [-8.825,-.72,-2.07],[-10.82,-.72,-3.716],[-12.56,-.72,-3.38],[-13.96,-.72,-2.41]];
  const a=[[-13.743,.842,.358],[-12.61,.894,1.218],[-9.24,.793,1.217],[-8.665,1.25,.331],
    [-8.938,1.074,-2.03],[-10.66,1.455,-3.387],[-12.327,1.25,-3.38],[-13.67,.542,-2.333]];
  const b=[[-12.23,3.452,.204],[-11.791,3.348,.529],[-9.675,3.342,.545],[-9.298,3.546,-.168],
    [-9.432,3.274,-1.841],[-10.206,3.645,-2.81],[-11.683,3.568,-2.776],[-12.314,3.24,-1.918]];
  const c=[[-10.976,5.171,-.456],[-10.686,5.212,-.189],[-9.84,5.267,-.326],[-9.731,5.193,-.593],
    [-9.929,5.174,-1.316],[-10.092,5.39,-1.823],[-10.707,5.329,-1.657],[-10.949,5.262,-1.162]];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const side=(p,q,col,art=split)=>plate(m,[p[i],p[j],q[j],q[i]],col,art);
    side(toe,a,i%2?0xaa9f91:0xbcb6ac);
    side(a,b,i===1?0xb4b19d:0xc6bcac,i===1?cuts:split);
    side(b,c,0xc3baa8);
    plate(m,[c[i],c[j],[-10.271,5.651,-1.143]],0xb6ac92,split);
  }
  m.block(toe.map(([x,,z])=>[x,z]).reverse(),5.651);
}

function stoneGrove(m) {
  clearing(m,.107,1.761,17.864,24.481,0,-.43,(x,z)=>min(
    abs(x+6.236)-1.094,abs(z-7.23)-1.067,Math.hypot((x+.73)*.347,(z-.81)*.258)-2.19));
  companion(m);
  footpath(m,[[-6.1,13.88,1.45,-.066,-.074],[-6.42,16.94,1.33,.041,-.03],[-6.1,18.54,1.21,.227,.068],
    [-5.48,21.88,1.24,.534,.346],[-4.88,25.38,1.31,.837,.633],[-4.1,29.35,1.09,1.052,.82],
    [-2.95,34.24,1.18,1.064,1.018],[-1.21,39.38,1.21,.755,.961],[.01,45.02,1.08,.621,.855],
    [1.01,50.11,1.23,.492,.733],[2.36,55.32,1.11,.267,.525],[3.01,60.08,1.24,-.048,.226],
    [3.71,65.43,1.14,-.48,-.25],[4.71,71.24,1.22,-.741,-.708],[4.92,75.13,1.09,-.536,-.767],
    [4.7,77.376,1.11,-.462,-.681]]);
  footpath(m,[[-6.14,-10.42,1.45,-.081,-.088],[-5.89,-14.6,1.21,-.138,-.135],
    [-3.67,-18.6,1.11,-.171,-.142],[-1.29,-21.5,.935,-.18,-.161],[.293,-26.2,.71,.025,.017],
    [3.16,-29.1,.39,.17,.184]]);
  footpath(m,[[9,7.33,1.221,-.074,-.069],[12.83,7.35,1.286,-.12,-.12],
    [14.1,7.157,1.22,-.062,-.12],[15.13,7.159,1.173,.243,.194],[16.36,7.11,1.078,.784,.759]]);
  marker(m,4.881,3.18,.011,-.438,0);
  if(m.near){
    for(const [j,[x,z,y]] of [[-11.5,-6.125,-.132],[-12.34,4.892,-.12],[-12.218,8.943,-.12],
      [-9.903,-15.396,-.168],[-1.829,-14.239,-.163],[8.819,-13.083,-.135],[13.328,-7.351,-.11],
      [11.141,3.507,-.118],[12.34,10.579,-.106],[-12.345,14.392,-.115]].entries()){
      spray(m,x,z,y+.926,2.091,2.719,j+5,0x42643a);
      spray(m,x+.192,z+.53,y+.28,.981,1.216,j+3,0x63783c);
    }
  }
  for(const [j,[x,z,y,h]] of [
    [-12.01,6.722,-.12,7.63],[-10.811,11.61,-.09,9.08],[-10.08,-8.31,-.126,8.311],
    [-8.806,-13.57,-.12,10.86],[.266,-12.479,-.12,10.844],[5.677,-10.883,-.12,9.074],
    [7.76,-8.568,0,8.26],[10.41,-4.57,-.12,9.43],[13.13,-1.53,-.12,12.218],
    [10.852,1.645,-.12,9.24],[13.437,3.321,-.12,6.817],[12.388,12.598,-.055,8.953],
    [8.815,12.783,0,8.277],[-9.59,19.883,.364,8.279],[.31,22.375,.386,10.461]
  ].entries()){
    pine(m,x,z,y,h,j+1,j===3||j===9||j===13);
    if(m.near&&j!==6&&j!==12){
      spray(m,x+(x<0?-.71:.84),z+(z<0?-1.364:1.11),y+.49,1.259,1.688,j,j%5===0?0xa46e37:0x526d31);
      thicket(m,x,z,y,1.419,5,j);
    }
  }
  for(const [j,[x,z,w,d,h,y]] of [
    [11.42,-3.324,4.21,4.062,2.747,-.12],[10.369,-7.863,3.938,3.836,2.101,-.12],
    [11.62,-7.773,3.93,4.34,3.892,-.12],[10.14,.154,2.74,2.528,1.44,-.12],
    [12.93,1.074,2.69,3.27,2.182,-.12],[9.207,3.257,1.63,1.937,.937,-.12],
    [6.353,-10.812,1.603,1.799,1.111,-.12],[-8.622,-8.909,1.461,1.862,.92,-.12],
    [-12.727,1.815,2.21,1.633,.524,-.12],[-13.532,3.202,1.883,1.079,.375,-.12],
    [-10.53,-3.488,2.02,1.973,.774,-.12],[-10.182,9.432,1.263,1.823,.85,-.12]
  ].entries()){
    rocks(m,x,z,w,d,y,h,j+14);
    if(m.near)thicket(m,x-.163,z+.681*d,y+.03,1.134,5,j+17,j%3===0);
  }
  if(!m.near)return;
  for(const [j,[x,z]] of [[4.12,1.395],[-2.76,-2.655],[4.239,-1.194],[-8.6,-5.711],
    [-8.392,5.611],[-3.767,12.324],[7.241,11.074],[7.978,1.021],[7.506,-5.371],[2.113,-9.284]].entries()){
    thicket(m,x,z,.013,.841,6,j+7,j%3===1);
    rocks(m,x,z,.583,.457,-.05,.219,j+4);
  }
}

// Deposits collect where runoff begins, just to either side of the crest.
function patina(m,front,rear,top) {
  for(const row of [front,rear])for(let i=1;i<row.length;i++){
    const v=(a,b)=>up(mix(mix(top[i-1],top[i],a),mix(row[i-1],row[i],a),max(.107,b)),.027);
    for(let j=0;j<16;j++){
      const a=.485+.42*noise(31*i+j),b=.264+.192*noise(i+j*7),w=.067+.039*noise(19*i-j);
      const c=[0x917d55,0x706444,0x747346,0x97865e,0x91875a][j%5];
      m.tri(v(a-w,b-.041),v(a+w,b+.038),v(a+.073,b+.204),c);
    }
  }
  // Short intersecting cracks in the granite, stopping at the chisel bed.
  for(const path of [
    [[-3.69,7.29,2.459],[-3.44,6.842,2.457],[-3.481,6.431,2.493],[-3.166,6.164,2.53],[-2.512,5.385,2.604]],
    [[-3.17,6.166,2.53],[-3.54,6.008,2.542],[-3.792,5.548,2.569]],
    [[-2.183,6.743,2.552],[-2.084,6.524,2.585],[-1.491,6.257,2.608],[-1.447,5.94,2.585]],
    [[.756,1.144,2.517],[.314,.919,2.487],[-.187,.906,2.474],[-.593,.742,2.427],[-.792,.414,2.35]],
    [[2.379,3.574,2.031],[2.581,3.384,1.967],[2.734,2.836,1.96],[3.255,2.471,1.807]]
  ]){
    for(let j=1;j<path.length;j++)m.beam(path[j-1],path[j],.043,0x706552,3);
  }
}

// A corner can rise without bending the middle of the eave. Keep all four
// steps below each roof, and two distinct bearing stones on the older tower.
function courses(m,rows,bottom=false,open=false) {
  const ring=([y,r,,h=0])=>{
    const a=[];
    for(let i=0;i<4;i++){
      const b=-i*PI/2;
      for(const u of m.near?[-1,0]:[-1])a.push([r*(u*cos(b)-sin(b)),y+abs(u)*h,r*(u*sin(b)+cos(b))]);
    }
    return a;
  };
  const rows3=rows.map(ring),n=rows3[0].length;
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    if(bottom)m.tri([0,rows[0][0],0],rows3[0][k],rows3[0][i],tint(rows[0][2]||grey,.733));
    for(let j=1;j<rows.length;j++){
      if(open&&i<2)continue;
      const a=rows3[j-1],b=rows3[j];
      const c=tint(rows[j][2]||grey,1+.046*noise(i+j));
      if(m.near&&rows[j][0]-rows[j-1][0]>.17){
        const grade=(i,h)=>tint(c,h+.068*noise(i*3+j));
        plate(m,[a[i],a[k],b[k],b[i]],[grade(i,.77),grade(k,.77),grade(k,1.025),grade(i,1.025)]);
      }else plate(m,[a[i],a[k],b[k],b[i]],c);
    }
    const last=rows.at(-1),cap=rows3.at(-1);
    plate(m,[[0,last[0],0],cap[i],cap[k]],last[2]||grey);
  }
}

function cornice(m,y,h,w,support,hold,angled) {
  const low=angled?0x777567:0x767160,high=angled?0xc2b7a6:0xb2ad9c;
  const rows=[[y,support,low]];
  if(m.near){
    for(let j=0;j<4;j++){
      const t=j/4,d=h*.46*(j+1)/4;
      rows.push([y+d,support+t*(w-support),0x948e7d],[y+d,support+(j+1)*(w-support)/4,low,j===3?.016:0]);
    }
  }else rows.push([y+.46*h,w,low]);
  rows.push([y+.702*h,w,grey,angled?.039:.028]);
  if(m.near)rows.push([y+.794*h,w*.843,high,.024]);
  rows.push([y+h,hold,0xb8b1a1]);
  courses(m,rows,true);
  if(!m.near)return;
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(let k=0;k<7;k++){
      const t=noise(k+4.1*i+y);
      const u=w*((k-3)*.252+t*.051),v=y+h*.514+.018*abs(k-3)/3;
      const c=k%2?0x7f8162:0x969075;
      m.tri([u-.046,v,w+.014],[u+.058,v+.013,w+.016],[u+.021,v+.04,w+.016],c);
    }
    if(!angled){
      // Traces of the small fastening ring, with no surviving bell.
      const x=w-.057,b=y+.434*h;
      const f=(u,v)=>[x+u,b+v,w-.052];
      m.beam(f(-.034,.011),f(-.018,-.057),.033,0x524a3d);
      m.beam(f(-.018,-.057),f(.044,-.034),.033,0x494035);
      m.beam(f(.044,-.034),f(.034,.018),.033,0x655341);
    }
  });
}

function shaft(m,y,t,w,c,nails=0) {
  const niche=nails===53;
  courses(m,[[y,w],[t,w,c]],false,niche&&m.near);
  if(!m.near)return;
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(const s of sides){
      const u=w*(i%2?.799:.842)*s;
      const a=(u,b)=>[u,b,w+.027];
      plate(m,[a(u-w*.141,y),a(u+w*.141,y),a(u+w*.141,t),a(u-w*.141,t)],tint(c,1.107));
      const h=w*.104;
      m.face([u-h,y,w-.014],[u+h,y,w-.014],a(u+h,y),a(u-h,y),shadow);
      for(const j of sides)m.face([u+j*w*.141,y,w],[u+j*w*.141,t,w],a(u+j*w*.141,t),a(u+j*w*.141,y),shadow);
    }
    if(!nails)return;
    const holes=niche?(i?13:14):7;
    for(let j=0;j<holes;j++){
      const top=holes===7||j<7,n=top?7:holes-7;
      const u=(2*(j%7)/(n-1)-1)*w*.803;
      const b=top?t-.049:y+.057;
      const p=(a,h)=>[round(u*50)/50+a,round(b*50)/50+h,w+(abs(u)>w*.65?.048:.022)];
      m.face(p(-.017,0),p(0,-.019),p(.018,0),p(0,.017),0x635e4e);
    }
    if(i===0&&niche){
      const b=y+(t-y)*.631;
      const ring=(w0,h0,a)=>[[-w0,b-h0,a],[w0,b-h0,a],[w0,b+h0,a],[-w0,b+h0,a]];
      const outer=ring(.1675,.095,w),inside=ring(.141,.067,w-.062);
      const square=(x1,x2,y1,y2,r)=>plate(m,[[x1,y1,w],[x2,y1,w],[x2,y2,w],[x1,y2,w]],r);
      square(-w,w,y,b-.095,[tint(c,.829),tint(c,.802),c,c]);
      square(-w,-.1675,b-.095,b+.095,c);
      square(.1675,w,b-.095,b+.095,c);
      square(-w,w,b+.095,t,[c,c,tint(c,.895),tint(c,.925)]);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        m.face(outer[j],outer[k],inside[k],inside[j],j<2?0xa59982:0x847460);
      }
      plate(m,inside,[0x998979,0x988779,0x71624f,0x695d52]);
    }
  });
}

// Elliptic sections for worn, freestanding stone. The small friezes are
// kept separate from the body so the shadows remain under the muzzle.
function turnStone(m,rows,c,n=9) {
  const rings=rows.map(([y,x,z,a,b],k)=>index(n).map(i=>{
    const t=i*TAU/n,r=1+.036*noise(7*i+3*k+x);
    return [x+a*cos(t)*r,y,z+b*sin(t)*r];
  }));
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let k=1;k<rows.length;k++){
      const a=rings[k-1],b=rings[k];
      plate(m,[a[i],a[j],b[j],b[i]],tint(c,1+.045*noise(i+k)));
    }
    for(const k of [0,rows.length-1]){
      const [y,x,z]=rows[k];
      m.tri([x,y,z],rings[k][i],rings[k][j],k?c:tint(c,.732));
    }
  }
}

function knob(m,c,x,y,z,w,h,d,n=6) {
  turnStone(m,[[y-h,x,z,w*.536,d*.567],[y,x,z,w,d],[y+h,x,z,w*.54,d*.615]],c,n);
}

function guardianLion(m,id) {
  const color=[0x9f9c89,0xb2ae9c,0x9d9b87,0xb4b0a1][id];
  if(!m.near){
    turnStone(m,[[.337,0,0,.262,.261],[.796,0,0,.225,.224],
      [1.187,0,0,.142,.161],[1.492,0,0,.161,.153]],color,5);
    return;
  }
  turnStone(m,[[.338,0,0,.256,.292],[.417,0,0,.276,.304],
    [.476,0,0,.216,.26]],0xb4aea0,8);
  turnStone(m,[[.451,0,-.086,.178,.154],[.523,0,-.067,.194,.19],
    [.661,0,-.056,.22,.214],[.846,0,.014,.213,.22],[.934,0,.021,.199,.216],
    [1.157,0,.022,.143,.176],[1.238,0,.018,.141,.129]],color,10);
  for(const s of sides){
    turnStone(m,[[.453,.126*s,.198,.068,.081],[.495,.133*s,.217,.076,.096],
      [.562,.119*s,.173,.049,.062],[.731,.117*s,.154,.056,.069],
      [.884,.148*s,.129,.078,.071],[.997,.129*s,.057,.056,.077]],color,7);
    knob(m,tint(color,.91),.15*s,.591,-.083,.091,.155,.161,7);
    for(let k=0;k<2;k++){
      const a=.117*s+k*.047-.023;
      m.tri([a-.011,.483,.315],[a+.02,.488,.315],[a+.009,.541,.283],0x746d5e);
    }
  }
  const face=id===0?0xa7a293:0xb6af9e;
  turnStone(m,[[1.042,0,.047,.091,.132],[1.132,0,.043,.174,.162],
    [1.245,0,.026,.193,.18],[1.372,0,.012,.168,.171],
    [1.506,0,0,.132,.124]],face,9);
  for(const s of sides){
    knob(m,tint(face,.941),s*.142,1.338,-.027,.064,.097,.081);
    knob(m,0x897f6b,s*.163,1.369,.019,.036,.048,.052,5);
    knob(m,0xa9a597,s*.108,1.258,.141,.076,.061,.057);
    knob(m,id===0?0x837c6c:0x777264,s*.085,1.242,.194,.046,.03,.037,5);
    knob(m,0xc1bdae,s*.082,1.299,.171,.071,.036,.052,5);
  }
  knob(m,0x9b9686,0,1.134,.187,.116,.073,.106,8);
  knob(m,face,0,1.199,.197,.117,.077,.112,8);
  m.face([-.106,1.137,.26],[.101,1.134,.26],[.089,1.164,.278],[-.103,1.166,.281],0x736a5c);
  knob(m,0x817969,0,1.224,.278,.066,.041,.042);
  for(const s of sides){
    m.tri([.014*s,1.231,.317],[.052*s,1.226,.307],[.042*s,1.201,.314],0x605749);
    m.tri([.039*s,1.247,.226],[.129*s,1.239,.212],[.067*s,1.217,.232],0x726653);
    m.beam([.059*s,1.094,.127],[.132*s,1.047,.155],.04,0x827660,4);
  }
  for(let j=0;j<9;j++){
    const a=TAU*j/9;
    knob(m,tint(face,.936+.077*noise(j)),.143*sin(a),1.125+.054*cos(a),.145*cos(a),
      .058,.083,.058,5);
  }
  for(let i=0;i<3;i++){
    const y=.887+.054*i,w=.101-.022*i;
    m.beam([-w,y,.228-.012*i],[0,y-.039,.25-.012*i],.033,0x918b7b,3);
    m.beam([0,y-.039,.25-.012*i],[w,y,.228-.012*i],.033,0x918b7b,3);
  }
}

function seated(m) {
  turnStone(m,[[.334,0,0,.376,.308],[.456,0,0,.381,.308],
    [.496,0,0,.342,.287]],0x9b9482,8);
  turnStone(m,[[.471,0,0,.321,.202],[.571,0,0,.369,.241],[.689,0,.018,.318,.179],
    [.821,0,0,.261,.154],[1.001,0,-.005,.271,.147],[1.083,0,0,.168,.111]],0x9b8e76,12);
  for(const s of sides){
    knob(m,0xb7a991,.155*s,.594,.148,.196,.09,.121,8);
    knob(m,0xbdb297,.189*s,.87,.063,.087,.154,.123,7);
    m.beam([.228*s,.847,.056],[.081*s,.903-.048*s,.193],.127,0xafa38e,6);
    knob(m,0xbeb59b,.044*s,.913-.059*s,.199,.064,.078,.06,6);
  }
  for(let i=0;i<3;i++){
    const y=.734+i*.045;
    m.beam([-.211,y,.135],[.013,y-.038,.184],.036,0x958876);
    m.beam([.013,y-.038,.184],[.217,y,.144],.036,0x948775);
  }
  turnStone(m,[[1.022,0,.024,.082,.088],[1.113,0,.051,.133,.122],
    [1.234,0,.034,.141,.131],[1.298,0,.022,.127,.113]],0xa39881,11);
  turnStone(m,[[1.256,0,.026,.144,.149],[1.345,0,.019,.116,.109],
    [1.411,0,.017,.055,.054]],0x716958,11);
  knob(m,0xada28c,0,1.177,.157,.033,.046,.043,5);
  for(const s of sides){
    knob(m,0xb2a590,.125*s,1.179,.046,.043,.072,.049,5);
    m.tri([.026*s,1.223,.166],[.099*s,1.214,.148],[.054*s,1.192,.181],0x655f51);
    m.tri([.019*s,1.079,.121],[.152*s,1.045,.149],[.049*s,.931,.179],0x81765e);
    m.beam([.037*s,.583,.256],[.245*s,.603,.26],.03,0x89785e,4);
  }
  m.tri([-.052,1.137,.176],[.055,1.136,.169],[.003,1.109,.177],0x736450);
  m.beam([-.056,.934,.241],[.064,.934,.237],.044,0x867658,4);
}

function lionPagoda(m) {
  courses(m,[[-.221,.955],[.287,.955,0xb6af9d],[.339,.915,edge]]);
  m.rect(0,0,1.952,1.956,3.7);
  let i=0;
  for(const s of sides)for(const q of sides){
    const yaw=(q===1?0:PI)-.423*s*q;
    m.frame(.604*s,.591*q,yaw,()=>guardianLion(m,i++));
  }
  if(m.near)seated(m);
  courses(m,[[1.489,.764,0x69604c],[1.544,.81,0x7a725c],[1.559,.892,0x858372],
    [1.643,.907,0xb5af9e],[1.717,.527,0xc3bdab],[1.758,.467,0xa49e8d],
    [1.782,.388,0xada58e],[1.852,.363,0xc0b9a7]],true);
  shaft(m,1.851,2.423,.311,0xc3baaa);
  cornice(m,2.423,.284,.537,.331,.348,false);
  courses(m,[[2.706,.351],[2.739,.316,0x8e8678],[2.774,.286,edge]]);
  shaft(m,2.771,2.951,.266,0xb3ac9b);
  cornice(m,2.951,.268,.489,.276,.304,false);
  courses(m,[[3.214,.302],[3.251,.277,0x8b877c],[3.279,.243,0xbcb49e]]);
  shaft(m,3.277,3.444,.222,0xbdb7a6);
  cornice(m,3.444,.256,.416,.235,.152,false);
}

// A broken lamp. Leave open both the vertical bore and the rectangular
// apertures visible in the surviving loose piece in front of the pagoda.
function fragments(m) {
  m.frame(.074,2.583,.138,()=>{
    const p=(w,x,h)=>[w*Math.sin(x),h,w*Math.cos(x)];
    const a=.327,b=.163;
    for(let j=0;j<8;j++){
      const u=TAU*(j-.5)/8,v=TAU*(j+.5)/8;
      const at=(radius,h,f)=>mix(p(radius,u,h),p(radius,v,h),f);
      const rim=(r,s,t,w,h)=>plate(m,[at(r,h,t),at(r,h,w),at(s,h,w),at(s,h,t)],grey);
      const surface=(r,t,w,y,h,c)=>plate(m,[at(r,y,t),at(r,y,w),at(r,h,w),at(r,h,t)],c);
      rim(a,b,0,1,j===3?.242:.387);
      if(j===3)for(const f of [0,1])plate(m,[at(a,.242,f),at(b,.242,f),at(b,.387,f),at(a,.387,f)],0x8a836f);
      for(const r of [a,b]){
        const c=r===a?0xbbb4a1:0x696357;
        if(j%2)surface(r,0,1,-.177,j===3?.242:.387,c);
        else{
          surface(r,0,.208,-.14,.387,c);surface(r,.789,1,-.147,.387,c);
          surface(r,.208,.789,.293,.387,c);
        }
      }
      if(j%2===0){
        for(const f of [.208,.789])plate(m,[at(a,-.071,f),at(b,-.071,f),at(b,.293,f),at(a,.293,f)],shadow);
        rim(a,b,.208,.789,.293);
      }
    }
    m.rect(0,0,.667,.667,.538);
  });
  rocks(m,-.198,1.687,.637,.612,-.07,.443,107,0xc2bba9);
  m.frame(1.549,1.267,-.161,()=>{
    const cap=[[-.147,.676,.084],[-.083,.751,.084],[.102,.737,.084],[.146,.668,.084]];
    const vertices=[[-.147,-.144,.084],...cap,[.146,-.144,.084]];
    const rear=([x,y])=>[x,y,-.096];
    plate(m,[vertices[0],vertices[5],vertices[4],vertices[1]],edge);
    plate(m,cap,edge);
    plate(m,[vertices[0],vertices[5],vertices[4],vertices[1]].map(rear),grey);
    plate(m,cap.map(rear),grey);
    for(let i=1;i<vertices.length;i++){
      const a=vertices[i-1],b=vertices[i];
      plate(m,[a,b,rear(b),rear(a)],0xc7bfae);
    }
    plate(m,[[-.119,.258,.113],[.119,.258,.113],[.119,.665,.113],[-.119,.665,.113]],
      0xe0dfd7,patch(226,177,27,40));
    m.rect(0,0,.302,.218,.749);
  });
  marker(m,5.159,1.109,0,-.357,1);
}

export function kumjangam(m) {
  lionPagoda(m);
  if(m.near)fragments(m);
  hermitage(m);
}

// Broken granite flags on a descending trail. The sides and treads meet
// on the same centreline as the adjoining landings.
function stair(m,x,z,w,d,high,low,count) {
  const step=(high-low)/(count+1),g=d/count;
  for(let i=0;i<count;i++){
    const y=high-(i+1)*step,b=z+i*g,a=x-w/2;
    const n=m.near?3:1;
    for(let j=0;j<n;j++){
      const edge=k=>a+w*k/n+(k>0&&k<n?.167*noise(3*i+k):0);
      const left=edge(j),right=edge(j+1);
      const col=tint(0xbdb6a9,1+.093*noise(i*11+j));
      const top=[[left,y,b+g],[right,y,b+g],[right,y,b],[left,y,b]];
      plate(m,top,col);
      plate(m,[up(top[0],-step),up(top[1],-step),top[1],top[0]],tint(col,.725),split);
      if(m.near&&j)plate(m,[[left-.024,y+.017,b],[left+.022,y+.017,b],
        [left+.022,y+.017,b+g],[left-.024,y+.017,b+g]],shadow);
    }
    for(const s of sides){
      const u=x+s*w/2;
      plate(m,[[u,low-.42,b],[u,low-.42,b+g],[u,y,b+g],[u,y,b]],0x827768,split);
      const extra=.36+.097*noise(i+7*s);
      if(m.near)rocks(m,u+extra*s,b+.468*g,.761,g*1.183,y-.291,.47,i+7*s,0xb0ab97);
    }
    m.tread(x,b+g/2,w,g,y);
  }
  plate(m,[[x-w/2,high-step,z],[x+w/2,high-step,z],[x+w/2,high,z],[x-w/2,high,z]],0x928678);
}

function hermitage(m) {
  clearing(m,.042,-.02,14.568,13.5,0,-1.46,(x,z)=>min(
    abs(x+3.47)-.99,Math.hypot(x*.923,z*.812)-1.331,
    Math.hypot((x+2.031)*.62,(z-3.744))-.862)+.19*noise(x+z));
  clearing(m,-3.472,15.437,11.37,6.714,-1.36,-1.996,(x,z)=>abs(x+3.47)-1.1);
  stair(m,-3.47,6.73,3.262,5.35,0,-1.36,8);
  footpath(m,[[-3.4,18.77,1.064,-1.437,-1.438],[-3.893,20.439,1.147,-1.606,-1.626],
    [-5.431,22.65,1.016,-1.761,-1.728],[-7.37,25.264,.788,-2.318,-2.179],[-10.023,27.817,.772,-2.673,-2.526]]);
  // South-facing terrace with the surviving stone lamp downhill of the tower.
  for(const [i,[x,z,y,h]] of [
    [-8.732,-2.166,-.12,8.7],[-12.138,-8.115,-.07,9.382],[-10.242,-12.478,.478,11.06],
    [-7.433,-9.353,-.042,7.615],[.342,-14.117,.81,10.712],[6.048,-12.871,.65,11.348],
    [9.365,-9.381,-.04,8.137],[10.222,-3.774,-.09,8.71],[11.123,2.694,-.284,7.143],
    [8.563,6.851,-.635,7.22],[-11.883,7.712,-.961,9.05],[-11.913,15.57,-1.564,7.881],
    [6.575,13.31,-1.248,9.31],[-10.273,21.844,-1.849,9.751]
  ].entries()){
    pine(m,x,z,y,h,i+13,i===3||i===7||i===11);
    if(m.near&&i!==0&&i!==9){
      spray(m,x+.252,z+.349,y+.284,1.742,1.843,i,0x466c3e);
      spray(m,x-.537,z-.173,y+.217,1.102,1.226,i+27,0x627d49);
      thicket(m,x-.042,z+.268,y+.083,1.721,4,i);
    }
  }
  for(const [j,[x,z,w,d,h,y]] of [
    [-5.192,-8.814,4.427,3.215,1.038,-.128],[-2.56,-8.668,2.791,2.443,.753,-.096],
    [3.593,-8.921,3.981,2.948,.611,-.031],[7.285,-7.716,3.356,2.766,.721,-.095],
    [-8.874,3.621,2.611,3.382,1.423,-.412],[8.704,2.038,2.665,3.222,.866,-.22],
    [-7.813,6.838,2.179,2.643,.959,-.76],[7.948,6.872,2.561,2.473,.927,-.812]
  ].entries()){
    rocks(m,x,z,w,d,y,h,j+14,0xb1ad9d);
  }
  if(!m.near)return;
  // The green shoulder in the front view is low and broken, opening into
  // a shallow gully. A ruined lamp does not imply an intact temple here.
  for(let i=0;i<20;i++){
    const s=i%2?1:-1,t=i/20;
    const u=s*(2.87+3.515*t+.644*noise(i)),v=-5.11-2.691*t+.353*noise(i+5);
    const h=.476+.24*noise(i*3);
    rocks(m,u,v,1.114+.439*t,.796+t*.463,-.036,h,71+i,0x918f73);
    spray(m,u,v-.031,h*.46,.648+.316*t,h*1.271,i+2,i%3?0x5a7138:0x647844);
    if(h>.293)m.rect(u,v,1.471+.443*t,1.46+.511*t,.759);
    thicket(m,u+.116,v+.349,.064,.722,6,i+15,i%2===1);
  }
  for(let i=0;i<14;i++){
    const u=i-6.54;
    if(u>-5.9&&u<-1.23)continue;
    const h=.894+.09*noise(i);
    rocks(m,u,7.126+noise(i)*.073,1.31,1.127,-.861,h,i+101,0xaba28f);
    thicket(m,u,6.502,.022,.482,4,i+41,true);
  }
  for(const s of sides)for(let j=0;j<5;j++){
    const x=s*(1.219+.534*abs(noise(16*s+j))),z=j*.647-1.336;
    thicket(m,x,z,.023,.641,7,j+s*11,j%2===0);
  }
  thicket(m,.863,2.58,.011,.444,8,67,true);
  thicket(m,-.702,1.717,.017,.378,9,68);
}

// Changyon. On the two faces with active poses, one arm reaches overhead
// and the other crosses the waist. On the returns both arms are folded.
function attendant(m,sign,moving) {
  const {carve,groove,stud,pt}=chisel(m,.889);
  const s=sign,t=moving?.059:0;
  const c=0xaba397,high=0xc1b29e;
  for(const q of sides){
    const a=q*.104+t*q;
    carve([[.006,a,.066,.018,.046],[.063,a,.064,.024,.053],[.118,a*.862,.036,.01,.03],
      [.215,.087*q,.061,.033,.05],[.264,.058*q,.055,.008,.043]],c,4);
  }
  const trunk=carve([[.176,.013*s,.175,.02,.052],[.26,-.017*s,.166,.019,.057],
    [.34,-.017*s,.126,.028,.056],[.433,.009*s,.123,.018,.057],
    [.52,.018*s,.16,.017,.049],[.578,.013*s,.141,.012,.032],
    [.594,.022*s,.068,.016,.033]],0xb3a691,6);
  for(const q of sides){
    groove(trunk,[[.111*q,.223],[.074*q,.284],[.061*q,.351]],.032,0x8f8475,false);
    groove(trunk,[[.113*q,.47],[.064*q,.433],[.015*q,.43]],.029,0x928474,false);
  }
  const face=carve([[.556,0,.057,.023,.037],[.601,0,.077,.028,.068],
    [.671,.009*s,.079,.03,.066],[.721,.019*s,.058,.023,.044]],high,5);
  groove(face,[[-.061,.661],[-.007,.639],[.052,.654]],.027,0x807466,false);
  stud(.003,.621,.093,.033,.033,.031,0xbaab93,5);
  m.tri(pt(-.044,.602,.097),pt(.037,.593,.104),pt(-.011,.578,.09),0x837767);
  for(const q of sides)stud(q*.069,.654,.078,.031,.049,.029,0xac9e85,5);
  carve([[.694,0,.082,.021,.057],[.738,.018*s,.061,.014,.042],
    [.788,.029*s,.033,.016,.021]],0x9d9180,4);
  for(let q=0;q<2;q++){
    const knots=q===0?(moving?[[.102,.53],[.181,.581],[.184,.697]]:[[.12,.527],[.168,.439],[.041,.386]]) :
      (moving?[[-.091,.539],[-.167,.462],[-.121,.38],[.017,.384]]:[[-.13,.548],[-.164,.45],[-.048,.399]]);
    const arm=knots.map(([x,y])=>[x*s,y]);
    for(let i=1;i<arm.length;i++){
      const p=([x,y])=>pt(x,y,.076);
      m.beam(p(arm[i-1]),p(arm[i]),.08,high,6);
    }
    const [x,y]=arm.at(-1);
    stud(x,y,.102,.053,.061,.038,high,6);
    stud(arm[1][0],arm[1][1],.086,.046,.048,.037,0xb2a48d,6);
  }
  stud(.006,.353,.093,.047,.037,.043,high,6);
  groove(trunk,[[.039*s,.536],[.108*s,.478],[.076*s,.438],[.002*s,.413]],.027,0x766958,false,.019);
  groove(trunk,[[-.113,.229],[-.013,.189],[.089,.266]],.033,0x756958,false,.006);
}

function oldPagoda(m) {
  // Measured 1.98 m base, 4.33 m preserved overall. The three shafts
  // retain 53, 28 and 28 sockets respectively. The spacing is inferred.
  const root=0xa19b8f;
  courses(m,[[-.203,1.323],[.26,1.323,root],[.293,1.239,edge],
    [.598,1.239,0xa7a295],[.61,1.319,shadow],[.738,1.319,0xb9b2a3],
    [.786,.895,0xc0bbae],[.828,.81,0x958975]]);
  courses(m,[[.826,.754],[1.767,.754,0xb7aa98],[1.801,.821,0x817262],
    [1.814,.946,0x8c816f],[1.91,.946,0xb5ac9d],[1.966,.626,0xc3bcac],[1.98,.558,0xb9b09e]]);
  if(m.near)for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const joint=(x,y,h,z,w,c)=>m.face([x-w,y,z],[x+w,y,z],[x+w,h,z],[x-w,h,z],c);
    joint(0,.008,.259,1.343,.012,0x625c52);
    joint(-.143,.611,.729,1.341,.014,0x7c776d);
    joint(.008,.843,1.79,.782,.012,0x837969);
    for(const s of sides){
      m.box(s*.678,.752,.147,.061,.838,1.79,0xc1b49e);
      m.box(s*1.158,1.237,.167,.074,.298,.591,0xb8b19d);
      joint(s*.597,.299,.59,1.264,.014,0x817970);
      m.frame(.301*s,.758,0,()=>attendant(m,s,i%2===0));
    }
    for(let k=0;k<14;k++){
      const u=.089*k-.59;
      const h=.913+.041*noise(10*i+k);
      m.face([u-.05,.838,.781],[u+.047,.838,.781],[u+.047,h,.782],
        [u-.05,.898+.041*noise(10*i+k-1),.782],k%3?0x948b75:0x81755d);
    }
  });
  courses(m,[[1.977,.491],[2.047,.491,0x9d9181],[2.056,.432,0x7e7463],[2.109,.432,0xb9ae9b]]);
  shaft(m,2.106,2.803,.391,0xbfb4a3,53);
  cornice(m,2.803,.342,.693,.413,.421,true);
  courses(m,[[3.143,.41],[3.186,.41,0x948471],[3.193,.361,shadow],[3.237,.361,0xbfae99]]);
  shaft(m,3.232,3.441,.334,0xb1a08a,28);
  cornice(m,3.441,.302,.608,.362,.359,true);
  courses(m,[[3.741,.341],[3.78,.341,shadow],[3.795,.307,0x817668],[3.832,.307,0xaa9e8f]]);
  shaft(m,3.831,4.029,.263,0xaaa090,28);
  cornice(m,4.029,.301,.499,.294,.207,true);
  m.rect(0,0,2.723,2.723,4.33);
}

export function changyonsa(m) {
  oldPagoda(m);
  templeSite(m);
}

// A hollowed trough and isolated foundation stones are recorded here.
// No lost building or conjectural finial stands in their place.
function trough(m) {
  const rows=[[-.267,1.219,.642],[.564,1.298,.688],[.649,1.238,.643],
    [.649,1.041,.451],[.171,.954,.379]];
  const ring=([y,w,d])=>[[-w+.187,d],[w-.187,d],[w,d-.141],[w,-d+.141],
    [w-.187,-d],[-w+.187,-d],[-w,-d+.141],[-w,d-.141]].map(([x,z],i)=>[x,y+.031*noise(i),z]);
  const loop=rows.map(ring);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    for(let a=1;a<5;a++){
      const p=loop[a-1],q=loop[a];
      plate(m,[p[i],p[j],q[j],q[i]],[0,0xb7b1a4,0xd0c6ae,0xbdb7ab,0x887f6e][a],a===1?split:dressed);
    }
    plate(m,[loop[4][i],loop[4][j],[0,.162,0]],0x898562,split);
  }
  m.rect(0,0,2.643,1.434,.674);
  if(!m.near)return;
  thicket(m,-.719,.939,.038,.536,7,52,true);
  thicket(m,1.213,-.476,.02,.495,6,89);
  for(let j=0;j<5;j++){
    const u=-.811+j*.366,v=.189*noise(j);
    rocks(m,u,v,.239,.226,.176,.137,j+17);
  }
}

function foundation(m,x,z,id) {
  m.frame(x,z,noise(id)*.267,()=>{
    const h=.312+.073*noise(id*3);
    turnStone(m,[[-.213,0,0,.549,.484],[h-.096,0,0,.496,.471],
      [h-.051,0,0,.395,.346],[h,.027,.011,.264,.267]],0xb0a999,8);
    const p=(t,r,y)=>[.027+r*cos(t),y,.011+r*sin(t)];
    for(let i=0;i<9;i++){
      const a=TAU*i/9,b=TAU*(i+1)/9;
      plate(m,[p(a,.218,h+.018),p(b,.218,h+.018),p(b,.169,h+.049),p(a,.169,h+.049)],0x8e876e);
      m.tri(p(a,.169,h+.049),p(b,.169,h+.049),[.027,h+.021,.011],0x746e62);
    }
    m.rect(0,0,1.028,.973,.542);
    thicket(m,-.372,.379,.027,.476,5,id,id%3===1);
  });
}

function templeSite(m) {
  clearing(m,.02,1.165,21.024,22.99,0,-.704,(x,z)=>min(
    Math.hypot(.646*x,.672*z)-1.551,abs(x+6.81)-1.149,
    abs(z-5.65)-1.031,abs(z+3.773)-.627,abs(x-3.492)-.723));
  clearing(m,-6.81,-26.506,6.404,7.048,2.16,.653,(x,z)=>abs(x+6.81)-1.016);
  stair(m,-6.81,-22.982,3.673,12.652,2.16,0,14);
  footpath(m,[[-6.85,-30.021,1.343,2.073,2.052],[-7.024,-31.638,1.351,2.07,2.038],
    [-7.237,-34.11,1.297,2.093,2.065],[-7.482,-36.432,1.313,2.06,2.046]]);
  m.frame(6.24,-1.028,-.147,()=>trough(m));
  marker(m,-4.911,-.361,.017,-.604,2);
  for(const [i,[x,z,y,h]] of [
    [-13.446,-10.733,.159,8.828],[-12.42,-16.284,.124,7.181],[-14.846,-23.287,1.12,8.044],
    [-.281,-23.16,.782,10.264],[1.33,-16.487,.252,9.881],[5.841,-13.187,-.013,8.76],
    [10.491,-13.675,-.076,9.581],[14.369,-9.888,-.116,10.436],[12.518,-5.782,-.12,7.128],
    [13.152,.251,-.12,8.047],[14.159,4.729,-.123,9.415],[12.596,10.785,-.186,8.92],
    [-12.311,4.546,-.098,7.111],[-14.115,2.911,-.126,8.146]
  ].entries()){
    pine(m,x,z,y,h,i+39,i===2||i===7||i===10);
    if(m.near&&i!==8){
      spray(m,x,z+.023,y+.183,1.431,1.627,i+8,i%5?0x4c6943:0x636933);
      spray(m,x+.431,z-.226,y+.224,1.016,1.063,i+23,0x586e36);
      thicket(m,x,z,y+.011,1.078,5,i+8);
    }
  }
  for(const [j,[x,z,w,d,h,y]] of [
    [-12.34,-4.573,3.133,4.419,1.37,-.07],[-12.373,-8.647,2.811,3.87,.773,-.026],
    [-11.026,-19.104,2.171,3.543,1.114,.478],[-11.644,-21.356,3.123,2.623,1.854,.908],
    [-2.765,-22.673,2.671,3.753,1.29,.769],[-1.481,-19.222,3.721,3.714,1.619,.34],
    [-3.453,-14.824,2.975,3.622,1.135,-.099],[9.516,-9.471,2.477,2.133,.814,-.12],
    [11.755,-6.242,3.64,5.043,1.707,-.147],[12.715,-1.798,3.783,3.866,1.163,-.117],
    [12.532,2.125,4.619,4.282,1.746,-.124],[11.23,6.533,2.294,4.371,.923,-.132],
    [12.443,9.284,3.514,4.271,1.338,-.174]
  ].entries()){
    rocks(m,x,z,w,d,y,h,j+54,0xb6b09e);
    if(m.near)thicket(m,x-.109*w,z+.317*d,y+.067,w*.391,6,j+26);
  }
  if(!m.near)return;
  // Discontinuous pad stones behind the tower. Their spacing and count
  // suggest the footprint without committing to a particular hall plan.
  for(const [i,[x,z]] of [[-3.683,-6.453],[-.524,-6.472],[2.68,-6.312],[5.94,-6.429],
    [-3.526,-9.316],[2.639,-9.361],[5.829,-9.286]].entries())foundation(m,x,z,i+9);
  for(let j=0;j<23;j++){
    const a=j*2.398,v=1.67+.41*abs(noise(j+13));
    const x=cos(a)*v,z=sin(a)*v;
    thicket(m,x,z,.012,.368,3,j+38,j%4===0);
  }
  for(let j=0;j<12;j++){
    const x=8.407+.916*noise(j),z=-6.693+j*1.517;
    rocks(m,x,z,.56+.231*noise(j*4),.53,.013,.196,19+j);
    thicket(m,x,z,.007,.668,7,j+68,j%4===2);
  }
}
