// Weathering follows the waterline. Keep the warm joints on the quay
// and the cold blue window reflections on different parts of one sheet.
export const coping=[5,5,120,80],rubber=[5,97,118,25],wall=[135,5,165,55];
export const glass=[133,69,74,54],nets=[217,69,83,53],sign=[314,4,188,55];
export const grate=[312,70,94,48],rock=[419,70,72,51],white=[504,111,0,0];

// Paint the two lines above the round stair at a fixed size on every
// device. Each pair gives one point on the letter's 10 by 10 grid.
const strokes={
  신:'202205 2245 8086 171989',포:'1181 3135 6165 1585 4549 0999',시:'212407 2447 8089',
  바:'01084841 0444 7079 7494',다:'41010848 7079 7494',
  가:'01414527 7079 7494',양:'103041433414030110 7075 7191 7393 266677786929181726',
  식:'202205 2245 8085 178789',사:'212407 2447 7079 7494',
  업:'103041433414030110 8085 5383 16197976 1777',소:'414306 4386 4649 0999',
};

function letters(g,text,x,y,d,h){
  g.strokeStyle='#345874';
  g.lineWidth=1.57;
  g.beginPath();
  for(const glyph of text){
    for(const row of strokes[glyph].split(' ')){
      for(let i=0;i<row.length;i+=2){
        const a=x+row[i]*d*.084,b=y+row[i+1]*h/9;
        if(i)g.lineTo(a,b);else g.moveTo(a,b);
      }
    }
    x+=d;
  }
  g.stroke();
}

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=128;
  const g=page.getContext('2d');
  function fill(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(x,y,w,h);
  }
  function stripe(y,h,...col){
    const f=g.createLinearGradient(0,y,0,y+h);
    col.forEach((c,i)=>f.addColorStop(i/(col.length-1),c));
    return f;
  }
  let state=813;
  const rand=()=>((state=state*16807%2147483647)-1)/2147483646;
  fill(0,0,512,128,'#ffffff');
  fill(0,0,129,90,'#c8c4b9');
  for(let i=0;i<520;i++)fill(1+rand()*121,1+rand()*85,.27+rand()*3,.84,i%2?'#8d7e622f':'#f1e4c64f');
  for(const x of [4,65,124]){
    fill(x-1,1,1,88,'#8f8b8362');fill(x,1,.795,88,'#ddd9cc');
  }
  for(const y of [4,45,84])fill(1,y,126,1,'#78726965');
  fill(0,93,128,35,'#232c2e');
  for(let i=0;i<2;i++)fill(5+59*i,93,29.45,35,'#e0ad35');
  fill(131,0,174,64,stripe(4,56,'#9c9380','#c5bfb3','#b6b4a7','#868a75','#505d54','#3f4d50'));
  for(let i=0;i<352;i++){
    const h=rand()**2*31;
    fill(134+rand()*165,4,.5+rand()*2,h,i%4?'#72533226':'#f6edc032');
  }
  for(let i=0;i<4;i++)fill(135+41*i,0,.97,63,'#59544078');
  fill(130,65,81,62,stripe(67,56,'#31506c','#6388a4','#89a6ba','#577486','#364e63'));
  for(let i=0;i<3;i++){
    fill(135+i*24,70,9,48,i%2?'#f6faff25':'#30405735');
    fill(135+i*24,110,16,10+i*2,'#33495764');
  }
  for(const x of [133,157,182,206]){
    fill(x-1,67,1.8,58,'#243a4a');fill(x+.5,69,1,54,'#c3cfd7');
  }
  for(const y of [69,82,119])fill(133,y,74,1.4,'#dbe4e7');
  yield;
  fill(214,65,91,62,'#477573');
  for(let i=0;i<260;i++)fill(216+rand()*82,66+rand()*55,4.5,1,i%2?'#1f3f3c82':'#6a9084a3');
  g.strokeStyle='#b4b78f';
  g.lineWidth=.77;g.beginPath();
  for(let i=217;i<300;i+=10){
    const r=Math.min(300-i,54);
    g.moveTo(i,68);g.lineTo(i+r,68+r);
    g.moveTo(i,122);g.lineTo(i+r,122-r);
  }
  for(let i=78;i<122;i+=10){
    g.moveTo(216,i);g.lineTo(338-i,122);
    g.moveTo(216,190-i);g.lineTo(338-i,68);
  }
  g.stroke();
  fill(310,0,199,63,'#ece7d7');
  letters(g,'신포시',378,9,21,16);
  letters(g,'바다가양식사업소',322,32,22,18);
  fill(309,66,101,58,'#667375');
  for(let i=0;i<9;i++)fill(311,68+i*6,97,3,'#a9ada6');
  fill(415,66,81,61,'#9c9887');
  for(let i=0;i<244;i++)fill(417+rand()*73,67+rand()*56,3,2,i%3?'#76746262':'#d0bda084');
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return map;
}
