// Openwork on the lintels and the long stone reliefs is drawn once for
// this pair of halls. The inscribed board is a sign on the 3D facade.
function carved(g,cell){
  const long=cell===6, wide=cell===7||cell===9;
  const width=long?91:wide?565:256;
  g.save();
  g.scale(256/width,1);
  g.translate(width/2,128);
  const blade=(x,y,w,h,a)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,2*Math.PI);g.fill();
  };
  function bloom(x,y,r,n){
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n;
      blade(x+.61*r*Math.cos(a),y+.61*r*Math.sin(a),r*.42,r*.24,a);
    }
    blade(x,y,r*.33,r*.33,0);
  }
  function pattern(){
    if(long){
      for(const s of [-1,1]){
        g.beginPath();g.moveTo(s*4,124);
        g.bezierCurveTo(-s*53,64,s*48,-38,-s*17,-103);g.stroke();
        for(let k=0;k<6;k++)blade(s*(18+6*Math.cos(k)),107-32*k,7,15,-s*.69);
      }
      for(const [x,y,r]of [[0,71,18],[12,24,19],[-16,-21,16],[5,-56,14],[-15,-96,11]])bloom(x,y,r,5);
    }else{
      bloom(0,0,wide?74:80,8);
      g.beginPath();g.arc(0,0,92,0,2*Math.PI);g.stroke();
      if(wide)for(const s of [-1,1]){
        g.beginPath();g.moveTo(s*46,79);
        g.bezierCurveTo(s*125,83,s*174,-47,s*252,-80);g.stroke();
        for(let j=0;j<3;j++){
          blade(s*(105+j*46),25-j*41,43-j*6,17,-s*2.07);
          blade(s*(143+j*48),51-j*31,37-j*3,14,-s*.16);
        }
        if(cell===7)bloom(s*225,-42,38,5);
      }
    }
  }
  for(const [n,c]of [[1,'#a69d8d'],[-1,'#fffef9'],[0,'#ece9df']]){
    g.save();g.fillStyle=g.strokeStyle=c;g.lineWidth=long?3:8;
    g.translate(n*(long?2:5),n*(long?1.7:7));pattern();g.restore();
  }
  g.restore();
}
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  // In the absence of published opening hours, leave the galleries dark.
  if(lamps)return true;
  if(cell<=3){
    const transom=cell===3;
    const paint=g.createLinearGradient(0,0,0,256);
    paint.addColorStop(0,transom?'#5e7c88':'#23323a');
    paint.addColorStop(.48,transom?'#93adb4':'#394c55');
    paint.addColorStop(1,transom?'#78959e':'#182429');
    box(0,0,256,256,'#9d9d94');
    box(6,7,244,241,paint);
    if(!transom){
      box(8,181,240,48,'rgba(96,108,103,.24)');
      box(8,186,240,4,'#2f3b39');
      box(8,221,240,5,'#34423e');
    }
    if(cell!==3){
      const many=cell===2;
      for(const i of many?[73,175]:[124]){
        box(i-2,0,13,256,'#787e79');box(i,0,8,256,'#cdd4d2');
      }
      if(many)box(0,66,256,9,'#bac4bf');
    }
    box(0,245,256,8,'#dbdcd7');
  }else if(cell===4){
    box(0,0,256,256,'#361f15');
    for(const start of [5,129]){
      box(start,3,122,251,'#85432a');
      for(let i=0;i<60;i++){
        const tone=Math.sin(i*112.7+start)*.09+.094;
        box(start+i*2,3,1.7,246,'rgba(36,8,0,'+tone+')');
      }
      for(const [y,h]of [[18,153],[182,51]]){
        box(start+14,y-1,95,h+1,'#532b1e');box(start+15,y+1,94,h,'#ad6840');
        box(start+18,y+4,87,h-6,'#6c331e');box(start+22,y+8,80,h-14,'#82412a');
      }
    }
  }else if(cell===5||cell===11){
    box(0,0,256,256,'#411e14');box(4,8,248,240,'#613921');
    if(cell===5){
      g.save();g.scale(1,3);
      g.textAlign='center';g.textBaseline='middle';
      g.font='bold 28px "Noto Serif KR","Noto Serif CJK KR",serif';
      g.fillStyle='#301b0b';g.fillText('청산리혁명사적관',129,44,235);
      g.fillStyle='#efd299';g.fillText('청산리혁명사적관',128,42,235);
      g.restore();
    }else {
      // The small annex tablet cannot be read in the photograph.
      for(const [y,w]of [[60,188],[115,158],[169,127]])box(128-w/2,y,w,12,'#a28862');
    }
  }else if(cell===12){
    box(0,0,256,256,'#164b87');
    box(0,41,256,174,'#efeee5');box(0,49,256,158,'#bb2837');
    g.save();g.translate(87,128);g.scale(.5,1);
    g.beginPath();g.arc(0,0,60,0,2*Math.PI);g.fillStyle='#fff9e9';g.fill();
    g.beginPath();
    for(let j=0;j<10;j++){
      const a=Math.PI*(j/5-.5),r=j%2?24:56;
      g.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    g.closePath();g.fillStyle='#bb2837';g.fill();
    g.restore();
  }else if(cell>=13){
    const grass=cell===15;
    box(0,0,256,256,grass?'#e8efdb':'#f8f6f2');
    let seed=1942;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    for(let i=0;i<(grass?2200:670);i++){
      const c=rnd()<.7?'rgba(57,65,48,.12)':'rgba(255,255,255,.32)';
      box(rnd()*256,rnd()*256,grass?2:1.6,grass?5:1.8,c);
    }
    if(!grass) {
      box(0,0,3,256,'#c5c4c1');box(252,0,4,256,'#d3d1c9');
      if(cell===13)box(0,0,256,4,'#c3c1bc');
      box(0,cell===13?252:231,256,cell===13?4:25,'#e8e6df');
    }
  }else{
    box(0,0,256,256,'#b4ac9d');box(4,5,248,247,'#e1dfd7');
    carved(g,cell);
  }
  return true;
}
