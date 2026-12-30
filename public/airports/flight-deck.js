// The two-pilot flight deck of the single-aisle airliner, in the model's frame: +z nose, +x left, metres, ground at 0.
// Window outline follows the exterior model; positions of seats and panels are estimates for this size of aircraft.
import {kit,decals} from '../app-ext/interior-kit.js';
import {paintPanels,panelCell} from '../app-ext/cockpit-panels.js';

export const PILOT_EYE=[.53,4.7,18.02];
const floor=3.45, back=17.17;
// Daylight comes through the windscreen and fades towards the door.
function daylight([x,y,z],[nx,ny,nz],[r,g,b]) {
  const near=Math.max(0,Math.min(1,(z-17)/2)), deep=Math.max(.6,Math.min(1,(y-3.35)/.8));
  const e=(.2+Math.max(0,nz*.62+ny*.5+Math.abs(nx)*.12)*(.4+.75*near)+.07*Math.max(0,-nz)+.05*ny)*deep;
  return [r*e*.98,g*e,b*e*1.04];
}
const grey=0x66747f,dark=0x2a323a,black=0x14181c,trim=0x8f9ba5,post=0x707d87,liner=0xb9c0c4,cloth=0x3b5068,fleece=0xb7a98f;
// Lower and upper edge of the windows from the centre post round to the last side pane.
const sill=[[0,4.35,19.24],[.9,4.33,18.96],[1.47,4.27,18.14],[1.67,4.3,17.5]], head=[[0,5.1,18.6],[.78,5.07,18.46],[1.27,4.99,17.93],[1.49,4.92,17.46]];

