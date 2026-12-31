// Everything that is lit or lettered in the cabin, painted on one texture: seat screens, overhead monitors, exit signs, row numbers.
// The map and the flight page show the real flight. The coastline is a rough hand-drawn outline.
import {rows} from './cabin.js';
import {airports} from './layout.js';

// Laid out on this grid and drawn at 70 % to keep the texture near 2 MB.
const W=1024,H=784,scale=.7;
const cells={map:[0,0,512,288],info:[512,0,512,288],film:[0,288,512,288],wide:[512,288,512,118],exit:[512,406,256,96],belt:[768,406,128,68],off:[904,410,40,40]};
for(let i=0;i<rows*2;i++)cells['row'+(i>>1)+(i%2?'R':'L')]=[i%10*102,580+Math.floor(i/10)*40,102,40];
const inset=1.5;
export const cell=name=>{
  const [x,y,w,h]=cells[name];
  return [(x+inset)/W,(y+inset)/H,(x+w-inset)/W,(y+h-inset)/H];
};
const coast=[[126.6,37.8],[126.6,37.4],[126.8,37.0],[126.3,36.8],[126.5,36.4],[126.6,36.0],[126.5,35.6],[126.3,35.1],[126.3,34.6],[126.6,34.35],[127.2,34.5],
  [127.7,34.65],[128.2,34.85],[128.8,35.05],[129.2,35.2],[129.45,35.6],[129.4,36.05],[129.45,36.7],[129.35,37.1],[128.95,37.75],[128.4,38.4],[127.6,38.3],[127.0,38.15]];
const jeju=[[126.17,33.32],[126.3,33.47],[126.6,33.55],[126.93,33.5],[126.85,33.35],[126.5,33.23]];
// The rightmost 176 px of the 512 px page belong to telemetry. Leave
// room on all four sides for the full airport codes at the route ends.
const longitude=x=>126.978+x/88237, latitude=z=>37.5665-z/110950;
const mapX=lon=>168+(lon-127.8)*58, mapY=lat=>144-(lat-35.75)*49;

// Controls, prompt and overhead lamps use one signal.
export const beltOn=stage=>stage==='roll'||stage==='climb'||stage==='approach'||stage==='land';

function phase(stage,ko){
  switch(stage){
    case 'release': return ko?'탑승교 분리':'Bridge disconnect';
    case 'push': return ko?'항공기 후진':'Pushback';
    case 'taxi': return ko?'활주로로 이동':'Taxi to runway';
    case 'roll': return ko?'이륙':'Takeoff';
    case 'climb': return ko?'상승':'Climb';
    case 'cruise': return ko?'순항':'Cruise';
    case 'approach': return ko?'착륙 접근':'Approach';
    case 'land': return ko?'착륙':'Landing';
    case 'arrive': return ko?'탑승구로 이동':'Taxi to gate';
    case 'dock': return ko?'탑승교 연결':'Docking';
    default: return ko?'비행 정보':'Flight';
  }
}

