// Musu Food Store, Sinuiju, from the February 2008 street series.
// The address is an estimate. See NORTH_PHOTOS.md#sinuiju-musu.
// The road, ground and building behind it remain in their original tiles.
import {workshop,footprint} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {arm,rings} from './north-arm-poses.js';
import {skinned} from './north-pedestrian.js';
import {evening} from './north-sinuiju-kit.js';

const {abs,cos,floor,hypot,max,min,PI,round,sin,sqrt}=Math;
const tau=2*PI,degree=PI/180,sides=[-1,1];
const ivory=0xeee9d8,stone=0xbfb397,blue=0x225993,red=0xb52a1f;
const iron=0x493f36,steel=0x736b5d,edge=0x887c66,ink=0x262623,tar=0x393834;
const white=0xe4e0d2,brown=0x803d2b,oxide=0x693324,joint=0x625a4f;
const soot=0x4b4840,zinc=0xb0aca0,putty=0xc6c0ae,cream=0xd5cfbb;
const bin=[-19.715,1.69];
const blank=[506,250,0,0],height=256;
const tiles=[3,3,145,78],clay=[155,3,65,78],rows=[227,3,93,78];
const pane=[327,3,84,78],blind=[418,3,91,78];
const stucco=[3,88,188,73],moss=[198,88,101,73],sash=[306,88,98,73];
const boards=[3,168,168,41],slats=[3,216,168,37];
const paving=[178,168,144,85],tread=[329,168,70,50];