export function flightDeck(T) {
  const k=kit(daylight,{normals:false}), q=decals(), both=f=>{f(1);f(-1);}, m=(p,s)=>[p[0]*s,p[1],p[2]];
  const inside=p=>[-p[0],4.6-p[1],17.9-p[2]];
  // Shell: floor, side walls below and behind the windows, ceiling.
  k.patch([-1.6,-.9,0,.9,1.6].map(x=>[[x,floor,back],[x,floor,19.1]]),0x353c42,()=>[0,1,0]);
  both(s=>{
    const S=sill.map(p=>m(p,s)),H=head.map(p=>m(p,s));
    const foot=[[1.26,floor,19.05],[1.42,floor,18.2],[1.55,floor,17.5]].map(p=>m(p,s));
    k.patch([S.slice(1),[[s*1.24,3.98,18.97],...S.slice(2).map(p=>[p[0]*1.02,3.98,p[2]])],foot],[trim,grey,dark],inside);
    k.patch([[S[3],[s*1.72,4.3,back]],[H[3],[s*1.56,4.95,back]]],liner,inside);
    k.patch([[S[3],[s*1.72,4.3,back]],[[s*1.72,3.98,17.5],[s*1.74,3.98,back]],[foot[2],[s*1.6,floor,back]]],[trim,grey,dark],inside);
    // Window frames: rounded posts and rails that meet at the corners.
    for(let i=0;i<4;i++) {
      if(i||s>0)k.tube([S[i],H[i]],i===0?.032:i===1?.05:.045,post,8);
      if(i<3){k.tube([S[i],S[i+1]],.035,post,8);k.tube([H[i],H[i+1]],.04,post,8);}
    }
    const rim=H.map(p=>[p[0]*.93,p[1]+.13,p[2]-.12]);
    k.patch([H,rim,rim.map(p=>[p[0]*.6,5.36,p[2]-.32]),[0,1,2,3].map(i=>[0,5.38,rim[i][2]-.36])],[grey,liner,liner,liner],()=>[0,-1,0]);
    k.patch([[[s*1.386,5.05,17.34],[s*1.56,4.95,back]],[[s*.83,5.36,17.02],[s*.85,5.36,back]],[[0,5.38,16.98],[0,5.38,back]]],liner,()=>[0,-1,0]);
    // Sun visor, grab handle and reading light.
    k.soft(s*.6,5.02,18.4,.44,.09,.012,.005,0x59636a,p=>[p[0],p[1],p[2]+(p[1]-5.02)*-.9]);
    k.tube([[s*.99,5.04,18.12],[s*.99,4.96,18.14],[s*1.1,4.93,18.02],[s*1.12,5.0,17.98]],.013,black,8);
    k.knob([s*.62,5.33,17.62],[0,-1,.2],.035,.05,black,12);
  });
  // Glareshield: a deep dark top and a padded lip with the mode panel set into it.
  k.patch([[-1.22,-.9,0,.9,1.22].map(x=>[x,4.335,Math.abs(x)>1?18.52:19.24-Math.abs(x)*.31]),[-1.22,-.92,0,.92,1.22].map(x=>[x,4.375,Math.abs(x)>1?18.42:18.84])],[0x20262b,0x1a1f24],()=>[0,1,0]);
  k.soft(0,4.265,18.83,1.86,.115,.1,.03,0x1c2126);
  both(s=>k.tube([[s*.9,4.325,18.83],[s*1.02,4.325,18.74],[s*1.24,4.32,18.42]],.052,0x1c2126,8));
  q.add([[.62,4.277,18.778],[-.62,4.277,18.778],[-.62,4.368,18.778],[.62,4.368,18.778]],panelCell('fcu'));
  for(const x of [.155,.28,.4,-.05])k.knob([x,4.312,18.778],[0,0,-1],.0125,.026,0x5a656e,12);
  both(s=>{for(const [a,c] of [[.72,0x9c2a20],[.79,0xc98a2b]])k.soft(s*a,4.3,18.775,.055,.04,.014,.004,c);});
  // Main panel around the live screens (app-ext/flight-panel.js), and the gear lever.
  k.patch([[-1.06,0,1.06].map(x=>[x,4.27,18.99]),[-1.2,0,1.2].map(x=>[x,3.86,18.93]),[-1.24,0,1.24].map(x=>[x,3.72,19.02])],[grey,grey,dark],()=>[0,.2,-1]);
  k.box(0,3.45,19.1,1.8,.85,.03,dark);
  k.soft(-.62+.2,3.9,18.9,.02,.1,.03,.006,0xdfe3e5);k.knob([-.43,4.0,18.89],[1,0,0],.02,.03,0xe9ecee,12);
  both(s=>{
    // Close the corner between the panel and the side wall.
    k.patch([[[s*.8,4.32,19],[s*.905,4.32,18.965]],[[s*.8,3.98,19.09],[s*1.245,3.98,18.975]],[[s*.8,3.45,19.09],[s*1.27,3.45,19.055]]],dark,()=>[0,0,-1]);
    // Rudder pedals, tiller, side stick with its arm rest, and the papers in the side pocket.
    for(const x of [.4,.66])k.soft(s*x,3.56,18.86,.12,.2,.03,.012,0x59646d,p=>[p[0],p[1],p[2]+(p[1]-3.56)*.5]);
    k.patch([[1.13,1.2,1.52].map((x,i)=>[s*x,[3.95,4.02,4.05][i],18.62]),[1.13,1.2,1.62].map((x,i)=>[s*x,[3.95,4.02,4.05][i],17.62])],grey,()=>[0,1,0]);
    k.box(s*1.375,3.45,18.12,.49,.5,1.0,dark,'tb');
    k.knob([s*1.25,4.02,18.36],[0,1,0],.05,.02,black,14);
    k.tube([[s*1.25,4.03,18.36],[s*1.25,4.08,18.36],[s*1.245,4.13,18.355],[s*1.235,4.19,18.34],[s*1.225,4.215,18.33]],t=>[.03,.017,.021,.025,.019][Math.round(t*4)],black,10);
    k.knob([s*1.225,4.2,18.312],[0,.2,-1],.008,.012,0xb8322a,8);
    k.knob([s*1.35,4.03,18.52],[0,1,0],.012,.045,black,10);k.tube([[s*1.29,4.085,18.52],[s*1.41,4.085,18.52]],.016,black,8);
    k.soft(s*1.29,4.0,17.92,.085,.05,.28,.02,black);
    q.add([[s*1.36+.12,4.055,17.7],[s*1.36-.12,4.055,17.7],[s*1.36-.12,4.058,17.88],[s*1.36+.12,4.058,17.88]],panelCell('side'));
    k.soft(s*1.56,3.74,17.95,.05,.2,.5,.015,black);k.soft(s*1.555,3.84,17.98,.02,.2,.32,.004,0xe4e1d6);
    // Seats: sheepskin over a shell, head rest, folding arm, five-point belt.
    const x=s*.53,z=17.86;
    k.prism([[z-.24,3.83],[z-.26,3.9],[z-.2,3.955],[z+.2,3.965],[z+.25,3.92],[z+.22,3.83]],x-.24,x+.24,.035,fleece);
    k.prism([[z-.14,3.93],[z-.19,4.15],[z-.25,4.5],[z-.3,4.58],[z-.35,4.54],[z-.31,4.2],[z-.25,3.88]],x-.23,x+.23,.04,cloth);
    k.prism([[z-.125,3.99],[z-.175,4.17],[z-.215,4.42],[z-.24,4.42],[z-.2,4.1],[z-.15,3.98]],x-.18,x+.18,.02,fleece);
    k.soft(x,4.56,z-.31,.26,.2,.08,.035,cloth);
    k.box(x,3.45,z,.3,.38,.32,black);k.box(x,3.46,17.95,.36,.02,.95,0x7c868e);
    k.soft(x-s*.27,4.1,z+.02,.05,.045,.36,.02,black);
    for(const d of [-.09,.09])k.patch([[[x+d-.022,3.972,z+.1],[x+d+.022,3.972,z+.1]],[[x+d-.022,3.97,z-.08],[x+d+.022,3.97,z-.08]],[[x+d*.8-.022,4.2,z-.17],[x+d*.8+.022,4.2,z-.17]],[[x+d*.5-.022,4.52,z-.235],[x+d*.5+.022,4.52,z-.235]]],0x8b2f2a,()=>[0,.5,1]);
    k.knob([x,3.972,z+.02],[0,1,0],.035,.018,0xaeb6bb,12);
  });
  // Centre pedestal: keyed displays, thrust levers in their slots, flap and speed brake handles, trim wheels.
  const P=.29,py=z=>3.895+(z-17.72)*.004;
  k.patch([[-P,P].map(x=>[x,py(18.95),18.95]),[-P,P].map(x=>[x,py(17.72),17.72]),[-P,P].map(x=>[x,floor,17.76])],[grey,grey,dark],()=>[0,1,-1]);
  both(s=>k.face([s*P,floor,17.74],[s*P,floor,19],[s*P,py(19),19],[s*P,py(17.72),17.72],dark,[s,0,0]));
  q.add([[P-.01,py(17.74)+.003,17.74],[.01-P,py(17.74)+.003,17.74],[.01-P,py(18.92)+.003,18.92],[P-.01,py(18.92)+.003,18.92]],panelCell('pedestal'));
  both(s=>{
    const y=py(18.38);
    k.tube([[s*.036,y,18.36],[s*.036,y+.1,18.38],[s*.036,y+.13,18.385]],.011,trim,8);
    k.soft(s*.045,y+.115,18.385,.062,.036,.05,.014,0xdadfe2);
    k.knob([s*.078,y+.133,18.385],[s,0,0],.008,.005,0xb8322a,8);
    k.tube(Array.from({length:9},(_,i)=>{const a=Math.PI*(i/8);return [s*.125,y-.005+Math.sin(a)*.05,18.36+Math.cos(a)*.13];}),.014,black,6);
  });
  k.tube([[-.165,py(17.86),17.9],[-.165,py(17.86)+.075,17.89]],.007,trim,6);k.soft(-.165,py(17.86)+.065,17.89,.05,.022,.026,.008,0xdfe3e5);
  k.tube([[.17,py(17.95),17.96],[.17,py(17.95)+.075,17.95]],.007,trim,6);k.soft(.17,py(17.95)+.065,17.95,.045,.02,.03,.008,0xdfe3e5);
  k.soft(0,py(17.85),17.85,.05,.03,.06,.01,0xb8322a);
  // Overhead panel, tipped towards the pilots.
  k.soft(0,5.2,17.86,.84,.1,1.06,.03,dark,p=>[p[0],p[1]-(p[2]-17.86)*.13,p[2]]);
  const oy=z=>5.197-(z-17.86)*.13;
  q.add([[.4,oy(18.36),18.36],[-.4,oy(18.36),18.36],[-.4,oy(17.36),17.36],[.4,oy(17.36),17.36]],panelCell('over'));
  // Back wall: breakers behind the first officer, a coat locker and jump seat behind the captain.
  k.box(-1.1,floor,back+.05,1.28,1.95,.1,grey,'fb');
  q.add([[-.62,3.75,back+.103],[-1.42,3.75,back+.103],[-1.42,5.15,back+.103],[-.62,5.15,back+.103]],panelCell('breakers'));
  k.box(1.1,floor,back+.04,1.28,1.95,.08,liner,'fb');
  k.soft(1.02,floor+.45,back+.13,.42,.5,.09,.03,cloth);k.soft(1.02,floor+.98,back+.12,.38,.4,.07,.03,cloth);
  k.soft(.66,floor+1.1,back+.1,.12,.42,.1,.04,0xb02a22);
  // Standby compass on the centre post.
  k.soft(0,4.98,18.64,.085,.075,.07,.015,black);
  q.add([[.034,4.99,18.602],[-.034,4.99,18.602],[-.034,5.05,18.602],[.034,5.05,18.602]],panelCell('compass'));

  const root=new T.Group(),map=paintPanels(T);
  const shell=new T.Mesh(k.geometry(T),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  shell.name='flight-deck';root.add(shell);
  let panels;
  if(map){panels=new T.Mesh(q.geometry(T,{normals:false}),new T.MeshBasicMaterial({map,side:T.DoubleSide}));panels.name='flight-deck-panels';root.add(panels);}
  root.userData.light=night=>{shell.material.color.setScalar(night ? .35:1.35);panels?.material.color.setScalar(night ? .75:.72);};
  root.userData.triangles=k.triangles;
  return root;
}
