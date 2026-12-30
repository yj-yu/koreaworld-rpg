// From dark stairwells to lit corners and the shop at street level.
// The small second page supplies the lamplight through the glass.
export const windows=Array.from({length:4},(_,i)=>[4+i*63,4,55,62]);
export const stair=[256,4,38,62],door=[303,4,54,78];
export const trade=[365,4,100,76],bulb=[480,16,14,12];
export const shutter=[473,44,35,38];

export function panes(night){
  const page=document.createElement('canvas');
  page.width=night?128:384;page.height=night?64:192;
  const g=page.getContext('2d');
  g.scale(page.width/512,page.height/256);
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(night?'#000':'#fff',0,0,512,256);
  return {g,page,fill};
}
function light({fill},box,ink,n=2){
  const [x,y,w,h]=box;
  for(let j=0;j<n;j++){
    const u=x+4.2+j*(w-5.2)/n,l=(w-5.2)/n-3.2;
    fill(ink,u,y+5,l,h*.235);
    fill(ink,u,y+h*.337,l,h*.573);
  }
}
export function lamps(T){
  const a=panes(true);
  light(a,windows[1],'#ffc684');
  light(a,windows[3],'#fff4d3');
  light(a,trade,'#fcd79f',4);
  light(a,stair,'#b8a889',1);
  a.fill('#fff',...bulb);
  const map=new T.CanvasTexture(a.page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
