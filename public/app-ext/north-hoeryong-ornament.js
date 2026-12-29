// Jade grilles, the round side windows at the entrance and the river
// panorama behind the tables are drawn at load time.
const {cos,sin,PI}=Math;
const brass='#e2d2a3',teal='#2d5452';
export function rosette({rect,oval,path,wash}){
  const ray=(x,y,t,r,a=0)=>[x+r*cos(t)-a*sin(t),y+r*sin(t)+a*cos(t)];
  function flower(x,y,r,n,ink){
    for(let i=0;i<n;i++){
      const t=i*2*PI/n;
      path(ink,[...ray(x,y,t,0),...ray(x,y,t,r*.56,-r*.206),
        ...ray(x,y,t,r),...ray(x,y,t,r*.56,r*.206)]);
      oval(ink,...ray(x,y,t+PI/n,r*.827),r*.062);
    }
    oval(teal,x,y,r*.31);oval(brass,x,y,r*.201);
  }
  wash(203,1,130,56,'#24313b','#344650','#576462');
  for(let i=0;i<3;i++){
    const x=206+41.33*i;
    rect('#25423e',x+1,5,39,49);
    rect('#99a297',x+2,6,36,46);
    wash(x+4,8,32,42,'#182129','#23363b','#405154');
    for(let j=0;j<5;j++)rect('#7e8f81',x+5.2+7.73*j,9,1,40);
    if(i===1){
      rect(teal,x+3,8,35,42);
      oval(brass,268,29,16.8);oval(teal,268,29,15.1);
      flower(268,29,14.2,10,'#faefe0');
    }
  }
  rect('#37494b',203,104,130,47);
  for(let i=0;i<4;i++){
    const x=206+31*i;
    rect('#b7c7bb',x,106,29,42);
    wash(x+1.8,108,25,33,'#202e31','#445b5c','#1d3338');
    path('#b4c9d04d',[x+2,109,x+27,109,x+27,115,x+2,132]);
    rect('#e3d9bf',x+3,142,23,4);
    rect('#ccb280',x+(i%2?3:22),126,2,11);
  }
  rect('#ffffff',142,153,102,102);
  for(const [r,c] of [[47,'#9d988f'],[45,'#fbf8ee'],[41,'#c1c8bf'],[38,teal],[34,brass],[32,'#1c3439']])
    oval(c,193,204,r);
  flower(193,204,29.8,12,'#ccd4c4');
  for(let i=0;i<8;i++)oval('#a7a98e',...ray(193,204,i*PI*.25,43),1.24);
}

export function river({rect,oval,path,wash,dice}){
  wash(1,197,139,58,'#6598b2','#c4d7ce','#fae5c3');
  oval('#fbd6a8',98,211,6);
  for(let i=0;i<4;i++){
    const p=[1,245];
    for(let x=1;x<140;x+=2){
      const lin=sin(x*.098+i*3.23),dw=sin(x*.036+i*.93);
      p.push(x,213+4.84*i+lin*4.6+dw*5.56+dice()*2.6);
    }
    path(['#80a1b4','#617fa2','#4a6c81','#47635a'][i],[...p,140,245]);
  }
  wash(1,236,139,18,'#9dbdb7','#6a93a5');
  path('#314534',[1,218,36,239,70,240,25,245,1,249]);
  path('#545e37',[139,225,101,238,83,238,108,244,139,245]);
  for(let j=0;j<17;j++){
    const x=dice()*126+6;
    rect('#eddaac',x,239+dice()*11,1+dice()*11,.74);
  }
  for(const [x,y]of [[88,229],[108,222],[116,225],[72,230]]){
    rect('#f1e3b5',x,y,7,5);
    path('#163650',[x-1,y,x+2,y-3,x+6,y-3,x+8,y+1]);
  }
  for(let i=0;i<12;i++){
    const x=5+dice()*26;
    oval(i%2?'#133e3b':'#294f31',x,226,.69+dice()*2.07,6+dice()*8);
  }
}

// Negative space between tufts stays open. Winter drops the crown cards
// and leaves the forked dark branches and whitewashed trunks.
export function* grove({path,dice}){
  for(let i=0;i<30;i++){
    const x=356+dice()*54,y=36+dice()*81;
    for(let j=0;j<42;j++){
      const t=dice()*PI*2,r=19*dice(),u=x+cos(t)*r,v=y+sin(t)*1.55*r;
      const fill=['#879784','#adb9a3','#f3f2ce','#728572'][j%4];
      path(fill,[u-2,v-.54,u-1.6,v-3.61,u+1.2,v-1.47,u+1.72,v+3.57]);
    }
    if(i%8===0)yield;
  }
}
