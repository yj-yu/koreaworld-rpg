// Rough granite masonry, runoff on cast concrete and cold steel.
// Standard cells 10 through 13 double as thin strips of bridge lighting.
export function paintHeritage(g,cell,lamps){
  if(cell<7||cell>13)return false;
  const fill=(color,x=0,y=0,w=256,h=256)=>{
    g.fillStyle=color;
    g.fillRect(x,y,w,h);
  };
  if(cell>=10){
    const emit=['#ffe681','#f64b32','#568afb','#ffefd2'];
    fill(lamps?emit[cell-10]:'#dddaca');
    if(!lamps){
      fill('#655f54',0,0,256,23);
      fill('#acaeab',0,211,256,45);
    }
    return true;
  }
  if(lamps)return true;
  let seed=734+cell;
  const rnd=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  if(cell===7){
    fill('#8e8f8c');
    for(let row=0;row<10;row++){
      const y=25.6*row;
      for(let x=row%2?-27:0;x<255;){
        const w=33+24*rnd(),v=193+Math.floor(49*rnd());
        fill('#ababab',x+1,y+1,w-1,24.2);
        fill('rgb('+v+','+(v-2)+','+(v-9)+')',x+1,y+1,w-1.2,22.2);
        fill('#fff5',x+3,y+1,w-6,1.7);
        for(let k=0;k<8;k++)fill('#44382820',x+2+rnd()*(w-6),y+2+rnd()*19,2+rnd()*2,1+rnd()*2);
        x+=w;
      }
    }
  }else if(cell===8){
    fill('#f2ede7');
    for(let row=0;row<4;row++){
      const y=64*row;
      fill('#9a8a78',0,y,256,1.8);
      fill('#fff8',0,y+2,256,1);
      for(let x=18;x<256;x+=53){
        fill('#6457445c',x,y+13,2.5,3);
        fill('#6457445c',x,y+46,2.5,3);
      }
    }
    for(let i=0;i<168;i++){
      const x=rnd()*256,y=rnd()*23,len=35+176*rnd();
      fill(i%3?'#3729260d':'#7a533620',x,y,1+6*rnd(),len);
      fill('#50413a11',x+1,y,1+2*rnd(),len*.72);
    }
  }else{
    fill('#ebedef');
    for(const y of [7,225]){
      fill('#59564f80',0,y+12,256,14);
      fill('#fdfcf9',0,y+8,256,9);
    }
    for(const y of [54,202])for(let x=24;x<256;x+=52){
      for(const [dx,dy,r,c] of [[1,6,10,'#68686a'],[0,0,9,'#bdc7c9'],[-2,-4,5,'#f5fcff']]){
        g.fillStyle=c;
        g.beginPath();
        g.arc(x+dx,y+dy,r,0,2*Math.PI);
        g.fill();
      }
    }
  }
  for(let i=0;i<1324;i++)fill(i%3?'#503c2814':'#fff4',rnd()*256,rnd()*256,1+rnd(),1+rnd());
  return true;
}