// Separate prints for the brick stretcher bond, glazed tiles, exposed
// render, glass, planks and tyres. Only created in this street.
function* print(T){
  const width=512,pixels=new Uint8Array(width*height*4).fill(255);
  function* coat([x,y,w,h],shade){
    const clip=n=>max(0,min(255,n));
    let state=99+w*h;
    for(let j=-3;j<h+3;j++){
      for(let i=-3;i<w+3;i++){
        const a=min(w-1,max(0,i)),b=min(h-1,max(0,j));
        state=Math.imul(state,1664525)+1013904223|0;
        const [r,g,s]=shade(a,b,a/w,b/h,(state>>>23)/256-1);
        const at=4*(x+i+(height-1-y-j)*width);
        pixels[at]=clip(r);pixels[at+1]=clip(g);pixels[at+2]=clip(s);
      }
      if((j&15)===14)yield;
    }
  }
  function glaze(a,b,u,v,g){
    const x=a%12,y=b%10;
    const dirt=9*cos(a*.123)+6*sin(a*.463+b*.088)+8*sin(b*.533+a*.72);
    const t=234-24*v*v+g*9+dirt*.4+6*sin(floor(a/12)*71+19*floor(b/10));
    const m=x===0||y===0?169+11*g:x===1||y===1?t+22:t;
    return [m+1,m,m-4];
  }
  yield* coat(tiles,glaze);
  yield* coat(clay,(a,b,u,v,g)=>{
    const x=a%10,y=b%20,t=214+13*g+16*sin(floor(a/10)*51+floor(b/20)*26);
    if(!x||!y)return [132+40*g,158+30*g,165+21*g];
    const l=(x===1||y===1)?20:0;
    return [t+l,t+2*l-23,t+2*l-37];
  });
  yield* coat(rows,(a,b,u,v,g)=>{
    const x=(a+8*(floor(b/7)%2))%16,y=b%7;
    const n=g*16+9*sin(3.21*floor((a-x)/16)+13*floor(b/7));
    if(!x||!y)return [162+n,194+n,205+n];
    return [195+n,172+n,158+n];
  });
  const fog=(a,b,u,v,g)=>{
    const drop=cos(31*u+5*v)+.7*sin(78*u+1.5*v);
    const dim=24*max(0,1-8*min(u,1-u,v,1-v));
    const m=183+g*10+55*v+drop*7-dim;
    const glint=cos(a*1.32+b*.11)+sin(a*.547+b*.283);
    return [m-15+glint*5,m+glint*4,m+6];
  };
  yield* coat(pane,fog);
  yield* coat(blind,(a,b,u,v,g)=>{
    const t=213+19*sin(a*.964+2*v)+5*sin(21*u+v)+12*g;
    return [t,t-5,t-13];
  });
  const plaster=(a,b,u,v,g)=>{
    const patch=cos(.13*a+.03*b)+.83*sin(.45*a+.07*b)+.84*sin(.057*a+.25*b)+.62*cos(.4*b+.63*a);
    const run=(.5+.5*cos(a*1.8+v*.75))**3;
    const drip=55*max(0,1-3*v+patch*.21)*run;
    const t=221+7*patch+16*g+4*sin(54*u-13*v)-drip;
    return [t+5,t+2,t-3];
  };
  yield* coat(stucco,plaster);
  yield* coat(moss,(a,b,u,v,g)=>{
    const [t]=plaster(a,b,u,1-v,g);
    const d=32*(1-sin(36*u)*.35)*max(0,v-.26);
    return [t-d,t-d*.94,t-d-9];
  });
  yield* coat(sash,(a,b,u,v,g)=>{
    const n=32*g+15*cos(.48*b+.37*a)+14*sin(a*.91);
    const t=n< -31?118:223+n*.55;
    return [t,t-3,t-9];
  });
  for(const art of [boards,slats]){
    yield* coat(art,(a,b,u,v,g)=>{
      const kink=1/(.12+abs(u-.42)+.34*abs(v-.47));
      const line=1.27*b+1.6*cos(u*6)+kink*2.1;
      const dry=190+g*27+22*sin(line)+11*cos(line*2)+9*cos(a*.046+sin(b*.39));
      const worn=23*max(0,1-17*min(v,1-v));
      return [dry+worn+12,dry+worn,dry+worn-9];
    });
  }
  yield* coat(paving,(a,b,u,v,g)=>{
    const y=b%17,x=(a+12*(floor(b/17)%2))%24;
    const t=209+28*g+13*cos(floor((a-x)/24)*71+.53*b);
    const m=x<2||y<2?t*.69:x===2||y===2?t+25:t;
    return [m,m-2,m-6];
  });
  yield* coat(tread,(a,b,u,v,g)=>{
    const t=193+g*16+((a+abs(25-b)*.48)%10<3?-51:23);
    return [t,t,t-3];
  });
  const map=new T.DataTexture(pixels,width,height);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

// Raised metal lettering. Each side of the blade reads in its own
// direction. The smaller inscription faces the pavement over the door.
function letter({face},ch,x,y,z,w,h,depth,ink){
  const at=([u,v],d=0)=>[x+(u-.5)*w,y+(v-.5)*h,z+d];
  const put=(a,b,c,d)=>face(at(a,depth),at(b,depth),at(c,depth),at(d,depth),ink);
  const side=(a,b)=>face(at(a),at(b),at(b,depth),at(a,depth),ink,null,.44);
  function stroke(a,b,c,d){
    put(a,b,c,d);
    if(depth){side(a,b);side(b,c);side(c,d);side(d,a);}
  }
  const bar=(a,b,c,d)=>stroke([a,b],[c,b],[c,d],[a,d]);
  function rim(outer,inside){
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length;
      put(outer[i],outer[j],inside[j],inside[i]);
      if(depth){side(outer[i],outer[j]);side(inside[j],inside[i]);}
    }
  }
  function square(a,b,c,d,e){
    const loop=t=>[[a+t,b+t],[c-t,b+t],[c-t,d-t],[a+t,d-t]];
    rim(loop(0),loop(e));
  }
  function circle(){
    const loop=t=>Array.from({length:14},(_,i)=>{
      const a=tau*i/14;
      return [.51+(.337-t)*cos(a),.221+(.199-t)*sin(a)];
    });
    rim(loop(0),loop(.107));
  }
  function siot(wide){
    const a=wide?.488:.332,l=wide?.048:.036,r=wide?.957:.616;
    const base=wide?.445:.424,cap=ch==='점'?.796:.951;
    // The feet flare out a little at the two terminals.
    stroke([l,base+.052],[l+.104,base-.047],[a+.076,cap-.059],[a-.067,cap]);
    stroke([a+.026,cap-.208],[r-.102,base-.043],[r,base+.043],[a+.069,cap-.019]);
  }
  switch(ch){
    case '무':
    case '수':
      if(ch==='무')square(.123,.47,.872,.927,.138);
      else siot(true);
      bar(.036,.233,.964,.374);bar(.414,.038,.58,.233);
      break;
    case '식':
      siot(false);bar(.704,.403,.861,.948);
      bar(.123,.225,.863,.35);bar(.705,.022,.863,.225);
      break;
    case '료':
      bar(.123,.822,.858,.943);bar(.703,.722,.858,.822);
      bar(.123,.605,.858,.722);bar(.123,.511,.279,.605);
      bar(.123,.396,.883,.511);
      for(const a of [.258,.593])bar(a,.181,a+.147,.356);
      bar(.043,.049,.957,.181);
      break;
    case '상':
      siot(false);bar(.656,.46,.795,.947);bar(.795,.623,.963,.744);
      circle();
      break;
    case '점':
      siot(false);bar(.05,.796,.609,.921);bar(.568,.565,.726,.688);
      bar(.726,.41,.87,.947);square(.155,.03,.868,.351,.107);
      break;
  }
}

function enamel(k,y,c){
  const r=.475,n=24;
  const ring=(i,m,z)=>[m*cos(tau*i/n),y+m*sin(tau*i/n),z];
  for(let j=0;j<n;j++){
    const a=ring(j,r,.057),b=ring(j+1,r,.057),u=ring(j,r-.033,.079),v=ring(j+1,r-.033,.079);
    k.face(ring(j,r,0),ring(j+1,r,0),b,a,edge);
    k.face(a,b,v,u,steel);
    k.face([0,y,.079],u,v,null,ivory);
  }
  const size=c==='료'?.68:c==='점'?.713:.766;
  letter(k,c,0,y+.01,.081,size,size,.063,red);
}

