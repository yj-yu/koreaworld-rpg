// Parked tractor and two-axle trailer. Proportions follow photograph
// 47897358 at Chongsan-ri. Position, grade and unseen parts are estimates.
// The tractor faces -X. Its eight tyres follow the grade of the field.
import { PI, cos, sin, tint } from './model-kit.mjs';

const both=[-1,1], red=0xb12720, enamel=0xde3828, shade=0x73211d;
const iron=0x383a36, faded=0x70746a, steel=0x9b9b8c, rubber=0x232425;
function wheel(m,x,r,z,w,c,big){
  const side=Math.sign(z),n=m.near?(big?20:16):8;
  // Allow for the projecting tread and the slight dip at the front axle.
  const hub=r+(big ? .011 : x<0 ? -.016 : 0);
  const point=(i,k,d)=>[x+k*r*cos(2*PI*i/n),hub+k*r*sin(2*PI*i/n),z+side*w*d];
  // Rolled tyre shoulders return to a dished centre on the outer face.
  const rows=m.near?
    [[.61,-.44,rubber],[.91,-.48,rubber],[.99,-.31,iron],[.99,.31,rubber],
      [.91,.48,iron],[.62,.50,rubber],[.57,.49,steel],[.53,.36,c],[.27,.42,c],[.23,.55,shade]]:
    [[.56,-.43,iron],[1,-.43,rubber],[1,.43,rubber],[.58,.43,rubber]];
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      const [a,b]=rows[j-1],[k,d,u]=rows[j];
      m.face(point(i,a,b),point(i+1,a,b),point(i+1,k,d),point(i,k,d),u);
    }
    const [k,d]=rows.at(-1),[u,v]=rows[0];
    m.tri(point(i,k,d),point(i+1,k,d),point(i,0,d),c);
    m.tri(point(i,u,v),point(i+1,u,v),point(i,0,v),iron);
    if(!m.near||!big)continue;
    for(const s of both){
      const a=point(i,1.018,0),b=point(i+.44,1.018,s*.39);
      const u=point(i+.22,1.018,0),v=point(i+.67,1.018,s*.39);
      m.face(a,b,v,u,0x363634);
      m.face(a,b,point(i+.44,.93,s*.39),point(i,.97,0),rubber);
      m.face(u,v,point(i+.67,.93,s*.39),point(i+.22,.97,0),0x171819);
    }
  }
  if(m.near)for(let j=0;j<(big?6:4);j++){
    const i=j*n/(big?6:4);
    m.beam(point(i,.34,.405),point(i,.34,.506),big?.048:.034,steel);
  }
}

function tractor(m){
  const glass=0x335765;
  m.box(-1.06,0,3.14,.73,.45,.88,iron);
  m.box(-1.68,0,1.57,.89,.82,1.51,0x403e36);
  m.box(-1.72,0,1.72,1.04,1.31,1.54,red);
  m.box(-2.43,0,.31,1.02,.72,1.51,red);
  m.box(-1.74,0,1.74,1.09,1.51,1.59,enamel);
  m.box(-2.67,0,.22,1.31,.64,.78,iron);
  m.box(-.39,0,1.44,1.22,.64,1.57,shade);
  m.box(-.38,0,1.39,1.29,1.47,2.18,glass);
  m.box(-.39,0,1.61,1.57,2.18,2.25,red);
  m.box(-.39,0,1.50,1.46,2.25,2.32,enamel);
  for(const s of both){
    wheel(m,-2.11,.39,s*.79,.25,red,false);
    wheel(m,0,.76,s*.84,.42,enamel,true);
    m.box(.012,s*.84,1.11,.57,1.55,1.64,red);
    m.box(-.82,s*.652,.51,.042,1.05,2.16,glass);
    for(const x of [-1.084,-.48,.318])m.box(x,s*.647,.08,.084,1.46,2.20,red);
    if(!m.near)continue;
    m.box(-.32,s*.694,1.19,.1,1.46,1.54,enamel);
    m.beam([.53,1.59,s*.83],[.76,1.32,s*.83],.14,shade);
    m.box(.575,s*.97,.08,.17,1.51,1.60,0xb34b23);
    m.box(-.48,s*.694,.07,.095,.89,2.13,red);
    m.box(-.64,s*.73,.16,.06,1.38,1.42,iron);
    m.beam([-1.09,1.45,s*.71],[-.56,2.10,s*.71],.04,0x588398);
    m.beam([-.95,2.03,s*.668],[-.92,2.07,s*.97],.032,iron);
    m.box(-.91,s*.97,.061,.14,1.97,2.13,iron);
    for(const x of [-1.32,-.99])m.beam([x,.26,s*.83],[x+.16,.84,s*.69],.046,steel);
    for(let i=0;i<2;i++)m.box(-1.16+.085*i,s*(.86-.063*i),.45,.29,.25+i*.25,.32+i*.25,iron);
    for(let i=0;i<8;i++)m.box(-2.19+i*.088,s*.472,.045,.068,.87,1.26,faded);
    m.beam([-1.41,1.12,s*.466],[-1.23,.75,s*.49],.09,iron);
    m.beam([-2.57,1.19,s*.388],[-2.68,1.19,s*.388],.207,iron,8);
    m.beam([-2.66,1.19,s*.388],[-2.69,1.19,s*.388],.164,0xf2e9c7,8);
  }
  m.disc(-1.47,.35,.064,1.56,2.25,iron,7);
  if(!m.near)return;
  m.disc(-1.47,.35,.083,1.58,1.95,iron,7);
  m.disc(-1.47,.35,.075,2.22,2.29,0x222423,7);
  m.disc(-1.97,-.18,.06,1.57,1.78,iron,7);
  m.disc(-1.97,-.18,.103,1.73,1.8,red,7);
  m.box(-2.595,0,.036,.56,.82,1.42,iron);
  for(let i=0;i<6;i++)m.box(-2.62,0,.028,.54,.86+.083*i,.897+.083*i,red);
  m.box(-2.11,0,.21,1.64,.33,.47,iron);
  m.box(0,0,.33,1.73,.58,.86,iron);
  m.box(.364,0,.081,1.23,1.47,1.56,red);
  m.box(-1.13,0,.05,1.21,1.53,1.60,red);
  m.beam([-1.12,1.59,.48],[-1.12,1.97,-.22],.032,iron);
}

