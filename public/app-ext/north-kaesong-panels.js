// The three panels share one sheet. Dimensions here are in source pixels.
// On the frames the blank texel must stay white even through the mip chain.
export const blank=[381,240,0,0];
export const panels=[
  [4,8,148,206],
  [157,8,173,206],
  [335,8,148,206]
];

const white='#fffef1';
function line(g,colour,width,pts){
  g.beginPath();
  for(const [x,y] of pts)g.lineTo(x,y);
  g.strokeStyle=colour;g.lineWidth=width;g.stroke();
}
function fill(g,colour,pts){
  g.beginPath();
  for(const [x,y] of pts)g.lineTo(x,y);
  g.fillStyle=colour;g.fill();
}
function legend(g,word,x,y,w,size,ink=white){
  g.fillStyle=ink;
  g.font='bold '+size+'px "Noto Sans CJK KR",sans-serif';
  g.fillText(word,x,y,w);
}
function limit(g,x,speed,blue){
  const disc=(r,c)=>{
    g.beginPath();g.arc(x,113,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  disc(28.5,white);
  disc(26.5,blue?'#174c92':'#c2211a');
  if(!blue)disc(21.6,white);
  legend(g,speed,x,113,blue?43:38,29,blue?white:'#182827');
}

function safe(g){
  for(let k=0;k<4;k++)legend(g,'안전운행'[k],43+70*k,42,55,46);
  for(let y=62;y<202;y+=13)line(g,white,3,[[148,y],[148,y+7]]);
  for(const [x,top,min] of [[80,'120','100'],[216,'100','80']]){
    limit(g,x-30,top,false);
    limit(g,x+30,min,true);
    fill(g,white,[[x-28,155],[x-6,171],[x-6,151],[x+6,151],
      [x+6,171],[x+28,155],[x+28,170],[x,191],[x-28,170]]);
  }
}

function exit(g){
  legend(g,'서',118,34,53,47);
  legend(g,'울',186,34,53,47);
  legend(g,'82',253,49,59,40);
  legend(g,'km',305,53,45,28);
  legend(g,'개',68,117,57,45);
  legend(g,'성',136,117,57,45);
  legend(g,'KAESONG',101,149,117,24);
  legend(g,'2',85,178,36,32);
  legend(g,'km',121,182,52,26);
  // The ramp leaves to the right, turns back over the carriageways
  // and continues left towards town. Preserve the break at the bridge.
  line(g,white,12,[[247,129],[247,196]]);
  fill(g,white,[[240,88],[253,88],[253,109],[240,109]]);
  fill(g,white,[[237,90],[246,71],[256,90]]);
  const loop=[[247,174],[269,174]];
  for(let i=0;i<=15;i++){
    const a=i*Math.PI/15;
    loop.push([270+27*Math.sin(a),147+27*Math.cos(a)]);
  }
  loop.push([212,120]);
  line(g,white,10,loop);
  fill(g,white,[[220,111],[195,120],[220,129]]);
}

function tomb(g){
  legend(g,'왕건왕릉',147,43,252,55);
  legend(g,'MAUSOLEUM   OF',142,85,225,28);
  legend(g,'KING   WANGGON',166,112,219,26);
  legend(g,'6',149,167,55,55);
  legend(g,'km',220,172,77,36);
  fill(g,white,[[25,183],[39,133],[89,133],[74,149],[57,149],
    [91,182],[79,193],[46,161],[43,172],[25,183]]);
}

export function directionPaint(T){
  const c=document.createElement('canvas');
  c.width=1024;c.height=256;
  const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  for(const [i,[u,y,w,h]] of panels.entries()){
    const x=2*u,W=2*w,tone=['#176358','#1b7765','#703d2e'][i];
    g.save();g.translate(x,y);
    g.fillStyle=tone;g.fillRect(-4,-5,W+8,h+10);
    line(g,white,3.25,[[6,6],[W-6,6],[W-6,h-6],[6,h-6],[6,6],[10,6]]);
    [safe,exit,tomb][i](g);
    // Sun bleaching at the upper seam, narrow drips below bolt heads.
    for(let j=0;j<39;j++){
      g.fillStyle='rgba(255,249,231,'+(.081-j*.002)+')';
      g.fillRect(1,j,W-2,1);
    }
    for(const xx of [13,W-13])for(const yy of [13,h-13]){
      g.fillStyle='#061d2022';g.fillRect(xx-1,yy,2,14);
      g.fillStyle='#0f1617';g.fillRect(xx-1,yy-1,3,3);
      g.fillStyle='#d1d8c7';g.fillRect(xx-2,yy-2,3,3);
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
