// Make the ridges and nail heads once for the entire village.
import {plants,rows} from './north-phungdok-plants.js';
import {source} from './north-kimchaek-kit.js';

export const tile=[3,3,154,58],boards=[3,67,154,58],white=[505,119,0,0];
export const panes=[0,1,2].map(i=>[163+i*53,3,48,58]);
export const stone=[163,67,92,58],cedar=[261,67,57,58];
export const lattice=[325,3,94,41],branch=[426,3,81,74];
export const blades=[325,51,94,74],brick=[426,83,67,42];

function* roof(fill,r){
  fill('#74383b',0,0,160,64);
  for(let j=0;j<64;j+=5){
    for(let i=-4;i<160;i+=5){
      const x=i+.3*r();
      fill(r()>.52?'#e9a697':'#e4a293',x,j,5,4.76);
      fill('#fff9da9d',x+.3,j,1.5,4.1);
      fill('#ab7475',x+2.38,j,2.27,4.28);
      fill('#976566ae',x+3.21,j,1.1,4.8);
      fill('#fff7e69a',x+.3,j+3.6,2.6,.7);
      fill('#633b4488',x+2,j+4.23,3,.8);
    }
    if(j%15===0)yield;
  }
}
function sash(fill,x,j){
  fill('#572c26',x-1,2,50,60);
  for(const dx of [1,25]){
    const a=x+dx;
    fill('#263136',a,4,22,56);
    for(let i=0;i<8;i++)fill('rgba(193,201,206,'+(.41-.046*i)+')',a,4+i*4,22,4.03);
    for(let i=0;i<4;i++){
      const w=(j===2?10:2+j*3)+Math.abs(1.81-i);
      fill(['#dfc9ae','#abc1be','#b3b1a8'][j],dx===1?a:a+22-w,4+i*14,w,14);
      fill('#e4dfc6',dx===1?a+.84:a+20,4+i*14,1.31,14);
    }
    fill('#ede5c544',a+2.5,5,1.47,53);
    fill('#804938',a+10,4,1.68,56);
    for(let y=18;y<58;y+=14)fill('#714237',a,y,22,1.6);
  }
  fill('#a47350',x+24,3,.84,58);
}

function* masonry(fill,r){
  fill('#575650',160,64,98,64);
  for(let j=65;j<128;j+=10){
    for(let x=161-r()*13;x<258;){
      const w=8+r()*16,a=118+Math.floor(39*r());
      const tone='rgb('+a+','+(a-5)+','+(a-13)+')';
      fill(tone,x+1,j+.32,w-2,9.13);
      fill(tone,x+.25,j+1.4,w-.62,7.13);
      fill('#eee8d845',x+1,j+.75,w-2,1.73);x+=w;
    }
  }
  yield;
  for(let x=259;x<319;x+=6){
    fill(r()>.6?'#b26139':'#ad4f2c',x,65,5.97,62);
    fill('#713c2f',x,65,1,62);
    fill('#ea9b63',x+1,65,.68,62);
    for(let i=0;i<12;i++)fill(r()>.5?'#f6db9566':'#5a241c55',x+1+r()*5,66+42*r(),.46,16*r());
    for(const y of [68,121])fill('#644236',x+3,y,1,1);
  }
  fill('#964d37',424,81,71,47);
  for(let j=82;j<128;j+=5){
    fill('#b19a89',425,j,69,.83);
    for(let i=426+(j%2)*5;i<494;i+=11)fill('#a48d7e',i,j,1,4.4);
  }
}
export function* paint(T){
  const a=document.createElement('canvas');a.width=512;a.height=256;
  const g=a.getContext('2d'),r=source(390327);
  const fill=(c,...p)=>{g.fillStyle=c;g.fillRect(...p);};
  fill('#fff',0,0,512,256);
  yield* roof(fill,r);
  for(let j=65;j<128;j+=3){
    fill(r()<.37?'#f4efe9':'#f9f2e9',1,j,158,3);
    fill('#988278',1,j,158,.62);fill('#fff',1,j+.7,158,.61);
    for(let i=0;i<22;i++)fill('#ac807147',r()*139,j+1+r(),r()*19,.48);
  }
  for(let i=0;i<3;i++)sash(fill,163+i*53,i);
  yield* masonry(fill,r);
  g.clearRect(322,1,100,126);
  for(let i=324;i<423;i+=13.28){
    fill('#422720',i,2,2.56,43);fill('#895740',i,2,.8,43);
  }
  for(let j=2;j<46;j+=10){
    fill('#512f25',323,j,98,2.52);fill('#8b5946',323,j,98,.82);
  }
  yield;
  fill('#d0c2ae',0,128,92,88);
  for(let j=0;j<12;j++){
    for(let i=0;i<343;i++){
      const x=.2+87*r(),y=128+85*r();
      fill(['#7e6b544b','#fff9e162','#98775349','#59463629'][i%4],x,y,.55+r()*1.81,.684+r()*.62);
      if(i%5===1)fill('#fff9e55c',x,y-.3,1.392,.371);
    }
    yield;
  }
  yield* plants(g,r);
  yield* rows(g,r);
  g.textAlign='center';
  for(const [i,words] of ['주체농법','지상락원'].entries()){
    const x=350+30*i;
    fill('#a51218',x,130,28,104);fill('#eb2d23',x+1,131,25,101);
    g.fillStyle='#fff';g.font='bold 23px sans-serif';
    for(const [j,s]of [...words].entries())g.fillText(s,x+14,153+j*24.42,25);
  }
  fill('#bf1e1e',414,130,96,29);
  g.fillStyle='#fff';g.font='bold 23px sans-serif';g.fillText('과학농사',462,153,91);
  fill('#ccd2cd',417,199,91,53);
  for(let i=0;i<9;i++)for(let j=0;j<5;j++){
    const x=419+9.73*i,y=201+9.784*j;
    fill((i+j)%3?'#263655':'#364667',x,y,9,9);
    fill('#6d7692',x+4,y,.45,9);
  }
  const tex=new T.CanvasTexture(a);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
