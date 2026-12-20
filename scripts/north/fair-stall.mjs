// Refreshment stall on the exhibition grounds. The valance and the three
// glass cabinets follow Commons 36440020. This is a staged scene, not a
// permanent business. Local +Z is the customer side, dimensions in metres.
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { portraitParts } from './park-portrait.mjs';

const {PI,cos,sin,sqrt,abs,hypot}=Math;
const metal=0xbac6c7,bright=0xe2e6de,edge=0x869797,shade=0x59666b;
const sheet=0xa9cee2,white=0xe7edf0,ink=0x283045,lid=0xebe4d6;
const skin=0xe7ae8c,cream=0xf6cb76,bread=0xc4803e,chestnut=0x925126;
const sides=[-1,1];
const shift=([x,y,z],a,b,c)=>[x+a,y+b,z+c];

export function fairModel(reach=0,shelve=0,light=false){
  const swatches=[];
  const {place,vertex,shape,bead,stem,panel,shoes,face,data}=
    portraitParts(light,c=>swatches.push(c));
  const {tri,pos}=data;
  place(0,0,0,0,1);
  function box(x,y,z,w,h,d,color,bottom=color,top=color){
    const start=pos.length/3;
    for(const j of sides)for(const v of sides)for(const u of sides)
      vertex([x+.5*u*w,y+.5*j*h,z+.5*v*d],j<0?bottom:top);
    if(light)return;
    // Keep the shared vertices. The shader derives a sharp normal per face.
    function quad(a,b,c,d){tri.push(start+a,start+b,start+c,start+a,start+c,start+d);}
    quad(0,1,3,2);quad(4,6,7,5);
    quad(0,4,5,1);quad(2,3,7,6);quad(1,5,7,3);quad(0,2,6,4);
  }
  function rail(a,b,r,c,n=5){stem(a,b,r,r,c,n);}
  function pipe(x,y,z,X,Y,Z,r=.014,c=metal){rail([x,y,z],[X,Y,Z],r,c,6);}
  function canopy(){
    for(const s of sides){
      box(2.044*s,1.006,-.035,.026,2.012,1.942,0xa5c4d2,0x7295ab,0xc4d9de);
      panel(sheet,[2.049*s,2.006,-1],[2.049*s,2.3,-1],[2.049*s,2.11,.921],[2.049*s,2.006,.921]);
      for(const z of [-.96,.914]){
        const x=s*2.006,h=z<0?2.305:2.103;
        pipe(x,.008,z,x,h,z,.024);
        box(x,.04,z,.098,.08,.083,edge);
        pipe(x,h-.37,z,x,h-(z<0?.08:.012),z-(z<0?-.38:.396),.013,edge);
      }
      pipe(s*2.006,2.3,-.96,s*2.006,2.077,.928,.023);
    }
    box(0,1.16,-1.006,4.10,2.318,.025,sheet,0x7498a8,0xabcadd);
    // Four taut panels with a shallow sag between the supports.
    const roof=(u,t)=>[-2.079+4.158*u,2.353-.224*t-.041*sin(PI*4*u)**2,-1.046+2.07*t];
    for(let j=0;j<24;j++){
      const a=j/24,b=(j+1)/24;
      panel(j%6<3?0xb8dcec:0xb5d8ed,roof(a,0),roof(b,0),roof(b,1),roof(a,1));
    }
    for(const t of [0,.51,1]) {
      const h=2.27-.224*t,z=-.955+1.883*t;
      pipe(-2.026,h,z,2.026,h,z,.024);
    }
    for(const x of [-1.01,0,1.01])pipe(x,2.267,-.984,x,2.074,.943,.017);
    // The apron is cut into shallow round scallops with a stitched edge.
    box(0,2.062,1.016,4.165,.146,.027,0xb3d5e6);
    for(let j=0;j<16;j++){
      const x=(j-7.5)*.26,z=1.031+.006*sin(j*2.5);
      const hem=k=>[x-.129*cos(PI*k/8),1.988-.124*sin(PI*k/8),z+.01*sin(k*.62)];
      const at=[x,2.048,z+.001];
      for(let k=0;k<8;k++){
        const u=hem(k),v=hem(k+1);
        panel((k+j)%5===0?0xaacee1:0xb9d9e9,at,u,v);
        panel(0x6d9ab2,u,shift(u,0,-.009,.001),shift(v,0,-.009,.001),v);
      }
    }
  }
  function cases(){
    for(const j of [-1,0,1]){
      const x=j*1.318;
      for(const s of sides)for(const u of sides){
        box(x+s*.645,.523,.635+u*.255,.024,1.046,.025,metal);
        box(x+s*.645,.023,.635+u*.255,.035,.046,.048,shade);
      }
      for(const y of [.135,.589,1.024]){
        box(x,y,.635,1.302,.034,.513,metal,edge,bright);
        box(x,y,.898,1.316,.041,.018,bright,metal,white);
      }
      for(const s of sides)box(x+s*.646,.575,.635,.009,.891,.475,edge);
      box(x,.595,.395,1.267,.867,.017,shade,0x52636b,0x849290);
    }
    for(const y of [.48,.84,1.2,1.547,1.94]){
      box(0,y,-.784,3.942,.035,.394,metal,edge,bright);
      box(0,y-.032,-.592,3.94,.046,.021,shade);
    }
    for(const x of [-1.972,0,1.972])for(const z of [-.97,-.62])
      box(x,1,z,.036,2,.034,metal);
    pipe(0,.166,.897,0,2.093,.897,.013,edge);
    for(const s of sides)pipe(s*2.022,.098,-.975,s*2.022,1.93,.917,.016,edge);
  }
  canopy();
  cases();
  const shell=tri.length;

  function label(x,y,z,w,h,c){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5;
    panel(c,[l,b,z],[r,b,z],[r,t,z],[l,t,z]);
  }
  function groceries(){
    // Tinted glass bottles, juice, squat tins, unbranded cartons and
    // wrapped loaves. Vary the grouping without changing the geometry seed.
    const amber=0x8a4d25,glass=0x396758;
    const juice=[0xefaf33,0xac3e36,0x508173,0xd2802c,0x4b6644,0x945441];
    for(let j=0;j<12;j++){
      const x=-1.801+j*.126,y=1.565,h=j%3===1?.274:.302;
      const c=juice[Math.floor(j/3)];
      const row=(t,r,v)=>[y+h*t,r,r,x,-.68,v];
      shape([row(0,.045),row(.18,.046),row(.22,.047,white),
        row(.47,.047,c),row(.57,.046),row(.71,.046),
        row(.825,.023),row(.923,.017),row(.93,.019,lid),row(1,.019,lid)],
        j<3||j>9?glass:amber,7);
    }
    for(let j=0;j<16;j++){
      const x=-1.851+j*.112;
      const c=juice[Math.floor(j/3)];
      shape([[1.218,.044,.044,x,-.69,metal],[1.24,.048,.048,x,-.69],
        [1.324,.048,.048,x,-.69],[1.342,.043,.043,x,-.69,lid]],c,6);
      label(x,1.285,-.64,.047,.034,cream);
    }
    for(let j=0;j<11;j++){
      const x=.123+j*.171,c=juice[Math.floor(j/2)];
      box(x,1.72,-.749,.151,.298,.237,c,0x9a7447,cream);
      box(x,1.743,-.625,.154,.064,.014,c);
      label(x,1.822,-.626,.064,.011,lid);
      box(x,1.278,-.74,.151,.113,.228,chestnut,bread,cream);
      box(x,1.398,-.74,.151,.114,.223,j%3===0?amber:bread);
    }
    for(let j=0;j<14;j++){
      const x=-1.791+j*.276;
      for(const y of [.614,.988])box(x,y,-.771,.267,.21,.301,j%3?0xd6b083:0xb48a67);
    }
    // Three display bays with two shelves each. Recess goods behind
    // the front posts so the glazed highlights pass over the packages.
    for(let i=0;i<3;i++){
      const mid=(i-1)*1.318;
      for(let k=0;k<2;k++){
        const y=k?.608:.153;
        for(let j=0;j<5;j++){
          const x=mid+(j-2)*.242;
          const height=3-((i*5+k*2+j*3)%7<2?1:0);
          for(let h=0;h<height;h++){
            const u=x+.008*sin(i*6+j*3+k*7+h),v=y+.066+h*.119;
            const drift=.019*cos(i*3+j*5-k*4+h);
            if(i===0||i===2&&!k){
              const color=[0xf3d5a6,0xdfaa65,0xe8bf8b,0xf7dfad,0xc88244,0xebca96][(j+i*2+k+h)%6];
              const r=.108+.006*sin(j*1.75+k*4);
              bead([u,v,.691+drift],r,.069,.135,color,8,5);
              if((i+j+h)%3===1)box(u,v+.002,.821+drift,.048,.038,.008,0x9c392c);
              for(const side of sides){
                const knot=[u+side*.073,v+.014,.761+drift];
                panel(0xe9e0c8,knot,shift(knot,side*.029,-.017,.025),shift(knot,side*.026,.021,.048));
              }
              if(k)box(u,v+.061,.706,.019,.009,.13,0xf0dfad);
            }else{
              const wrap=[0x922f29,0xd5982e,0x783a33,0xb43d32,0x466955,0xc3392a,0x344f6b][(j+3*k+i*5)%7];
              box(u,v,.698+drift,.221,.118,.264,chestnut,0x824b2c,0xd69649);
              box(u,v,.834+drift,.206,.103,.017,wrap);
              label(u,v+.022,.847+drift,.101+.013*j,.023,cream);
              label(u,v-.015,.847+drift,.073,.011,white);
              for(const sign of sides)box(u+.077*sign,v,.827+drift,.008,.110,.064,0xeae4c6);
            }
          }
        }
      }
    }
    place(-2.274,0,.26,0,1);
    // Large water container and open red tub, both off the walkway.
    shape([[0,.162,.162],[.034,.187,.187],[.354,.194,.194],[.43,.171,.171],
      [.46,.094,.094],[.491,.088,.088]],0x3979aa,12);
    shape([[.482,.093,.093],[.508,.093,.093]],white,12);
    place(-2.283,0,.734,0,1);
    shape([[.013,.167,.167],[.345,.213,.213],[.37,.21,.21],
      [.37,.194,.194],[.034,.151,.151,0,0,0x8c251d]],0xdc4227,13);
    place(0,0,0,0,1);
    for(let i=0;i<4;i++){
      const x=1.61+(i%2)*.114,z=.472+Math.floor(i/2)*.125;
      shape([[1.043,.032,.032,x,z],[1.17,.049,.049,x,z],
        [1.177,.046,.046,x,z],[1.134,.039,.039,x,z,0xc1b9ac]],white,9);
    }
    // A takeaway tray, neatly arranged under the server's hand.
    box(-.788,1.052,.649,.438,.022,.263,0xe8dfc8);
    for(const i of sides)for(const k of sides)
      bead([-.788+.107*i,1.104,.649+.065*k],.087,.047,.056,bread,8,4);
  }
  groceries();

  function trolley(){
    // A narrow, tapered wire basket, parked beside the cabinets.
    place(2.754,0,.245,-1.12,1);
    const tube=(p,q,r=.008,col=edge)=>rail(p,q,r,col,4);
    const wire=(x,z,t)=>[x*(.238+.027*t),.508+.319*t+.071*z,
      (.389+.041*t)*z-.011];
    for(const s of sides){
      const x=s*.202;
      tube([x,.144,-.31],[x,.144,.346],.024);
      tube([x,.144,.324],[x,.464,-.349],.023);
      tube([x,.144,-.31],[x,.551,.366],.022);
      tube(wire(s,-1,0),[s*.237,.925,-.518],.021,metal);
      for(const v of sides){
        const z=v*.304,y=.057;
        rail([x-.022,y,z],[x+.022,y,z],.057,0x313239,12);
        rail([x-.029,y,z],[x+.029,y,z],.027,metal,8);
        box(x,.106,z,.054,.057,.081,edge);
      }
      for(const t of [0,.49,1]){
        const r=t===.49?.006:.012;
        tube(wire(s,-1,t),wire(s,1,t),r);
        tube(wire(-1,s,t),wire(1,s,t),r);
      }
      for(let j=1;j<=12;j++){
        const t=j*2/13-1;
        tube(wire(s,t,0),wire(s,t,1),.0045,metal);
        if(j<=8){
          const q=j*2/9-1;
          tube(wire(q,s,0),wire(q,s,1),.0045,metal);
        }
      }
    }
    for(let j=0;j<=7;j++)tube(wire(-1,j/3.5-1,0),wire(1,j/3.5-1,0),.005);
    tube([-.237,.925,-.518],[.237,.925,-.518],.023,0x9c3632);
    box(.013,.548,-.181,.39,.184,.349,0xb39465);
    box(.013,.652,-.181,.401,.035,.354,0xd3bd8f);
    box(.018,.68,.182,.367,.257,.295,0xbb8049);
    box(.018,.81,.182,.079,.007,.303,0xe0be85);
    place(0,0,0,0,1);
  }
  trolley();
  const fixed=pos.length/3;

  // Solve the upper arm and forearm around a preferred elbow direction.
  // The two wrist paths stop at the takeaway tray and the back shelf.
  function elbow(a,b,side) {
    const v=b.map((x,i)=>x-a[i]),d=hypot(...v),k=(.302**2-.256**2+d*d)/(2*d);
    if(d>.558 || d<.046)throw Error('Counter out of reach '+d);
    const axis=v.map(x=>x/d);
    const out=[side*.49,-1,-.67],t=axis.reduce((v,u,i)=>v+u*out[i],0);
    const q=out.map((u,i)=>u-t*axis[i]);
    const bend=sqrt(.302**2-k*k)/hypot(...q);
    return a.map((x,i)=>x+k*axis[i]+q[i]*bend);
  }
  function assistant(service,action){
    // The clerk in a black waistcoat looks out over the counter. The
    // other reaches sideways to straighten the cartons on the middle shelf.
    if(service)place(-1.024,0,.094,-.11,.993);
    else place(.74,0,-.122,-1.94,.959);
    shoes(service?0x25212a:0x4a3331);
    for(const s of sides){
      const x=s*.105;
      shape([[.064,.043,.051,x,.026*s],[.318,.059,.063,x,.034*s-.01],
        [.424,.071,.071,x,.02*s],[.571,.078,.081,x,.01]],0x8b6c5c,9);
    }
    const suit=service?0x1e2936:0x3c4349,hem=service?0x171f2a:0x323543;
    const blouse=service?0xe4eaec:0xd4e2e9,lapel=service?0x303d4d:0xacbdc9;
    shape([[.464,.218,.158,0,.009,hem],[.51,.215,.142],
      [.807,.212,.16],[.927,.183,.134],[.974,.169,.12]],suit,15);
    for(let j=-2;j<=2;j++){
      const x=j*.067,z=.159*sqrt(1-(x/.218)**2);
      panel(hem,[x-.011,.465,z+.011],[x,.725,z-.006],[x+.008,.465,z+.012]);
    }
    shape([[.908,.174,.124],[1.004,.153,.11,0,.013],[1.175,.184,.154,0,.034],
      [1.247,.199,.138,0,.022],[1.321,.195,.094,0,.018],[1.367,.121,.081,0,.009]],
      service?suit:blouse,16);
    shape([[.91,.181,.131],[.945,.17,.13]],hem,14);
    shape([[1.323,.098,.09,0,.018],[1.379,.085,.084,0,.009]],blouse);
    for(const s of sides){
      const p=(x,y,z)=>[s*x,y,z];
      panel(blouse,p(.083,1.376,.067),p(.012,1.332,.122),p(.038,1.28,.154),
        p(.104,1.329,.111));
      panel(lapel,p(.119,1.335,.094),p(.076,1.327,.132),p(.001,1.19,.192),p(.11,1.258,.154));
      if(service)panel(blouse,p(.03,1.345,.10),[0,1.332,.127],[0,1.19,.193],p(.068,1.29,.157));
      else panel(lapel,p(.054,.955,.138),p(.12,1.014,.104),p(.113,.949,.103));
    }
    for(const y of [1.178,1.11,1.04,.977]){
      const z=y>1.12?.19:y>1.08?.174:y>1?.14:.128;
      bead([0,y,z],.009,.009,.006,service?0xb7a58b:white,6,3);
    }
    face(true,false,false,{skin:service?0xe3ac8a:0xdaa07d,
      pose:[1.41,service?.182:.115,service?-.29:.23],
      detail(){
        if(service) {
          // Dark rolled hair and a clasp at the back.
          bead([0,1.526,-.119],.082,.051,.049,0x1e2027,9,4);
          stem([-.055,1.511,-.162],[.053,1.526,-.162],.008,.008,0x713c4c,5);
        } else {
          bead([-.047,1.508,-.071],.068,.082,.075,0x28242c,10,4);
          bead([.039,1.512,-.07],.071,.083,.069,0x251f26,10,4);
        }
      }});
    for(const s of sides){
      const p=(x,y,z)=>[s*x,y,z];
      const shoulder=p(.16,1.299,.024);
      let wrist;
      if(service)wrist=s===1?[.204-.038*action,1.199+.006*action,.353+.188*action]:
        [-.271,1.112,.425];
      else wrist=s===1?[.136,1.17+.174*action,.316+.172*action]:[-.217,.875,.224];
      const mid=elbow(shoulder,wrist,s);
      const roll=mid.map((x,i)=>x*.84+shoulder[i]*.16);
      const cuff=mid.map((x,i)=>x*.97+shoulder[i]*.03);
      stem(shoulder,roll,.089,.068,blouse,10);
      bead(shoulder,.085,.076,.085,blouse,9,4);
      stem(roll,cuff,.071,.069,0xb4cbd9,10);
      stem(cuff,mid,.057,.05,skin,8);
      bead(mid,.052,.05,.054,skin,8,4);
      stem(mid,wrist,.053,.035,skin,9);
      const bend=service||s>0,angle=bend?-.021:-.06;
      const hand=shift(wrist,-s*.015,angle,bend?.045:.011);
      bead(hand,.042,bend?.026:.049,bend?.057:.029,skin,8,4);
      for(let j=-1;j<=2;j++){
        const point=shift(hand,.015*j-.007,bend?0:-.028,bend?.027:.008);
        stem(point,shift(point,-s*.007,angle+.003,bend?.046:.013),.010,.007,skin,5);
      }
      stem(shift(hand,-s*.028,0,0),shift(hand,-s*.052,-.017,.025),.015,.011,skin,6);
      if(service&&s>0){
        const start=shift(wrist,0,.013,.024);
        // A spring pair of tongs, open when raised.
        for(const d of sides){
          const end=shift(start,.027+d*(.039-.026*action),-.049-.017*action,.105);
          rail(start,end,.006,bright,5);
          bead(end,.014,.018,.018,edge,5,3);
        }
      }
    }
  }
  assistant(true,reach);
  const split=pos.length/3;
  assistant(false,shelve);
  return {...data,shell,swatches,fixed,split};
}

