// Freestanding cast figures at the ends of the two reliefs. The four
// upward silhouettes are based on the square, front and lawn views.
// The faces, backs, drapery and recessed figures are inferred.
import { sin, cos, TAU, PI, tint, mix } from './model-kit.mjs';

const bronze=0x57564c, high=0x777365, dark=0x373b37, sides=[-1,1];
function person(m,role){
  const torch=role==='torch',book=role==='book',field=role==='field',coat=role==='coat';
  const c=book?0x626155:torch?0x535549:coat?0x494d48:bronze;
  const n=m.near?9:5;
  // Consecutive, offset elliptical sections let the sleeves and coat
  // turn with the hips and the head tilt towards the raised hand.
  function form(rings,col,shade=.95){
    const q=([x,y,z,w,d],i)=>[x+w*cos((i+.5)*TAU/n),y,z+d*sin((i+.5)*TAU/n)];
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<n;i++){
        m.face(q(a,i+1),q(a,i),q(b,i),q(b,i+1),tint(col,i%3?1:shade));
        if(j===1)m.tri(a.slice(0,3),q(a,i),q(a,i+1),dark);
        if(j===rings.length-1)m.tri(b.slice(0,3),q(b,i+1),q(b,i),col);
      }
    }
  }
  const bar=(a,b,d,col=c,k=5)=>m.beam(a,b,d,col,m.near?k:4);
  const band=(x,y,z,w,h,d,col)=>m.box(x,z,w,d,y-h/2,y+h/2,col);
  for(const sign of sides){
    const step=sign*(field?.31:coat?-.3:.19),x=sign*(field?.47:.37);
    const shoe=[x,.19,step+.08];
    bar([x,.162,step-.26],[x,.164,step+.53],.347,dark);
    if(m.near){
      form([[x,.19,step,.185,.23],[x,.42,step,.21,.24],
        [sign*.316,1.23,step+.084,.243,.263],[sign*.29,1.45,step+.04,.272,.279],
        [sign*.271,2.72,0,.313,.38]],c,.87);
      bar([x,.28,step+.24],[x,.29,step+.47],.286,c);
      bar([x,.29,step-.25],shoe,.217);
      for(let j=0;j<3;j++)bar([x-.146,.48+.173*j,step+.19],[x+.126,.55+.16*j,step+.213],.063,high);
    }else bar(shoe,[sign*.31,2.7,0],.53,c);
  }
  const hem=field?2.32:book?2.51:1.82;
  form([[.04,hem,.02,.68,.47],[.05,2.74,0,.55,.425],[.01,3.39,.06,.645,.48],
    [-.06,3.86,.02,.737,.443],[-.08,4.12,-.012,.29,.31]],c);
  const body=book?2.87:field?2.74:3.47;
  if(m.near){
    if(book||field){
      m.ring(.031,0,.594,.46,body-.075,.576,.462,body+.095,dark,12,null);
      band(0,body,.47,.24,.184,.062,high);
    }
    for(const u of sides){
      m.tri([u*.37,3.99,.33],[u*.224,4.08,.21],[-.06,body,.52],tint(c,1.18));
      bar([u*.218,4,.263],[u*.48,3.73,.41],.085,high);
      bar([u*.46,3.71,.409],[0,body,.509],.064,dark);
      if(book||field){
        band(u*.35,3.45,.49,.34,.304,.046,c);
        band(u*.35,3.563,.524,.365,.077,.048,high);
      }
      for(let k=0;k<3;k++)bar([u*(.28+k*.133),hem+.07,.419-k*.073],
        [u*(.24+k*.084),2.815,.399-k*.063],.049,tint(c,k===2?.8:1.1));
    }
    for(let j=0;j<4;j++)m.disc(-.03,.52,.044,2.78+j*.213,2.84+j*.213,high,6);
    if(field){
      bar([-.402,3.952,.37],[-.042,2.9,.685],.071,dark);
      bar([.265,4.006,.365],[.112,2.9,.682],.067,dark);
      for(const u of sides)bar([u*.14,3.08,.745],[u*.162,2.61,.667],.186,dark,7);
    }
    if(torch||coat)band(.45,2.32,.36,.327,.082,.123,high);
  }
  form([[-.08,3.98,0,.248,.26],[-.082,4.22,.14,.246,.312],
    [-.126,4.44,.08,.334,.382],[-.168,4.733,.017,.323,.342],
    [-.16,4.883,.007,.231,.264]],tint(c,1.07));
  if(m.near){
    const cap=field||role==='standard';
    form([[-.17,4.601,-.046,.362,.34],[-.169,4.81,0,.375,.403],
      [-.139,4.988,.008,.235,.298],[-.126,5.029,.037,.116,.155]],dark);
    if(cap){
      m.ring(-.15,.03,.407,.443,4.7,.386,.43,4.978,dark,10);
      band(-.166,4.735,.425,.515,.063,.365,dark);
    }
    for(const u of sides){
      bar([u*.197-.14,4.601,.358],[u*.077-.141,4.554,.434],.067,high);
      bar([u*.298-.127,4.38,.068],[u*.31-.129,4.532,.094],.109,c);
    }
    bar([-.161,4.602,.399],[-.176,4.414,.538],.101,high);
    bar([-.259,4.315,.433],[-.058,4.314,.439],.05,dark);
  }
  const raised=[-1.044,5.91,.562];
  const elbow=[-.876,4.842,.35];
  for(const u of sides){
    const a=[u*.543-.037,3.808,.042];
    const b=u<0?elbow:[.835,3.19,-.02];
    const f=u<0?raised:field||book?[.552,2.32,.171]:[.613,2.311,.41];
    bar(a,b,.46,c,7);bar(b,f,.345,c,7);
    bar(mix(a,b,.8),mix(b,f,.188),.418,c,7);
    const k=u<0?1:-1;
    bar(f,[f[0]+.057,f[1]+k*.352,f[2]+.063],.268,tint(c,1.11),7);
    if(m.near){
      bar(mix(b,f,.77),mix(b,f,.926),.388,dark,7);
      bar([f[0]-.129,f[1]+k*.093,f[2]+.114],[f[0]+.106,f[1]+k*.188,f[2]+.184],.106,c);
      for(let j=0;j<4;j++){
        const y=f[1]+k*(.13+.066*j);
        bar([f[0]-.106,y,f[2]+.149],[f[0]+.117,y+.021,f[2]+.135],.075,high);
      }
    }
  }
  if(book){
    m.frame(-1.039,.634,-.075,()=>{
      m.box(0,0,.873,.193,6.173,7.254,dark);
      m.box(0,.088,.748,.074,6.253,7.175,high);
      for(let i=0;i<3;i++)m.box(.029,.143,[.404,.497,.233][i],.05,6.939-i*.173,7.012-i*.173,dark);
    });
  }else if(torch){
    bar([-.954,5.456,.622],[-1.16,6.83,.571],.153,dark,7);
    form([[-1.143,6.23,.603,.139,.144],[-1.175,6.59,.6,.216,.233],
      [-1.204,6.88,.597,.391,.305],[-1.227,6.974,.606,.417,.319]],c);
    for(let i=0;i<(m.near?6:2);i++){
      const x=-1.437+.106*i,z=.556+.126*sin(i*3.3),d=.893-.087*i;
      form([[x,6.914,z,.188,.171],[x+.13,7.19,z,.241,.246],
        [x+.463,7.373+.112*cos(i),z,.21,.206],[x+d,7.303+.188*sin(i),z,.032,.038]],tint(c,1.12-i*.043));
    }
  }else if(field){
    // Raised hand and a small folded sheet.
    bar([-1.04,6.11,.56],[-1.142,6.586,.578],.236,bronze);
    band(-1.14,6.631,.522,.162,.863,.261,c);
  }else{
    bar([-.48,4.58,.489],[-1.33,7.794,.626],.141,dark,6);
    bar([-.49,4.644,.51],[-.772,5.517,.54],.269,c,6);
    bar([-.798,5.58,.548],[-1.127,6.801,.601],.207,bronze,6);
    bar([-1.34,7.92,.632],[-1.353,7.518,.628],.102,c);
    if(m.near){
      bar([-.861,5.74,.553],[-1.26,5.56,.552],.15,dark);
      for(let i=0;i<7;i++){
        const strap=t=>[-.615-.6*t,5.19+t*1.79-.401*sin(t*PI),.4-.32*sin(t*PI)];
        bar(strap(i/7),strap((i+1)/7),.041,dark);
      }
    }
  }
}

