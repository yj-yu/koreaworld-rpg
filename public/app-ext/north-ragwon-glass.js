// Small pools of reflected sky, pleated curtains and a glazed door.
// The alpha holes are used on the more distant balcony and tree cards.
export function windows({rect,line,rand,disc}){
  function panes(x,w,n,drawn){
    const step=(w-5)/n;
    rect('#665e54',x-2,78,w+4,62);
    rect('#f4efe3',x,80,w,58);
    rect('#4c5660',x+2,82,w-4,54);
    for(let i=0;i<n;i++){
      const u=x+2.5+step*i,j=i%2;
      rect(j?'#364859':'#2c414b',u,83,step-1.5,52);
      for(let y=83;y<136;y++){
        rect('rgba(158,191,204,'+(.10+.005*(136-y))+')',u,y,step-1.6,1.25);
      }
      const a=drawn||!i?.82:.19;
      for(let r=0;r<step*a-1;r+=2.29){
        rect(r%4<2?'#ffe5be97':'#f8ead17a',u+r,84,1.93,Math.min(50,47+rand()*4.5));
      }
      line('#e3ebe751',1.9,u+2,105,u+step-2,93);
      line('#e7f9ff35',1.27,u+2,108,u+step-2,96);
      rect('#eeeade',u+step-2.1,82,1.92,54);
      rect('#3a383643',u+step-3.5,83,1.27,51);
    }
    rect('#eeeade',x+1,97,w-2,2);
    rect('#203044b9',x+2,99,w-4,1.37);
    rect('#fff7dfb5',x+1,136,w-2,1);
    rect('#211f2467',x+2,82,w-4,3);
  }
  panes(4,72,4,false);panes(85,40,2,true);
  rect('#51413c',133,78,43,61);
  rect('#e4e1cb',135,80,39,58);
  rect('#725246',138,82,33,55);
  for(let j=0;j<2;j++){
    const x=139+j*16;
    rect('#bd9770',x,83,15,53);rect('#384a52',x+1,84,13,34);
    for(let i=0;i<3;i++)rect('#9db2b4bf',x+1,86+i*10,13,1);
    rect('#926e53',x+2,121,11,11);
    rect('#6e5346',x+3,122,10,1);
    rect('#e6d3b1',x+3,132,10,1);
    disc('#f0d998',x+12-j*9,116,1.45);
  }
}

export function bracing({g,rect,line,disc,rand,pick}){
  g.clearRect(418,1,78,73);
  for(let i=0;i<2;i++){
    const a=422+35*i,b=a+35;
    for(const [p,q]of [[6,66],[66,6]]){
      line('#948f83',5,a,p,b,q);line('#fffbed',3.8,a,p-1,b,q-1);
    }
    rect('#ecece3',a,5,4,63);
  }
  rect('#eee8db',489,4,3,64);
  for(const y of [4,61])rect('#fff6e8',422,y,70,7);
  rect('#aca49b',422,10,70,2);
  rect('#464547',303,145,52,45);
  for(let j=0;j<8;j++){
    rect('#c7c6c0',305,146+j*5.3,50,2.93);
    rect('#eee6d8',305,146+j*5.3,50,.86);
  }
  for(let j=0;j<7;j++){
    rect('#755949',52,146+j*6.2,68,6.2);
    for(let i=0;i<8;i++)rect(i%2?'#cd9b5d':'#dfb776',49.5+i*9+j%2*4.5,146+j*6.2,8,4.73);
  }
  for(let j=0;j<147;j++){
    disc(pick(['#89825c','#a4aa6f','#b4c377','#919f58']),129+71*rand(),148+39*rand(),1+2*rand());
  }
  g.clearRect(0,143,49,49);
  for(let i=0;i<12;i++){
    const a=6.283*i/12;
    disc('#fff3ce',24+11*Math.sin(a),168+12*Math.cos(a),6.71);
  }
  disc('#c69f59',24,168,9.8);disc('#88532c',24,168,5.9);
  g.clearRect(359,144,80,48);
  for(let j=-8;j<=18;j++){
    const a=362+j*6;
    for(const [p,q] of [[148,188],[188,148]]){
      const t=Math.max(0,(362-a)/48),s=Math.min(1,(436-a)/48);
      if(t<s)line('#b8b399',1.62,a+48*t,p+(q-p)*t,a+48*s,p+(q-p)*s);
    }
  }
}
