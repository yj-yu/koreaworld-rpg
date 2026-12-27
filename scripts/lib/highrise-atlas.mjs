// A small facade texture, colour swatches and unlit geometry share one material.
// Leave the upper quarter for fittings. Each of the 64 floors spans six pixels.
import { PNG } from 'pngjs';
import { createHeritageBuilder, mulberry32, BUCKET } from './heritage-park-kit.mjs';
import { exportLandmarkAtlas } from './landmark-atlas.mjs';
import { registerTower } from './songdo-office.mjs';

export function highriseAtlas(seed,{glass=[80,113,139],trim=[172,199,223],occupancy=.19,paint}={}){
  const b=createHeritageBuilder({waterOpts:{rough:.36,metal:.17}});
  const random=mulberry32(seed);
  const uv=[],width=256,height=512;
  const day=new PNG({width,height}),night=new PNG({width,height});
  const put=(x,y,albedo,emission)=>{
    const i=4*(y*width+x);
    day.data.set([...albedo,255],i);
    night.data.set([...emission,255],i);
  };
  const white=[255,255,255],black=[0,0,0];
  const swatches=[
    [white,black],[[127,151,169],[204,157,100]],[[208,217,223],trim],[[221,89,54],[255,35,12]],
    [[180,195,209],[51,75,98]],[[135,162,168],[92,109,112]],[[121,143,142],[102,74,52]],[white,black]
  ];
  for(let x=0;x<width;x++)for(let y=0;y<128;y++)put(x,y,...swatches[(x>>6)+4*(y>>6)]);
  // A unit spans four panes. Tint, curtains and whether the lights are on
  // belong to the unit. Adjacent bays need not all be open.
  if(paint){
    for(let y=128;y<height;y++)for(let x=0;x<width;x++)put(x,y,...paint(x,y-128));
  }else for(let j=0;j<64;j++)for(let k=0;k<32;k+=4){
    const active=random()<occupancy,tint=12*random()+.34*j;
    const warm=random()<.72?[250,211,152]:[181,217,233];
    for(let i=k;i<k+4;i++){
      const lit=active&&random()<.76,shut=random()<.24;
      for(let u=0;u<8;u++)for(let v=0;v<6;v++){
        const frame=!u||!v;
        const light=shut?(u%2 ? 12 : 29):(-14+5*v+u);
        const reveal=u===1||v===5;
        const rgb=frame?[58,81,105]:glass.map(c=>Math.round(c+tint+light-(reveal?23:0)));
        const intensity=(shut ? .41 : .88)*(reveal ? .46 : (v<3 ? .64 : 1));
        const glow=lit&&!frame?warm.map(c=>c*intensity):[3,6,10];
        put(8*i+u,511-6*j-v,rgb,glow);
      }
    }
  }
  function panes(band,length,y,h,rows,bay=1.85,d=0){
    if(rows<1||rows>64||!Number.isInteger(rows))throw Error('Invalid floor count');
    const count=Math.min(32,Math.max(1,Math.round(length/bay)));
    const x=Math.floor(random()*(33-count)),j=Math.floor(random()*(65-rows));
    const l=x/32,r=(x+count)/32,v=1-(6*j+.5)/height,w=1-(6*(j+rows)-.5)/height;
    band(0,1,y,h,d,0xffffff,BUCKET.WATER);
    uv.push(l,v,l,w,r,w,r,v);
    return count;
  }
  // Custom cladding uses the lower 256 by 384 pixels instead of apartment windows.
  // Points run from the lower left up, across and down, like panes().
  function face(points,x,y,w,h){
    if(!paint||x<0||y<0||x+w>width||y+h>height-128||w<1||h<1)throw Error('Cladding outside atlas');
    const l=(x+.5)/width,r=(x+w-.5)/width,t=(128+y+.5)/height,v=(128+y+h-.5)/height;
    b.pushQuad(BUCKET.WATER,...points,0xffffff);
    uv.push(l,v,l,t,r,t,r,v);
  }
  function swatch(kind){
    const i={lobby:1,trim:2,red:3,steel:4,glass:5,shop:6}[kind];
    if(!i)throw Error('Unknown light');
    for(let k=0;k<4;k++)uv.push((i%4+.5)/4,((i>>2)+.5)/8);
  }
  function lamp(band,l,r,y,h,d,kind='trim'){
    band(l,r,y,h,d,0xffffff,BUCKET.WATER);
    swatch(kind);
  }
  function litQuad(a,c,d,e,kind='trim'){
    b.pushQuad(BUCKET.WATER,a,c,d,e,0xffffff);
    swatch(kind);
  }
  async function write(site){
    // Vertex colours multiply a neutral, non-emitting texel for every solid surface.
    const [solid,facade,glow]=b.buckets;
    if(glow.idx.length||uv.length!==facade.pos.length/3*2)throw Error('Unmapped tower detail');
    const base=facade.pos.length/3;
    for(const field of ['pos','norm','color'])for(const n of solid[field])facade[field].push(n);
    for(const i of solid.idx)facade.idx.push(base+i);
    for(let j=0;j<solid.pos.length/3;j++)uv.push(.125,.0625);
    solid.idx.length=0;
    const maps=[day,night].map(image=>PNG.sync.write(image,{colorType:2}));
    const file='public/models/heroes/'+site.id+'.glb';
    const stats=await exportLandmarkAtlas(b,site.id,file,uv,maps);
    if(stats.drawCalls!==1||Math.abs(stats.maxY-site.top)>.01)throw Error(site.id+' height or draw count');
    registerTower(site);
    console.log(site.id,stats.triangles,stats.maxY);
  }
  return {b,panes,lamp,litQuad,face,write};
}
