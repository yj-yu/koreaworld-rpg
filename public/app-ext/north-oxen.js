// The resting team at Posang and the working animal at Gaepung
// share the head, ear pivots, swept forms and nose ring.
import {rod} from './north-moorings.js';
const {PI,cos,sin}=Math,tau=PI*2,degree=PI/180,sides=[-1,1];
const umber=0x65402a,tan=0xbc7444,sienna=0x955633;
const neck=0xa6643c,mahogany=0x753e2e,mud=0x4a3328;
const bone=0xe0c8a0,lip=0x684639,ink=0x171615,white=0xfff8ef,brass=0xc7984b;

// A section lists the centre, two radii perpendicular to the long
// axis and the colour of the strip that ends there. Turn each
// section independently for a lowered head and doubled-back feet.
export function sweep(kit,rows,n,axis=0,shade){
  const j=(axis+1)%3,k=(axis+2)%3;
  let prev;
  for(const [step,row] of rows.entries()){
    const [x,y,z,r,h,col]=row;
    const point=t=>{
      const v=[x,y,z];
      v[j]+=r*cos(t);v[k]+=h*sin(t);
      return v;
    };
    const a=Array.from({length:n},(_,m)=>point(m*tau/n));
    for(let m=0;m<n;m++){
      const l=(m+1)%n;
      const hue=shade?.(step,(m+.5)*tau/n)??col;
      if(prev){
        kit.face(prev[m],prev[l],a[l],null,hue);
        kit.face(prev[m],a[l],a[m],null,hue);
      }else kit.face([x,y,z],a[l],a[m],null,hue);
      if(step===rows.length-1)kit.face([x,y,z],a[m],a[l],null,hue);
    }
    prev=a;
  }
}
export function bean(kit,x,y,z,a,b,c,color,n=7){
  const row=t=>[x+a*sin(t),y,z,b*cos(t),c*cos(t),color];
  sweep(kit,[-1.42,-.61,.19,.912,1.42].map(row),n);
}
export function line(kit,points,r,col){
  for(let i=1;i<points.length;i++)rod(kit,points[i-1],points[i],r,col);
}


// Rigid local frames for the box, axle and each person. Tilt the cart
// on the two wheel contacts. The figures stand upright on their own feet.
export function frame(kit,[x,y,z],angle=0,pitch=0,roll=0){
  const c=cos(angle*degree),s=sin(angle*degree);
  const a=cos(pitch),b=sin(pitch),d=cos(roll),e=sin(roll);
  function point([x0,y0,z0]){
    const u=x0*d-y0*e,h=y0*d+x0*e;
    const v=z0*a-h*b;
    return [x+u*c-v*s,y+h*a+z0*b,z+u*s+v*c];
  }
  function face(p,q,r,t,...rest){
    kit.face(point(p),point(q),point(r),t&&point(t),...rest);
  }
  function box(x,y,z,w,h,d,col,art){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,k=z-d*.5;
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f];
    const E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k];
    face(A,B,C,D,col,art,.82);face(F,E,H,G,col,art,.82);
    face(B,F,G,C,col,art,.82);face(E,A,D,H,col,art,.82);
    face(D,C,G,H,col,art);face(E,F,B,A,col);
  }
  return {point:kit.point?p=>kit.point(point(p)):point,face,box};
}

export function oxHead(kit,group){
  sweep(kit,[
    [-.759,.026,0,.032,.062,0x54403a],[-.735,.018,0,.088,.119,lip],
    [-.709,.01,0,.118,.14,0x5a463a],
    [-.658,.009,0,.126,.148,0x79604d],
    [-.563,.016,0,.12,.141,0x925736],
    [-.455,.078,0,.153,.14,sienna],
    [-.353,.119,0,.186,.159,0xb16b3b],
    [-.262,.162,0,.204,.195,tan],
    [-.164,.168,0,.224,.203,tan],
    [-.044,.129,0,.206,.193,neck],
    [.05,.089,0,.132,.171,mahogany]
  ],14);
  for(const s of sides){
    bean(kit,-.247,.077,s*.131,.113,.111,.065,sienna);
    // Near-black tear line, chestnut iris, pupil and white pin light.
    bean(kit,-.36,.201,s*.147,.055,.034,.026,mud);
    bean(kit,-.372,.207,s*.159,.036,.022,.019,umber);
    bean(kit,-.377,.205,s*.172,.026,.013,.008,ink);
    bean(kit,-.387,.212,s*.179,.0051,.0047,.0034,white,4);
    line(kit,[[-.426,.221,s*.131],[-.37,.241,s*.153],[-.318,.239,s*.172]],.01,0x955934);
    // Muzzle, white whiskers and the dark lower lip.
    bean(kit,-.719,.059,s*.084,.029,.019,.038,0x32211a);
    rod(kit,[-.719,.104,s*.061],[-.68,.091,s*.139],.005,0xb28263);
    line(kit,[[-.733,-.043,0],[-.704,-.049,s*.126],[-.598,-.053,s*.124]],.008,mud);
    for(let i=0;i<5;i++){
      const x=-.68+i*.016,z=(.151-i*.002)*s;
      kit.face([x,.001,z],[x+.004,.009,z],[x-.039,-.025,z+.027*s],null,0xd2af8b);
    }
    const horn=[
      [-.193,.321,.106*s,.067,.062,umber],
      [-.199,.344,.172*s,.066,.058,0x8e6948],
      [-.188,.345,.253*s,.057,.043,0xb69d77],
      [-.191,.348,.327*s,.041,.034,bone],
      [-.218,.366,.389*s,.031,.023,0xb79f82],
      [-.245,.399,.42*s,.017,.016,0x8b7563],
      [-.267,.44,.442*s,.003,.003,0x504136]
    ];
    sweep(kit,s===1?horn:horn.reverse(),9,2);
    group(s<0?'left':'right',kit.point([-.14,.216,.144*s]));
    const ear=[
      [-.14,.216,.144*s,.043,.069,neck],
      [-.12,.234,.216*s,.058,.081,tan],
      [-.082,.209,.304*s,.073,.098,tan],
      [-.055,.182,.391*s,.051,.065,sienna],
      [-.033,.144,.427*s,.012,.019,mahogany]
    ];
    sweep(kit,s===1?ear:ear.reverse(),8,2);
    kit.face([-.19,.165,.236*s],[-.155,.178,.361*s],
      [-.078,.151,.431*s],null,0xc68863);
    kit.face([-.19,.165,.236*s],[-.168,.254,.307*s],[-.155,.178,.361*s],null,0xcd936a);
    group(s<0?'cheek':'brow');
  }
  for(let i=-8;i<=8;i++){
    const w=.014*i;
    kit.face([-.189,.386+.009*cos(3*i),w],[-.242,.382,w+.026],
      [-.331-.055*cos(23*i),.308-.039*sin(i*5),w-.025],null,i%3?sienna:neck);
  }
  const hoop=[];
  for(let i=0;i<=14;i++){
    const t=tau*i/14;
    hoop.push([-.741+.041*cos(t),-.044+.062*cos(t),.068*sin(t)]);
  }
  line(kit,hoop,.006,brass);
  return kit.point(hoop[7]);
}
