import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

const ivory=0xe2d9bb,brass=0xc29851,brown=0x603724;
function casework(k){
  const red=0x974a33,felt=0x573040;
  // The open lid rests against the two slats behind the seat.
  k.box(0,.026,0,.738,.052,.385,brown);
  k.box(0,.087,0,.728,.097,.387,red);
  k.box(0,.143,0,.754,.022,.392,brass);
  k.box(0,.152,.003,.704,.019,.362,felt);
  const face=frame(k,[0,.137,-.18],0,-.098);
  face.box(0,.18,0,.745,.39,.037,brown);
  face.box(0,.18,.021,.663,.323,.024,ivory);
  face.box(0,.18,.037,.632,.296,.012,felt);
  for(const s of [-1,1]){
    k.box(s*.246,.116,.207,.068,.061,.023,brass);
    k.box(s*.246,.124,.223,.038,.029,.018,brown);
    rod(k,[s*.141,.082,.193],[s*.129,.066,.241],.012,brass);
    k.box(s*.343,.137,-.112,.029,.036,.169,brass);
    for(const y of [.059,.312])face.box(s*.237,y,.048,.123,.019,.012,red);
  }
  k.box(0,.065,.243,.264,.029,.028,0x3e2f2a);
  for(const s of [-1,1]){
    const q=frame(k,[s*.242,.169,.082*s],s*2.33);
    const dye=s<0?0xc33188:0x228996;
    const tip=(r,i)=>[-s*r*Math.cos(i*.033),.024+(i%2?.007:0),r*Math.sin(i*.033)];
    for(let j=-4;j<4;j++){
      for(const [from,to,ink]of [[.137,.286,ivory],[.286,.433,dye],[.433,.478,ivory],[.478,.495,dye]]){
        q.face(tip(from,j),tip(from,j+1),tip(to,j+1),tip(to,j),ink);
      }
    }
    for(let i=-4;i<=4;i++){
      rod(q,[0,.016,i*.0017],tip(.18,i),.004,brass);
      if(Math.abs(i)===4)rod(q,tip(.18,i),tip(.502,i),.004,ivory);
    }
    q.box(.003*s,.012,0,.061,.022,.026,brown);
    q.box(.004*s,.027,0,.019,.011,.019,brass);
  }
}
function flask(k){
  const sky=0x5297a3,deep=0x214e5a,white=0xf6f1de;
  rings(k,[[0,0,0,.079,.079],[0,.033,0,.086,.086,deep],
    [0,.267,0,.085,.085,sky],[0,.293,0,.077,.077,ivory],
    [0,.323,0,.061,.061,deep],[0,.389,0,.062,.062,white],
    [0,.397,0,.051,.051,deep]],12);
  const p=(x,y)=>[x,y,0];
  rod(k,p(.067,.246),p(.139,.224),.013,deep);
  rod(k,p(.139,.224),p(.132,.116),.013,deep);
  rod(k,p(.132,.116),p(.065,.093),.013,deep);
  for(const s of [-1,1]){
    const x=.204*s,z=.052;
    rings(k,[[x,0,z,.037,.037],[x,.096,z,.046,.046,white],
      [x,.104,z,.048,.048,deep],[x,.104,z,.041,.041,deep],
      [x,.084,z,.037,.037,ivory],[x,.081,z,.036,.036,0x97512a]],10);
    const p=(u,h)=>[x+s*u,h,z];
    rod(k,p(.042,.084),p(.071,.074),.008,white);
    rod(k,p(.071,.074),p(.069,.043),.008,white);
    rod(k,p(.069,.043),p(.041,.028),.008,white);
  }
}
export function belongings(k,onLeft){
  const f=frame(k,[onLeft?.963:-.981,.449,.049]);
  if(onLeft)casework(f);
  else flask(f);
}
