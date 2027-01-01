import { teams } from './teams.js';

// Repaint only the scoreboard cell of the existing atlas, on a scoring
// change. The rest of the atlas includes the signs for the walking tour.
export function board(park) {
  const map=park.signs,ctx=map?.image?.getContext?.('2d');
  if(!ctx)return {update(){},dispose(){}};
  const height=park.dome?512:422;
  const before=ctx.getImageData(0,0,1024,height);
  let key='';
  return {
    update(s){
      const next=[...s.clubs,s.half,s.balls,s.strikes,s.outs,...s.on,...s.score,s.over].join();
      if(next===key)return;
      key=next;
      ctx.save();
      ctx.setTransform(1,0,0,height/422,0,0);
      const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
      const label=(text,x,y,size,color='#eef7ff')=>{
        ctx.font='800 '+size+'px system-ui';
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
        ctx.fillText(String(text),x,y);
      };
      box('#071420',0,0,1024,422);
      const inning=Math.floor(s.half/2)+1;
      label(s.over?'FINAL':(s.half%2?'▼ ':'▲ ')+inning,514,111,66,'#ffda79');
      for(let i=0;i<2;i++){
        const team=teams[s.clubs[i]],x=196+630*i;
        box('#'+team.away.toString(16).padStart(6,'0'),x-152,25,304,72);
        label(team.code,x,61,53);
        label(s.score[i],x,204,163);
      }
      for(const [i,x] of [588,514,440].entries()){
        ctx.save();ctx.translate(x,i===1?182:249);ctx.rotate(Math.PI/4);
        box(s.on[i]?'#ffd569':'#436070',-29,-29,58,58);ctx.restore();
      }
      box('#152c3b',0,309,1024,110);
      label('B  '+s.balls,180,368,62,'#80f4c7');
      label('S  '+s.strikes,512,368,62,'#f8d25d');
      label('O  '+s.outs,836,368,62,'#ff8383');
      ctx.restore();map.needsUpdate=true;
    },
    dispose(){ctx.putImageData(before,0,0);map.needsUpdate=true;},
  };
}
