// The 4 x 4 sheet stays small even with a separate emissive pass. Paint
// the original motifs in the same 256-unit coordinates as the other districts.
export function paintHeritage(g,k,night){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w)=>{
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const ring=(x,y,r,c,w,a=0,b=Math.PI*2)=>{
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(x,y,r,a,b);g.stroke();
  };
  const gradient=(a,b)=>{
    const c=g.createLinearGradient(0,0,0,256);
    c.addColorStop(0,a);c.addColorStop(1,b);rect(0,0,256,256,c);
  };
  if(k===0)return true;
  if(night && k!==1 && k!==6 && k!==14)return true;
  if(k===1||k===6){
    // Window transoms. White mullions on the outside, bronze in the court.
    const outer=k===1,w=outer?'#adb9ad':'#a8876a';
    if(night){
      gradient('#0f1520','#312b24');
      for(let i=0;i<3;i++)rect(6+83*i,9,76,237,i===2?'#3c3731':'#ab8256');
    }else{
      gradient(outer?'#23373a':'#302c30',outer?'#7a9798':'#72685b');
      for(let i=0;i<4;i++){
        g.beginPath();g.moveTo(82*i,40);g.lineTo(82*i+38,40);
        g.lineTo(82*i-34,198);g.lineTo(82*i-72,198);g.fillStyle='#cadeea21';g.fill();
      }
    }
    for(let i=0;i<4;i++)rect(i*82+1,0,7,256,night?'#000':w);
    for(const y of [0,51,243])rect(0,y,256,10,night?'#000':w);
  }
  if(k===2 || k===3){
    gradient(k===2?'#148a99':'#2facb6',k===2?'#42c3cb':'#54d4c5');
    // Diffuse glints across the tiled floor. Keep both basins in metre scale.
    const {sin,cos}=Math;
    for(let i=-3;i<=36;i++){
      const p=(j,s)=>[8*j+sin(.42*j+i)*1.16,8*i+cos(j*.67+.66*i)*(s===0?1.25:5.48)];
      for(let q=0;q<2;q++){
        g.beginPath();
        for(let j=-1;j<=34;j++)g.lineTo(...p(j,q));
        g.strokeStyle=q===0?'#15597469':'#d8ffeb86';g.lineWidth=q===0?1.72:2.41;g.stroke();
      }
      line(i*8,0,i*8+sin(i*.2)*13,256,'#fbfff255',2.1);
    }
    for(let i=0;i<91;i++){
      const x=i*31%246,y=i*73%253;
      line(x,y,x+4+3*sin(i),y+cos(i*5)*2,'#e5fff4ac',3.5);
    }
  }
  if(k===4){
    rect(0,0,256,256,'#f5f1dd');
    for(let i=0;i<21;i++)rect(i*12+4,37,5,184,'#819590');
    for(const y of [12,238])rect(0,y,256,5,'#a2977e');
  }
  if(k===5){
    rect(0,0,256,256,'#c3a78c');
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const x=i*42.667,y=j*42.667;
      rect(x+1,y+1,40,40,['#f3e6cc','#efe0bc','#f5e7c9'][(i*7+j*5)%3]);
      line(x+12,y+25,x+20,y+33,'#fffbec',4);
      line(x+20,y+33,x+35,y+18,'#fffbec',4);
    }
  }
  if(k>=7 && k<=9){
    const letter='장천원'[k-7];
    rect(0,0,256,256,'#faf8e5');
    ring(128,128,108,'#d2c4a7',8);
    g.font='900 155px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#a53828';g.fillText(letter,127,136,158);
  }
  if(k===10){
    // Banded terracotta columns.
    rect(0,0,256,256,'#b76a46');
    for(const y of [0,221]){
      rect(0,y,256,34,'#ede2ce');
      rect(0,y+18,256,5,'#9e674e');
    }
    for(let i=1;i<6;i++)rect(0,i*30+25,256,2,'#864c36');
  }
  if(k===11){
    rect(0,0,256,256,'#eebfa3');
    for(const [i,c] of ['#efeddf','#2d89bb','#c53737','#eeae49'].entries()){
      ring(128,128,71,c,32,i*Math.PI/2-Math.PI,(i-1)*Math.PI/2);
    }
  }
  if(k===12){
    rect(0,0,256,256,'#edc3ac');
    for(let i=0;i<3;i++){
      rect(0,i*96,256,44,'#faf6e9');
      ring(i%2?48:171,i*93+33,26,'#5487a2',7);
    }
  }
  if(k===13){
    gradient('#abc4de','#7f9db1');
    for(let i=0;i<155;i++){
      const x=(i*43+5*Math.cos(i))%257,y=i*89%256;
      line(x,y,x+19*Math.sin(i*5),y+4,'#e9fffd35',7);
    }
    for(let i=1;i<3;i++)rect(i*85,0,2,256,'#506978');
    for(let i=1;i<7;i++)rect(0,i*37,256,1.5,'#637989');
  }
  if(k===14)rect(0,0,256,256,night?'#f5d694':'#fff6d5');
  if(k===15){
    rect(0,0,256,256,'#d2d7d7');
    for(let i=0;i<12;i++)rect(i*21,0,3,256,'#9fa9ab');
    for(let i=0;i<6;i++)rect(0,i*42,256,3,'#bac6c9');
  }
  return true;
}
paintHeritage.compact=true;