export function groupEnd(m,x,side) {
  // Slip the middle die past both wings. The exposed end blocks face the
  // steps directly, while the long procession turns towards the courtyard.
  m.frame(x,55.23,0,()=>{
    m.box(0,0,4.73,3.34,.228,3.164,0xede9df);
    m.box(0,0,4.82,3.441,3.146,3.281,0xd0cfc7);
    m.rect(0,0,4.83,3.446,4.19);
    m.box(0,0,4.49,3.215,3.282,3.667,0x494943);
    m.box(0,0,4.236,3.028,3.621,4.12,0x49483f);
    if(m.near){
      for(const u of sides)m.box(u*1.126,1.676,.032,.029,.263,3.121,0xc3c1b9);
      for(let i=0;i<5;i++){
        const x=(i-2)*.812;
        m.box(x,1.494,.814,.129,3.457,4.055+.064*sin(i*2.3),tint(0x504f46,1+.086*cos(i*5)));
      }
    }
    for(const u of sides)m.frame(u*.978,.333+u*.09,u*.121,()=>{
      const start=m.data.length;
      person(m,side>0?(u<0?'book':'torch'):(u<0?'field':'standard'));
      for(let j=start+1;j<m.data.length;j+=6)m.data[j]+=4.08;
    });
  });
}