const blade=-7.28,reach=2.91;
function* hanging(k){
  const {box}=k;
  const post=1.968;
  // A single blue bar curls over the top panel and under the last medallion.
  const loop=(y,i,s)=>[blade,y+s*.512*sin(PI*i/16),post+.512*(1-cos(PI*i/16))];
  for(const s of sides){
    const y=s<0?3.86:8.52;
    for(let i=0;i<16;i++)rod(k,loop(y,i,s),loop(y,i+1,s),.083,blue);
  }
  box(blade,6.19,post,.168,4.66,.166,blue);
  for(const y of [4.573,6.195,7.912]){
    box(blade,y,1.744,.127,.112,.617,ink);
    box(blade,y,1.736,.451,.222,.041,iron);
    for(const s of sides)box(blade+s*.16,y,1.771,.041,.047,.026,zinc);
  }
  for(let j=0;j<4;j++){
    const y=7.4-1.033*j;
    for(const s of sides)rod(k,[blade,y-.13*s,post],[blade,y+.21*s,reach],.061,j%2?zinc:brown);
  }
  for(const s of sides){
    k.place(blade,0,reach,-s*90);
    for(const [j,c]of [...'식료상점'].entries()){
      enamel(k,7.4-1.033*j,c);
      yield;
    }
    // The name sits directly above the four circular plates.
    box(.02*s,8.351,.054,1.489,.796,.105,steel);
    k.front(.02*s,8.351,.11,1.433,.744,ivory);
    for(const [j,c]of [...'무수'].entries())letter(k,c,(j-.5)*.673+.02*s,8.349,.117,.642,.65,.046,blue);
  }
  k.place(0,0,0,0);
}

const bay=2.764,door=bay,span=7.5*bay,lintel=4.402;
function pier(k,x,y,z,w,h,d,c,skin){
  // The rear and beds of this masonry are inside the wall.
  const a=x-w*.5,b=x+w*.5,l=y-h*.5,t=y+h*.5;
  k.front(x,y,z,w,h,c,skin,.818);
  k.face([a,l,z-d],[a,l,z],[a,t,z],[a,t,z-d],c,skin,.79);
  k.face([b,l,z],[b,l,z-d],[b,t,z-d],[b,t,z],c,skin,.79);
}

function glass(k,lit,x,y,z,w,h,i){
  const printed=i%5===2||i%9===4;
  const color=printed?0x9c9b8e:[0x5c6466,0x414e50,0x677278,0x596266][i%4];
  if(i%7===1||i%11===0)lit.push([k.count,color,i]);
  k.front(x,y,z,w,h,color,printed?blind:pane,.64);
}

function doorway(k,x,main){
  const {front,box}=k;
  const w=main?1.994:1.276;
  const H=2.939,z=.996;
  const width=(bay-.34-w)/2;
  for(const s of sides)pier(k,x+s*(w+width)*.5,H*.5,1.287,width,H,.333,white,tiles);
  box(x,.072,1.332,w+.213,.144,1.011,edge,sash);
  box(x,2.443,z+.036,w-.017,.131,.129,iron);
  front(x,2.666,z+.031,w-.071,.331,0x303635);
  for(const s of sides){
    box(x+s*(w/2-.036),1.52,z+.022,.083,2.79,.124,steel);
    box(x+s*.019,1.256,z+.111,.034,2.227,.06,edge);
    box(x+s*.088,1.233,z+.197,.032,.342,.029,edge);
    for(const y of [1.084,1.381])box(x+s*.088,y,z+.154,.037,.037,.081,iron);
    // Each glazed leaf sits behind the tiled jamb. Two short pulls
    // stand clear of the meeting rail.
    const m=x+s*w*.25;
    front(m,1.645,z+.041,w*.5-.071,1.496,0x505953,pane);
    front(m,.537,z+.052,w*.5-.051,.767,main?0x666854:oxide,sash);
    for(const y of [.321,.785,.947])box(m,y,z+.101,w*.5-.056,.075,.118,steel);
  }
  const h=lintel-H;
  box(x,H+h/2,1.156,bay-.334,h,.259,white);
  if(main){
    for(const [i,c]of [...'무수'].entries())letter(k,c,x-.984,3.89-i*.451,1.293,.372,.444,.028,red);
    for(const [i,c]of [...'식료상점'].entries())letter(k,c,x-.471+i*.467,3.674,1.293,.448,.814,.04,blue);
    box(x,2.7,1.043,1.214,.386,.053,steel);
    front(x,2.7,1.072,1.16,.336,0x303633);
    for(const u of [-.24,.252])for(const j of [0,1,2]){
      front(x+u,2.762-j*.087,1.079,j===0?.236:.343,.023,zinc);
    }
    box(x,2.962,1.359,w+.127,.054,.27,joint);
  }else{
    front(x,3.373,1.292,.871,.563,oxide);
    front(x,3.374,1.296,.814,.512,0x985041);
  }
}

