import {aloe} from './north-sabong-sills.js';

const pink=0xc18b81,blue=0x577986,white=0xede2cf;
const stone=0xe4ded1,pole=0x67746e;
const sides=[-1,1];
// Each spread wraps the cap without intersecting the sloping bands below.
function spread(k,x,h,width,col,accent){
  const seam=[[7.988,.328],[8.039,.918],[8.096,1.121],[8.347,1.123],
    [8.429,1.079],[8.446,.513],[8.45,.47],[8.462,.403],[8.469,.341]];
  for(let j=0;j<10;j++){
    function point(i,r){
      const [v,y]=seam[r];
      const a=(i-5)*.2;
      return [x+a*width*.5,h+y+.019*a*a,v+(r>4?.013*(i%2):0)];
    }
    for(let i=0;i<seam.length-1;i++){
      const c=i===5||i===7||j===1||j===8?accent:col;
      k.face(point(j,i+1),point(j+1,i+1),point(j+1,i),point(j,i),c);
    }
  }
}
function shirts(k,x,h,i){
  for(const d of sides)k.box(x+d*1.451,h+2.135,7.425,.032,.035,1.598,pole);
  k.box(x,h+2.158,8.129,2.969,.017,.017,pole);
  for(let j=0;j<3;j++){
    const a=x+(j-1)*.791,y=h+2.145;
    const c=[white,blue,0x99adbf,0x9f8179,0xa6aaa0][i+j];
    const tall=(j+i)%2;
    // Cuffs and legs hang below a folded waist, with pegs on the line.
    for(const d of sides){
      k.box(a+d*.176,y+.013,8.139,.024,.09,.041,0xbd9567);
      if(tall){
        k.box(a+d*.126,y-.49,8.126,.201,.613,.044,c);
      }else{
        k.box(a+d*.272,y-.513,8.177,.133,.218,.068,c);
        k.front(a+d*.274,y-.616,8.213,.142,.039,white);
      }
    }
    k.box(a,y-(tall?.143:.276),8.136,.456,tall?.293:.557,.067,c);
    k.front(a,y-.084,8.185,.45,.022,stone);
  }
}
function planter(k,x,h,i){
  k.box(x,h+1.139,8.255,1.12,.139,.343,0xa96546);
  k.box(x,h+1.221,8.255,1.176,.053,.378,0xc98158);
  for(const d of sides)aloe(k,x+d*.249,h+1.203,8.227,i+d);
}
export function* linen(k){
  for(const d of sides){
    const u=8.26*d;
    for(let j=0;j<5;j++){
      const h=3.661+j*3.321;
      if(j===0||j===3&&d===1)planter(k,u-2.147*d,h,j);
      if(j===1&&d===1||j===3&&d===-1||j===0&&d===-1){
        shirts(k,u+1.876*d,h,j%3);
      }
      if(j===0&&d===1||j===3||j===1&&d<0)
        spread(k,u+2.012*d,h,j===3?1.556:2.036,d>0?pink:blue,white);
      yield;
    }
  }
}
