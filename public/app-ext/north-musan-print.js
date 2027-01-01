// Local prints for the ceramic panels, winter sky, enamel letters,
// three illustrated film bills and the stock in the shop.
export const paper=[490,292,0,0],tiles=[4,4,91,88],ribs=[104,4,63,88];
export const glass=[176,4,331,88],nameplate=[280,105,226,49];
export const county=[456,263,50,18],film=[456,172,50,36],cloth=[382,171,66,37];
export const sky=[178,170,194,82],aisle=[382,219,124,33];
export const groceries=[4,263,222,53],floor=[237,263,105,53];
export const seed=[456,298,50,19];
export const treads=[351,263,97,53];

export function* print(T){
  const card=document.createElement('canvas');
  card.width=512;card.height=320;
  const g=card.getContext('2d');
  function rect(ink,x,y,w,h){
    g.fillStyle=ink;g.fillRect(x,y,w,h);
  }
  function disc(ink,x,y,r){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);
    g.fillStyle=ink;g.fill();
  }
  function poly(ink,a){
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.fillStyle=ink;g.fill();
  }
  function type(s,x,y,w,h,ink){
    g.font='900 '+h+'px "Noto Sans CJK KR", sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=ink;g.fillText(s,x,y,w);
  }
  function slope(x,y,w,h,a,b){
    const ramp=g.createLinearGradient(x,y,x,y+h);
    ramp.addColorStop(0,a);ramp.addColorStop(1,b);
    rect(ramp,x,y,w,h);
  }
  rect('#fff',0,0,512,320);
  // Narrow cream tiles with a light lip on the top and right edge.
  rect('#8e7c74',1,1,98,95);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const x=2+i*12,y=2+j*23.4;
    rect('#fff5e6',x,y,11.43,22.56);
    rect((j*9+i*19)%7===1?'#eee2d2':'#f5e9dd',x,y+.75,10.87,21.45);
  }
  rect('#beafad',101,1,69,95);
  for(let i=0;i<14;i++){
    rect('#f9eeee',101+5*i,2,4.5,93);
    rect('#efe6e2',101+5*i,3,3.62,92);
  }
  // A single strip of sky for the curved wall. Panes look out at
  // different parts of the ridge and the low blocks across the road.
  slope(173,1,338,95,'#6c9ac4','#f3eddf');
  for(let x=173;x<=510;x++){
    const y=52+7*Math.cos(x*.033)+4*Math.sin(x*.082)+Math.sin(x*.431);
    rect('#a0aec0',x,y,1,96-y);
    rect('#688397',x,y+3+4*Math.sin(x*.045),1,88-y);
    rect('#4b6676',x,65+3*Math.sin(x*.13),1,26);
  }
  for(let i=0;i<8;i++){
    const x=175+i*45,y=61+(i*7)%14;
    rect(i%2?'#9baab0':'#b6bfc1',x,y,38,25);
    rect('#577081',x-2,y,41,2);
    for(let j=0;j<7;j++){
      for(let k=0;k<3;k++)rect(k===1&&j===3?'#f1c983':'#485e70',x+1.5+j*5,y+4+k*6,2.6,3.7);
    }
  }
  rect('#39495e',173,89,338,7);
  for(const x of [195,222,290,318,407,439]){
    poly('#e5f9ff30',[x,95,x+26,1,x+35,1,x+9,95]);
  }
  yield;
  for(const [i,s] of [...'종합상업구'].entries()){
    const x=2+55*i;
    rect('#112347',x,103,51,53);
    rect('#1b3761',x+1.5,104,48,48);
    type(s,x+26,129,46,45,'#111622');
    type(s,x+25,126,46,45,'#ffdb36');
    for(let j=0;j<48;j++)rect('#6691bd',x+2+j,151+Math.sin(j*.41),1,1.7);
  }
  rect('#8a3230',278,102,232,56);
  for(let i=0;i<24;i++){
    rect('#af493f',278+i*9.7,103,6.9,54);
    rect('#c25b4b',278+i*9.7,103,1.24,54);
  }
  for(const [j,s] of [...'종합봉사소'].entries()){
    const x=303+j*45;
    type(s,x+2,134,41,39,'#301f2d');
    type(s,x,130,41,39,'#fff8f2');
  }
  rect('#893630',453,260,57,24);
  type('무산군',482,274,48,16,'#1f1f26');
  type('무산군',481,272,48,16,'#fffdf6');
  rect('#4c2321',453,169,57,42);
  type('영화관',481,189,47,25,'#ffc249');
  rect('#2b8493',380,216,129,39);
  rect('#f6f7fa',382,218,124,17);
  type('2',444,225,22,17,'#297080');
  type('위생용품',444,243,92,16,'#f8fcfa');
  const field='#bc2d3c';
  rect('#184072',380,169,70,41);
  rect('#fff',380,175,70,29);rect(field,380,176.5,70,26);
  disc('#fff',403,189.5,10.9);
  const star=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?4.1:10.4;
    star.push(403+r*Math.sin(a),189.5-r*Math.cos(a));
  }
  poly(field,star);
  yield;
  // Three original posters and a landscape on the screen.
  for(let i=0;i<4;i++){
    const large=i===3,x=large?176:2+57*i,w=large?198:53;
    const a=['#173645','#7f2626','#102746','#6fadd2'][i];
    const b=['#edbc68','#f7b85a','#9895ba','#f2cb90'][i];
    const horizon=214+2*i;
    slope(x,167,w,86,a,b);
    disc(i===2?'#e2eaff':'#fff3bb',x+.69*w,horizon-18,i===3?10:7);
    for(let j=0;j<3;j++){
      for(let u=0;u<w;u++){
        const v=horizon+6*j+8*Math.sin(18*u/w+2.5*j+i)+3*Math.sin(43*u/w);
        rect(['#697284','#354755','#202738'][j],x+u,v,1,253-v);
        if(j===2&&u>.48*w)rect('#f9c678',x+u,v+5,1,(u*37)%7===3?2:0);
      }
    }
    if(large){
      slope(x,235,w,18,'#ee9967','#385886');
      for(let j=0;j<21;j++)rect('#ffe89ea8',x+131+8*Math.sin(j*3),235+j*.75,11+j*.3,.69);
    }else{
      type(['먼 길','새벽','별밤'][i],x+26,181,46,18,'#fff2cd');
      for(let t=0;t<3;t++)rect('#d9c6ac',x+9+2*t,241+2.2*t,36-4*t,.76);
    }
    yield;
  }
  rect('#4f504b',2,261,227,58);
  for(let i=0;i<27;i++)for(let j=0;j<3;j++){
    const x=3+i*8.3,y=262+j*19;
    const hue=['#3c9175','#e4bc5a','#b56446','#bcc69b','#90c3c9'][(Math.floor(i/4)+2*j)%5];
    rect(hue,x,y+2,7.43,12);
    rect('#f8e9d5',x,y+4,7,4.6);
    rect('#4f5766',x+1,y+5,4,1.6);
    rect('#eedac0',x-1,y+15,9,2.6);
  }
  rect('#b4b2a9',233,260,113,59);
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    rect((i+j)%5?'#e4e3d8':'#e7e6dc',234+14*i,261+14.5*j,13.4,13.9);
  }
  rect('#524748',349,261,103,58);
  for(let i=0;i<14;i++){
    rect('#9b6c4d',350+7.28*i,262,5.78,57);
    rect('#b07c58',350+7.28*i,262,1.2,57);
  }
  // A sunflower on the face of each bottle. Leave the unprinted
  // patch above this label for the flat colours on the building.
  rect('#ffefc2',453,296,57,24);
  rect('#428471',454,298,54,3);
  rect('#488755',454,312,54,6);
  rect('#ba3723',454,315,54,2);
  for(const x of [459,491])for(let j=0;j<3;j++)
    rect(j?'#a45835':'#693324',x,303+j*3,j===1?11:9,1.6);
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    disc('#eea51d',481+Math.cos(a)*6,307+Math.sin(a)*6,2.48);
  }
  disc('#843721',481,307,4.36);
  const map=new T.CanvasTexture(card);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
