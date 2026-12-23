// Left and right atlas halves share their window coordinates. There is
// one row per floor, including the stepped apartments below the crowns.
const {exp,floor,min,max,round}=Math;
const mix=(a,b,r)=>a.map((v,i)=>max(0,min(255,round(v+r*(b[i]-v)))));
const dark=[2,4,6];
const pale=[199,207,207];
function salt(x,y){
  let n=Math.imul(x+263,177551)+Math.imul(y+17,706159);
  n=Math.imul(n^(n>>>10),9253579);
  return ((n^(n>>>17))>>>0)/4294967296;
}

const layouts={
  twin:{rows:32,bays:24,w:17,h:11,ink:[29,50,66],sky:[151,190,207]},
  river:{rows:31,bays:30,w:14,h:11,ink:[17,42,63],sky:[106,163,202]},
  combi:{rows:22,bays:30,w:14,h:16,ink:[20,41,46],sky:[121,174,170]},
};

export function glazing(style){
  const {rows,bays,w,h,ink,sky}=layouts[style];
  const twin=style==='twin',river=style==='river';
  function atlas(cell){
    cell('windows',0,0,w*bays+4,h*rows+4,(u,v,i,j)=>{
      const x=i%w,y=j%h,col=floor(i/w),row=floor(j/h);
      const sheet=salt(col+49,row),side=x>=w/2?1:0;
      const room=salt(col+13,row+27),shade=salt(2*col+side,row);
      const blind=y<1+floor(shade**3*(h-4));
      const reflection=exp(-(((u-.63)/.14)**2))+.32*exp(-(((u-.17)/.031)**2));
      const level=(u<.17?.62:u<.34?.43:u<.56?.72:u<.82?.53:.68);
      let day=mix(ink,sky,.32+.22*(1-v)+.24*reflection+.21*sheet);
      if(v>level)day=mix(day,ink,.18+.1*shade);
      // Continue a reflected skyline across the full height of the
      // glazing. A narrower highlight follows the edge of each pane.
      const edge=x===1||x===w-2;
      const light=exp(-(((u-.367)/.041)**2))*(1-.49*v);
      day=mix(day,pale,(edge?.116:0)+.179*light);
      if(blind)day=mix(day,[220,205,185],.08+.19*shade);
      // A lit room has one light temperature, even with a blind closed
      // on just one half. The tint and occupancy differ between units.
      const lamp=salt(col+39,row)>.76?[181,211,225]:[255,189,119];
      // Office lighting follows a bay of three desks. The residential
      // windows retain one circuit per apartment.
      const lights=river?room>.69:twin?room>.72:
        salt(floor(col/3)+45,row+27)>.63&&room>.165;
      let night=lights?mix(dark,lamp,(blind?.3:.63)*(.51+.73*shade)):[5,10,15];
      if(x===0 || x===w-1 || x===floor(w/2)){
        const mullion=twin&&x===0?pale:[57,72,81];
        return [mullion,dark];
      }
      if(y===0 || y>=h-2){
        const band=twin?[87,111,128]:river?[65,90,113]:[50,78,81];
        return [y===h-1?mix(band,ink,.67):band,dark];
      }
      if(y===1 || y===h-3) {
        day=mix(day,ink,.47);
        night=mix(dark,night,.54);
      }
      // Partial curtains, a narrow opening light and a brighter top
      // reveal break up the reflection without changing the unit grid.
      const across=side?w-x:x;
      if(shade>.61 && across<2+shade*2){
        day=mix(day,[184,190,187],.31);
        night=mix(night,dark,.39);
      }
      if(twin && y===h-4 && side && sheet>.33)return [mix(day,pale,.38),dark];
      if(!blind&&y===2)day=mix(day,pale,.093);
      if(!twin && y===floor(.62*h))return [mix(day,pale,.24),dark];
      if(lights && !blind && y===3)night=mix(night,lamp,.32);
      return [day,night];
    });
    cell('stone',0,381,164,30,(u,v,i,j)=>{
      const joint=i%16===0||j===0;
      const a=salt(floor(i/16),2);
      return [mix([225,220,205],[133,135,134],joint?.58:a*.16),dark];
    });
    // Day and night line up across the moving leaves. A brighter floor
    // and reflected jambs give the lobby depth without a transparent draw.
    // Reserve 220 by 52 samples for a door seen from the pavement.
    // The top of the texture still has a complete row for every storey.
    cell('hall',164,356,224,56,(u,v,i,j)=>{
      const x=Math.abs(u-.5);
      const glow=(a,s)=>exp(-((a/s)**2));
      const side=twin?.319:river?.387:.287;
      const roomFloor=v>.764+(river?.14:.23)*x;
      const ceiling=v<(twin?.204:river?.276:.256)-.21*x;
      const pier=Math.abs(x-side)<.035;
      const post=Math.abs(x-.174)<.008;
      const tint=twin?[245,202,139]:river?[178,208,226]:[223,224,194];
      const wash=glow(v-.167,.088)*glow(x-side,.13);
      let room=ceiling?[50,59,61]:roomFloor?[148,144,131]:
        pier?[154,143,129]:post?[48,48,45]:[69,84,87];
      // Recessed light in the twin halls, evenly spaced tubes on 63-ro
      // and narrower fluorescent panels behind the green doors at 32.
      let light;
      if(twin){
        light=glow(v-.133,.043)*glow(x,.33);
        if(!roomFloor&&!ceiling&&!pier){
          if(x>.32)room=[143,120,92];
          if(x<.148)room=Math.abs(x-.056)<.049?[136,127,110]:[78,73,67];
          if(v>.628)room=[64,65,59];
          if(j===30&&x>.08)room=[171,139,102];
        }
      }else if(river){
        light=glow(x-.236+.447*v,.023)*glow(v-.126,.142);
        // Indirect glimpse of the public retail passage. Dark red
        // runner, pale column and green glass along the escalator.
        if(roomFloor){
          const carpet=Math.abs(u-(.716+.25*(v-.89)))<.043+.36*(v-.784);
          if(carpet)room=[104,51,62];
          else room=[174,173,161];
        }else if(!ceiling){
          const rail=v+.297*u-.714;
          if(u>.79)room=[126,127,120];
          if(u>.49&&u<.576)room=[174,166,154];
          if(u<.484){
            const incline=v+1.117*u;
            if(incline>.686&&incline<.926)room=[39,61,67];
            if(incline>.662&&incline<=.686)room=[137,137,121];
            if(rail>0)room=[48,118,109];
            if(Math.abs(rail)<.021)room=[165,179,177];
          }
        }
      }else{
        light=glow(v-.129,.045)*glow(x-.261,.096);
        if(!roomFloor&&!ceiling){
          if(x>.361)room=[52,78,66];
          if(x<.236)room=i%38===10?[48,58,61]:[91,109,95];
          if(j===32||j===16)room=[49,63,62];
        }
      }
      // The back of the hall is visible past two different reflections.
      // Keep its sloping floor in the lower strip of the moving leaves.
      const day=mix(room,sky,.413-.281*v);
      const shine=glow(u-.691,.023)+.57*glow(u-.218,.084);
      const line=!roomFloor&&v>.47+.21*x&&v<.64;
      const glass=mix(day,ink,line?.334:.14);
      const reflected=roomFloor?glow(x-side,.053)*.31:0;
      const night=mix(room,tint,min(1,(roomFloor?.375:pier?.37:.055)+.53*wash+light+reflected));
      return [mix(glass,pale,.285*shine+.39*wash+.54*light+reflected),night];
    });
    cell('letter',388,381,8,30,()=>[[245,235,209],[244,221,176]]);
    if(river){
      // The glazed screen over the 63-ro retail arcade reflects one
      // continuous field of blue, broken by the operable return lights.
      cell('curtain',0,349,136,30,(u,v,i,j)=>{
        const col=floor(i/6),row=floor(v*5);
        const grid=i%6===0||j%5===0;
        const panel=salt(col,row+8);
        const beam=exp(-(((u-.735)/.083)**2));
        const blue=mix([10,36,73],[87,161,226],.524-.154*v+.09*panel+.181*beam);
        const night=panel>.885?[26,45,70]:[7,14,26];
        return [mix(blue,[14,26,46],grid?.183:0),grid?dark:night];
      });
    }
  }
  function panes(k,wall,y,Y,n,seed,start=0,count=rows,depth=0){
    const a=(seed*7+11)%(bays-n+1);
    wall.surface(0,wall.length,y,Y,depth,
      k.uv('windows',a/bays,(a+n)/bays,1-start/rows,1-(start+count)/rows));
  }
  return {atlas,panes};
}
