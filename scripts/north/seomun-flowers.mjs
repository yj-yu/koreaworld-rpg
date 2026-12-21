// Seomun, Hamhung. White parasol and blue-draped table beside a
// trolleybus, after the 2015 view (Commons 75726647). The display,
// two anonymous adults and the exchange are imagined. +Z faces the path.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { portraitParts } from './park-portrait.mjs';
import { bakeStall, kioskElbow } from './fair-stall.mjs';

const {sin,cos,hypot,sqrt,PI}=Math, tau=2*PI;
const sides=[-1,1],cream=0xfaf5e9,snow=0xe7edf0,metal=0xb5c4c4;
const tin=0x526373,blue=0x335881,lightblue=0xb6d3dd,ink=0x263343;
const skin=0xe3aa87,cherry=0xae2145,leaf=0x376f53,khaki=0x867157;
const plus=([x,y,z],a,b,c)=>[x+a,y+b,z+c];

export function flowerStand(offer=0,look=0,poseOnly=false){
  const swatches=[];
  const {place,shape,bead,stem,panel,shoes,face,flower,bouquet,data}=
    portraitParts(poseOnly,c=>swatches.push(c));
  const rail=(a,b,r,c=metal,n=6)=>stem(a,b,r,r,c,n);
  place(0,0,0,0,1);
  function box(x,y,z,w,h,d,c){
    const point=(i,j,k)=>[x+i*w*.5,y+j*h*.5,z+k*d*.5];
    for(const s of sides){
      panel(c,point(s,-1,-1),point(s,1,-1),point(s,1,1),point(s,-1,1));
      panel(c,point(-1,s,-1),point(1,s,-1),point(1,s,1),point(-1,s,1));
      panel(c,point(-1,-1,s),point(1,-1,s),point(1,1,s),point(-1,1,s));
    }
  }

  // A folding parasol. The tips of the ribs stand proud of the
  // fabric. The scallops hang below the binding between each pair.
  const pole=[-.435,0,-.368],at=(r,h,t)=>plus(pole,r*cos(t),h,r*sin(t));
  shape([[-.045,.194,.194,-.435,-.368],[.03,.194,.194,-.435,-.368],
    [.088,.086,.086,-.435,-.368]],tin,10);
  rail(pole,at(0,2.53,0),.022,tin,9);
  rail(at(0,1.708,0),at(0,1.828,0),.044,blue,10);
  bead(at(0,2.518,0),.049,.074,.049,blue,8,4);
  for(let i=0;i<10;i++){
    const a=i*tau/10,b=(i+1)*tau/10;
    rail(at(0,1.785,0),at(.66,2.273,a),.01,metal);
    rail(at(0,2.463,0),at(1.287,2.071,a),.012,tin);
    for(let j=0;j<5;j++){
      const q=(j,f,h,edge=0)=>{
        const t=j/5,u=at(f,h,a),v=at(f,h,b);
        const p=u.map((x,k)=>x+(v[k]-x)*t);
        return plus(p,0,-.026*f*sin(PI*t)-edge*sin(PI*t),0);
      };
      const strip=(r,h,f,y,c)=>{
        panel(c,q(j,r,h),q(j+1,r,h),q(j+1,f,y),q(j,f,y));
      };
      const fabric=[0xe1e3db,cream,0xe3e8e8,0xf6f5ee,0xdee6e5][i%5];
      panel(fabric,at(0,2.49,0),q(j,.676,2.304),q(j+1,.676,2.304));
      strip(.676,2.304,1.271,2.083,fabric);
      strip(1.271,2.083,1.273,2.058,lightblue);
      const hem=(j,y)=>q(j,1.273,y,.079);
      panel(fabric,q(j,1.273,2.058),q(j+1,1.273,2.058),hem(j+1,2.009),hem(j,2.009));
      panel(blue,hem(j,2.009),hem(j+1,2.009),hem(j+1,1.993),hem(j,1.993));
    }
  }
  // Crossed folding legs and a blue cloth hanging in narrow folds.
  for(const s of sides){
    for(const z of [.084,.507])rail([-.088+.693*s,-.039,z],[-.088-.693*s,.758,z],.024,tin);
    rail([-.088+.57*s,.697,.06],[-.088+.57*s,.697,.54],.023,metal);
  }
  box(-.088,.758,.292,1.68,.062,.63,0x997454);
  box(-.088,.795,.292,1.723,.037,.657,blue);
  for(let i=0;i<20;i++){
    const cloth=(i,h)=>[-.95+i*.0862,h,.622+.014*cos(PI*i)];
    panel(i%2?0x2e527d:0x396995,cloth(i,.817),cloth(i+1,.817),cloth(i+1,.173),cloth(i,.173));
    panel(lightblue,cloth(i,.173),cloth(i+1,.173),cloth(i+1,.142),cloth(i,.142));
  }
  for(const s of sides){
    const x=-.088+.863*s;
    panel(blue,[x,.811,-.034],[x,.811,.622],[x,.142,.622],[x,.287,-.034]);
  }
  for(const i of [-1,0,1]){
    const x=-.097+.53*i;
    shape([[.806,.106,.104,x,.331],[.983,.14,.14,x,.331],
      [.998,.143,.144,x,.331,metal]],i===0?0x7b5c40:tin,10);
  }
  const shell=data.tri.length;
  // Three bunches with different heights, petals, leaves and paper cones.
  for(let i=-1;i<=1;i++){
    const x=-.097+.53*i;
    const palette=[[cream,0xfbc7b4,0xfdedd6],[cherry,0xe03346,0x921435],[0xd56a93,0xf398ac,cream]][i+1];
    shape([[.92,.083,.088,x,.331],[1.079,.156,.146,x,.331],
      [1.097,.164,.151,x,.331,cream]],0xc9af82,8);
    for(let j=0;j<9;j++){
      const a=j*tau/9;
      const stemTop=[x+cos(a)*.155,1.166+.052*sin(3*a)-.061*i,.335+.124*sin(a)];
      const p=[x,.963,.33];
      stem(p,stemTop,.009,.005,leaf,4);
      panel(j%2?leaf:0x709248,[x,1.026,.34],
        plus(stemTop,-.055,.012,.013),plus(stemTop,.08*cos(a),.045,.018),
        plus(stemTop,.045,-.017,.01));
      flower(stemTop,.044+.006*cos(a),palette[j%3]);
    }
    for(const j of [-1,0,1])flower([x+.077*j,1.196+.087*(1-j*j)-.061*i,.422],.056,palette[j+1]);
  }
  // Wrapping paper, twine and a shallow enamel saucer on the counter.
  for(let j=0;j<3;j++)rail([-.89,.845+.045*j,.043],[-.574,.845+.045*j,.043],.026,j?0xc5a175:cream,8);
  shape([[.815,.07,.067,.633,.135],[.91,.065,.065,.633,.135]],0xccae83);
  rail([.633,.898,.135],[.633,.92,.135],.023,ink);
  shape([[.815,.071,.071,.631,.481],[.837,.091,.091,.631,.481],
    [.849,.094,.094,.631,.481,cream]],0x4b7991,12);
  const fixed=data.pos.length/3;

  // The florist turns a small bunch towards a customer. His free hand
  // rises from his side, the other holds a creased canvas shopping bag.
  function adult(seller,action){
    if(seller)place(.032,.001,-.257,-.713,.966);
    else place(1.106,-.013,.216,1.408,1.014);
    const cloth=seller?cream:0x8aa5b6,hem=seller?0x816283:0x516079;
    const pants=seller?0x303345:0x49494a,flesh=seller?skin:0xbf8b67;
    shoes(seller?0x412c33:0x433931);
    for(const side of sides){
      const x=.105*side;
      shape([[.064,.062,.081,x,.023*side],[.19,.067,.081,x,.018*side],
        [.428,.072,.078,x,.013*side-.014],[.713,.091,.094,x],
        [.899,.096,.105,x*.71]],seller?0xa47a6b:pants,9);
    }
    if(seller){
      shape([[.359,.231,.168,0,.012],[.439,.23,.162],
        [.752,.205,.142],[.971,.164,.117]],pants,15);
    }else shape([[.736,.181,.121],[.869,.186,.119],[.96,.164,.117]],pants);
    shape([[.902,.183,.133],[1.018,.165,.124],[1.215,.202,.149,0,.019],
      [1.294,.206,.132,0,.007],[1.346,.109,.086]],cloth,14);
    shape([[.9,.189,.135],[.933,.182,.135]],seller?hem:0x322d2a,12);
    for(const s of sides){
      panel(seller?cream:0xb7c9d0,[.083*s,1.355,.066],[.136*s,1.316,.104],
        [.067*s,1.235,.164],[0,1.277,.14]);
    }
    shape([[1.313,.109,.097],[1.369,.081,.082],[1.384,.085,.079]],seller?cream:hem);
    face(seller,false,!seller,{skin:flesh,pose:[1.427,seller ? .146 : .105,seller ? -.274 : .149],
      covered:!seller,detail(){
        if(seller){
          bead([0,1.533,-.132],.078,.06,.056,ink,9,4);
          for(const s of sides)bead([.051*s,1.528,-.172],.04,.021,.018,cherry);
        }else{
          shape([[1.538,.105,.119],[1.565,.118,.128,0,.012],
            [1.618,.095,.106,0,-.017],[1.644,.027,.045,0,-.021]],ink,13);
          bead([0,1.55,.116],.1,.013,.088,ink,11,3);
          bead([0,1.643,-.02],.018,.012,.018,khaki,6,3);
        }
      }});
    if(seller){
      const apron=0x97566e;
      for(const s of sides){
        rail([.117*s,1.322,.096],[.106*s,1.151,.179],.019,apron);
        panel(apron,[0,1.203,.182],[.117*s,1.203,.157],[.144*s,.928,.082],[0,.928,.157]);
        panel(apron,[0,.93,.158],[.149*s,.93,.092],[.204*s,.435,.128],[0,.435,.189]);
        panel(0xcc8a9e,[0,.743,.171],[.136*s,.744,.15],[.15*s,.623,.161],[0,.623,.184]);
      }
    }else{
      for(let j=0;j<4;j++)bead([0,1.211-.072*j,.168-.009*j],.009,.009,.005,snow,6,3);
      panel(hem,[-.162,1.216,.14],[-.066,1.216,.181],[-.062,1.124,.162],
        [-.113,1.095,.141],[-.16,1.121,.112]);
    }
    for(const s of sides){
      const shoulder=[.167*s,1.284,.021];
      const wrist=seller ?
        (s===1?[.182+.105*action,1.138+.092*action,.274+.213*action]:[-.229,1.035,.294]):
        (s===1?[.274,.778,.104]:[-.256,1.014+.182*action,.228+.174*action]);
      const mid=kioskElbow(shoulder,wrist,s);
      const seam=mid.map((x,i)=>x*.79+shoulder[i]*.21);
      const rim=mid.map((x,i)=>x*.93+shoulder[i]*.07);
      bead(shoulder,.078,.068,.081,cloth,8,4);
      stem(shoulder,seam,.084,.068,cloth,9);
      stem(seam,rim,.073,.069,seller?lightblue:hem,9);
      stem(rim,mid,.06,.052,flesh);
      bead(mid,.053,.056,.056,flesh,8,4);
      stem(mid,wrist,.052,.034,flesh,8);
      const lug=!seller && s>0;
      const hand=plus(wrist,-.007*s,lug ? -.041 : -.015,lug ? .014 : .038);
      bead(hand,.042,.036,.049,flesh,7,4);
      for(let i=0;i<4;i++){
        const digit=plus(hand,(i-1.5)*.014,-.011,.018);
        stem(digit,plus(digit,-s*.011,-.021,lug ? .013 : .039),.009,.006,flesh,5);
      }
      stem(plus(hand,-s*.025,0,0),plus(hand,-s*.035,-.011,.054),.014,.009,flesh,5);
      if(seller && s===1)bouquet(hand);
      if(lug){
        const bag=0x9a7555;
        for(const q of sides){
          for(const t of sides)rail([.264+.058*q,.57,.119+.108*t],
            plus(hand,.014*q,-.014,0),.012,khaki,5);
        }
        shape([[.213,.067,.139,.267,.118],[.246,.103,.183,.293,.124],
          [.478,.081,.163,.276,.121],[.576,.074,.148,.267,.123,khaki]],bag,9);
        shape([[.536,.087,.162,.27,.121],[.573,.082,.153,.267,.123]],0x624f45);
      }
    }
  }
  adult(true,offer);
  const split=data.pos.length/3;
  adult(false,look);
  return {...data,shell,swatches,fixed,split};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const data=bakeStall(flowerStand);
  writeFileSync(new URL('../../public/north/seomun-flowers.bin',import.meta.url),data);
  console.log('Seomun flowers',data.length,'bytes');
}