function* storefront(k,lit){
  const {box,front}=k;
  // Cover the original door hood, which projects 78 cm. The side
  // returns meet the original face well behind the new window line.
  box(0,lintel*.5,.327,span*2,lintel+.231,1.142,putty);
  for(let j=-7;j<=7;j++){
    const x=j*bay,w=bay-.311;
    if(j===1||j===-6)doorway(k,x,j===1);
    else{
      const dim=j===-7||j===-5,n=dim?2:3;
      front(x,2.643,1.103,w,3.432,soot);
      for(let i=0;i<n;i++){
        const m=x+w*((i+.5)/n-.5);
        glass(k,lit,m,2.149,1.129,w/n-.039,1.932,7*(j+8)+i);
        glass(k,lit,m,3.4,1.126,w/n-.048,.493,12*(j+9)+i);
        box(m-w/(2*n),2.402,1.205,.057,2.556,.152,putty,sash);
      }
      box(x,3.119,1.202,w,.075,.129,putty,sash);
      pier(k,x,3.991,1.294,w,.742,.249,white,tiles);
      front(x,3.777,1.296,w,.036,oxide);
      pier(k,x,.944,1.294,w,.522,.247,white,tiles);
      box(x,1.223,1.249,w,.062,.237,putty);
      front(x,.324,1.306,w,.729,brown,rows);
      box(x,.68,1.311,w,.053,.088,oxide);
    }
    if(j%2===0)yield;
  }
  for(let i=0;i<16;i++){
    const x=(i-7.5)*bay;
    pier(k,x,2.174,1.344,.368,4.472,.591,i%4===1?brown:0x893c2c,clay);
  }
  box(0,4.365,1.254,span*2+.34,.096,.908,soot);
  yield* hanging(k);
}

// The upper rooms have continuous runs of small panes. The two narrow
// shafts interrupt them, with a shallow rail on a few of the landings.
function* rooms(k,lit){
  const {box,front}=k;
  const side=span+.147,step=3.073;
  box(0,10.532,.472,2*side,12.351,1.46,stone);
  const runs=[[-20.86,-13.36,8],[-13.36,-5.88,7],[-5.88,-2.98,2],
    [-2.98,5.14,8],[5.14,12.15,7],[12.15,14.91,2],[14.91,20.86,6]];
  for(let row=0;row<4;row++){
    const y=lintel+row*step;
    const sill=y+1.004,head=y+2.756;
    for(const [i,[a,b,n]]of runs.entries()){
      const w=b-a,x=(a+b)/2;
      const depth=n===2?1.409:1.658;
      const pad=n===2?.816:.371,cell=(w-pad*2)/n;
      const base=n===2?0xb9ac96:i===1||i===6?0xc6baa3:0xcabb9e;
      front(x,y+1.695,1.214,w,2.338,ink);
      box(x,y+.477,depth-.245,w,1.058,.49,base,row%2===i%2?moss:stucco);
      box(x,head+.155,depth-.237,w,.348,.474,base,stucco);
      box(x,sill+.019,depth-.167,w,.072,.412,stone,moss);
      for(const s of sides)pier(k,x+s*(w-pad)*.5,(sill+head)*.5,depth,pad,head-sill,.503,base,moss);
      for(let j=0;j<n;j++){
        const u=a+pad+cell*(j+.5),code=103+row*37+i*9+j;
        const open=code===116||code===149||code===211;
        glass(k,lit,u,sill+.907,max(1.241,depth-.272),cell,1.705,code);
        if(j)pier(k,u-cell*.5,sill+.907,depth-.094,.067,1.748,.228,code%5===1?edge:zinc,sash);
        if(open){
          const l=u-cell*.5,r=u+cell*.391,t=sill+.994;
          const A=[l,sill+.054,depth-.195],B=[r,sill+.054,depth+.194];
          const C=[r,t+.281,depth+.194],D=[l,t+.281,depth-.195];
          k.face(A,B,C,D,0x646d69,pane);k.face(D,C,B,A,0x4d5653,pane);
          rod(k,A,B,.034,zinc);rod(k,B,C,.037,edge);rod(k,C,D,.033,putty);
        }
      }
      const transom=sill+(n===2?1.028:1.338);
      box(x,transom,depth-.19,w-2*pad,.064,.14,edge,sash);
      if(n===2&&row%2===i%2){
        const r=w/2-pad+.127;
        box(x,sill+.103,depth+.161,2*r,.095,.469,edge);
        for(let j=0;j<11;j++)box(x+r*(j/5-1),sill+.541,depth+.347,.022,.892,.024,iron);
        for(const v of [.23,.884,.981])box(x,sill+v,depth+.347,2*r,.03,.035,iron);
      }
    }
    yield;
  }
  box(0,16.727,.903,2*side+.141,.156,1.834,edge);
  box(0,16.843,.821,2*side+.233,.088,1.987,putty);
  for(const x of [-13.31,12.032,20.455]){
    box(x,10.588,1.747,.101,12.355,.097,soot);
    for(let j=0;j<5;j++)box(x,4.78+2.883*j,1.771,.147,.068,.113,steel);
  }
}

