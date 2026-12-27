import { railLines } from './intercity.js';
import { platformTrain } from './metro-rail.js';
import { furnish, signSheet } from './rail-fittings.js';

// A consistent pair of faces per service in the game, including terminal
// arrivals. These identifiers are not live operator track assignments.
export function platformNumber(station,line,run) {
  const reverse=run.order[0].id!=='rail-'+line.indices[0];
  return 1+2*station.lines.indexOf(line.id)+Number(reverse);
}

// Structure above the street doors and the transfer openings. Keep the
// central aisle, door axes and transverse transfer path free of fittings.
function buildRoom(p,shell,lights,H,half,hall,mid,back,accent) {
  const {height:h,ceiling:mode,depth}=p;
  const steel=0xa9b4bc,ink=0x314456,oak=0x986440,tile=0xdfdcd3;
  const wood=mode==='timber'||mode==='slats';
  const truss=mode==='truss',ring=mode==='ring',gallery=mode==='gallery';
  const top=H+h;
  shell.push([half*2,.19,depth,0,top+.09,mid,wood?0x664435:0x939da2]);
  for(const side of [-1,1]) {
    shell.push([.24,h-3.6,depth,side*half,H+(h+3.6)/2,mid,tile],
      [half,h-3.6,.27,side*half/2,H+(h+3.6)/2,back,tile]);
    for(let u=0;u<half;u+=2.5) {
      const w=Math.min(2.5,half-u),x=side*(u+w/2);
      const window=gallery||truss||mode==='clerestory'||ring;
      shell.push([w-.054,h-4,.13,x,H+(h+3.79)/2,back-.16,window?0x476577:wood?oak:0xc1c1b8],
        [.095,h-3.7,.27,side*u,H+(h+3.7)/2,back-.2,steel]);
      if(window) shell.push([w,.085,.25,x,H+3.8+(h-4)*.61,back-.19,steel]);
      if(gallery||ring) {
        const deck=H+h*.61;
        shell.push([w,.45,2.2,x,deck,back-1.23,oak],[w,.09,.09,x,deck+1.12,back-2.23,steel],
          [.065,1,.065,x,deck+.63,back-2.23,steel]);
        lights.push([w,.066,.13,x,deck-.25,back-2.1,0xffe0b0]);
      }
    }
    const lane=half-.65;
    shell.push([.16,.014,depth,side*lane,H+.01,mid,accent]);
  }
  for(let z=hall+.6;z<back-.1;z+=2.7) {
    shell.push([half*2,.22,.17,0,top-.12,z,wood?oak:steel]);
    if(wood) {
      for(let k=1;k<6 && z+.43*k<back;k++)
        shell.push([half*2,.11,.096,0,top-.16,z+.43*k,0xbe946a]);
    }
    if(truss) {
      shell.push([half*2,.14,.19,0,top-1,z,steel]);
      for(let i=-half;i<half;i+=2) shell.push([2.17,.11,.09,i+1,top-.57,z,0xe3e3da,0,0,(i+half)%4<2?.38:-.38]);
    }
    for(let x=-half+1.5;x<half;x+=3) {
      if(mode==='coffer'||mode==='grid') {
        shell.push([.11,.24,2.68,x-1.5,top-.13,z,steel]);
        if(mode==='coffer') shell.push([2.67,.13,2.33,x,top-.17,z,0xd4cbbb]);
      }
      if(!ring) lights.push([mode==='grid'?.84:1.74,.06,mode==='grid'?.84:.17,
        x,top-(truss?1.11:.31),z,wood?0xffe3b2:0xfffae9]);
    }
  }
  if(ring) for(const r of [depth*.21,depth*.36]) {
    for(let i=0;i<48;i++) {
      const a=Math.PI*i/24,x=r*Math.sin(a),z=mid+r*Math.cos(a);
      shell.push([r*.135,.36,.61,x,top-.25,z,steel,0,a]);
      lights.push([r*.135,.05,.26,x,top-.44,z,0xffe8be,0,a]);
    }
  }
  // At a station with a rotunda the concentric lighting continues down
  // onto the floor as a flush stone mosaic, clear of the walking surface.
  if(ring) for(const r of [depth*.19,depth*.25]) for(let i=0;i<48;i++) {
    const a=i*Math.PI/24;
    shell.push([r*.134,.009,.118,r*Math.sin(a),H+.007,mid+r*Math.cos(a),oak,0,a]);
  }
  // Slab seams and stone inlay lead to the central fare bank.
  for(let z=hall+.3;z<back;z+=1.65) shell.push([half*2,.009,.022,0,H+.004,z,0x94928a]);
  for(const x of [-3.15,3.15]) shell.push([.116,.011,depth,x,H+.006,mid,wood?oak:ink]);
}

// Pale polished granite over the common floor slab. Kind 1 keeps the
// platform shader's stone grain and lamp reflections.
const granite=(shell,H,half,hall,back,tone)=>
  shell.push([half*2-.3,.012,back-hall,0,H-.004,(hall+back)/2,tone,0,0,0,1]);

