import {windows,trade,stair,door,bulb,shutter} from './north-kumgol-glass.js';

export function sashes({fill,g}){
  for(const [i,part] of [...windows,stair,trade,door].entries()){
    const [x,y,w,h]=part,join=i===6?'#a46246':'#efe9d9';
    const n=i===5?4:i===4?1:2;
    fill('#544f48',x,y,w,h);
    fill(join,x+1.3,y+1.4,w-2.5,h-2.6);
    const t=(w-5.2)/n;
    for(let j=0;j<n;j++){
      const u=x+4.2+t*j,k=t-3.2;
      fill('#667778',u,y+4.8,k,h*.235);
      fill('#273c44',u,y+4,k,3);
      const a=y+h*.337,b=h*.573;
      fill(i===2?'#526269':'#313d43',u,a,k,b);
      fill('#526469',u+1,a+3,k-1,b*.4);
      if(i<4){
        // A tight fold along the post and a wider fold below the tie.
        for(let l=0;l<3;l++){
          const p=j?u+k:u,d=j?-1:1;
          g.fillStyle=[['#90442f','#b8684f'],['#c6bda7','#989989'],
            ['#88a7aa','#507e84'],['#bd9a6c','#b08059']][i][l%2];
          const m=(10-l*3)*d;
          g.beginPath();g.moveTo(p,a+1);g.lineTo(p+m,a+1);
          g.lineTo(p+.3*m,a+b*.69);g.lineTo(p+.61*m,a+b);
          g.lineTo(p,a+b);g.fill();
        }
      }
      if(i===6){
        fill('#a46246',u,a+b*.38,k,b*.721);
        fill('#6b4334',u+1,a+b*.42,k-2,b*.51);
        fill('#c8855c',u+2,a+b*.45,k-4,b*.46);
        fill('#f9d993',u+(j?0:k-4),a+b*.391,4,3);
      }
      fill('#d7e2de88',u+1,a+2,1.2,b*.28);
    }
  }
  fill('#fce6ae',...bulb);
  fill('#d7d1c2',...shutter);
  for(let i=0;i<7;i++)fill('#716661',474,46+5*i,33,1.65);
}