// The packed pavement starts between 10.06 and 10.66 m from the
// house. Stay on the level apron in front of it. Leave a border open.
function* forecourt(k){
  const {face,front,box}=k;
  for(let j=0;j<14;j++){
    const a=3*j-21,b=a+3;
    for(let i=0;i<3;i++){
      const r=1.139+i*2.817,f=r+2.817,h=.038;
      const tone=[0x9c9890,0xa29987,0xa29e93,0x9d9a91][(i+7*j)%4];
      face([a,h,f],[b,h,f],[b,h,r],[a,h,r],tone,paving);
    }
    const z=9.853,back=9.58;
    // Join adjacent kerbstones along the sides. Recess the joints on
    // the visible face and leave the buried faces out of the mesh.
    for(let i=0;i<3;i++){
      const l=a+i,r=l+.989,h=.072;
      const paint=i===0?edge:0x938e81;
      face([l,h,z],[r,h,z],[r,h,back],[l,h,back],paint);
      front(l+.4945,h/2,z,.989,h,paint);
      front(r+.0055,h/2,z-.019,.018,h,joint);
      face([r,h-.008,z],[r+.011,h-.008,z],[r+.011,h-.008,back],[r,h-.008,back],soot);
    }
    if(j%4===2){
      const x=a+1.296;
      box(x,.027,z-.618,.619,.043,.347,ink);
      for(let i=0;i<10;i++){
        const l=x-.289+i*.061,r=l+.033;
        face([l,.056,z-.441],[r,.056,z-.441],[r,.056,z-.798],[l,.056,z-.798],steel);
      }
    }
    if(j%3===0)yield;
  }
  // A blue street receptacle on a red masonry base at the end bay.
  const [x,z]=bin;
  box(x,.214,z,.641,.389,.638,brown,rows);
  box(x,.439,z,.667,.082,.669,edge);
  box(x,.88,z,.528,.911,.506,0x365976,sash);
  box(x,1.36,z,.586,.096,.584,0x355273);
  box(x,1.429,z,.501,.041,.499,zinc);
  front(x,1.124,z+.256,.371,.157,ink);
  box(x,1.221,z+.333,.435,.038,.198,steel);
  front(x,.693,z+.259,.206,.117,0xbfc3ad);
}

// The three barrows use small dished wheels. The centre plate turns
// inward under the five nuts. Each tyre rests on the paving at 38 mm.
const hub=.368,radius=.33;
function wheel(k,s,rust){
  const n=16,cx=.529;
  const at=(j,r,u)=>[s*(cx+u),hub+r*sin(s*tau*j/n),r*cos(s*tau*j/n)];
  const crown=[[.048,.106,iron],[.056,.063,rust],[.136,.041,rust],
    [.172,.062,steel],[.188,.067,tar],[.275,.071,0x37332d],
    [.315,.059,0x262622],[radius,.033,0x363633],[radius,-.049,0x48443e],
    [.274,-.068,ink],[.183,-.062,soot],[.056,-.044,ink]];
  for(let j=0;j<n;j++){
    k.face(at(0,0,.106),at(j+1,.048,.106),at(j,.048,.106),null,edge);
    for(let i=0;i<crown.length-1;i++){
      const [r,u,c]=crown[i],[b,v]=crown[i+1];
      k.face(at(j,r,u),at(j+1,r,u),at(j+1,b,v),at(j,b,v),c,i===7?tread:null,.92);
    }
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    k.box(s*(cx+.061),hub+.085*sin(a),.085*cos(a),.027,.029,.028,steel);
    const u=i*n/5+1.32;
    k.face(at(u-.247,.117,.052),at(u+.247,.117,.052),
      at(u+.22,.153,.057),at(u-.22,.153,.057),ink);
  }
}

function bed(k){
  // Put the heel of the rear cross-member on the paving. The bed
  // pivots independently of the tyres. +z points to the handles.
  const length=1.064,bottom=.087;
  const angle=Math.asin(radius/hypot(length,bottom))+Math.atan2(bottom,length);
  const c=cos(angle),s=sin(angle);
  const point=([x,y,z])=>[x,hub+c*y+s*z,c*z-s*y];
  const face=(a,b,c,d,col,art,shade)=>k.face(point(a),point(b),point(c),d&&point(d),col,art,shade);
  function box(x,y,z,w,h,d,col,art){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z+d/2,r=z-d/2;
    const A=[a,l,f],B=[b,l,f],C=[b,t,f],D=[a,t,f];
    const E=[a,l,r],F=[b,l,r],G=[b,t,r],H=[a,t,r];
    face(A,B,C,D,col,art,.86);face(F,E,H,G,col,art,.81);
    face(B,F,G,C,col,art,.87);face(E,A,D,H,col,art,.8);
    face(D,C,G,H,col,art);face(E,F,B,A,col);
  }
  return {face,box,point};
}

