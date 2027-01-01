// Pale masonry panels and dark continuous windows. The last two columns
// contain ventilation slots. One packed image feeds day and night UVs.
const {round,floor,min,max,exp,sin,imul}=Math;
const tone=(rgb,t)=>rgb.map(n=>min(255,max(0,round(n*t))));
const mix=(a,b,t)=>a.map((v,j)=>round(v+(b[j]-v)*t));
const night=[0,0,0],frame=[67,87,106],stone=[211,201,180];
const shine=x=>exp(-x*x);
const grain=(x,y)=>{
  let v=imul(x+547,81284549)^imul(y-39,49543091);
  v=imul(v^(v>>>13),2246822519);
  return ((v^(v>>>16))>>>0)/4294967296;
};

export function dcubeGlass(cell){
  cell('flats',0,0,404,388,(u,v,i,j)=>{
    const x=i%20,y=j%24,col=floor(i/20),row=floor(j/24);
    const room=grain(floor((col+row%3)/3),row),pane=grain(col,row+47);
    const base=tone(stone,.97+.06*grain(col+14,row)+.03*grain(i,j));
    // Deep lintels and thin seams in the cladding remain dark at night.
    if(!y)return [tone(base,.71),night];
    if(y<6||y>21)return [tone(base,x===0?.88:1),night];
    if(y===6||y===7||!x||x===19||x===6||y===20)return [frame,night];
    if(col>=18)return [y%2?frame:[110,130,139],night];
    const t=u+.019*(pane-.5);
    const sky=.17+.24*(1-v)+.18*shine((t-.53)/.17)+.14*shine((t-.17)/.039);
    const city=v>.57+.08*sin(t*12)+.17*shine((t-.89)/.06);
    const blind=y<9+floor(grain(col+53,row+7)*14)&&pane<.43;
    let glass=mix([12,34,64],[107,151,182],sky+.25*pane-(city?.12:0));
    if(blind)glass=mix(glass,[197,197,189],y%2?.46:.38);
    const day=tone(glass,x<6?.89:y>18?.68:1);
    if(room<.62||pane<.095)return [day,night];
    return [day,tone(room<.69?[192,223,245]:[255,206,137],(blind?.33:.59)*(.75+.5*pane))];
  });
  cell('marker',404,0,20,22,()=>[[197,55,27],[255,50,17]]);
}