// A single indexed stream, followed by offsets only for the two figures.
// The fixed cabinets, building and goods have no animation data on disk.
export function bakeStall(){
  const {pos,tri,swatches,fixed,split,nod,turn,shell}=fairModel();
  const end=fairModel(1,1,true);
  const colors=[...new Set(swatches)];
  const n=swatches.length;
  if(n*3!==pos.length || n>65535 || colors.length>255 || end.pos.length!==pos.length ||
    !pos.every(v=>Number.isFinite(v)&&abs(v)<3.42) || !end.pos.every(Number.isFinite))
    throw Error('Invalid stall geometry');
  const out=Buffer.alloc(20+4*colors.length+2*tri.length+7*n+6*(n-fixed));
  let at=out.write('KPE1');
  for(const q of [n,fixed,split,colors.length])at=out.writeUInt16LE(q,at);
  at=out.writeUInt32LE(tri.length,at);
  at=out.writeUInt32LE(shell,at);
  for(const q of colors)at=out.writeUInt32LE(q,at);
  // Delta coding lets all the repeated tins and packets share the same
  // deflate dictionary entries regardless of position or index offset.
  for(let i=0;i<tri.length;i++)at=out.writeUInt16LE((tri[i]-(tri[i-1]??0))&65535,at);
  const mm=pos.map(x=>Math.round(x*1000));
  for(let j=0;j<mm.length;j++)at=out.writeInt16LE(mm[j]-(mm[j-3]??0),at);
  for(let j=3*fixed;j<pos.length;j++){
    const delta=end.pos[j]-pos[j]+nod[j]+turn[j];
    at=out.writeInt16LE(Math.round(1000*delta),at);
  }
  for(const c of swatches)at=out.writeUInt8(colors.indexOf(c),at);
  if(at!==out.byteLength)throw Error('Incomplete stall');
  return deflateRawSync(out,{level:9});
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const b=bakeStall();
  writeFileSync(new URL('../../public/north/fair-stall.bin',import.meta.url),b);
  console.log('Exhibition stall',b.length,'bytes');
}
