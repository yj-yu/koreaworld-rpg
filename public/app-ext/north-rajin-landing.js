// Small working boats in Rajin Bay. The mapped pier (w1283011346) is
// 47.63 m long. The concrete apron on land bridges a gap in the coarse
// coastline. Slip locations and the arrangement of baskets are estimates.
import { footprint, workshop } from './north-display-kit.js';
import { rod, ring } from './north-moorings.js';

const {abs,cos,sin,hypot,min,max,round,floor,ceil,PI}=Math;
const beam=3.403,end=47.63,west=-34.5,deck=1.191,moored=29.95,reach=5.4;
const iron=0x544840,pipe=0x8b6b51,tar=0x252d30,orange=0xe57c39;
const beige=0xf6e5b7,white=0xffffff,stone=0xb2aba1,chalk=0xf0e9d0,reed=0xd2ae7c;
const bark=0x754944,ice=0xc7e0dc,ocean=0x397888,sea=0x416f67;
const cement=[5,5,212,116],paint=[225,5,185,44],basket=[225,58,95,63];
const nets=[329,58,86,63],planks=[422,5,84,90],nylon=[420,101,55,22];

function sheet(T){
  const data=new Uint8Array(512*128*4).fill(255);
  function fill([x,y,w,h],pixel){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const u=(i+.5)/w,v=(j+.5)/h;
      const grain=(i*1747+j*741+i*j*23+63091)%41-20;
      const [r,g,b,a=255]=pixel(u,v,grain);
      const k=((127-y-j)*512+x+i)*4;
      data[k]=min(255,max(0,r));data[k+1]=min(255,max(0,g));data[k+2]=min(255,max(0,b));data[k+3]=a;
    }
  }
  const seam=u=>abs(u-round(u));
  fill(cement,(u,v,d)=>{
    const line=abs(v-.86+.45*u+.019*sin(57*u)+.011*sin(234*u));
    const joint=seam(u*2)<.012||seam(v)<.014;
    const t=d*.74+7*sin(16*u+6*v)+8*cos(25*v+17*u);
    const k=joint||line<.008&&u<.63?-38:0;
    return [180+t+k,176+t+k,161+t+k];
  });
  fill(paint,(u,v,d)=>{
    const scuff=d+10*sin(22*u+17*v)+8*cos(37*v+49*u);
    if(scuff>21&&v>.45)return [151-d,107-d,82-d];
    const grit=seam(v*3)<.035?-49:scuff;
    return [189+grit,188+grit,171+grit];
  });
  fill(basket,(u,v,d)=>{
    const w=sin(u*114+cos(v*91))>0;
    const joint=seam(v*8)<.094;
    const t=d*.58+(joint?-58:w?10:37);
    return [175+t,131+t,81+t];
  });
  fill(nets,(u,v,d)=>{
    const a=seam(8*u+4*v)<.111,b=seam(8*u-4*v)<.142;
    return [125+d,174+d,138+d,a||b||seam(v)<.05?255:0];
  });
  fill(nylon,(u,v,d)=>{
    const thread=seam(u*8+v*3)<.135||seam(u*8-v*3)<.103;
    return [225+d,223+d,214+d,thread?255:0];
  });
  fill(planks,(u,v,d)=>{
    const t=8*cos(34*u+v*13)+5*sin(34*v)+d+(seam(u*6)<.057?-62:0);
    return [157+t,111+t,71+t];
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function line(kit,x,y,z,r,n,col){
  const p=i=>{
    const a=PI*i/6,q=r-i*.0024;
    return [x+q*1.263*cos(a),y+.027+i*.001,z+q*sin(a)];
  };
  for(let i=0;i<12*n;i++)rod(kit,p(i),p(i+1),.021,col);
}

// Reed baskets. Keep each lip separate from the woven body so looking
// down into one shows the fish or the dark inside of the basket.
function catchBasket(kit,x,y,z,r,stock){
  const n=10;
  for(let i=0;i<n;i++){
    const p=(a,h,k)=>{
      const u=(i+a)*2*PI/n;
      return [x+r*k*cos(u),y+h*r,z+r*k*sin(u)];
    };
    kit.face(p(0,0,.762),p(1,0,.762),p(1,1.026,1),p(0,1.026,1),white,basket,.713);
    kit.face(p(0,.962,1.046),p(1,.962,1.046),p(1,1.075,1.046),p(0,1.075,1.046),reed);
    kit.face(p(0,1.075,1.046),p(1,1.075,1.046),p(1,1.075,.903),p(0,1.075,.903),0xf1d292);
    kit.face(p(0,1.075,.903),p(1,1.075,.903),p(1,.78,.836),p(0,.78,.836),bark);
    kit.face([x,y+.781*r,z],p(0,.78,.836),p(1,.78,.836),null,stock?ocean:iron);
  }
  if(!stock)return;
  for(let i=-1;i<=1;i++){
    const p=(u,h,v)=>[x+r*u,y+r*(h+.901),z+r*(.377*i+.28*u+v)];
    const top=p(.172,.104,0),col=i?ice:0xaed9eb;
    const A=p(-.518,0,0),B=p(.061,0,-.169),C=p(.747,0,0),D=p(.061,0,.169);
    kit.face(A,B,top,null,col);kit.face(B,C,top,null,white);
    kit.face(C,D,top,null,col);kit.face(D,A,top,null,0x819094);
    kit.face(A,p(-.714,.12,-.157),p(-.673,.066,.194),null,ocean);
    kit.face(p(.377,.083,.081),p(.451,.062,.06),p(.413,.069,.12),null,tar);
  }
}

function crate(kit,x,y,z,col){
  kit.box(x,y+.031,z,.836,.062,.601,col);
  for(const s of [-1,1]){
    for(const h of [.115,.245,.375])kit.box(x,y+h,z+s*.284,.87,.106,.039,col);
    kit.box(x+s*.392,y+.168,z,.056,.331,.562,col);
    kit.box(x+s*.392,y+.426,z,.057,.056,.562,col);
    for(const d of [-1,1])kit.box(x+s*.392,y+.22,z+d*.206,.065,.437,.094,col);
  }
}

// Two concrete pours meet at the original shoreline. The seaward end
// follows the mapped beam. Keep the step at the road below 18 cm.
function wharf(kit,block){
  for(const [a,b,w] of [[west,0,3.84],[0,end,beam]]){
    const n=ceil((b-a)/5.846);
    for(let i=0;i<n;i++){
      const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n,mid=(x+u)/2;
      for(const s of [-1,1]){
        const lo=w*s;
        kit.face([x,deck,lo],[u,deck,lo],[u,deck,0],[x,deck,0],white,cement);
        kit.face([x,-1,lo],[u,-1,lo],[u,deck,lo],[x,deck,lo],stone,cement,.52);
        kit.box(mid,deck-.11,lo,u-x,.232,.146,stone);
      }
    }
  }
  for(const x of [west,end])kit.box(x,deck-.777,0,.091,1.55,2*(x===west?3.84:beam),stone);
  for(const s of [-1,1]){
    kit.box(0,deck-.673,s*3.62,.076,1.332,.45,stone);
    for(let i=0;i<12;i++){
      const a=-30.67+i*6.683;
      const w=a<0?3.78:3.354,z=s*w;
      // Low mooring bollards and the rubber tyres hanging below.
      kit.box(a,deck+.036,z-s*.392,.54,.073,.469,pipe);
      kit.barrel(a,z-s*.392,[[deck+.052,.149,iron],[deck+.403,.142,tar],
        [deck+.428,.223,tar],[deck+.513,.223]],8);
      if(i>3){
        ring(kit,a,.576,z+s*.194,.382,.096);
        rod(kit,[a,.864,z+s*.179],[a,deck+.132,z-s*.392],.034,iron);
      }
    }
    block(-30.97,0,s*3.509-.382,s*3.509+.382,deck,.64);
    block(0,end,s*3.038-.382,s*3.038+.382,deck,.64);
  }
  block(end-.128,end,-beam,beam,deck,.374);
  kit.box(end-.18,deck+.091,0,.241,.193,2*beam,stone);

  for(const [x,z] of [[-13.743,-2.268],[26.42,-2.169],[38.581,-2.095]]){
    crate(kit,x,deck,z,sea);
    if(x<31)crate(kit,x+.108,deck+.453,z,0x9f5932);
    crate(kit,x+.985,deck,z,ocean);
    catchBasket(kit,x-.864,deck,z,.318,x>1);
    if(x>32)catchBasket(kit,x-1.627,deck,z-.135,.314,false);
    block(x-1.961,x+1.407,z-.455,z+.352,deck,.928);
  }
  // Both mooring lines keep a little slack as the hull rolls.
  for(const [i,x] of [[8,24.611],[10,35.489]]){
    const u=-30.67+i*6.683;
    const a=[(u+x)*.5,1.014,3.707];
    rod(kit,[u,deck+.263,2.97],a,.024,reed);
    rod(kit,a,[x,1.026,4.694],.024,reed);
  }
  line(kit,23.181,deck,2.359,.32,3,reed);
  line(kit,40.67,deck,-2.041,.27,3,iron);
}

// A low skiff with a rising gunwale, ribs inside the strakes and a
// nearly flat transom. The mast stays close to the middle of the beam.
function skiff(kit){
  // Along the keel, half breadth at gunwale, height above the sea.
  const stations=[[-6.53,.552,1.016],[-6.218,.972,1.04],[-5.45,1.211,1.07],
    [-3.56,1.387,1.032],[-1.058,1.44,1.004],[1.71,1.416,1.081],[3.67,1.278,1.164],
    [5.19,1.014,1.263],[6.312,.52,1.455],[6.874,.081,1.582]];
  const red=0x924637,grey=0x534949,black=0x282d31;
  for(const s of [-1,1]){
    let prev;
    for(const [x,w,h] of stations){
      const p=(u,y,k)=>[x+u,y,s*k*w];
      const back=max(0,x-5)*.211;
      const points=[p(-back-.082,-.283,.65),p(-back,.205,.768),
        p(0,h-.231,.98),p(0,h-.183,1.027),p(0,h-.079,1.031),
        p(0,h,1),p(0,h,.906),p(0,.459,.741),p(0,.454,0)];
      const colours=[red,grey,iron,black,red,bark,grey,bark];
      if(prev){
        for(let i=0;i<8;i++){
          const A=prev[i],B=points[i],C=points[i+1],D=prev[i+1];
          if(i===1)kit.face(A,B,C,D,0x827979,paint,.566);
          else if(i===6)kit.face(A,B,C,D,0xbea990,paint);
          else if(i===7)kit.face(A,B,C,D,white,planks);
          else {kit.face(A,B,C,null,colours[i]);kit.face(A,C,D,null,colours[i]);}
        }
      }
      if(x===-6.53||x===6.874){
        const axis=([a,b])=>[a,b,0];
        for(let i=0;i<=4;i++)kit.face(axis(points[i]),points[i],points[i+1],axis(points[i+1]),colours[i]);
        rod(kit,points[5],axis(points[5]),.041,red);
      }
      rod(kit,p(-.026,.46,.724),p(-.026,h-.016,.88),.043,pipe);
      prev=points;
    }
    for(const x of [-4.217,-2.036,.21,2.895,4.051]){
      const w=1.274-.012*x*x;
      rod(kit,[x,.498,s*w*.797],[x,1.002,s*w],.051,bark);
    }
    const ringX=s<0?-2.72:1.972;
    ring(kit,ringX,.546,s*1.568,.244,.064);
    rod(kit,[ringX,.766,s*1.559],[ringX,1.006,s*1.265],.021,iron);
  }
  // Thwarts, stern locker and the long timber stem fitting.
  for(const x of [-5.45,-3.46,-.84,3.006,4.683])
    kit.box(x,.853,0,.413,.109,x<-5?2.107:x>4?2.042:2.45,0xbb9971,planks);
  kit.box(-5.932,.667,0,.572,.391,1.482,sea);
  kit.box(-5.932,.876,0,.679,.051,1.568,0x61746b);
  rod(kit,[5.333,1.201,0],[7.793,1.742,0],.067,pipe);
  rod(kit,[7.623,1.685,0],[7.981,2.082,0],.054,bark);
  rod(kit,[6.552,.702,0],[7.725,1.769,0],.045,pipe);
  kit.barrel(-.713,.036,[[.463,.131,iron],[1.373,.116,bark],[3.991,.067,tar],
    [4.093,.095,tar],[4.821,.089]],8);
  for(const s of [-1,1]){
    rod(kit,[-.726,3.244,.04],[-2.921,1.006,s*1.27],.015,iron);
    rod(kit,[-.726,3.431,.04],[4.68,1.203,s*1.014],.014,reed);
  }
  kit.box(-.61,4.189,.036,.113,.227,.142,0xfde5b2);
}

// The green net is pulled over a ribbed hatch. A second loose layer
// sags between the corks. No transparent material is needed.
function load(kit){
  const a=-.384,b=3.984;
  function p(i,j,outer=false){
    const x=a+(b-a)*i/7,r=i*PI/7,u=(j-3)*.352;
    const sag=.009*sin(47*i+j);
    const h=.857+(.52+.124*sin(r))*(1-u*u*.842)+sag;
    return [x,h+(outer?.056:0),u*(outer?1.041:1)];
  }
  const greens=[0x548b71,0x508774,0x416955,0x528f75];
  for(let i=0;i<7;i++){
    for(let j=0;j<6;j++){
      const tone=greens[(3*i+j)%4];
      const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
      kit.face(a,b,c,null,tone);kit.face(a,c,d,null,tone);
      kit.face(p(i,j,true),p(i+1,j,true),p(i+1,j+1,true),p(i,j+1,true),white,nets);
    }
    for(const j of [0,6]){
      const [x,y,z]=p(i,j,true);
      kit.barrel(x,z,[[y-.086,.069,orange],[y+.016,.092,reed],[y+.089,.063]],6);
      rod(kit,[x,y,z],p(i+1,j,true),.018,reed);
    }
  }
  for(const i of [0,7])for(let j=0;j<6;j++){
    const A=p(i,j),B=p(i,j+1);
    kit.face([A[0],.498,A[2]],[B[0],.498,B[2]],B,A,sea,paint);
  }
  kit.box(1.782,.681,0,4.3,.435,2.128,0x596452);
  line(kit,-1.939,.493,-.649,.236,2,reed);
  crate(kit,-1.748,.467,.418,0xba6235);
  catchBasket(kit,4.528,.946,-.39,.304,true);
  catchBasket(kit,-3.435,.934,.713,.282,false);
  kit.barrel(-4.233,.621,[[.466,.242,0x6096a2],[.991,.269,ice],
    [1.054,.28,0x334f56],[1.066,.224]],9);
}

function shape(kit,pt,rings,n=8){
  let prev;
  for(const [u,h,v,w,d,col] of rings){
    const row=[];
    for(let i=0;i<n;i++){
      const a=i*PI*2/n;
      row.push(pt(u+w*cos(a),h,v+d*sin(a)));
    }
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      kit.face(prev[i],prev[j],row[j],null,col,null,.824);
      kit.face(prev[i],row[j],row[i],null,col,null,.824);
    }
    prev=row;
  }
  const [u,h,v,,,col]=rings.at(-1);
  for(let j=0;j<n;j++)kit.face(pt(u,h,v),prev[j],prev[(j+1)%n],null,col);
}

// Two anonymous crew seated across the thwarts, facing one another.
// Keep the boots on the floorboards and the hands above the knees.
function crew(kit,x,z,dir,jacket,lean){
  const ink=0x29363e,skin=0xc08e6c,cloth=dir>0?0x56606b:0x3a5869;
  const pt=(a,b,c)=>[x+dir*a,.47+b,z+dir*c];
  // Tapered elliptical sections. The back leans forward more at the
  // shoulders than at the belt, with the chin over the hands.
  shape(kit,pt,[[0,.411,0,.121,.177],[.021,.558,0,.154,.196,ink],
    [.052,.62,0,.148,.21,cloth],[lean*.57,.708,0,.157,.209,jacket],
    [lean*.64,.748,0,.158,.213,tar],[lean,.969,0,.164,.237,jacket],
    [lean+.02,1.016,0,.151,.229,beige],[lean+.018,1.087,0,.124,.185,jacket],
    [lean+.06,1.102,0,.065,.074,jacket]]);
  const u=lean+.112;
  shape(kit,pt,[[u-.068,1.043,0,.063,.062],[u-.05,1.155,0,.074,.071,skin],
    [u+.012,1.161,0,.096,.081,skin],[u+.018,1.278,0,.119,.101,skin],
    [u+.006,1.327,0,.121,.116,tar],[u,1.396,0,.088,.093,ink],
    [u-.006,1.416,0,.049,.053,ink]],9);
  const [a,b,c]=pt(u+.113,1.278,0);
  kit.box(a,b,c,.185,.024,.228,ink);
  const face=pt(u+.135,1.199,0);
  kit.box(...face,.038,.046,.036,skin);
  for(const s of [-1,1]){
    const k=.154*s;
    shape(kit,pt,[[.393,0,k,.139,.072],[.397,.047,k,.147,.069,tar],
      [.391,.106,k,.127,.063,ink],[.36,.147,k,.078,.062,ink]]);
    shape(kit,pt,[[.344,.096,k,.079,.061],[.392,.293,k,.072,.071,ink],
      [.4,.438,k,.082,.082,cloth],[.37,.538,k,.088,.082,cloth],
      [.333,.589,k,.048,.051,cloth]]);
    rod(kit,pt(.021,.523,.108*s),pt(.37,.502,k),.091,cloth);
    const p=pt(lean,.994,s*.219),q=pt(lean+.083,.769,s*.264);
    const r=pt(.408,.72+s*.034,.095*s);
    rod(kit,p,q,.076,cloth);
    rod(kit,q,r,.059,jacket);
    const [x0,y0,z0]=r;
    kit.box(x0,y0,z0,.13,.096,.093,beige);
    const [xx,yy,zz]=pt(u+.128,1.223,.048*s);
    kit.box(xx,yy,zz,.019,.011,.027,tar);
  }
  rod(kit,pt(.414,.666,-.156),pt(.414,.772,.156),.014,reed);
}

// A pair of workers lifting the loose mesh for inspection. Both hands
// of each worker meet the edge cord even where the sheet droops.
function mend(kit,block){
  const sand=0xd5b884,blue=0x295172,skin=0xc18056,ink=0x26303a;
  const centre=4.48,side=2.129;
  const start=centre-1.565,finish=centre+1.565;
  const hand=(left,k)=>{
    const sign=left?1:-1;
    return [(left?start:finish)+sign*.49,deck+(left?1.144:.997)+k*.124,side+.229*k];
  };
  for(const left of [true,false]){
    const x=left?start:finish,dir=left?1:-1;
    const shirt=left?0xc4624b:0x9b927a;
    const trousers=left?0x31444c:0x444657,boot=left?blue:tar;
    const pt=(u,h,v)=>[x+dir*u,deck+h,side+dir*v];
    const lean=left?.104:.163;
    for(const s of [-1,1]){
      const d=s*.143,k=s*(left?.125:.097);
      shape(kit,pt,[[k+.052,.002,d,.163,.082],[k+.055,.043,d,.159,.08,tar],
        [k+.055,.109,d,.144,.078,boot],[k+.013,.175,d,.087,.068,boot]]);
      shape(kit,pt,[[k,.106,d,.087,.063],[k+.018,.364,d,.083,.067,boot],
        [k+.019,.391,d,.09,.079,tar],
        [k+.021,.442,d,.093,.079,boot],[k+.029,.48,d,.089,.073,trousers],
        [k*.6+.056,.554,d,.078,.071,trousers],[k*.12,.831,d*.763,.117,.087,trousers],
        [0,.914,d*.742,.12,.105,trousers]],7);
    }
    shape(kit,pt,[[-.021,.802,0,.104,.153],[-.026,.884,0,.137,.189,trousers],
      [-.012,.931,0,.133,.199,ink],[.014,.952,0,.158,.211,shirt],
      [lean*.51,1.135,0,.148,.183,shirt],[lean,1.318,0,.157,.235,shirt],
      [lean+.052,1.392,0,.105,.182,shirt],[lean+.091,1.413,0,.104,.115,shirt]]);
    for(const s of [-1,1]){
      const p=pt(.218,1.229,.079*s);
      kit.box(...p,.041,.098,.104,left?0xae5040:0x887c66);
      kit.box(...pt(.222,1.281,.079*s),.042,.017,.117,left?0xb95543:0x6c6655);
    }
    const head=lean+.146;
    shape(kit,pt,[[head-.087,1.361,0,.077,.061],[head-.026,1.445,0,.07,.079,skin],
      [head+.03,1.458,0,.091,.072,skin],[head+.032,1.532,0,.104,.106,skin],
      [head+.01,1.594,0,.114,.109,ink],[head,1.685,0,.105,.089,ink]],9);
    for(const s of [-1,1]){
      const a=pt(lean,1.309,.208*s),b=pt(.254,1.111+s*.051,s*.298);
      const glove=hand(left,s*dir);
      rod(kit,a,b,.069,shirt);
      rod(kit,b,glove,.052,left?blue:ink);
      const h=left?chalk:reed;
      const u=glove[1]-deck;
      shape(kit,pt,[[.49,u-.036,s*.229,.032,.028],
        [.481,u-.004,s*.229,.076,.046,h],[.48,u+.044,s*.229,.068,.04,h],
        [.472,u+.061,s*.229,.039,.023,h]],7);
      kit.box(...pt(head+.106,1.515,s*.055),.022,.014,.019,tar);
    }
    kit.box(...pt(head+.14,1.492,0),.042,.038,.037,skin);
    if(left)shape(kit,pt,[[head,1.552,0,.206,.194],[head,1.581,0,.217,.209,sand],
      [head,1.606,0,.122,.119,reed],[head-.012,1.716,0,.095,.098,sand]],12);
    else{
      kit.box(...pt(head+.148,1.546,0),.142,.025,.226,ink);
      shape(kit,pt,[[head,1.539,0,.124,.112],[head,1.599,0,.131,.115,ink],
        [head-.017,1.697,0,.119,.092,ink],[head-.041,1.722,0,.074,.062,tar]],9);
    }
  }
  const n=9;
  const point=(i,j)=>{
    const u=i/n,v=j/4-1,A=hand(true,v),B=hand(false,v);
    const z=side+v*.229+sin(PI*u)*(.14*sin(v*8+i*2)+.316);
    const y=(1-u)*A[1]+u*B[1]-sin(PI*u)*(.672+.051*cos(i+v));
    return [A[0]+(B[0]-A[0])*u,y,z];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<8;j++){
      const A=point(i,j),B=point(i+1,j),C=point(i+1,j+1),D=point(i,j+1);
      // A pair of triangles follows each crease.
      kit.face(A,B,C,null,chalk,nylon);
      kit.face(C,D,A,null,chalk,nylon);
    }
    for(const j of [0,8])rod(kit,point(i,j),point(i+1,j),.012,reed);
  }
  for(const b of [-1,1]){
    const x=centre+.503*b;
    line(kit,x,deck,side,.33,3,b===1?chalk:reed);
    line(kit,x,deck+.105,side,.249,2,chalk);
  }
  crate(kit,7.024,deck,2.207,0xe1a03a);
  catchBasket(kit,2.067,deck,1.952,.287,true);
  block(1.713,7.558,1.437,2.865,deck,1.714);
}