const carts=[
  [-.132,6.295,-102.2,0xcfa069,0x745339],
  [5.074,7.133,-118.4,0x988462,0x80523e],
  [8.227,7.241,-116.9,0x807864,0x574638]
];
function* cart(k,[u,v,yaw,pine,rust],i){
  k.place(u,0,v,yaw);
  k.box(0,hub,0,1.118,.082,.081,ink);
  for(const s of sides){wheel(k,s,rust);yield;}
  const tray=bed(k),{box}=tray;
  box(0,.136,-1.033,.926,.098,.062,iron);
  box(0,.137,.667,.926,.083,.057,rust);
  for(let j=0;j<7;j++)box(.128*(j-3),.185,-.171,.125,.05,1.702,j%2?pine:0xc7ab82,boards);
  for(let j=0;j<4;j++){
    const h=.265+.116*j;
    for(const z of [-1.006,.661])box(0,h,z,.892,.112,.037,j===1?0x9e8260:pine,boards);
    for(const s of sides)box(s*.429,h,-.172,.033,.111,1.648,j===2&&i===0?0xf9cc87:pine,j%2?slats:boards);
  }
  yield;
  for(const s of sides){
    const bar=(a,b,r,c)=>rod(tray,[s*a[0],a[1],a[2]],[s*b[0],b[1],b[2]],r,c);
    bar([.321,.101,-1.022],[.321,.098,.692],.041,iron);
    bar([.321,-.036,-.136],[.321,.116,-.293],.032,rust);
    bar([.321,-.036,.106],[.321,.108,.271],.032,steel);
    for(const z of [-1.004,-.537,.386,.666]){
      box(s*.453,.415,z,.023,.547,.061,iron);
      for(const y of [.246,.637])box(s*.472,y,z,.012,.031,.031,rust);
    }
    // A worn high rail and a narrow strap, outside the boards.
    for(const y of [.377,.685])box(s*.452,y,-.176,.035,.032,1.714,y<.4?rust:iron);
    for(let j=0;j<5;j++)box(s*.456,.762,-1+j*.41,.023,.141,.019,rust);
    bar([.456,.827,-1.02],[.456,.827,.65],.015,steel);
    bar([.454,.673,.431],[.397,.639,1.556],.022,iron);
    bar([.454,.106,.658],[.411,.65,1.279],.017,rust);
    bar([.398,.636,1.539],[.39,.625,1.752],.036,tar);
  }
  rod(tray,[-.397,.636,1.539],[.397,.636,1.539],.018,steel);
  for(const z of [-1.023,.674])box(0,.678,z,.892,.034,.044,iron);
  k.place(0,0,0,0);
}

// Three local figures wait beside their carts. They use the same map
// and draw in a single skin. The shop entrance remains clear between them.
const people=[
  [-1.312,3.652,-36,.995,0x27343a,0x48525a,0x203141,0xc4835f],
  [-.281,3.594,25,1.074,0x65513d,0x7a6c51,0x35343a,0xaa714e],
  [5.617,4.278,-6,1.013,0x24364a,0x354b62,0x762537,0xca875c]
];
function trousers(k,id){
  const cloth=id===1?0x3c3d39:0x272931;
  for(const s of sides){
    const a=.107*s,z=s*(id===0?-.085:id===1?.066:-.035);
    rings(k,[[a,.051,z,.063,.087],[a,.185,z,.069,.074,ink],
      [a,.231,z,.111,.105,cloth],[a,.337,z*.886,.085,.102,cloth],
      [a,.446,z*.71+.039,.092,.1,cloth],[a*.86,.656,.004,.097,.113,cloth],
      [a*.792,.834,0,.091,.11,cloth]],7);
    rings(k,[[a,.001,z+.063,.079,.144],[a,.041,z+.063,.081,.146,tar],
      [a,.072,z+.061,.075,.147,0x241d1a],[a,.099,z+.048,.072,.123,iron],
      [a,.131,z,.058,.078,ink]],8);
  }
}
function jacket(k,id){
  const [,,,,fabric,seam,cap,skin]=people[id];
  const dark=id===0?0x182728:id===1?0x594636:0x1c2b3c;
  rings(k,[[0,.697,0,.197,.151],[0,.754,.002,.203,.151,dark],
    [0,.788,.007,.183,.137,seam],[0,.88,.014,.175,.148,fabric],
    [0,.967,.011,.185,.164,fabric],[0,1.121,.026,.214,.159,fabric],
    [0,1.219,.026,.218,.142,fabric],[0,1.282,.022,.157,.117,seam],
    [0,1.308,.022,.085,.074,fabric],[0,1.391,.033,.079,.067,skin]],9);
  for(const s of sides){
    const u=s*.193;
    const hand=id===0?[s*.123,.901,.161]:id===1?[s*.042,1.064-s*.037,.249]:[s*.069,.937-s*.041,.256];
    arm(k,[u,1.208,.039],hand,s,fabric,id===0?dark:skin);
    rod(k,[.097*s,.914,.152],[.176*s,.856,.101],.014,seam);
    rod(k,[.025*s,1.188,.184],[.122*s,1.275,.103],.019,seam);
  }
  for(let i=0;i<5;i++)k.box(.004,.826+i*.076,.175+i*.004,.016,.018,.013,steel);
  if(id===2){
    rod(k,[.069,.94,.261],[.12,.759,.267],.011,iron);
    rod(k,[.069,.94,.261],[-.106,.759,.267],.011,iron);
    k.box(0,.651,.265,.317,.259,.124,0x66333b,sash);
    k.box(0,.694,.334,.308,.081,.02,cap);
    k.box(0,.655,.35,.044,.032,.015,edge);
    for(let j=0;j<5;j++)k.box((j-2)*.058,.594,.334,.027,.019,.012,0xc5a484);
  }
}

