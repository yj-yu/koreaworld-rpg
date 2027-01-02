import {stalls,runs} from './north-mart-cabinet.js';
import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {shelf,checks,soap,biscuit} from './north-mart-ink.js';

const wood=0xa9724d,steel=0xb9c1bb;
const colors=[0x224777,0xa8324d,0xd68b93,0x4f5156,0x979db3,0xbb3f27,0xeecebe,0x515f5a];
function shirt(k,i){
  const {face,box}=k;
  const dye=colors[i%8],white=0xe8d9bf;
  const hem=i%3===0 ? .98 : .732;
  const width=i%3===0 ? .323 : .224;
  rod(k,[0,.019,0],[0,-.073,0],.008,steel);
  for(const d of [-1,1]){
    const l=d*.201,r=d*.31;
    rod(k,[0,-.055,0],[d*.226,-.141,0],.011,wood);
    face([l,-.139,0],[r,-.172,0],[d*.392,-.485,0],[d*.265,-.52,0],dye);
    face([d*.265,-.52,0],[l,-.352,0],[l,-.139,0],null,dye);
    face([0,-.334,.032],[d*.09,-.086,.032],[d*.15,-.165,.032],null,white);
  }
  face([-.223,-.124,.01],[0,-.076,.01],[.223,-.124,.01],[.21,-.246,.01],dye);
  face([-.223,-.124,.01],[.21,-.246,.01],[-.213,-.246,.01],null,dye);
  face([-.213,-.244,.01],[.21,-.244,.01],[width,-hem,.01],[-width,-hem,.01],dye,i%4===2?checks:null,.81);
  box(0,-.472,.037,.015,.386,.009,0xccc9b9);
}

export function* garments(k,{stop}){
  const {box}=k;
  for(let j=0;j<7;j++){
    const x=-13.2+4.4*j;
    const hanging=j>2;
    box(x,1.266,-23.619,4.045,2.475,.467,0x657987);
    box(x,.34,-23.344,4.006,.48,.402,0x30609b);
    for(let n=0;n<3;n++){
      const h=.591+.294*n;
      box(x,h,-23.252,3.976,.278,.201,0xffffff,n===2&&j%2?checks:shelf);
      box(x,h-.135,-23.225,4.045,.035,.373,steel);
    }
    if(hanging){
      rod(k,[x-1.986,2.456,-23.166],[x+1.986,2.456,-23.166],.023,steel);
      for(let i=0;i<6;i++)shirt(frame(k,[x-1.63+.648*i,2.436,-23.141+i*.009],-13+i*5),i+j*3);
    }else{
      for(let i=0;i<4;i++){
        box(x,1.468+i*.277,-23.359,4.019,.242,.262,0xffffff,i%2?shelf:checks);
        box(x,1.337+i*.277,-23.32,4.029,.033,.336,wood);
      }
    }
    for(const s of [-1,1]){
      box(x+1.988*s,1.281,-23.272,.049,2.497,.412,steel);
      box(x+.947*s,.341,-23.104,1.834,.123,.08,0xffffff,j%2?soap:biscuit);
    }
    stop(x,-23.51,4.06,.915,.016,2.531);
    yield;
  }
  for(const [j,x]of stalls.slice(4).entries()){
    const q=frame(k,[x,0,runs[1]],90-180*j);
    for(const s of [-1,1])q.box(s*2.1,1.732,.01,.041,1.634,.041,steel);
    q.box(0,2.517,.01,4.291,.053,.046,steel);
    for(let n=0;n<6;n++)shirt(frame(q,[.646*n-1.634,2.487,.006+n*.028],n*5-14),n+j*2);
    yield;
  }
}