export function furnishTerminal({T,root,face,station,path,shell,lights,H,mid,back,half,glazed}) {
  const {style,plan}=station.hub;
  const dark=0x253647,steel=0xa6b1b9,warm=0xad7649;
  const seoul=style==='seoul';
  const timber=plan?.ceiling==='timber'||plan?.ceiling==='slats';
  const accent=timber?warm:style==='srt'?0x613651:plan?parseInt(station.primaryColor.slice(1),16):0x164d83;
  const {hall}=path;
  granite(shell,H,half,hall,back,
    ['wood','sand','pine','brick','clay','rose','vermilion'].includes(plan?.cladding)?0xcdc3b0:0xc9c7c0);
  if(plan) buildRoom(plan,shell,lights,H,half,hall,mid,back,accent);
  const layout=path.room.layout, sheet=signSheet(T,root), panes=[];
  furnish({T,layout,sheet,shell,lights,panes,H,hall,back,half,height:seoul?15.6:plan.height,accent,wood:timber,station});
  // Hold the display off the transfer aisle. In a low hall it hangs
  // beside the central aisle, large stations hang it over the concourse.
  if(plan) {
    const {height:h,ceiling,roof,cladding}=plan;
    const wood=ceiling==='timber',traditional=roof==='hapgak'||roof==='tiled';
    const upper=h>=7;
    const edging=traditional?0x436563:cladding==='brick'?0x934935:timber?warm:accent;
    for(const k of [-1,1]) {
      // A glazed gallery above the services or a solid lintel with
      // timber brackets. The supporting fascia follows the same bay grid.
      const end=half-2.45,u=k*(end+4.65)/2,w=end-4.65;
      shell.push([w,.13,1.54,u,H+3.62,back-.79,edging]);
      if(wood||traditional) for(let i=5;i<end;i+=1.14) {
        shell.push([.19,.26,1.69,k*i,H+3.8,back-.79,warm],
          [.32,.2,.6,k*i,H+3.58,back-1.1,traditional?0x435d53:dark]);
      }
      if(upper && ['gallery','truss','clerestory'].includes(ceiling)) {
        const offset=half*.62;
        const y=H+h*.65,high=Math.min(h*.39,4.5),z=back-plan.depth*.33;
        shell.push([2.71,high,.13,k*offset,y,z,edging]);
        const drop=h*.35-high/2;
        for(const dx of [-.9,.9]) shell.push([.042,drop,.042,k*offset+dx,H+h-drop/2,z,steel]);
        face(root,'banner',2.67,high-.03,k*offset,y,z-.078,Math.PI)
          .paint(station.name+'역',station.signEn,{color:station.primaryColor});
      }
    }
  }
  const high=seoul||plan.height>=7;
  const centre=seoul||plan.ceiling==='truss'||plan.ceiling==='gallery'||plan.ceiling==='pillars';
  const x=centre?0:plan.tickets*Math.min(half*.5,high?6.4:5.4),z=centre?mid+1.08:mid-.9;
  const width=seoul?10.7:centre?8.4:high?6.25:4.72,height=width*.265;
  const y=H+(seoul?5.29:high?4.49:Math.min(3.35,plan.height-.95));
  const drop=seoul?8.9:H+plan.height-y-height/2;
  shell.push([width+.16,height+.11,.17,x,y,z,0x172a3a]);
  for(const side of [-1,1]) shell.push([.065,drop,.065,x+side*width*.46,y+(height+drop)/2,z,steel]);
  if(!seoul) {
    const lintel=high?1.11:.57;
    const u=high?H+3.96:H+3.37;
    shell.push([8.9,lintel+.09,.28,0,u,back-.21,dark]);
    face(root,'rail-name',8.76,lintel,0,u,back-.36,Math.PI).paint(station.name+'역',station.signEn);
    face(root,'office',width,.65,x,y,z+.098).paint('나가는 곳','Exit');
  }
  const board=face(root,'departures',width,height,x,y,z-.095,Math.PI);
  if(seoul) {
    const sign=face(root,'office',width,1.12,x,y,z+.096);
    sign.paint('나가는 곳   서울역광장','Exit   /   Seoul Station Square');
    // Inlaid granite seams and bronze perimeter strips on the main floor.
    for(let u=-39;u<40;u+=2) shell.push([.018,.008,back-hall,u,H+.003,(hall+back)/2,0x99968d]);
    for(let v=hall+1;v<back;v+=2) shell.push([80,.008,.018,0,H+.003,v,0x99968d]);
    for(const side of [-1,1]) {
      const u=side*11;
      shell.push([.25,.009,back-hall,u,H+.005,(hall+back)/2,0x887358],
        [1.04,15.58,.98,u,H+7.75,mid+4,0xd3d6d6],
        [1.18,.98,1.12,u,H+.49,mid+4,steel]);
      for(const z of [mid-2,mid+7]) {
        shell.push([3.65,6,.125,u,H+9.3,z,side<0?0x10496a:0x4f807d]);
        for(const dx of [-1.4,1.4]) shell.push([.039,3.42,.039,u+dx,H+13.98,z,steel]);
        face(root,'banner',3.58,5.87,u,H+9.3,z-.07,Math.PI).paint('서울역','Seoul Station',{color:side<0?'#145686':'#246766'});
      }
    }
  }
  sheet.build();
  if(panes.length) glazed(panes);
  let second,services;
  return (table,now)=>{
    if(second===Math.floor(now/1000)) return;
    second=Math.floor(now/1000);
    services ||= station.lines.flatMap(id=>table.platforms(station,id).map(p=>{
      const run=table.runs(p)[0],line=railLines[id];
      return {run,name:line.name,dest:run.order.at(-1).name,number:platformNumber(station,line,run)};
    }));
    const rows=services.map(s=>{
      const train=platformTrain(s.run,now);
      return {...s,wait:train.canBoard?0:train.wait};
    });
    rows.sort((a,b)=>a.wait-b.wait || a.number-b.number);
    const hour=globalThis.__game?.hour, minute=Math.floor(hour*60)%1440;
    board.paint(rows.slice(0,6),hour>=0?String(minute/60|0).padStart(2,'0')+':'+String(minute%60).padStart(2,'0'):'');
  };
}