function faceAndHair(k,id){
  const [,,,,,,scarf,skin]=people[id];
  const hair=id===1?0x27211c:0x221e1d;
  rings(k,[[0,1.334,.061,.045,.057],[0,1.364,.074,.062,.064,skin],
    [0,1.418,.06,.092,.082,skin],[0,1.484,.052,.098,.087,skin],
    [0,1.514,.051,.096,.084,skin],[0,1.558,.06,.071,.065,skin]],10);
  // The eyes follow the slope of the two cheek planes.
  const pt=(u,v)=>[u,v,.1382+.091*(1.47-v)-.631*max(0,abs(u)-.0305)];
  for(const s of sides){
    const q=(u,v)=>pt(s*u,v);
    const eye=.032+id*.002;
    k.face(q(eye-.013,1.455),q(.0305,1.455),q(.0305,1.465),q(eye-.011,1.464),ink);
    k.face(q(.0305,1.455),q(eye+.013,1.456),q(eye+.012,1.466),q(.0305,1.465),ink);
    k.face(q(.018,1.475),q(.0305,1.476),q(.0305,1.483),q(.02,1.482),iron);
    k.face(q(.0305,1.476),q(.061,1.477),q(.056,1.486),q(.0305,1.483),iron);
    if(id===1)k.box(s*.093,1.445,.049,.025,.043,.027,skin);
    k.face(q(.014,1.422),[0,1.422,.162],q(0,1.46),null,skin);
    k.face(q(0,1.416),[0,1.422,.162],q(.014,1.422),null,0x985b44);
  }
  k.face(pt(-.022,1.403),pt(-.004,1.398),pt(.022,1.403),pt(.004,1.406),0x753c2e);
  rings(k,[[0,1.389,.008,.094,.054],[0,1.478,.013,.105,.071,hair],
    [0,1.517,.052,.106,.096,hair],[0,1.57,.038,.098,.096,hair],
    [0,1.602,.044,.074,.066,hair],[0,1.612,.042,.021,.031,hair]],10);
  if(id===1){
    rings(k,[[0,1.532,.051,.111,.119],[0,1.573,.051,.117,.118,scarf],
      [0,1.61,.038,.113,.115,ink],[0,1.64,.03,.089,.088,scarf]],10);
    k.box(0,1.537,.149,.178,.015,.134,tar);
  }else{
    rings(k,[[0,1.384,.002,.105,.067],[0,1.499,.019,.119,.091,scarf],
      [0,1.552,.043,.119,.124,scarf],[0,1.609,.038,.097,.102,scarf],
      [0,1.633,.033,.042,.062,scarf]],10);
    // Cloth wraps behind each ear and folds under the jaw. Give the
    // two ends different lengths so the crease catches the light.
    const pleat=id===0?0x304a60:0x973545;
    for(const s of sides){
      const temple=[s*.106,1.535,.105],ear=[s*.116,1.425,.051];
      const chin=[s*.014,1.333,.151],edge=[s*.075,1.409,.121];
      const fold=[s*.082,1.397,.104],back=[s*.061,1.362,.059];
      const hem=[s*.099,1.42,.012],rim=[s*.11,1.508,.012];
      k.face(temple,rim,hem,null,scarf);
      k.face(temple,hem,ear,null,scarf);
      k.face(hem,back,ear,null,scarf);
      k.face(temple,ear,fold,null,scarf);
      k.face(temple,fold,edge,null,pleat);
      k.face(ear,back,fold,null,scarf);
      k.face(back,chin,fold,null,scarf);
      k.face(fold,chin,edge,null,pleat);
      const y=s<0?1.259:1.244;
      const tip=[s*.067,y,.179],ridge=[s*.046,y+.024,.194];
      const tie=[s*.004,1.307,.172];
      k.face(chin,tie,ridge,null,scarf);
      k.face(chin,ridge,tip,null,scarf);
      k.face(ridge,tie,[s*.023,y-.007,.179],null,pleat);
    }
    rings(k,[[0,1.297,.158,.008,.009],[.004,1.317,.164,.032,.026,scarf],
      [-.004,1.337,.16,.026,.019,pleat],[0,1.345,.156,.01,.011,scarf]],7);
  }
}

// In the cold months the padded layer extends down over the hips.
function coat(k,id){
  const [,,,,fabric,seam,cap]=people[id];
  const hem=id===0?.514:id===1?.739:.614;
  rings(k,[[0,hem,.03,.212,.176],[0,hem+.053,.03,.226,.174,seam],
    [0,.811,.013,.207,.164,fabric],[0,.865,.021,.195,.159,seam],
    [0,.93,.022,.208,.171,fabric],[0,1.017,.021,.208,.17,fabric],
    [0,1.051,.021,.211,.178,seam],[0,1.168,.033,.232,.17,fabric],
    [0,1.247,.034,.249,.156,fabric],[0,1.311,.032,.163,.128,seam]],9);
  rings(k,[[0,1.243,.044,.127,.111],[0,1.305,.046,.152,.131,cap],
    [0,1.37,.046,.118,.121,cap]],8);
  rod(k,[0,hem,.207],[0,1.28,.212],.011,ink);
}