// The boat floats alongside the concrete. Only the stationary wharf
// provides footing. No tide calculation or passenger route is added.
export function createScenery({T,scene,collider,sites:[origin]}){
  const {x,z,angle}=origin,a=angle*PI/180,c=cos(a),s=sin(a),bounds=[];
  const centre=(u,v,y)=>({x:x+c*u-s*v,z:z+s*u+c*v,angle,y});
  const at=centre(moored,reach,0);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const surface=footprint(centre(7,0,deck),42,-4,4,0);
  let gone=false,dock,boat;
  surface.floor=(p,q)=>{
    if(!dock)return;
    const u=(p-x)*c+(q-z)*s,v=(q-z)*c-(p-x)*s;
    if(u>=west&&u<=end&&abs(v)<=(u<0?3.84:beam))return deck;
  };
  function block(l,r,t,b,y,h){
    bounds.push(footprint(centre((l+r)/2,0,y),(r-l)/2,t,b,h));
  }
  function watch(pos,ms=performance.now()){
    if(!boat)return;
    const t=ms*.001;
    const resting=still?.matches||pos&&(pos.x-at.x)**2+(pos.z-at.z)**2>112**2;
    const roll=resting?0:.021*sin(t*1.529)+.009*sin(t*2.193);
    const pitch=resting?0:.009*cos(t*1.263);
    const y=resting?0:.026*sin(t*1.263)+.011*sin(t*2.15);
    if(boat.position.y===y&&boat.rotation.x===roll&&boat.rotation.z===pitch)return;
    boat.position.y=y;
    boat.rotation.set(roll,-a,pitch,'YXZ');
    boat.updateMatrix();
  }
  function* build(){
    const wharfKit=workshop(T,128,[485,113,0,0]),vessel=workshop(T,128,[485,113,0,0]);
    wharfKit.place(0,0,0,angle);
    wharf(wharfKit,block);yield;
    mend(wharfKit,block);yield;
    skiff(vessel);load(vessel);yield;
    crew(vessel,-3.42,-.211,1,orange,.157);
    crew(vessel,4.726,.334,-1,0xa0583c,.217);
    yield;
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:sheet(T),side:T.DoubleSide,alphaTest:.406});
    function place(kit,name,x,z,angle){
      const m=new T.Mesh(kit.finish(),mat);
      m.name=name;
      m.position.set(x,0,z);m.rotation.y=angle;
      m.receiveShadow=true;m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);return m;
    }
    dock=place(wharfKit,'KP Rajin waterfront',x,z,0);
    boat=place(vessel,'KP Rajin skiff',at.x,at.z,-a);
    watch();collider?.addExtra(bounds);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!dock){job.return();return;}
    collider?.removeExtra(bounds);
    for(const m of [dock,boat]){
      scene.remove(m);
      m.geometry.dispose();
    }
    dock.material.map.dispose();dock.material.dispose();
    dock=boat=null;
  }};
}
