import {shaft,path} from './north-pegae-tube.js';
import {footprint} from './north-display-kit.js';

const u=6.75,half=.908,plank=0x99816a,edge=0xd3aa52,iron=0x43575a,paint=0x3f797c;
const first=-13.38,last=-6.07;
const steps=[];
function row(v,length,top,mark){
  steps.push({v,end:v+length,y:top,mark});
}
// The short flight goes over the concrete lip of the existing pier.
// Allow room for both feet before the longer flight down to the sand.
for(let i=0;i<3;i++)row(first+i*.3,.3,3.2+.164*(i+1),!i);
row(-12.48,1.61,3.856,true);
for(let i=0;i<16;i++)row(-10.87+i*.3,.3,3.856-.166*(i+1),i===0||i===15);

export function landing(x,z){
  if(Math.abs(x-u)>half||z<first||z>last)return;
  for(const {y,end} of steps)if(z<=end+1e-7)return y;
}

export function stiles({x,z,angle},c,s){
  const bars=[];
  for(const d of [-1,1]){
    const a=u+d*(half-.043);
    const side=(back,front,y,h)=>{
      bars.push(footprint({x:x+c*a,z:z+s*a,angle,y},.043,back,front,h));
    };
    side(first,-11.546,3.18,1.703);
    for(let j=0;j<5;j++)side(-11.546+j*1.097,-10.449+j*1.097,
      .928,3.923-j*.473);
  }
  return bars;
}

export function stairs(k){
  for(const {v,end,y,mark} of steps){
    const span=end-v,center=(v+end)/2;
    if(span>1){
      for(let i=0;i<8;i++){
        k.box(u,y-.049,v+(i+.5)*span/8,2*half,.098,span/8-.006,i%2?plank:0x8d755c);
      }
    }else k.box(u,y-.061,center,2*half,.122,span-.004,plank);
    const a=v<-12.49?v+.014:end-.014;
    for(const d of [-1,1])k.front(u+.57*d,y-.062,end-.001,.144,.077,0x7a6758);
    if(mark)k.box(u,y+.005,a,2*half,.009,.024,edge);
  }
  for(const d of [-1,1]){
    const x=u+(half-.043)*d;
    const toe=[x,1.029,-6.02],turn=[x,3.735,-10.927];
    path(k,[[x,3.164,first],[x,3.728,-12.49],turn,toe],.109,iron);
    for(const [y,z] of [[3.35,-13.26],[3.816,-12.44],[3.816,-10.954],
      [3.108,-9.758],[2.444,-8.558],[1.78,-7.358],[1.21,-6.235]]){
      shaft(k,[x,y-.155,z],[x,y+.969,z],.036,paint,6);
      k.box(x,y+.076,z,.089,.142,.092,0x695746);
      shaft(k,[x-.063,y-.061,z],[x+.063,y-.061,z],.022,iron,5,.022,true);
    }
    for(const h of [.493,.969])path(k,[
      [x,3.262+h,-13.392],[x,3.816+h,-12.44],[x,3.816+h,-10.954],
      [x,1.118+h,-6.065]],h>.5?.044:.025,paint,6);
    for(const [z,base,top] of [[-10.564,1.561,3.549],[-8.557,1.273,2.437],[-6.746,1.1,1.423]]){
      k.box(x,(top+base)/2,z,.164,top-base,.167,iron);
      k.box(x,base+.056,z,.297,.214,.32,0x978a77);
      shaft(k,[x,base+.146,z],[u-.419*d,top,z],.043,0x706359);
    }
  }
}