export function cabinScreens(T) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const c=canvas.getContext('2d');
  c.scale?.(canvas.width/W,canvas.height/H);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const english=()=>document.documentElement?.lang==='en';
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const text=(s,x,y,size,col='#fff',align='left',max)=>{c.font='bold '+size+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,max);};
  const page=(name,draw)=>{const [x,y,w,h]=cells[name];c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore();};
  page('off',(w,h)=>box(0,0,w,h,'#07090c'));
  page('exit',(w,h)=>{box(0,0,w,h,'#0d7a45');box(5,5,w-10,h-10,'#12a55d');text('비상구',w/2,h*.36,38,'#fff','center');text('EXIT',w/2,h*.74,30,'#fff','center');});
  const lamps=on=>page('belt',(w,h)=>{
    box(0,0,w,h,'#10151a');
    c.strokeStyle='#ffb347';c.lineWidth=5;c.beginPath();c.arc(32,h/2,17,0,7);c.stroke();
    text('/',32,h/2,30,'#ffb347','center');box(20,h/2-2,24,5,'#ffb347');
    const color=on?'#ffd267':'#35404a';
    box(76,h/2+4,34,8,color);box(76,h/2-14,12,22,color);box(96,h/2-6,16,8,color);
  });
  for(let i=0;i<rows;i++)for(const s of 'LR')page('row'+i+s,(w,h)=>{
    box(0,0,w,h,'#e9e7e0');
    const letters=i<2?(s==='L'?'A':'F'):i<5?(s==='L'?'A C':'D F'):s==='L'?'ABC':'DEF';
    text(i+1,w*.27,h/2+1,28,'#222b35','center');text(letters,w*.7,h/2+1,18,'#4b5763','center');
  });
  function film() {
    page('film',(w,h)=>{
      const ko=!english();
      box(0,0,w,h,'#0b1220');text(ko?'영화':'Movies',22,30,26);text(ko?'음악':'Music',120,30,20,'#7f91a6');text(ko?'게임':'Games',210,30,20,'#7f91a6');
      const art=[['#e08b5a','#5b2c3a'],['#4aa3a2','#123a52'],['#d9c06a','#6b5524'],['#8c79c9','#2b2350'],['#d06a7a','#3b1a2c'],['#6fae6a','#1e3d2c'],['#7fb2e0','#20405f'],['#c9c4b8','#4b4740']];
      art.forEach(([a,b],i)=>{
        const x=20+i%4*121,y=56+(i>>2)*114,g=c.createLinearGradient(x,y,x+60,y+104);
        g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(x,y,110,104);
        c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.arc(x+25+i*13%60,y+30,13,0,7);c.fill();
        c.fillStyle='rgba(8,12,20,.55)';c.beginPath();c.moveTo(x,y+104);c.lineTo(x+30+i*7,y+58);c.lineTo(x+70,y+84);c.lineTo(x+110,y+62);c.lineTo(x+110,y+104);c.fill();
      });
    });
  }
  let key,wait=0,lang,lit,lastFrom,lastTo;
  let sampleRide,sampleTime,sampleX,sampleZ,shownAt,shownSpeed;
  // Read the ride at display cadence. Only belt changes need to preempt
  // the timer, even when the countdown still shows the same second.
  function update(ride,pos,speed,dt) {
    const stage=ride?.stage,on=beltOn(stage);
    if((wait-=dt)>0&&on===lit)return;
    wait=1;
    const run=ride?.run,from=ride?.field,total=ride?.route?.duration,ko=!english();
    const left=total!=null&&!ride.manual?Math.max(0,total-ride.elapsed):null;
    // The pilot sends attitude in the speed slot. Sample horizontal travel
    // only at the atlas refresh rate, dropping gaps after a hidden cabin.
    if(ride?.manual){
      const now=performance.now(),seconds=(now-sampleTime)/1000;
      if(sampleRide===ride&&!ride.canExit&&seconds>0&&seconds<=3){
        const ground=Math.hypot(pos.x-sampleX,pos.z-sampleZ)/seconds;
        // A position correction can move a passenger across the map.
        if(ground<400)speed=ground;
      }
      sampleRide=ride;sampleTime=now;sampleX=pos.x;sampleZ=pos.z;
    }else sampleRide=null;
    const lon=longitude(pos.x),lat=latitude(pos.z),alt=Math.round(pos.y/10)*10,kmh=Math.round(speed*3.6);
    const mins=left==null?null:Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0');
    // Match the precision of the map marker and the printed coordinates.
    const location=ride?.manual
      ? `${Math.round(mapX(lon))},${Math.round(mapY(lat))},${lon.toFixed(1)},${lat.toFixed(1)}`
      : `${lon.toFixed(2)},${lat.toFixed(2)}`;
    // Starting and stopping repaint immediately. Otherwise share the next
    // position or altitude refresh, with a ten-second limit at taxi speed.
    const motion=ride?.manual?kmh>0:kmh;
    const now=`${ko},${stage},${run?.number},${mins},${alt},${motion},${location}`;
    const stale=ride?.manual&&kmh!==shownSpeed&&sampleTime-shownAt>=10000;
    if(!stale&&now===key&&lastFrom===from?.code&&lastTo===run?.dest?.code)return;
    shownAt=sampleTime;shownSpeed=kmh;
    lastFrom=from?.code;
    lastTo=run?.dest?.code;
    key=now;
    if(lit!==on){lamps(on);lit=on;}
    if(lang!==ko){lang=ko;film();}
    const name=a=>!a?'':ko?a.name.replace('국제','').replace('공항',''):a.en;
    const to=run?.dest,start=from;
    page('map',(w,h)=>{
      box(0,0,w,h,'#12395c');
      function trace(line){
        c.beginPath();
        for(let i=0;i<line.length;i++){
          const x=mapX(line[i][0]),y=mapY(line[i][1]);
          if(i)c.lineTo(x,y);else c.moveTo(x,y);
        }
        c.closePath();c.fillStyle='#5d8a5c';c.fill();
        c.strokeStyle='#cfe3bd';c.lineWidth=1.5;c.stroke();
      }
      trace(coast);trace(jeju);
      c.fillStyle='#e8eef4';
      for(const a of airports){
        const x=mapX(longitude(a.x??a.terminals[0].x));
        const y=mapY(latitude(a.z??a.terminals[0].z));
        c.beginPath();c.arc(x,y,2.4,0,7);c.fill();
      }
      const x=mapX(lon),y=mapY(lat);
      if(start){
        const a=start.terminals[0],b=to?.terminals?.[0];
        const ax=mapX(longitude(a.x)),ay=mapY(latitude(a.z));
        c.lineWidth=3;c.strokeStyle='#ffd267';
        c.beginPath();c.moveTo(ax,ay);c.lineTo(x,y);c.stroke();
        // Keep both codes outside the segment, including westbound trips.
        const west=b&&b.x<a.x;
        if(b){
          const bx=mapX(longitude(b.x)),by=mapY(latitude(b.z));
          c.setLineDash([6,6]);c.strokeStyle='#fff';
          c.beginPath();c.moveTo(x,y);c.lineTo(bx,by);c.stroke();c.setLineDash([]);
          text(start.code,ax+(west?10:-10),ay-12,18,'#fff',west?'left':'right',54);
          text(to.code,bx+(west?-10:10),by+13,18,'#ffd267',west?'right':'left',54);
        }else text(start.code,ax-10,ay-12,18,'#fff','right',54);
      }
      c.fillStyle='#fff';c.beginPath();c.arc(x,y,6,0,7);c.fill();c.strokeStyle='#c23b2e';c.lineWidth=3;c.stroke();
      box(w-176,0,176,h,'rgba(8,16,28,.82)');
      const row=(y,k,v)=>{text(k,w-162,y,17,'#93a9bf');text(v,w-162,y+25,26,'#fff','left',152);};
      row(30,ko?'고도':'Altitude',alt.toLocaleString()+' m');
      if(mins!=null)row(98,ko?'남은 시간':'Time left',mins);else row(98,ko?'속도':'Speed',kmh+' km/h');
      if(to)row(166,ko?'도착지':'To',name(to));
      row(234,ko?'위치':'Position',lat.toFixed(1)+'N '+lon.toFixed(1)+'E');
    });
    page('info',(w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0f2b4d');g.addColorStop(1,'#1f6f8f');c.fillStyle=g;c.fillRect(0,0,w,h);
      text(run?.number||'KO-OP',26,36,34);text(phase(stage,ko),w-26,36,22,'#a9c6dc','right',242);
      if(to) {
        text(start?.code||'',26,112,58);text(to.code,w-26,112,58,'#ffd267','right');
        text(name(start),26,156,20,'#a9c6dc');text(name(to),w-26,156,20,'#a9c6dc','right');
        const f=left!=null&&total?Math.min(1,Math.max(0,1-left/total)):0;
        box(170,112,w-350,4,'#ffffff55');box(170,112,(w-350)*f,4,'#fff');
        c.fillStyle='#fff';c.beginPath();c.moveTo(184+(w-350)*f,114);c.lineTo(162+(w-350)*f,103);c.lineTo(162+(w-350)*f,125);c.fill();
      }
      text(ko?'고도':'Altitude',26,208,18,'#a9c6dc');text(alt.toLocaleString()+' m',26,240,30);
      text(mins!=null?(ko?'남은 시간':'Time left'):ko?'속도':'Speed',w/2+30,208,18,'#a9c6dc');text(mins??kmh+' km/h',w/2+30,240,30);
    });
    page('wide',(w,h)=>{
      box(0,0,w,h,'#0a1b31');box(0,h-8,w,8,'#137e86');
      if(to){text(run.number,22,42,40);text(start?.code+'  ›  '+to.code,22,86,30,'#6ce2db');}else text('KO-OP',22,60,46);
      text(alt.toLocaleString()+' m',w-22,42,32,'#fff','right');text(mins!=null?mins:kmh+' km/h',w-22,86,28,'#ffd267','right');
    });
    texture.needsUpdate=true;
  }
  return {texture,update};
}
