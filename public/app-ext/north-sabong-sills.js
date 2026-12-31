import {frame} from './north-kimchaek-kit.js';
import {lamp} from './north-sabong-prints.js';

const ivory=0xe3dccc,trim=0x739683,grey=0x778079;
const sides=[-1,1];
const fabrics=[0xc8baa5,0xaebeb1,0xb7c3cb,0xd7c5bb,0xb3aa82];
function curtain(k,x,d,i){
  const hue=fabrics[i%5],tied=i%4>1;
  const w=(i%6===0?.936:.357+.062*(i%5))+(d===1?.042:0);
  // Soft folds converge on a tie a little below the middle.
  function pt(a,r){
    const w0=tied?w*(r===1?.387:r===0?.731:1):w;
    const u=x+d*(.986-a*w0/6);
    return [u,r===0?.65+.014*(a%2):r===1?1.167:2.068,
      8.325+(a%2?.034:.002)*(r===1&&tied?.26:1)];
  }
  for(let a=0;a<6;a++){
    for(let r=0;r<2;r++){
      const p=d<0?a:a+1,q=d<0?a+1:a;
      k.face(pt(p,r),pt(q,r),pt(q,r+1),pt(p,r+1),hue,null,.85);
    }
  }
  if(tied)k.front(x+d*.896,1.213,8.353,.202,.059,grey);
}
export function aloe(k,x,y,z,i){
  const clay=i%3?0xbd7048:0xc2a681;
  k.barrel(x,z,[[y,.089,clay],[y+.157,.132,clay],[y+.174,.148,0x60382a],
    [y+.202,.148,0x452c21],[y+.211,.129]],9);
  for(let j=0;j<11;j++){
    const a=j*2.433+i*.612,r=.183-j*.012;
    const c=Math.cos(a),s=Math.sin(a),h=y+.215+j*.022;
    const leaf=(p,q,b)=>[x+p*c-q*s,b,z+p*s+q*c];
    const tip=leaf(r*1.471,0,h+.096),b=leaf(.026,0,y+.195);
    const d=leaf(r,.049,h+.103),e=leaf(r,-.049,h+.105);
    const tone=j%3?0x557043:0x67884d;
    k.face(b,e,tip,d,tone,null,.73);
    k.face(d,tip,e,b,tone);
  }
}
function ajar(k,x,z,angle){
  const w=.95,g=frame(k,[x,1.345,z],angle);
  for(const d of sides){
    g.box(.504+d*w*.502,0,0,.045,1.49,.061,trim);
    g.box(.504,d*.716,0,w,.059,.067,ivory);
  }
  g.box(.511,.029,0,w,.036,.04,trim);
  g.box(.88,.13,0,.039,1.081,.038,trim);
}
function pane(k,x,i){
  const inside=i%4===2?0x3c4044:0x526266;
  k.front(x,1.337,8.31,2.123,1.478,inside,i===2||i===12?lamp:null);
  k.front(x,2.611,8.326,2.204,.083,ivory);
  k.front(x,2.124,8.348,2.181,.072,ivory);
  k.front(x,1.621,8.383,.064,2.031,ivory);
  for(const d of sides){
    k.front(x+1.049*d,1.611,8.366,.092,2.04,ivory);
    curtain(k,x,d,i);
  }
  if(i===3||i===9||i===13)ajar(k,x+.047,8.419,22+i);
  if(i%4===1||i===2){
    k.box(x,.526,8.541,2.184,.095,.47,grey);
    for(const d of sides){
      k.box(x+.778*d,.384,8.451,.043,.252,.087,trim);
      k.box(x+.778*d,.455,8.602,.043,.056,.342,trim);
    }
    for(let j=0;j<i%3+1;j++)aloe(k,x-.56+.489*j,.574,8.582,i+j);
  }
}
export function* sills(k){
  let i=0;
  for(const a of [-1,0,1]){
    const u=16.513*a;
    for(const d of sides)for(const dx of [2.523,4.813,7.124]){
      const x=u+d*dx;
      if(Math.abs(x)>20)continue;
      pane(k,x,i++);
      yield;
    }
    k.box(u,2.735,8.652,.514,.079,.144,ivory,lamp);
    k.front(u,1.804,8.511,.098,1.965,grey);
    for(const d of sides){
      k.front(u+.473*d,2.241,8.538,.88,.069,trim);
      k.front(u+.473*d,.721,8.542,.878,.168,trim);
    }
    yield;
  }
}
