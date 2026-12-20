// Two fictional travellers by the station coach. Positive Z is the
// forecourt. The photo does not identify the people or their errand.
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { portraitParts, packFigureRow } from './park-portrait.mjs';

const {cos,sin,PI,abs}=Math;
const sides=[-1,1],silver=0xb9bfc0,steel=0x51575c,rubber=0x25262b,teal=0x277675;
const leather=0x653f30,brass=0xcaa561,thread=0xc9b899,ink=0x242b38,skin=0xd79e78;
const paper=0xe9dfc5,blue=0x476e7f,trim=0x885740,shoe=0x302d30;
const navy=1,piping=2,plum=3,collar=4,trousers=5,skirt=6,scarf=7;
const shift=([x,y,z],u,v,w)=>[x+u,y+v,z+w];

export function forecourtModel(){
  let joint=0;
  const paint=[],joints=[],pivots=[];
  const {place,shape,stem,bead,panel,shoes,face,vertex,data}=portraitParts(false,c=>{
    paint.push(c);joints.push(joint);
  });
  const {pos,tri}=data;
  function pivot(p){
    pivots.push(p);
    joint=pivots.length;
  }
  function rod(a,b,r,c,n=5){stem(a,b,r,r,c,n);}
  function bend(r,c,...points){
    for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c);
  }
  function box(x,y,z,w,h,d,c,top=c){
    const start=pos.length/3;
    for(const j of sides)for(const v of sides)for(const u of sides)
      vertex([x+.5*u*w,y+.5*j*h,z+.5*v*d],j<0?c:top);
    function quad(a,b,c,d){tri.push(start+a,start+b,start+c,start+a,start+c,start+d);}
    quad(0,1,3,2);quad(4,6,7,5);
    quad(0,4,5,1);quad(2,3,7,6);quad(1,5,7,3);quad(0,2,6,4);
  }
  function roadster(){
    const z=.158,y=.344;
    function wheel(x,front){
      function sweep(a,b,n,section){
        const k=section.length;
        for(let i=0;i<=n;i++){
          const t=a+(b-a)*i/n;
          const base=pos.length/3;
          for(const [r,w,c] of section)vertex([x+r*sin(t),y+r*cos(t),z+w],c);
          if(!i)continue;
          for(let j=0;j<k;j++){
            const l=base+j,h=base+(j+1)%k;
            tri.push(l-k,h-k,l,l,h-k,h);
          }
        }
      }
      sweep(0,2*PI,32,[[.297,-.012,silver],[.313,-.017,silver],[.322,-.024,rubber],
        [.343,-.013,rubber],[.343,.013,rubber],[.322,.024,rubber],[.313,.017,silver],[.297,.012,silver]]);
      sweep(front?-1.12:-.94,front?1.65:1.91,15,[[.361,-.034,steel],[.374,-.021,silver],[.374,.021,silver],[.361,.034,steel]]);
      rod([x,y,z-.078],[x,y,z+.078],.027,steel,8);
      for(let j=0;j<16;j++){
        const t=j*PI/8;
        rod([x,y,z+(j%2?.029:-.029)],[x+.304*sin(t),y+.304*cos(t),z],.0036,0x989d9a,3);
      }
      for(const d of sides)rod([x,y,z+d*.058],[x+.357,.39,z+d*.029],.006,steel);
    }
    wheel(-.54,true);wheel(.54,false);
    for(const d of sides){
      const hub=[.54,y,z+.061*d];
      rod(hub,[.146,.738,z+.023*d],.012,teal);
      rod(hub,[0,.305,z+.041*d],.013,teal);
      rod(hub,[.659,.764,z+d*.081],.009,steel);
      bend(.019,teal,[-.54,y,z+.068*d],[-.487,.401,z+.052*d],[-.36,.822,z+.026*d]);
      rod([.324,.774,z+d*.081],[.818,.774,z+d*.081],.011,silver);
    }
    for(let i=0;i<6;i++)rod([.337+i*.093,.772,z-.085],[.337+i*.093,.772,z+.085],.01,steel);
    rod([0,.304,z],[.176,.849,z],.026,teal);
    rod([.155,.777,z],[.206,.919,z],.017,silver);
    bend(.029,teal,[0,.31,z],[-.142,.426,z],[-.395,.73,z]);
    bend(.02,teal,[.059,.479,z],[-.102,.525,z],[-.373,.84,z]);
    rod([-.411,.696,z],[-.32,.929,z],.026,teal);
    rod([-.333,.891,z],[-.285,1.047,z],.018,silver);
    rod([0,.304,z-.094],[0,.304,z+.094],.079,steel,10);
    rod([-.018,.382,z+.077],[.547,.382,z+.077],.013,silver);
    stem([0,.329,z+.075],[.542,.339,z+.075],.062,.039,teal);
    for(const d of sides){
      rod([0,.305,z+d*.091],[.127*d,.305-.104*d,z+d*.095],.014,silver);
      box(.127*d,.305-.104*d,z+d*.129,.077,.036,.1,rubber);
      box(.127*d,.305-.104*d,z+d*.18,.055,.014,.006,0xdeb050);
      bend(.014,silver,[-.285,1.047,z],[-.27,1.088,z+.198*d],[-.18,1.059,z+.271*d]);
      rod([-.222,1.073,z+.24*d],[-.141,1.054,z+.287*d],.021,rubber);
      rod([-.54,y,z+.058*d],[-.645,.756,z+.104*d],.008,steel);
    }
    // Bell, brake line and a two-legged centre stand supporting the bags.
    bead([-.278,1.117,.335],.034,.028,.035,silver,7,3);
    bend(.006,rubber,[-.225,1.075,.393],[-.413,1.011,.376],[-.421,.867,.323],[-.424,.682,.21]);
    for(const d of sides)rod([.216,.321,z],[.302,.007,z+d*.163],.012,steel);
    shape([[.881,.12,.086,.181,z],[.932,.123,.109,.183,z],[.95,.103,.102,.198,z]],rubber);
    rod([.795,.758,z],[.871,.741,z],.034,0xb13633,8);
    function rim(i,k,t){return [-.591+i*(.107+.035*t),.748+.218*t,z+k*(.135+.063*t)];}
    for(const d of sides){
      for(const t of [0,1]){
        rod(rim(d,-1,t),rim(d,1,t),.008,steel);
        rod(rim(-1,d,t),rim(1,d,t),.008,steel);
      }
      for(let j=0;j<7;j++){
        const f=j/3-1;
        rod(rim(d,f,0),rim(d,f,1),.0036,steel,3);
        rod(rim(f,d,0),rim(f,d,1),.0036,steel,3);
      }
    }
    rod([-.698,.86,z],[-.793,.86,z],.037,silver,8);
    rod([-.794,.86,z],[-.8,.86,z],.033,0xf3eacb,8);
    shape([[.758,.085,.121,-.585,z],[.894,.095,.15,-.585,z],[.926,.071,.124,-.562,z]],0x4d5761);
    // A tied fabric roll on a narrow padded carrier.
    box(.587,.801,z,.453,.047,.296,0x4f4b39);
    shape([[.819,.208,.151,.584,z,0x746546],[.896,.231,.192,.584,z],
      [1.021,.223,.172,.584,z,0xbaa782],[1.073,.18,.133,.584,z,0xd1c4a5]],0xa39470,10);
    for(const d of sides){
      const u=.58+.091*d;
      for(const k of sides)bend(.008,0x594436,[u,.779,z+.089*k],[u,.817,z+.157*k],
        [u,.899,z+.186*k],[u,1.025,z+.166*k],[u,1.077,z+.118*k],[u,1.077,z]);
    }
  }
  place(0,0,0,0,1);
  roadster();
  const fixed=pos.length/3;

  // Local jacket pattern shared by the two travellers. The trouser cuff
  // and shoes stay at the paving height when the figures turn their heads.
  function suit(lady){
    const coat=lady?plum:navy,seam=lady?collar:piping;
    shoes(shoe);
    for(const d of sides){
      const x=.105*d,z=.024*d;
      shape([[.073,.074,.082,x,z],[.095,.081,.091,x,z],[.438,.071,.082,x,z+.018],
        ...(lady?[]:[[.699,.081,.098,x*.8,z*.52],[.849,.071,.084,x*.77,z*.44]])],lady?skirt:trousers,8);
    }
    if(lady){
      shape([[.355,.196,.161],[.389,.194,.16],[.597,.185,.15],[.748,.187,.134],[.817,.174,.121]],skirt);
      panel(0x3c3b49,[-.038,.356,.156],[-.021,.584,.15],[-.031,.36,.163]);
    }
    shape([[.756,.205,.148,0,0,seam],[.782,.206,.15],[.9,.181,.14],[1.031,.164,.124],
      [1.211,.188,.141,0,.011],[1.318,.209,.129],[1.398,.157,.112],[1.424,.09,.084]],coat,12);
    for(const d of sides){
      panel(seam,[.093*d,1.391,.098],[.108*d,1.324,.122],[.016*d,1.184,.16],[0,1.331,.149]);
      const p=[.138*d,.994,.087];
      rod(p,shift(p,-.067*d,-.085,.037),.009,seam);
    }
    for(let j=1;j<5;j++){
      const v=[.145,.152,.136,.131,.143][j];
      bead([0,1.284-.104*j,v],.011,.012,.006,lady?0xc6bbae:brass,5,3);
    }
    if(lady){
      shape([[1.358,.119,.128,0,.033],[1.395,.115,.132,0,.036],[1.433,.08,.085,0,.004]],scarf);
      bead([.033,1.374,.149],.039,.032,.029,scarf);
      const a=[.046,1.347,.164];
      panel(scarf,a,[.063,1.151,.157],[.136,1.171,.123],[.081,1.386,.155]);
      for(let i=0;i<5;i++){
        const u=.016*i;
        rod([.065+u,1.156+.005*i,.157-.007*i],[.061+u,1.119+.006*i,.158-.007*i],.004,scarf,4);
      }
      panel(0xe3d3b0,[.064,1.168,.161],[.132,1.185,.129],[.129,1.203,.131],[.062,1.182,.164]);
    }else{
      shape([[1.37,.135,.112,0,.015],[1.425,.092,.098],[1.437,.085,.087]],piping,10);
      // Shape the shirt over the collar and fold both points down.
      for(const d of sides){
        panel(thread,[0,1.424,.119],[.064*d,1.419,.097],[.05*d,1.373,.145],[0,1.379,.153]);
        panel(thread,[0,1.379,.153],[.05*d,1.373,.145],[0,1.266,.162]);
        panel(0xe8ddc8,[0,1.413,.137],[.075*d,1.423,.108],[.058*d,1.352,.157]);
      }
      panel(ink,[0,1.407,.154],[.023,1.387,.161],[0,1.296,.171],[-.023,1.387,.161]);
      // Chest pocket with a pencil tucked inside.
      panel(piping,[.057,1.251,.155],[.137,1.263,.115],[.138,1.17,.108],[.061,1.155,.151]);
      panel(navy,[.059,1.247,.157],[.136,1.259,.117],[.13,1.226,.124],[.075,1.214,.152]);
      rod([.086,1.244,.145],[.086,1.304,.145],.006,0xcca958);
    }
  }
  function sleeve(shoulder,elbow,hand,coat,seam,moves=false){
    const w=coat===plum?.071:.082;
    bead(shoulder,w+.007,w+.006,w+.007,coat,10,5);
    stem(shoulder,elbow,w-.004,w-.017,coat,9);
    bead(elbow,w-.013,w-.012,w-.013,coat,9,5);
    if(moves)pivot(elbow);
    const lower=f=>hand.map((v,i)=>elbow[i]+(v-elbow[i])*f);
    stem(elbow,lower(.86),w-.017,.048,coat,9);
    rod(lower(.81),lower(.88),.051,seam,8);
    stem(lower(.86),hand,.033,.031,skin);
    bead(hand,.036,.035,.041,skin);
  }

  // The front hand closes around the grip. Only the free forearm moves.
  function cyclist(){
    const x=.114,z=-.448,k=1.026;
    place(x,0,z,.952,k);
    suit(false);
    pivot([x,1.43*k,z]);
    face(false,false,true,{covered:true,skin,detail(){
      shape([[1.542,.105,.121,0,-.004,piping],[1.57,.117,.13,0,-.004],
        [1.614,.115,.128,0,.005],[1.669,.068,.074,0,-.012]],navy,12);
      bead([0,1.55,.105],.1,.014,.088,piping,10,3);
      bend(.004,piping,[-.099,1.603,.049],[0,1.666,.035],[.098,1.603,.047]);
    }});
    joint=0;
    place(0,0,0,0,1);
    sleeve([-.004,1.36,-.593],[-.175,1.126,-.394],[-.179,1.067,-.112],navy,piping);
    for(let i=0;i<4;i++){
      const a=[-.167-i*.013,1.072,-.134+.006*i];
      bend(.009,skin,a,shift(a,.01,-.028,0),shift(a,-.012,-.037,.003));
    }
    sleeve([.229,1.36,-.291],[.339,1.084,-.174],[.063,1.172,-.138],navy,piping,true);
    rod([.065,1.177,-.122],[-.031,1.193,-.107],.01,skin,6);
    bead([.047,1.163,-.151],.043,.027,.027,skin,7,3);
    rod([.065,1.19,-.151],[.023,1.183,-.141],.011,skin);
    for(let i=0;i<3;i++){
      const p=[.053,1.169-i*.011,-.123];
      bend(.008,skin,p,shift(p,-.033,.004,-.004),shift(p,-.038,.014,-.015));
    }
    joint=0;
  }
  function caseAndHandle(){
    const x=-1.455,z=.167;
    box(x,.503,z,.41,.323,.154,0x442f29,leather);
    for(const s of sides){
      box(x+s*.108,.51,z,.026,.321,.173,0x845e41);
      box(x+s*.107,.593,z+.091,.031,.041,.011,brass);
      for(const d of sides){
        box(x+s*.19,.503+d*.145,z,.037,.038,.165,trim);
        box(x+s*.19,.503+d*.145,z+.086,.009,.009,.007,brass);
      }
    }
    box(x,.661,z,.422,.028,.171,leather,trim);
    bend(.012,leather,[x-.074,.671,z],[x-.065,.758,z],[x+.063,.758,z],[x+.073,.671,z]);
    for(const s of sides)rod([x+s*.074,.669,z],[x+s*.073,.69,z],.014,brass,6);
    for(let i=0;i<4;i++)
      rod([x-.027+i*.016,.761,z+.019],[x-.027+i*.016,.74,z+.009],.009,skin);
    // String tag on the handle.
    bend(.0025,thread,[x+.063,.715,z],[x+.126,.673,z+.092],[x+.118,.619,z+.102]);
    panel(paper,[x+.102,.634,z+.102],[x+.145,.624,z+.102],
      [x+.134,.569,z+.106],[x+.09,.58,z+.106]);
  }
  function foldedSheet(){
    // A small imaginary route sketch. The three panels hinge at the folds.
    const page=(u,v,lift=0)=>[-.868+v*.123-lift,1.168+v*.158+.013*Math.abs(u)+lift,-.238+.148*u];
    for(let j=0;j<3;j++){
      const l=j*2/3-1,r=l+2/3;
      panel(j===1?0xf7efd8:paper,page(l,0),page(r,0),page(r,1),page(l,1));
    }
    for(const t of [-1/3,1/3])rod(page(t,0),page(t,1),.0026,0xc9b895,4);
    for(const t of [.22,.34,.46,.58,.7])rod(page(-.85,t,.003),page(-.43,t,.003),.002,blue,4);
    bend(.005,0xb1493f,page(-.09,.81,.003),page(.43,.69,.003),
      page(.37,.32,.003),page(.79,.22,.003));
    for(const [u,v] of [[-.09,.81],[.43,.69],[.37,.32],[.79,.22]])
      bead(page(u,v,.004),.007,.007,.008,blue,5,3);
  }
  function traveller(){
    const x=-1.395,z=-.135,k=.983;
    place(x,0,z,-1.362,k);
    suit(true);
    pivot([x,1.43*k,z]);
    face(true,false,false,{skin:0xebb08b});
    joint=0;
    place(0,0,0,0,1);
    sleeve([-1.433,1.304,.048],[-1.463,1.033,.105],[-1.455,.773,.167],plum,collar);
    caseAndHandle();
    sleeve([-1.356,1.306,-.313],[-1.121,1.065,-.353],[-.878,1.172,-.254],plum,collar,true);
    foldedSheet();
    rod([-.881,1.183,-.235],[-.846,1.219,-.229],.011,skin);
    for(let i=0;i<4;i++)
      rod([-.874,1.163,-.269+i*.014],[-.835,1.193,-.269+i*.014],.009,skin);
    joint=0;
  }
  cyclist();
  traveller();
  return {...data,fixed,paint,joints,pivots};
}

