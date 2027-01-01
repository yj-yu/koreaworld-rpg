// Reproducible office glazing. One pair of maps shares the second draw
// between full curtain walls, individual clerestories and small lamps.
import {PNG} from 'pngjs';
import {createHeritageBuilder,mulberry32,BUCKET} from './heritage-park-kit.mjs';
import {letters,outward,wallFrame} from './modern-kit.mjs';

export function civicGlass({seed,base=[39,92,117],occupancy=.28,rough=.28,metal=.21,
  amber=[[205,190,143],[238,166,64]]}){
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough,metal}});
  const uv=[],width=512,height=512;
  const day=new PNG({width,height}),night=new PNG({width,height});
  const random=mulberry32(seed);
  function pixel(x,y,rgb,light){
    const k=4*(y*width+x);
    for(let i=0;i<3;i++){
      day.data[k+i]=Math.max(0,Math.min(255,Math.round(rgb[i])));
      night.data[k+i]=Math.max(0,Math.min(255,Math.round(light[i])));
    }
    day.data[k+3]=night.data[k+3]=255;
  }
  const lamps={
    white:[[212,228,236],[204,232,253]],warm:[[243,234,205],[255,212,134]],
    red:[[215,58,47],[255,54,31]],lobby:[[46,80,93],[170,144,103]],
    shade:[[31,59,79],[4,8,12]],frost:[[124,163,180],[77,109,130]],
    amber,sky:[[78,117,145],[120,175,206]],
  };
  for(const [i,pair] of Object.values(lamps).entries())
    for(let y=0;y<32;y++)for(let x=0;x<64;x++)pixel(i*64+x,y,...pair);
  // 40 storeys x 64 panes. Office suites share blinds and working hours.
  for(let j=0;j<40;j++)for(let i=0;i<64;){
    const suite=Math.min(64,i+2+Math.floor(random()*6));
    const open=random()<occupancy,blinds=random()<.26?Math.floor(random()*7)+3:0;
    const temp=random()<.54?[255,208,144]:[193,222,245];
    const sky=7+random()*12+j*.75;
    for(;i<suite;i++){
      const on=open&&random()<.94,glint=sky+random()*8;
      for(let x=0;x<8;x++)for(let y=0;y<12;y++){
        const frame=x===0||y===0,spandrel=y>9,blind=y<=blinds;
        const reflection=glint+(x===1?6:0)-y*.95+(blind?23:0);
        const rgb=frame?[30,52,65]:spandrel?[45,71,90]:base.map(v=>v+reflection);
        const k=blind?.47:y===1?.98:x===1?.58:.78;
        pixel(i*8+x,height-(j+1)*12+y,rgb,on&&!frame&&!spandrel?temp.map(v=>v*k):[3,6,11]);
      }
    }
  }
  // Corners run from bottom left counterclockwise as seen from outside.
  function pane(points,u0,v0,u1,v1){
    if(!b.pushQuad(BUCKET.WATER,...points,0xffffff))throw Error('Degenerate curtain wall');
    uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
  }
  function lit(points,name){
    const i=Object.keys(lamps).indexOf(name);
    if(i<0)throw Error('Unknown lamp '+name);
    const u=(i+.5)/8;
    pane(points,u,.03125,u,.03125);
  }
  // The extruded strokes share the existing lamp atlas. Only the
  // outward face has constant depth along the normal to the sign.
  function channelLetters(text,options,lamp='white'){
    const [dx,dz]=options.dir??[1,0];
    return letters({
      pushQuad(k,a,d,c,e,tint){
        const face=[d,c,e].every(p=>Math.abs(dx*(p[2]-a[2])-dz*(p[0]-a[0]))<1e-7);
        if(face)lit([a,d,c,e],lamp);
        else b.pushQuad(k,a,d,c,e,tint);
      },
    },text,options);
  }
  function glass(points,bays,rows=1,column=0,floor=0){
    if(![bays,rows,column,floor].every(Number.isFinite)||bays<=0||rows<=0||
      column<0||column+bays>64||floor<0||floor+rows>40)throw Error('Glass outside atlas');
    pane(points,(column*8+.5)/width,(height-floor*12-.5)/height,
      ((column+bays)*8-.5)/width,(height-(floor+rows)*12+.5)/height);
  }
  // Reserve an unused 120 x 33 area of the atlas for each entrance.
  // Carry the sky reflection across the leaves. At night the transom
  // lights and lower panels sit behind the frames. A larger daytime
  // map can supply its own pixel writer.
  function entrance({left,top,leaves,slot,glow,sample=pixel}){
    const {max,cos,abs,round}=Math,w=120,h=33;
    if(left<0||top<32||left+w>width||top+h>height)throw Error('Entrance outside glass atlas');
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const u=i/w,t=j/h;
      const offset=u*leaves%1;
      const shadow=offset<.067||offset>.944;
      const column=abs((u*6+.11+slot*.4)%1-.5)<.042;
      const reflection=abs((u*2.6+t*.55+slot*.16)%1-.46);
      const rail=abs(t-(.63+.09*cos(u*4+slot)))<.027;
      const sky=39*(1-t)+14*cos(6*u+slot)+24*(reflection<.1)+9*(reflection<.15);
      const tone=sky-22*column-15*shadow-13*rail+15*(t>.87);
      const skyColour=[54+tone,90+tone,108+tone];
      const light=t>.86 ? .25 : t>.64 ? .44 : t>.22 ? .79 : t>.134 ? 1.12 : .47;
      const power=glow*light*(column ? .23 : shadow ? .54 : 1)*(.88+.12*cos(u*7+slot));
      sample(left+i,top+j,skyColour.map(v=>max(12,round(v))),[214,198,167].map(v=>round(v*power)));
    }
    return (panel,index)=>{
      const x0=(left+1+(w-2)*index/leaves)/width,x1=(left+1+(w-2)*(index+1)/leaves)/width;
      pane(panel,x0,(top+h-1)/height,x1,(top+1)/height);
    };
  }
  function wrap(P,y0,y1,rows,{pitch=1.55,floor=0}={}){
    if(!Number.isFinite(pitch)||pitch<=0)throw Error('Invalid window pitch');
    const Q=outward(P);
    Q.forEach((p,i)=>{
      const {at,L}=wallFrame(p,Q[(i+1)%Q.length]);
      // A single office wing can exceed the 64 bays in the atlas. Keep
      // every bay the same width and put seams only at mullions. In
      // particular, 65 bays used to give a non-finite column offset.
      const bays=Math.max(1,Math.round(L/pitch));
      if(!Number.isSafeInteger(bays))throw Error('Invalid window count');
      const spans=Math.ceil(bays/64);
      let first=0;
      for(let span=0;span<spans;span++){
        const last=Math.round((span+1)*bays/spans),n=last-first;
        const a=L*(first/bays),c=L*(last/bays);
        glass([at(c,y0),at(a,y0),at(a,y1),at(c,y1)],n,rows,(i*13+span*7)%(65-n),floor);
        first=last;
      }
    });
  }
  // Custom metalwork, stone or screens can share the glazing draw.
  // Keep the first 32 rows for lamps. Coordinates name the centres
  // of the outer texels, with the top of the image first.
  function setPixel(x,y,rgb,light){
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=width||y<32||y>=height)
      throw Error('Pixel outside atlas');
    pixel(x,y,rgb,light);
  }
  function paint(points,left,right,top,bottom){
    if(![left,right,top,bottom].every(Number.isFinite)||
      !(0<=left&&left<right&&right<=width-1&&32<=top&&top<bottom&&bottom<=height-1))
      throw Error('Panel outside atlas');
    pane(points,(left+.5)/width,(bottom+.5)/height,(right+.5)/width,(top+.5)/height);
  }
  return {b,uv,day,night,glass,lit,channelLetters,wrap,entrance,setPixel,paint};
}