function trailer(m){
  const board=0x60675b,rail=0x45483f;
  m.box(5.01,0,4.54,2.15,.944,1.066,rail);
  m.box(5.01,0,4.13,.86,.67,.95,iron);
  m.beam([.49,.47,0],[2.82,.67,0],.119,iron);
  for(const s of both){
    m.beam([1.98,.596,0],[3.37,.61,s*.78],.09,rail);
    for(const x of [3.43,6.51])wheel(m,x,.479,s*.91,.31,iron,false);
    m.box(5.01,s*1.049,4.56,.085,1.048,1.59,board);
    m.box(5.01+s*2.23,0,.077,2.06,1.04,1.59,board);
    if(!m.near)continue;
    for(const y of [1.035,1.556])m.box(5.01,s*1.098,4.57,.12,y,y+.065,rail);
    for(let i=0;i<8;i++){
      const x=2.778+.638*i;
      m.box(x,s*1.127,.067,.078,1.04,1.61,rail);
      if(i<7)for(let j=0;j<3;j++)m.box(x+.32,s*1.10,.55,.052,1.1+.15*j,1.23+.15*j,
        tint(board,1+.097*cos(21*i+j*11)));
      if(i%2===0)m.box(x,s*1.126,.15,.16,1.025,1.102,faded);
    }
    m.box(7.308,s*.78,.09,.23,.936,1.045,0xb83a21);
    for(const x of [3.43,6.51])m.box(x,s*.57,1.12,.17,.55,.75,iron);
  }
  if(m.near)for(const x of [3.43,6.51])m.box(x,0,.21,1.89,.39,.54,iron);
  if(m.near)for(let j=0;j<8;j++)m.box(5.01,-.894+j*.256,4.37,.25,1.058,1.09,tint(0x8f806a,.91+.14*cos(j)));
}

export function farmCart(m){
  const start=m.data.length;
  m.frame(-18.56,45.5,0,()=>{
    tractor(m);
    trailer(m);
    m.rect(-.98,0,3.61,2.08,1.00);
    m.rect(1.80,0,2.04,.59,-.73);
    m.rect(5.01,0,4.65,2.27,.30);
  });
  // Fit the whole train to the sampled field margin. Tilt the cab,
  // wheel axes and drawbar together. Collision tops allow for the tilt.
  const az=.0163,ax=.0615;
  for(let i=start;i<m.data.length;i+=6){
    const x=m.data[i]+18.56,y=m.data[i+1],z=m.data[i+2]-45.50;
    const v=y*cos(ax)-z*sin(ax);
    m.data[i]=x*cos(az)-v*sin(az)-18.56;
    m.data[i+1]=x*sin(az)+v*cos(az)-1.63;
    m.data[i+2]=y*sin(ax)+z*cos(ax)+45.50;
  }
}
