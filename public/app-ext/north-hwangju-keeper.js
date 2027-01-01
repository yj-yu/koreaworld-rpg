// The keeper raises one frame towards the light, inspecting both
// ends. The hand grips are relative to the comb, not to the sleeves.
import {frame,portrait} from './north-kimchaek-kit.js';
import {heels,reach} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {net,cane} from './north-hwangju-wax.js';

const {cos,sin,PI}=Math;
const sides=[-1,1],skin=0xc78b69,shirt=0x726f65,fold=0x515149;
const dark=0x3c3a36,cloth=0x554f48,edge=0x999486,brown=0xa87143;

function suit(k,feet){
  for(const s of sides){
    const x=s*.147,z=s*.046,h=feet[s];
    heels(frame(k,[x,h,z],90-9*s),[0,0,0]);
    rings(k,[[x,h+.061,z,.061,.06],[x,h+.093,z,.084,.083,dark],
      [x,h+.138,z-.012,.082,.077,cloth],[x,h+.16,z,.076,.063,dark],
      [s*.13,.409,z+.014,.071,.081,cloth],[s*.125,.455,z+.04,.083,.082,cloth],
      [s*.122,.474,z+.043,.079,.075,dark],[s*.122,.521,z+.028,.086,.09,cloth],
      [s*.094,.797,-.045,.104,.112,cloth],[s*.088,.912,-.032,.098,.1,dark]],8);
  }
  rings(k,[[0,.771,-.046,.146,.09],[0,.838,-.045,.194,.128,cloth],
    [0,.921,-.037,.172,.123,dark],[0,.936,-.031,.185,.127,shirt],
    [0,.985,-.029,.168,.131,fold],[0,1.023,-.022,.193,.14,shirt],
    [0,1.064,-.009,.189,.144,shirt],[0,1.095,0,.167,.124,fold],
    [0,1.237,.04,.203,.137,shirt],[0,1.364,.085,.213,.123,shirt],
    [0,1.415,.096,.172,.096,shirt],[0,1.438,.112,.066,.07,fold],
    [0,1.521,.114,.061,.064,skin]],12);
  k.box(0,1.068,.14,.064,.037,.016,0x806844);
  for(let j=0;j<5;j++)k.box(0,1.128+.055*j,.145+.016*j,.012,.012,.018,0xe1d5b9);
  for(const s of sides){
    k.face([0,1.292,.213],[s*.109,1.388,.181],[s*.063,1.439,.171],null,edge);
    const flap=frame(k,[s*.111,1.238,.16],-s*16,-.234);
    flap.box(0,0,0,.083,.081,.014,fold);
    flap.box(0,.029,.006,.089,.023,.014,edge);
    flap.box(0,.026,.017,.011,.01,.006,dark);
  }
}

// Keep the mesh lifted away from the eyes, as in the seated photo.
// There is a broad woven brim above the dark netting.
function hat(k){
  const pt=(a,y,r)=>[r*cos(a),y,.966*r*sin(a)-.016];
  const profile=[[.058,.203],[.076,.208],[.093,.13],[.168,.112],[.184,.084]];
  for(let j=0;j<18;j++){
    const a=j*PI/9,b=a+PI/9;
    for(let i=0;i<4;i++){
      const p=profile[i],q=profile[i+1];
      k.face(pt(a,...p),pt(a,...q),pt(b,...q),pt(b,...p),
        i===0?brown:i===2?0xd4a773:0xeabe7d,cane);
    }
    k.face(pt(a,.184,.084),[0,.184,-.016],pt(b,.184,.084),null,0xc58c4e);
    k.face(pt(a,.096,.13),pt(a,.112,.128),pt(b,.112,.128),pt(b,.096,.13),0x664125);
    if(j>1&&j<7)continue;
    k.face(pt(a,-.217,.163),pt(a,.061,.191),pt(b,.061,.191),pt(b,-.217,.163),
      0x171a20,net);
    k.face(pt(a,-.222,.163),pt(a,-.214,.164),pt(b,-.214,.164),pt(b,-.222,.163),0x242327);
  }
}

export function* keeper(k,parts,x,y,z,foot){
  k.place(0,0,0,0);
  const q=frame(k,[x,y,z]);
  parts.push(['suit',[0,0,0],k.count]);
  suit(q,foot);
  yield;
  function joint(name,u=0,h=0,v=0){parts.push([name,[u,h,v],k.count]);}
  joint('head',x,y+1.451,z+.109);
  const cut={face(a,b,c,d,...rest){
    k.face(a,b,c,null,...rest);
    if(d)k.face(a,c,d,null,...rest);
  }};
  portrait(frame(cut,[x,y+1.574,z+.124]),skin,0);
  hat(frame(k,[x,y+1.574,z+.124]));
  yield;
  for(const s of sides){
    const u=.201*s;
    joint('upper'+s,x+u,y+1.362,z+.08);
    rings(q,[[u,1.023,.08,.048,.051],[u,1.057,.08,.066,.07,fold],
      [u,1.091,.08,.069,.072,shirt],[u,1.118,.08,.065,.073,fold],
      [u,1.283,.08,.079,.077,shirt],[u,1.376,.08,.075,.078,shirt],
      [u,1.421,.08,.042,.05,shirt]],8);
    joint('elbow'+s);
    rings(k,[[0,-.302,0,.032,.035],[0,-.269,0,.041,.041,skin],
      [0,-.257,0,.053,.053,fold],[0,-.218,0,.055,.056,edge],
      [0,-.203,0,.057,.057,fold],[0,-.165,0,.06,.059,shirt],
      [0,-.132,0,.063,.06,fold],[0,-.04,0,.068,.071,shirt],
      [0,.049,0,.052,.052,shirt]],7);
    joint('hand'+s);
    rings(k,[[0,-.042,.014,.026,.032],[0,-.023,.014,.038,.039,skin],
      [0,.032,.016,.037,.038,skin],[0,.042,.016,.022,.027,skin]],7);
    for(let j=-1;j<=2;j++){
      k.box(s*.007,j*.018-.01,.059,.054,.018,.043,skin);
      k.box(-s*.021,j*.018-.011,.073,.026,.018,.021,skin);
    }
    k.box(-s*.035,.027,.035,.024,.024,.049,skin);
  }
}

export function careful(T,j,x,y,z){
  const solve=reach(T),grip=new T.Vector3(),f=j.comb;
  return now=>{
    const a=now*PI/6320,b=.5-.5*cos(2*a-.56*sin(2*a));
    f.position.set(x+.047*sin(3*a),y+1.001+.31*b,z+.461+.044*b);
    f.rotation.set(-.264+.268*b+.112*sin(5*a),.282*sin(2*a),.255*sin(3*a),'YXZ');
    j.head.rotation.set(.515-.341*b,.187*sin(3*a+.72),-.108*cos(3*a+.3));
    for(const s of sides){
      const h=j['hand'+s];
      h.quaternion.copy(f.quaternion);
      h.position.set(s*.228,.068,0).applyQuaternion(f.quaternion).add(f.position);
      h.position.sub(grip.set(-s*.019,.004,.055).applyQuaternion(h.quaternion));
      solve(j['upper'+s],j['elbow'+s],h.position,.31,.283,.815*s,-1,-.412);
    }
  };
}
