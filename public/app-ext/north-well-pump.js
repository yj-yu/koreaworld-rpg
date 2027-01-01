import { rod } from './north-moorings.js';
import { cast, iron, plank } from './north-well-paint.js';
import { band, pail, white } from './north-well-forms.js';
const {sin,cos,PI}=Math;
const worn=0x385f5f,bolt=0x53504a,metal=0x899087;

// Follow the centreline around a quarter turn. The last ring doubles
// back into the pipe so the mouth is hollow even when seen from below.
function spout(g){
  const p=(y,z,a,r,j)=>{
    const b=j*PI/6;
    return [r*sin(b),y+r*cos(b)*cos(a),z+r*cos(b)*sin(a)];
  };
  const rows=[[.882,.083,0,.063,0xb6c4b4],[.882,.194,0,.061,white],
    [.882,.214,0,.047,white],[.882,.399,0,.047,white]];
  for(let i=1;i<=5;i++){
    const a=PI*i/10;
    rows.push([.796+.086*cos(a),.399+.086*sin(a),a,.046,i===5?metal:white]);
  }
  for(const [h,r,c] of [[.738,.046,worn],[.733,.053,metal],[.714,.053,0x86725a],
    [.711,.036,0x353b39],[.799,.036,0x1b201e]])rows.push([h,.485,PI*.5,r,c]);
  const pt=(i,j)=>p(...rows[i].slice(0,4),j);
  for(let i=0;i+1<rows.length;i++){
    const col=rows[i][4];
    for(let j=0;j<12;j++)g.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),col,
      col===white?[iron[0]+13*j,iron[1],13,iron[3]]:null);
  }
  for(let j=0;j<12;j++)g.face([0,.799,.485],pt(rows.length-1,j+1),
    pt(rows.length-1,j),null,0x121718);
}

function rocker(g){
  // Fork, spindle and rod lie on the same vertical plane.
  for(const s of [-1,1]){
    g.box(-.126,1.037,.052*s,.07,.209,.035,white,iron);
    g.box(-.126,1.121,.072*s,.055,.055,.032,bolt);
    g.box(0,1.186,.031*s,.043,.104,.017,metal);
    rod(g,[-.125,1.12,s*.019],[0,1.222,s*.019],.014,worn);
    rod(g,[-.125,1.12,s*.019],[-.4,1.022,s*.019],.014,worn);
  }
  g.box(-.125,1.12,0,.028,.028,.186,metal);
  g.box(0,1.223,0,.04,.04,.113,bolt);
  rod(g,[-.401,1.022,0],[-.676,1.003,0],.025,worn);
  g.box(-.767,1.004,0,.269,.05,.061,white,plank);
  g.box(-.893,1.004,0,.027,.051,.063,metal);
}

function can(g,col){
  const x=.168,d=.113;
  g.box(0,.163,0,2*x,.297,2*d,col);
  for(const s of [-1,1]){
    g.box(s*x,.163,0,.026,.291,.197,col);
    g.box(0,.17,d*s,.303,.225,.016,col);
    for(const y of [.03,.272])g.box(0,y,0,.354,.024,.241,col);
    rod(g,[-.122,.076,s*.123],[.122,.263,s*.123],.009,col);
    rod(g,[-.122,.263,s*.123],[.122,.076,s*.123],.009,col);
    g.box(.025+s*.071,.351,0,.034,.108,.046,col);
  }
  g.box(.024,.394,0,.186,.037,.047,col);
  g.barrel(-.119,.057,[[.31,.039,col],[.332,.042,0x9d4232],[.359,.042]],10);
}

export function pump(g,put,stop){
  put(0,0,0);
  band(g,24,[[-.219,.742,white,cast],[.296,.742,0xc3b695,cast],
    [.327,.714,white,cast],[.327,.189]],0x7a735f);
  stop(0,0,1.44,1.44,1.32);
  band(g,16,[[.327,.178,bolt],[.351,.177,white,iron],[.363,.131,white,iron],
    [.405,.103,white,iron],[.447,.088,white,iron],[.77,.086,white,iron],
    [.781,.114,white,iron],[.8,.115,worn],[.824,.102,white,iron],
    [.964,.102,white,iron],[.969,.126,metal],[.998,.126,white,iron],
    [1.016,.045,worn],[1.026,.043]],metal);
  g.barrel(0,0,[[1.026,.013,metal],[1.189,.013]],8);
  for(let j=0;j<6;j++){
    const a=j*PI/3;
    g.barrel(.141*cos(a),.141*sin(a),[[.35,.018,bolt],[.371,.017]],6);
    g.barrel(.112*cos(a),.112*sin(a),[[.995,.009,0x82654c],[1.008,.009]],6);
  }
  rocker(g);spout(g);
  put(0,.327,.485,-6);pail(g,0xe1512d,true,.751);
  // The two containers rest against the back edge, leaving the approach clear.
  put(-1.388,.111,-.274,-8);can(g,0xe7b441);
  put(-1.121,.111,.194,23);pail(g);
  stop(-1.281,-.054,.625,.831,.561);
  put(-1.185,.231,.835,13);pail(g,0x45778f,true,1.03);
  stop(-1.185,.835,.34,.34,.744);
}
