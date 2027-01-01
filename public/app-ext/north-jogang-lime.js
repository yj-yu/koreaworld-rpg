// Drips follow window sills. A few rough edges remain in the base coat.
// Every patch ends on a wall, including on the two recessed balconies.
const pale=[0xc3c4bc,0xb4b5ae,0xc8c9c1],splash=[0x827f76,0x797b75,0x98958a];
export function limewash(m,index,a,b,step,H){
  const {face,block}=m;
  for(const s of [-1,1]){
    const drip=(x,y,d,w,l,k,tint)=>{
      face([[x,y-l*.64,d],[x+w*.26,y-l*.732,d],[x+w*.55,y,d],[x-.088,y,d]],tint,true);
      face([[x+w*.39,y-l*.27,d],[x+w*.76,y-l*k*.77,d],[x+w,y,d],[x+w*.51,y,d]],tint,true);
    };
    for(let r=0;r<3;r++){
      const x=s*2.057,y=.71+r*step+.78;
      block(x,y-.14,b+.071,1.783,.086,.192,0xb0aea4,true);
      block(x,y+1.563,b+.04,1.838,.048,.093,0xcdcdc6,true);
      for(let j=0;j<4;j++){
        const seed=index*7+r*11+j*19+(s<0?3:2);
        drip(x-.782+.412*j,y-.126,b+.016,.194+.014*(seed%7),.06+.058*(seed%8),.55,pale[seed%3]);
      }
      block(s*5.997,y+1.753,b+.037,3.776,.058,.134,0xd2cec1,true);
      const k=a*s;
      // Break up the render at floor joints on the short returns.
      for(const t of [-1,1]){
        block(k+s*.072,y-.214,2.977*t,.156,.095,1.621,0xa19e94,true);
        const z=2.977*t;
        for(let j=0;j<2;j++){
          const v=z+s*(j-.5);
          face([[k+s*.017,y-.604,v],[k+s*.017,y-.325,v-.13*s],
            [k+s*.017,y-.182,v-.05*s],[k+s*.017,y-.182,v+.09*s]],pale[(r+j)%3],true);
        }
      }
    }
    for(let j=0;j<12;j++){
      const t=(j+index)%6;
      const w=.314+.132*(j%3);
      drip(s*(.16+j*.745),.69,b+.019,w,.131+.057*t,.618,splash[t%3]);
    }
    const k=s*(a-.257);
    block(k,.642,b+.081,.091,H-.615,.102,0x898c86,true);
    for(const y of [1.115,3.774,6.369,8.50])block(k,y,b+.082,.142,.062,.14,0x585f5d,true);
    block(k,.491,b+.142,.115,.168,.214,0x686e68,true);
    for(let j=0;j<6;j++){
      const x=s*(8.052+.215*j);
      drip(x,H-.15,b+.022,.128,.274+.105*((index*3+j)%7),.882,pale[(index+j)%3]);
    }
  }
}

// A short worn patch at each back entrance and nettles in the drip line.
// Positions come from the same terrain function as the foot of the wall.
export function apron(m,index,b,yAt){
  const {face}=m;
  const earth=[0x9a8d73,0xa2957c,0xa89779],leaf=[0x5c793c,0x698748,0x4c6537,0x7c8b42];
  let seed=5537+index*1789;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
  const p=(x,z,d=.043)=>[x,yAt(x,z)+d,z];
  for(let r=0;r<4;r++){
    const v=-b-.787*r;
    const w=1.36-.115*r;
    const j=.14*(index-1);
    const left=-w+r*j,right=w+r*j;
    face([p(left,v),p(right,v),p(right+j-.115,v-.787),p(left+j+.115,v-.787)],earth[(r+index)%3],true);
  }
  for(let j=0;j<34;j++){
    const q=j<17?-1:1,x=rand()*1.67*q,z=-b-.263-rand()*3.771;
    const h=rand()*.182+.032;
    face([p(x-h,z,.068),p(x+h,z,.068),p(x+h*.6,z-h,.068),p(x-h*.66,z-h*.84,.068)],earth[j%3],true);
  }
  for(let n=0;n<55;n++){
    const u=(rand()-.5)*18.627,v=b+.311+rand()*1.193;
    const h=yAt(u,v),lift=.128+rand()*.31;
    for(let j=0;j<4;j++){
      const x=u+(rand()-.5)*.32,z=v+.181*rand();
      const t=.041*(j%3-1),width=.028+.037*rand();
      const d=rand()-.5,k=rand()-.5;
      const root=[x,h-.07,z];
      const tip=[x+.463*d,h+lift*(.444+rand()*.538),z+.437*k];
      const bend=[x+.136*d,h+lift*.571,z+.158*k];
      const q=[root,[bend[0]+width,bend[1],bend[2]+t],tip,[bend[0]-width,bend[1],bend[2]-t]];
      face(q,leaf[(n+j)%4],true);
      face(q.reverse(),leaf[(n+j+1)%4],true);
    }
  }
}
