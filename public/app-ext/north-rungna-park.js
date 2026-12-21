// Keep the type and park symbols in their original circular frames.
// These are original drawings, shared by the day and evening passes.
export function paintHeritage(g,k,night){
  if(!k||k>15)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const circle=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  const text=(word,x,y,size,w,c)=>{
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+size+'px sans-serif';g.fillText(word,x,y,w);
  };
  rect(0,0,256,256,'#000');

  if(k===1){
    // Recessed marine-coloured glass. Keep the dark hill line in the
    // reflection independent of the interior paintings.
    rect(0,0,256,256,night?'#030b0e':'#486c81');
    for(let j=0;j<8;j++){
      rect(0,j*32+1,256,30,night?'#050706':['#6a8da4','#517993','#4e7188','#33556d',
        '#27435b','#2d4d63','#243e55','#192f42'][j]);
    }
    for(let i=0;i<9;i++){
      const x=31*i,y=229+14*Math.sin(i*3.2);
      for(let j=0;j<4;j++)circle(x+14*Math.sin(i*j+1),y+j*5,22+j*3,night?'#000':'#172f39');
    }
    for(let i=0;i<=4;i++)rect(i*64-1,0,2,256,night?'#010303':'#243843');
  }
  if(k===2){
    rect(0,0,256,256,night?'#000':'#f8f7ed');
    // Gold ring, two leaping dolphins, six blue glyphs.
    const gold=night?'#815e2a':'#ac884f',blue=night?'#92bbcb':'#295779';
    g.save();g.translate(33,128);g.scale(.78,3.75);
    for(const r of [25,21]){
      g.strokeStyle=gold;g.lineWidth=1.8;g.beginPath();g.arc(0,0,r,-2.74,2.6);g.stroke();
    }
    for(const d of [-1,1]){
      g.save();g.translate(d*3,d*4);g.rotate(.6+d*.16);
      g.fillStyle=blue;g.beginPath();g.moveTo(-19,-4);g.quadraticCurveTo(1,-19,17,6);
      g.lineTo(20,3);g.lineTo(18,12);g.lineTo(13,6);
      g.quadraticCurveTo(0,-5,-19,-4);g.fill();g.restore();
    }
    g.restore();
    g.save();g.translate(154,129);g.scale(1,4.94);
    text('릉라곱등어관',0,0,30,182,blue);g.restore();
  }
  if(k===3){
    rect(0,0,256,256,night?'#061015':'#265075');
    g.save();g.translate(128,137);g.scale(1,11.85);
    text('들어가는 곳',0,0,14,203,night?'#d7e0cd':'#f4edcf');g.restore();
  }
  if(k===4){
    rect(0,0,256,256,night?'#081118':'#daebef');
    const name='릉라곱등어관';
    for(let i=0;i<6;i++){
      g.save();g.translate((i+.5)*256/6,134);g.scale(1,5);
      text(name[i],0,0,37,39,night?'#d3e8db':'#235b7e');g.restore();
    }
  }

  const wave=(y,a,c,cycles,depth)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(0,256);
    for(let i=0;i<=64;i++){
      g.lineTo(i*4,y+a*Math.sin(i*Math.PI/32*cycles)+depth*Math.cos(i*Math.PI/4));
    }
    g.lineTo(256,256);g.fill();
  };
  const cloud=(x,y,r,c)=>{
    for(let i=-2;i<=2;i++)circle(x+r*i*.83,y+r*Math.abs(i)*.21,r*(1.04-Math.abs(i)*.24),c);
  };
  const dolphin=(x,y,r,angle,c)=>{
    g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
    g.fillStyle=c;g.beginPath();g.moveTo(-68,1);
    g.lineTo(-53,-4);g.quadraticCurveTo(-49,-19,-12,-15);
    g.quadraticCurveTo(2,-29,14,-25);g.lineTo(4,-13);
    g.quadraticCurveTo(32,-9,52,17);g.lineTo(71,12);
    g.lineTo(55,23);g.lineTo(55,37);g.lineTo(45,19);
    g.quadraticCurveTo(21,7,1,5);g.lineTo(-19,17);g.lineTo(-14,6);
    g.quadraticCurveTo(-42,10,-50,2);g.lineTo(-68,1);g.fill();
    circle(-41,-5,1.95,night?'#405763':'#d9edf3');
    g.restore();
  };
  if(k===5||k===6){
    rect(0,0,256,256,night?'#02090e':k===5?'#77bad6':'#569ac9');
    cloud(58,49,17,night?'#0a1214':'#c6dfed');
    cloud(182,67,23,night?'#0a1315':'#b4d6e8');
    wave(104,5,night?'#071219':'#adcfe2',1,1);
    wave(119,6,night?'#050a0e':'#437db2',2,0);
    if(k===5){
      wave(142,7,night?'#08191d':'#e5f2f2',1,.18);
      wave(147,7,night?'#030811':'#4f92b6',1,.18);
      wave(170,8,night?'#040c17':'#396a9d',2,0);
      wave(197,6,night?'#030509':'#eedfc7',1,.32);
    }else{
      // Two headlands and a sea stack, leaving the horizon open.
      for(const s of [-1,1]){
        g.save();g.translate(128,149);g.scale(s,1);
        for(let i=0;i<34;i++){
          const high=7*Math.sin(3*i)+6*Math.cos(i*1.9);
          const y=-36+high-i*1.1-(i===17?17:0);
          rect(61+2*i,y,2.1,47-y,night?'#040804':i%4?'#8a7e72':'#a6977e');
          circle(62+2*i,y,3,night?'#040705':'#66804c');
        }
        for(let i=0;i<6;i++)rect(34+i*2,-44-Math.sin(i*.53)*37,2.1,96,
          night?'#0a0b0a':i<2?'#d5c891':'#967858');
        g.restore();
      }
      wave(146,6,night?'#041017':'#26729a',3,3);
      wave(179,9,night?'#0b1518':'#d2ebf0',4,4);
      wave(194,9,night?'#040e10':'#388c9e',4,2);
      wave(224,13,night?'#060907':'#d4ded1',3,5);
      for(let i=0;i<22;i++){
        const x=(i*17)%256;
        rect(x,151+(i*37)%76,4+(i*3)%16,1.9,night?'#08181b':'#a5dfdb');
      }
    }
  }
  if(k===7){
    rect(0,0,256,256,night?'#061216':'#245a80');
    g.save();g.translate(128,130);g.scale(1,8.69);
    text('나가는 곳',0,0,18,170,night?'#b6e7db':'#ffffff');g.restore();
  }
  if(k===8){
    rect(0,0,256,256,night?'#03151c':'#3385a5');
    for(let i=0;i<14;i++)wave(i*19+4,3,night?i%2?'#0a1b21':'#0a202c':
      i%2?'#388fad':'#3188a6',3+i%4,1.02);
    for(let i=0;i<440;i++){
      const x=i*181.58%256,y=239.41*i%256;
      g.strokeStyle=night?i%3?'#112d39':'#255061':i%3?'#4ea6bc':'#90cbce';
      g.lineWidth=.5+(i%6)*.13;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+3,y+i%6-3,x+5+i%8,y+.4);g.stroke();
    }
  }
  if(k>=9 && k<=11){
    const d=k-10;
    rect(0,0,256,256,night?'#174a73':'#2691b1');
    wave(51,5,night?'#296677':'#7cbfca',3,2);
    wave(84,5,night?'#206081':'#5fadc7',3,1);
    wave(136,9,night?'#1b5264':'#3ea4bd',1,1);
    wave(163,7,night?'#0b313e':'#2a7e9f',1,2);
    wave(191,6,night?'#0a253e':'#285f86',3,.86);
    for(let i=0;i<77;i++)circle(i*71.3%256,i*37.8%256,.67+i%3*.43,night?'#6bb4b8':'#b4ebed');
    dolphin(123,122+d*22,1.33,-.3+d*.25,night?'#061821':'#11526e');
    dolphin(155,198-d*5,.53,.17,night?'#0b2022':'#184655');
  }
  if(k===12){
    rect(0,0,256,256,night?'#051010':'#236185');
    wave(145,8,night?'#0a1a20':'#79c3ce',3,3);
    wave(190,17,night?'#031a23':'#406f90',2,4);
    text('곱등어',132,40,35,160,night?'#85b9bc':'#e8f3de');
    dolphin(114,105,1.16,.2,night?'#4d7f84':'#9bcee0');
    dolphin(144,175,.74,-.36,night?'#122c3b':'#1a506d');
    for(let j=0;j<6;j++)circle(42+j*32,227,5,night?'#336868':'#f0cb76');
  }
  if(k===13){
    const words='릉라인민유원지';
    rect(0,0,256,256,night?'#040e15':'#216b9a');
    for(let i=0;i<words.length;i++){
      const x=(i%3+.5)*256/3,y=(Math.floor(i/3)+.5)*256/3;
      circle(x,y,39,night?'#659197':'#c2dadd');
      circle(x,y,36,night?'#162c38':'#2476a2');
      text(words[i],x,y+2,49,62,night?'#cea44c':'#f3cc54');
    }
  }
  if(k===14){
    rect(0,0,256,256,night?'#04101a':'#30567f');
    // Pictograms on the suspended blue strips, read from each approach.
    const c=night?'#c3d2c3':'#fff7e2';
    for(let i=0;i<3;i++){
      const y=43+85*i;
      for(const s of [-37,36])rect(0,y+s,256,1.5,night?'#334f59':'#c3d9dc');
      g.save();g.translate(126,y);g.scale(.72,1.85);
      if(!i){
        circle(0,0,15,c);
        circle(0,0,12,night?'#753429':'#ad3427');
        rect(-8,-2.7,16,5.4,c);
      }else if(i===1){
        rect(-34,-5,58,14,c);
        rect(-27,-13,42,10,c);
        for(const x of [-22,10]){
          circle(x,10,5,c);
          rect(x-1,-10,5,5,'#345777');
        }
        rect(-16,-10,23,5,'#345777');
        rect(63,-12,5,28,c);
        g.beginPath();g.moveTo(65,-17);g.lineTo(77,-5);g.lineTo(53,-5);g.fill();
        for(const x of [-83,-63]){
          circle(x,-12,4,c);rect(x-4,-6,8,13,c);
          for(const d of [-1,1]){
            rect(x+3*d-1.5,5,3,10,c);
            rect(x+7*d-1.5,-6,3,10,c);
          }
        }
      }else{
        rect(-21,-9,39,5,c);
        rect(-21,-9,5,22,c);
        g.beginPath();g.moveTo(29,-6);g.lineTo(14,-17);g.lineTo(14,4);g.fill();
      }
      g.restore();
    }
  }
  if(k===15)rect(0,0,256,256,night?'#ffd7a2':'#f3f2de');
  return true;
}