export function bakeForecourt(){
  const {pos,tri,paint,joints,pivots}=forecourtModel(),n=paint.length;
  const palette=[0,1,2,3,4,5,6,7,...new Set(paint.filter(c=>c>7))];
  if(pos.length!==3*n||!n||n>65535||tri.length>65535||palette.length>255||
    pivots.length!==4||!pos.every(v=>Number.isFinite(v)&&abs(v)<2.3))throw Error('Bad forecourt figure');
  const out=Buffer.alloc(36+4*palette.length+2*tri.length+n*8);
  let at=out.write('KPH2');
  for(const v of [n,tri.length,pivots.length,palette.length])at=out.writeUInt16LE(v,at);
  for(const p of pivots)for(const v of p)at=out.writeInt16LE(Math.round(v*1000),at);
  for(const c of palette)at=out.writeUInt32LE(c,at);
  const offset=at;
  for(const id of tri)at=out.writeUInt16LE(id,at);
  for(const v of pos)at=out.writeInt16LE(Math.round(v*1000),at);
  for(const c of paint)at=out.writeUInt8(palette.indexOf(c),at);
  for(const j of joints)at=out.writeUInt8(j,at);
  packFigureRow(out,offset,n,tri.length);
  return deflateRawSync(out,{level:9});
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const buf=bakeForecourt();
  writeFileSync(new URL('../../public/north/hamhung-pair.bin',import.meta.url),buf);
  console.log('Hamhung bicycle and travellers',buf.length,'bytes');
}
