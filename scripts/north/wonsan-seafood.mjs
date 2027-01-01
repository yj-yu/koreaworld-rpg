// A temporary table on the Wonsan causeway. Tub colours, double row,
// trestles and the exposed truss are based on the 2019 travel guide.
// +Z faces the walk. Both adults and the arrangement are illustrative.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {portraitParts} from './park-portrait.mjs';
import {bakeStall,kioskElbow} from './fair-stall.mjs';

const {sin,cos,PI}=Math, tau=2*PI;
const ivory=0xf1eee2,white=0xfffff6,steel=0x91a4a7,iron=0x47575f,slate=0x343f49;
const cedar=0xcd985c,cut=0xf0ca8c,oak=0x835b3f,night=0x202738,sea=0x267fa2;
const coral=0xc84236,wine=0x872a31,blue=0x28598d,skin=0xe2a17f,glove=0xd48575;
const both=[-1,1];
const plus=([x,y,z],a,b,c)=>[x+a,y+b,z+c];

export function fishTable(pick=0,taste=0,poseOnly=false){
  const swatches=[];
  const {place,shape,bead,stem,panel,vertex,face,shoes,data}=portraitParts(poseOnly,c=>swatches.push(c));
  const {pos,tri}=data;
  const rail=(p,q,r,color,n=5)=>stem(p,q,r,r,color,n);
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z+d/2,r=z-d/2;
    const A=[a,l,f],B=[b,l,f],C=[b,t,f],D=[a,t,f];
    const E=[a,l,r],F=[b,l,r],G=[b,t,r],H=[a,t,r];
    for(const quad of [[A,B,C,D],[F,E,H,G],[B,F,G,C],[E,A,D,H],[D,C,G,H],[E,F,B,A]])
      panel(color,...quad);
  }
  function foot(x,z,r,d){
    const edge=[];
    for(let i=0;i<12;i++)edge.push([x+r*cos(tau*i/12),.008,z-d*sin(tau*i/12)]);
    panel(0x817e72,...edge);
  }
  // Two open bays. Half a flysheet, a roll tied along the ridge and a
  // side with only the white truss showing against the water.
  place(0,0,0,0,1);
  const ridge=2.61,eaves=2.113;
  for(const x of [-2.41,0,2.41]){
    for(const s of both){
      const z=1.185*s;
      if(x || s<0){
        foot(x,z,.12,.09);
        box(x,.039,z,.147,.078,.158,steel);
        rail([x,.045,z],[x,eaves+.03,z],.022,ivory,7);
        rail([x,.075,z],[x,.196,z],.028,iron);
        rail([x,eaves-.49,z],[x,eaves,.72*s],.012,steel);
      }
      rail([x,eaves,z],[x,ridge,0],.022,ivory,6);
      rail([x,eaves,0],[x,eaves+.25,z*.5],.014,steel);
      rail([x,eaves,z],[x,eaves,0],.018,ivory);
      rail([x-.072,eaves,z],[x+.072,eaves,z],.029,steel,6);
    }
    rail([x,eaves,0],[x,ridge,0],.014,ivory);
  }
  for(const z of [-1.185,0,1.185]){
    const h=z?eaves:ridge;
    rail([-2.48,h,z],[2.48,h,z],.021,white,7);
  }
  for(const y of [.39,.71,1]){
    rail([-2.41,y,-1.185],[2.41,y,-1.185],.016,ivory);
  }
  for(const s of both){
    for(let i=0;i<14;i++){
      const x=-2.50+i*.18,q=x+.18;
      const fabric=[0xae3735,0xbe423b,0xba3c35,0xc94940,0xc13a37,0xb93d37,0xb33835][i%7];
      const at=(j,k)=>[-2.50+j*.18,2.653-.526*k-.042*sin(PI*j/14)*sin(PI*k),1.27*k*s];
      for(let j=0;j<3;j++){
        const a=j/3,b=(j+1)/3;
        panel(fabric,at(i,a),at(i+1,a),at(i+1,b),at(i,b));
      }
      const z=1.27*s,h=1.98-.019*sin(i*PI/7);
      panel(fabric,at(i,1),at(i+1,1),[q,h,z],[x,h,z]);
      panel(ivory,[x,h,z],[q,h,z],[q,h-.018,z],[x,h-.018,z]);
    }
  }
  rail([.012,ridge,.049],[2.48,ridge,.049],.075,coral,9);
  for(const x of [.26,1.18,2.19])rail([x-.022,ridge,.049],[x+.022,ridge,.049],.081,ivory,9);
  rail([-2.41,eaves,0],[2.41,eaves,0],.015,steel,6);
  for(const x of [-1.31,1.31]){
    rail([x,eaves,0],[x,1.991,0],.006,night);
    shape([[1.954,.027,.027,x],[2.004,.023,.023,x]],iron,7);
    shape([[1.899,.076,.076,x],[1.959,.036,.036,x]],steel,11);
    bead([x,1.891,0],.043,.051,.043,0xfff4ce,8,4);
  }

  function stool(x,z,a){
    place(x,0,z,a,1);
    foot(0,0,.218,.18);
    for(const s of both){
      box(s*.119,.189,0,.028,.218,.221,cedar);
      for(const t of both)box(s*.119,.042,t*.076,.028,.084,.069,cedar);
      box(0,.302,.077*s,.318,.024,.149,cut);
      for(const t of both)box(.119*t,.315,s*.107,.01,.003,.01,iron);
    }
    box(0,.161,0,.25,.054,.026,oak);
  }
  stool(1.88,-.39,.06);
  stool(1.717,.885,-.28);
  stool(-1.92,-.83,.11);
  place(0,0,0,0,1);
  // Clear the leg space between the trestles. The counter holds two
  // staggered rows of bowls and a short shelf of returnable containers.
  for(const x of [-1.118,1.118]){
    for(const z of [.174,.894]){
      foot(x,z,.102,.094);
      box(x,.34,z,.065,.702,.065,oak);
      box(x,.053,z,.07,.106,.07,iron);
    }
    box(x,.655,.533,.088,.088,.936,cedar);
    box(x,.241,.533,.065,.065,.753,oak);
  }
  for(let i=0;i<5;i++)box(0,.703,.14+.198*i,2.61,.047,.196,i%2?cut:cedar);
  box(0,.657,1.014,2.545,.069,.022,oak);
  box(0,.716,.534,2.618,.033,.999,0xacaba0);
  for(let i=0;i<3;i++)box(0,.25,.28+.21*i,2.146,.031,.205,cedar);
  for(let i=-1;i<=1;i++){
    const x=i*.654;
    box(x,.424,.51,.608,.304,.49,i?ivory:sea);
    box(x,.57,.51,.623,.073,.512,i?0xd6dacd:blue);
    box(x,.473,.761,.137,.029,.017,steel);
    for(const s of both)box(x+s*.228,.414,.51,.038,.267,.506,i?0xa7b7ad:0x1e5c77);
  }

  // A low brazier, wire grid and two enamel plates beside the counter.
  const gx=1.86,gz=.312;
  foot(gx,gz,.347,.304);
  shape([[0,.159,.159,gx,gz],[.24,.148,.148,gx,gz,iron],
    [.382,.241,.241,gx,gz],[.407,.24,.24,gx,gz,steel]],slate,13);
  for(let i=-4;i<=4;i++){
    const z=gz+i*.047;
    rail([gx-.2,.417,z],[gx+.2,.417,z],.005,steel,4);
    if(!(i%2))rail([gx+i*.047,.412,gz-.2],[gx+i*.047,.412,gz+.2],.005,steel,4);
  }
  const plate=(x,y,z)=>{
    shape([[y,.071,.071,x,z],[y+.027,.109,.109,x,z,sea],[y+.031,.104,.104,x,z,ivory],
      [y+.02,.094,.094,x,z,blue]],ivory,11);
  };
  plate(1.72,.315,.88);
  for(const s of both)rail([1.646+s*.012,.349,.795],[1.797+s*.007,.349,.971],.004,cedar,4);
  for(let i=0;i<2;i++){
    const y=.14+i*.31;
    box(-1.89,y,.52,.613,.28,.704,i?sea:blue);
    box(-1.89,y+.154,.52,.631,.041,.716,ivory);
    box(-1.89,y+.093,.874,.156,.034,.017,night);
    for(let j=-4;j<=4;j++)box(-1.89+j*.064,y-.014,.876,.032,.131,.016,0x1a4e69);
  }
  // The lip folds over. A dark shallow bed fills the lower part of
  // each bowl and remains visible between the shells.
  const tubs=[0x75cbdc,0x224e89,0xc6dd83,0xe48285];
  const stocks=[[0x4c3b30,0xb68963,0x664935,0xe6bf8b],[0x847263,0xf4e6ce,0xb6a696,0xfff9ef],
    [0x333337,0x736050,0x362e2a,0xa78b67],[0x715540,0xcdb696,0x8a654a,0xf9e3bd]];
  const bins=[];
  for(let j=0;j<2;j++)for(let i=0;i<6-j;i++){
    const x=(i-2.5+j*.5)*.423,z=.766-j*.429;
    const color=tubs[(j?[1,1,3,1,3]:[0,1,2,2,0,2])[i]];
    const kind=(j?[4,0,3,1,3]:[2,3,2,0,1,0])[i],stock=kind===4?0x254756:stocks[kind][0];
    const rim=color===tubs[1]?0x507fb6:color===tubs[0]?0xa4e7ef:color===tubs[2]?0xeff5bb:0xffb7b6;
    shape([[.732,.146,.146,x,z],[.753,.161,.161,x,z],[.899,.196,.196,x,z],
      [.904,.206,.206,x,z,rim],[.919,.206,.206,x,z,rim],[.916,.189,.189,x,z],
      [.877,.178,.178,x,z,stock]],color,14);
    bins.push({x,z,kind});
  }
  // Spilt rinse water and the shadow under the ice boxes.
  // Keep the colour soft at the perimeter on the pale concrete.
  function stain(x,z,w,d,shade){
    const first=vertex([x,.006,z],shade);
    for(let i=0;i<18;i++){
      const a=tau*i/18,k=1+.14*sin(5*a+z)+.083*sin(7*a+x);
      vertex([x+w*k*cos(a),.006,z+d*k*sin(a)],i%2?0xb5b0a1:0xa7a18f);
      if(!poseOnly)tri.push(first,first+1+(i+1)%18,first+1+i);
    }
  }
  stain(-1.89,.539,.527,.512,0x534c47);
  stain(.091,.419,1.355,.704,0x685d50);
  stain(-.371,-.42,.528,.298,0x635c54);
  stain(-.895,1.128,.283,.092,0x8c8373);
  const begin=tri.length;
  // Asymmetric shells with growth bands offset towards the hinge.
  // Adjacent bands share their rings. The top has a slight pitch.
  function clam(x,y,z,a,r,kind){
    // Share a dozen shell profiles. Integral millimetre centres preserve
    // the same shape after packing while the scattered piles still vary.
    a=Math.round(12*a/tau)*tau/12;
    r=Math.round(r*6)/6;
    x=Math.round(1000*x)/1000;y=Math.round(1000*y)/1000;z=Math.round(1000*z)/1000;
    const base=pos.length/3,swatch=stocks[kind],c=cos(a),s=sin(a);
    const tilt=.76*sin(a*5+.24),lean=.33*cos(a*3+.5);
    const along=cos(tilt),up=sin(tilt);
    for(let j=0;j<4;j++){
      const t=[1,.856,.781,.46][j],h=[-.014,.003,.006,.017][j];
      for(let k=0;k<8;k++){
        const b=tau*k/8,u=.061*r*t*cos(b)*(1+.16*sin(b)),v=.043*r*(t*sin(b)-.53*(1-t));
        const w=v*along-h*up;
        const color=j===3 && (k===1||k===5) ? swatch[1] : swatch[j];
        vertex([x+c*u-s*w,y+h*r*along+v*up+u*lean,z+s*u+c*w],color);
      }
    }
    vertex([x+s*.027*r,y+.022*r-up*.023,z-c*.027*r],swatch[1]);
    if(poseOnly)return;
    for(let k=0;k<8;k++){
      const n=(k+1)%8;
      for(let j=0;j<3;j++){
        const p=base+j*8+k,q=base+j*8+n;
        tri.push(p,p+8,q,q,p+8,q+8);
      }
      tri.push(base+24+k,base+32,base+24+n);
    }
  }
  function fish(x,z,length){
    // Silver belly, dark back and forked tail. Keep the snout clear of the rim.
    const p=(u,v,w)=>[x+u,.897+v,z+w*length];
    for(const s of both){
      const a=p(0,0,.49),b=p(s*.017,.004,.21),c=p(s*.012,0,-.24);
      const d=p(0,0,-.35),e=p(0,.014,.2),f=p(0,.01,-.24);
      panel(s>0?0x608897:0xe3e7df,a,b,c,d);
      panel(s>0?steel:0xf7f3df,a,b,e);
      panel(s>0?slate:0xc6d9e5,e,b,c,f);
      panel(iron,c,d,f);
      panel(steel,d,p(s*.023,.003,-.5),p(0,.003,-.45),p(-s*.004,.002,-.31));
    }
    bead(p(-.006,.01,.289),.005,.0028,.006,night,5,2);
  }
  for(const {x,z,kind} of bins){
    if(kind===4){
      for(let i=-2;i<=2;i++)fish(x+.048*i,z,.337-.024*Math.abs(i));
    }else{
      for(let j=0;j<9;j++){
        const a=j*tau/9+.6*x+z,r=.115+.003*cos(2*j+13*x);
        clam(x+r*cos(a),.897+.006*cos(7*j+x),z+r*sin(a),a*1.25+x,.91+.093*cos(3*j+25*x),kind);
      }
      for(let j=0;j<4;j++){
        const a=tau*j/4+z+x;
        clam(x+.052*cos(a),.923+.011*sin(3*j+7*x),z+.052*sin(a),2.1*a+x,1.013-.04*j,kind);
      }
      clam(x+.01,.951,z-.003,6*x-.45,.89,kind);
    }
  }
  for(let j=-1;j<=1;j++)for(const s of both)
    clam(gx+j*.102,.429,gz+.067*s,.6+s*.48+j,.9,3);
  const fixed=pos.length/3;
  const details=tri.splice(begin);

  // The seller lifts a clam from the rear row. The customer sits on
  // a 31 cm stool with bent knees, turning from the grill to his plate.
  function adult(seller,t){
    const cloth=seller?0x28396d:0x755c49,hem=seller?0x161e43:0x513d32;
    const flesh=seller?skin:0xd49875;
    if(seller){
      place(-.145,0,-.157,0,1);
      shoes(night);
      for(const s of both)shape([[.061,.066,.061,.105*s,.024*s],
        [.621,.089,.087,.092*s,0],[.91,.104,.11,.09*s,0]],night,9);
      shape([[.442,.223,.167],[.742,.214,.165],[.945,.178,.141]],cloth,13);
    }else{
      place(1.88,-.493,-.404,.063,1);
      for(const s of both){
        const x=.124*s;
        bead([x,.541,.432],.066,.048,.142,night);
        stem([x,.548,.391],[x,.908,.354],.068,.083,slate,9);
        stem([x,.909,.35],[x,.914,-.046],.084,.102,slate,9);
        bead([x,.904,.354],.084,.086,.084,slate);
      }
    }
    shape([[.88,.202,.146,0,0,hem],[.929,.188,.133],[1.014,.169,.119,0,.007],
      [1.179,.193,.144,0,.038],[1.259,.213,.136,0,.023],[1.321,.206,.092],
      [1.361,.109,.081]],cloth,15);
    shape([[1.298,.101,.094,0,.024],[1.371,.074,.078]],seller?ivory:hem,9);
    for(const s of both){
      panel(seller?ivory:hem,[.091*s,1.348,.083],[s*.115,1.32,.128],
        [s*.028,1.224,.197],[0,1.295,.159]);
      panel(seller?blue:oak,[.124*s,1.322,.121],[s*.078,1.272,.177],
        [0,1.169,.201],[.137*s,1.246,.153]);
    }
    if(seller){
      // Contrast apron hem and two cloth ties at the back.
      const apron=0x318888;
      const at=(i,y,r)=>[r*cos(i*PI/10),y,.81*r*sin(i*PI/10)];
      for(let i=0;i<10;i++){
        const band=(y,r,Y,R,color)=>panel(color,at(i,y,r),at(i+1,y,r),at(i+1,Y,R),at(i,Y,R));
        band(.525,.243,.579,.241,apron);
        band(.579,.241,.59,.24,ivory);
        band(.59,.24,.741,.233,apron);
        band(.741,.233,.927,.202,apron);
      }
      shape([[.902,.204,.169],[.943,.199,.157]],0x247477,14);
      for(const s of both)rail([0,.933,-.152],[.075*s,.81,-.18],.012,apron);
      box(0,.741,.189,.151,.115,.018,0x23716f);
      box(0,.798,.199,.155,.01,.008,0xc3dbcc);
    }
    face(seller,false,false,{skin:flesh,pose:[1.408,seller?.285:.189,seller?.115:-.328],
      covered:!seller,detail(){
        if(seller)rail([-.05,1.523,-.16],[.055,1.512,-.16],.009,coral);
        else{
          shape([[1.544,.106,.111,0,0,slate],[1.583,.113,.121],
            [1.643,.075,.094,0,-.012]],0x555247,11);
          bead([0,1.559,.106],.093,.011,.079,slate,8,3);
        }
      }});
    for(const s of both){
      const shoulder=[s*.165,1.303,.027];
      let wrist;
      if(seller)wrist=s>0?[.158-.097*t,1.041+.182*t,.419-.144*t]:[-.222,1.079,.347];
      else wrist=s>0?[.18-.069*t,1.125+.172*t,.378-.115*t]:[-.149,1.056,.412];
      const middle=kioskElbow(shoulder,wrist,s);
      const sleeve=middle.map((v,i)=>v*.84+wrist[i]*.16);
      bead(shoulder,.083,.073,.083,cloth,8,4);
      stem(shoulder,middle,.086,.066,cloth,9);
      bead(middle,.068,.066,.068,cloth,8,4);
      stem(middle,sleeve,.066,.071,hem,8);
      stem(sleeve,wrist,.056,.034,seller?glove:flesh,8);
      const palm=plus(wrist,-s*.013,-.022,.039);
      const hand=seller?glove:flesh;
      bead(palm,.042,.031,.052,hand,8,4);
      for(let j=0;j<4;j++){
        const root=plus(palm,(j-1.5)*.014,.005,.026);
        stem(root,plus(root,.006,-.029,.039),.01,.007,hand,5);
      }
      const thumb=plus(palm,-s*.035,-.009,.021);
      stem(thumb,plus(thumb,s*.01,-.031,.024),.016,.011,hand,5);
      if(seller&&s>0){
        const [x,y,z]=palm;
        clam(x,y-.031,z+.057,.22,.89,3);
        bead([x,y-.046,z+.057],.045,.014,.037,0x96826a,8,3);
      }else if(!seller&&s>0){
        for(const d of both)
          rail(plus(palm,.081+d*.01,-.029,-.038),plus(palm,-.145+d*.004,-.081,.124),.004,cut);
      }else if(!seller){
        plate(-.155,1.061,.482);
        clam(-.15,1.086,.476,.23,.88,1);
      }
    }
  }
  adult(true,pick);
  const split=pos.length/3;
  adult(false,taste);
  // Only lose the small contents of the basins and grill at distance.
  const shell=tri.length;
  tri.push(...details);
  return {...data,shell,swatches,fixed,split};
}

export function bakeSeafood(){
  return bakeStall(fishTable);
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const data=bakeSeafood();
  writeFileSync(new URL('../../public/north/wonsan-seafood.bin',import.meta.url),data);
  console.log('Wonsan seafood',data.length,'bytes');
}
