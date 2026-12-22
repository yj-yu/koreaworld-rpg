import { railLines } from './intercity.js';
import { platformTrain } from './metro-rail.js';

// A consistent pair of faces per service in the game, including terminal
// arrivals. These identifiers are not live operator track assignments.
export function platformNumber(station,line,run) {
  const reverse=run.order[0].id!=='rail-'+line.indices[0];
  return 1+2*station.lines.indexOf(line.id)+Number(reverse);
}

// Structure above the street doors and the transfer openings. Keep the
// central aisle, door axes and transverse transfer path free of fittings.
function buildRoom(p,shell,lights,H,half,hall,mid,back,accent) {
  const {height:h,ceiling:mode,depth,doors}=p;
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
    const outer=Math.max(...doors.map(x=>x*side),0);
    const pier=Math.min(half-1.5,Math.max(outer+3,half*.69));
    for(const z of [hall+depth*.2,back-depth*.22]) {
      const x=side*pier;
      shell.push([.63,h,.63,x,H+h/2,z,wood?oak:tile],[.75,.71,.75,x,H+.35,z,steel],
        [1.17,.23,1.17,x,top-.24,z,wood?ink:steel]);
      if(mode==='pillars'||truss) {
        for(const k of [-1,1]) shell.push([.14,2.7,.17,x+.81*k,top-1.28,z,steel,0,0,-k*.62]);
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
  for(let z=hall+.3;z<back;z+=1.65) shell.push([half*2,.009,.022,0,H+.004,z,0x797e7d]);
  for(const x of [-3.15,3.15]) shell.push([.116,.011,depth,x,H+.006,mid,wood?oak:ink]);
}

export function furnishTerminal({root,face,station,path,shell,lights,H,mid,back,half}) {
  const {style,plan}=station.hub;
  const dark=0x253647,steel=0xa6b1b9,warm=0xad7649;
  const seoul=style==='seoul';
  const timber=plan?.ceiling==='timber'||plan?.ceiling==='slats';
  const accent=timber?warm:style==='srt'?0x613651:plan?parseInt(station.primaryColor.slice(1),16):0x164d83;
  const {hall}=path;
  if(plan) buildRoom(plan,shell,lights,H,half,hall,mid,back,accent);
  // Recess services along the rear of each wing. The straight axis,
  // central cross aisle and both paths to the transfer door stay open.
  for(const side of [-1,1]) {
    const w=seoul?11:Math.min(11,half-7.2),x=side*(4.7+w/2),z=back-.27;
    if(seoul) {
      // Alternate shop fronts and glazed office bays along the gallery.
      for(let i=0;i<3;i++) {
        const u=side*(19.5+i*6.9),tone=[0x754b36,0x23515a,0x42495c][i];
        shell.push([6.76,3.61,.34,u,H+1.81,z,tone],[6.54,2.63,.18,u,H+1.36,z-.2,0x4f6c7a],
          [6.82,.13,.85,u,H+3.47,z-.33,steel],[6.7,.23,.24,u,H+.13,z-.28,steel]);
        for(let j=-2;j<=2;j++) shell.push([.065,2.63,.19,u+j*1.28,H+1.36,z-.31,steel]);
        lights.push([6.55,.05,.073,u,H+2.65,z-.36,0xffdcaa]);
        const [name,en]=[['카페','Coffee'],['약국','Pharmacy'],['물품보관함','Lockers'],
          ['종합안내','Information'],['매표소','Tickets'],['여행센터','Travel Center']][i+(side<0?3:0)];
        face(root,'office',3.42,.57,u,H+3.08,z-.19,Math.PI).paint(name,en);
      }
    }
    const tickets=side===(plan?.tickets ?? -1);
    const local=plan && half<=14;
    if(local && !tickets) {
      // Small unstaffed wings have a rack of lockers and a vending bay.
      for(let i=0;i<5;i++) for(let j=0;j<4;j++) {
        const u=x+(i-2)*.62,b=H+.33+j*.54;
        shell.push([.598,.518,.61,u,b,z-.22,j%2?0xb8bab5:steel],
          [.061,.089,.063,u-.19,b,z-.54,dark]);
      }
      face(root,'office',3.25,.48,x,H+2.62,z-.54,Math.PI).paint('물품보관함','Lockers');
      continue;
    }
    shell.push([w,3.19,.23,x,H+1.59,z,dark],[w-.25,1.62,.11,x,H+1.79,z-.15,0x496574],
      [w,.95,.74,x,H+.48,z-.21,tickets?steel:warm],
      [w,.075,.87,x,H+.98,z-.22,0xe1ddce],[w,.48,.16,x,H+2.79,z-.21,accent]);
    lights.push([w,.034,.11,x,H+2.48,z-.3,0xffebcb]);
    face(root,'office',Math.min(4,w-.2),.47,x,H+2.8,z-.305,Math.PI)
      .paint(tickets?'승차권':'편의점',tickets?'Tickets':'Convenience store');
    const bays=Math.floor(w/1.45);
    for(let i=0;i<bays;i++) {
      const u=x+w*((i+.5)/bays-.5);
      shell.push([.055,1.51,.08,u-w/(2*bays),H+1.77,z-.23,steel]);
      if(tickets) {
        shell.push([.51,.32,.12,u,H+1.29,z-.42,dark],[.085,.17,.08,u,H+1.08,z-.4,steel]);
        lights.push([.45,.25,.02,u,H+1.29,z-.49,0x659ccc]);
      } else {
        for(let j=0;j<3;j++) {
          const y=H+1.08+j*.44;
          shell.push([1.32,.045,.29,u,y,z-.3,steel]);
          for(let k=0;k<6;k++) shell.push([.15,.22+.05*(k%3),.14,u-.53+k*.21,y+.15,z-.31,
            [0xe9bc3b,0xd8e8e5,0xa54632,0x397b72][(k+i+j)%4]]);
        }
      }
    }
    // Wall-facing banks of waiting seats with individual frames.
    for(let row=0;row<(plan?.rows ?? 1);row++) for(let i=0;i<Math.min(6,Math.floor(w/.68));i++) {
      const u=side*(5.5+i*.68),v=back-1.93-row*1.31;
      const upholstery=plan?.roof==='hapgak'?0xc59636:accent;
      shell.push([.6,.09,.52,u,H+.46,v,upholstery],[.59,.62,.09,u,H+.78,v+.26,upholstery,-.13],
        [.07,.45,.27,u,H+.22,v,steel],[.046,.046,.56,u+.32,H+.67,v,steel]);
    }
  }
  // Hold the display off the transfer aisle. Small stations mount it
  // over a ticket window, large stations hang it over the concourse.
  if(plan) {
    const {height:h,ceiling,roof,cladding}=plan;
    const wood=ceiling==='timber',traditional=roof==='hapgak'||roof==='tiled';
    const upper=h>=7;
    const edging=traditional?0x436563:cladding==='brick'?0x934935:timber?warm:accent;
    for(const k of [-1,1]) {
      // A glazed gallery above the services or a solid lintel with
      // timber brackets. The supporting fascia follows the same bay grid.
      const end=half-2.45,u=k*(end+4.65)/2,w=end-4.65;
      shell.push([w,.13,1.54,u,H+3.24,back-.79,edging]);
      lights.push([w,.044,.088,u,H+3.16,back-1.48,0xffe7b7]);
      if(wood||traditional) for(let i=5;i<end;i+=1.14) {
        shell.push([.19,.26,1.69,k*i,H+3.44,back-.79,warm],
          [.32,.29,.6,k*i,H+3.03,back-1.1,traditional?0x435d53:dark]);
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
      if(half>20.3) {
        // The ends of the main retail wall are outside the ticket queues.
        const width=half-18.3;
        const x=k*(15.9+width/2);
        shell.push([width,3.15,.29,x,H+1.58,back-.32,dark],
          [width-.25,2.39,.18,x,H+1.28,back-.55,0x42636f],
          [width,.54,.18,x,H+2.84,back-.56,k<0?edging:0x457969]);
        for(let i=.36;i<width;i+=1.19)
          shell.push([.061,2.53,.11,x-width/2+i,H+1.28,back-.7,steel]);
        const info=k===plan.tickets;
        face(root,'office',Math.min(3.8,width-.1),.51,x,H+2.84,back-.669,Math.PI)
          .paint(info?'종합안내':'카페',info?'Information':'Coffee');
      }
    }
  }
  const high=seoul||plan.height>=7;
  const centre=seoul||plan.ceiling==='truss'||plan.ceiling==='gallery'||plan.ceiling==='pillars';
  const x=centre?0:plan.tickets*Math.min(half/2,7.61),z=centre?mid+1.08:back-2;
  const width=seoul?10.7:centre?8.4:high?6.25:4.72,height=width*.265;
  const y=H+(seoul?5.29:high?4.49:2.95);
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
    for(let u=-39;u<40;u+=2) shell.push([.018,.008,back-hall,u,H+.003,(hall+back)/2,0x70777c]);
    for(let v=hall+1;v<back;v+=2) shell.push([80,.008,.018,0,H+.003,v,0x737c82]);
    for(const side of [-1,1]) {
      const u=side*11;
      shell.push([.25,.009,back-hall,u,H+.005,(hall+back)/2,0x887358],
        [1.04,15.58,.98,u,H+7.75,mid+4,0xb8bfc5],
        [1.18,.98,1.12,u,H+.49,mid+4,steel]);
      for(const z of [mid-2,mid+7]) {
        shell.push([3.65,6,.125,u,H+9.3,z,side<0?0x10496a:0x4f807d]);
        for(const dx of [-1.4,1.4]) shell.push([.039,3.42,.039,u+dx,H+13.98,z,steel]);
        face(root,'banner',3.58,5.87,u,H+9.3,z-.07,Math.PI).paint('서울역','Seoul Station',{color:side<0?'#145686':'#246766'});
      }
    }
  }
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
    board.paint(rows.slice(0,6));
  };
}