// Swing the upper body with the padded layer and turn the head on
// the same neck point. The mesh and skeleton have local coordinates.
function* neighbours(T,kit,map){
  const groups=[],frames=[];
  const part=(i,id,y,z)=>groups.push([id+i,[0,y,z],kit.count,frames[i]]);
  for(const [i,[u,v,t]]of people.entries()){
    const person=new T.Object3D();
    person.position.set(u,.038,v);
    person.rotation.y=-t*degree;
    frames.push(person);
    kit.place(u,.038,v,t);
    part(i,'legs',.724,0);
    trousers(kit,i);
    part(i,'chest',.802,0);
    jacket(kit,i);
    yield;
    part(i,'head',1.354,.037);
    faceAndHair(kit,i);
    yield;
  }
  const padded=kit.count;
  for(const [i,[u,v,t]]of people.entries()){
    kit.place(u,.038,v,t);
    part(i,'coat',.802,0);
    coat(kit,i);
    yield;
  }
  const rig=skinned(T,kit,groups,map,'KP Musu porters',new T.Vector3(2,.961,3.966),4.853);
  const {mesh,joints,root}=rig,g=mesh.geometry;
  const cut=g.index.array.indexOf(padded);
  for(const [i,p] of frames.entries())p.scale.setScalar(people[i][3]);
  root.updateMatrixWorld(true);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity;
  function pose(active,now){
    if(!active||reduced?.matches||now>=last&&now-last<80)return;
    last=now;
    const time=now*.001;
    for(let i=0;i<people.length;i++){
      const a=sin(2.437*time+i*3.21),b=sin(.729*time+i*2.316),c=sin(.933*time-1.776*i);
      const lean=.018+.019*a;
      const chest=joints['chest'+i];
      chest.rotation.set(lean,.078*b,.013*c,'YXZ');
      joints['coat'+i].quaternion.copy(chest.quaternion);
      const head=joints['head'+i];
      head.position.z=.037+.556*lean;
      head.position.x=-.008*c;
      head.rotation.set(lean+.064*c+.106*max(0,b),.311*b,.033*c,'YXZ');
    }
    root.updateMatrixWorld(true);
  }
  return {mesh,pose,dress:winter=>g.setDrawRange(0,winter?g.index.count:cut)};
}

// Leave the original building collision in place. Extend it only to
// the new tile faces, the bin and the cart bodies, tyres and handles.
export function createScenery({T,scene,collider,sites:[site]}){
  const {x,y,z,angle}=site;
  const c=cos(angle*degree),s=sin(angle*degree);
  const solids=[],lit=[],queue=[];
  let shop,group,map,gone=false,illuminate,day,reader;
  const bounds=(list,u,v,t,w,a,b,h)=>{
    const p={x:x+c*u-s*v,z:z+s*u+c*v,y,angle:angle+t};
    list.push(footprint(p,w,a,b,h));
  };
  function* build(){
    const k=workshop(T,height,blank);
    yield* storefront(k,lit);
    yield* rooms(k,lit);
    yield* forecourt(k);
    bounds(solids,0,0,0,span+.185,-.12,1.349,16.9);
    bounds(solids,...bin,0,.335,-.34,.34,1.451);
    for(const [i,data] of carts.entries()){
      yield* cart(k,data,i);
      const [u,v,t]=data;
      bounds(solids,u,v,t,.483,-1.241,.659,1.387);
      bounds(solids,u,v,t,.612,-.317,.317,.691);
      bounds(solids,u,v,t,.427,.638,1.413,1.673);
    }
    for(const [u,v,t]of people)bounds(queue,u,v,t,.271,-.201,.31,1.735);
    map=yield* print(T);
    group=yield* neighbours(T,workshop(T,height,blank),map);
    const {mesh}=group,material=mesh.material;
    mesh.visible=false;
    material.alphaHash=false;
    shop=new T.Mesh(k.finish(),material);
    illuminate=evening(T,shop,lit);
    shop.name='KP Musu Food Store';
    for(const item of [shop,mesh]){
      item.position.set(x,y,z);
      item.rotation.y=-angle*degree;
      item.castShadow=item.receiveShadow=true;
      item.updateMatrix();item.matrixAutoUpdate=false;
      scene.add(item);
    }
    collider?.addExtra(solids);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and preview */ }
  });
  function watch(read,light,pos,now=performance.now()){
    if(!shop)return;
    const hour=light??globalThis.__game?.clockH?.()??12;
    const weather=globalThis.__game?.weather?.mode;
    const open=hour>=8&&hour<18&&weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    if(open!==group.mesh.visible){
      const occupied=open&&pos&&queue.some(b=>pos.x>b.x0-.48&&pos.x<b.x1+.48&&
        pos.z>b.z0-.48&&pos.z<b.z1+.48);
      if(!occupied){
        if(open)collider?.addExtra(queue);
        else collider?.removeExtra(queue);
        group.mesh.visible=open;
      }
    }
    if(group.mesh.visible){
      const when=Date.now(),date=floor((when+32400000)/86400000);
      if(read&&(reader!==read||day!==date)){
        reader=read;day=date;
        group.dress(read(when,40.098,7).k==='bare');
      }
      group.pose(pos&&(pos.x-x)**2+(pos.z-z)**2<39**2,now);
    }
    illuminate(hour);
  }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;job.return();
    if(shop){
      collider?.removeExtra(solids);
      if(group.mesh.visible)collider?.removeExtra(queue);
      group.mesh.skeleton.dispose();
      for(const item of [shop,group.mesh]){
        scene.remove(item);
        globalThis.__koopRest?.discard?.(item.geometry);
        item.geometry.dispose();
      }
      shop.material.dispose();shop=group=null;
    }
    map?.dispose();map=null;reader=null;illuminate=null;
  }};
}
