// The high red cheeks flare out from the moving rubber apron. A
// removable inspection panel occupies the lower end on each side.
import { length, drum } from './north-taehongdan-belt.js';
import { red, rust, coral, iron, alloy, shade, pin } from './north-taehongdan-lift.js';

const pale=0xf3ead2,amber=0xf6ac30;
export function* cheeks(kit){
  const {box,face}=kit;
  const span=length+.174;
  for(const s of [-1,1]){
    const skin=(x,y,d=0)=>[x,y,s*(.674+.209*y+d)];
    const side=(x,y,u,v,d,c)=>{
      const q=[skin(x,y,d),skin(u,y,d),skin(u,v,d),skin(x,v,d)];
      face(...(s>0?q:q.reverse()),c);
    };
    side(-.128,-.084,length+.046,.625,0,red);
    const a=skin(-.128,-.084,-.038),b=skin(length+.046,-.084,-.038);
    const c=skin(length+.046,.625,-.038),d=skin(-.128,.625,-.038);
    face(...(s>0?[a,d,c,b]:[a,b,c,d]),rust);
    box(length*.5-.041,.63,s*.805,span+.072,.076,.089,coral);
    box(length*.5,-.037,s*.664,length+.186,.119,.072,rust);
    box(length*.5,-.098,s*.669,length+.185,.026,.099,coral);
    for(let j=0;j<=7;j++){
      const x=-.118+j*(span-.024)/7;
      const edge=s>0?coral:rust;
      side(x-.038,-.041,x+.038,.621,.061,j%3?red:coral);
      for(const q of [-1,1]){
        const u=x+q*.038;
        const flap=[skin(u,-.052),skin(u,-.052,.061),skin(u,.622,.061),skin(u,.622)];
        face(...(q===s?flap.reverse():flap),q>0?edge:rust);
      }
      box(x,.638,s*.831,.098,.095,.104,rust);
      for(const y of [.041,.532])pin(kit,skin(x,y,.053),skin(x,y,.083),.021,alloy);
    }
    side(.753,.171,1.312,.42,.016,rust);
    side(.771,.195,1.296,.407,.024,red);
    side(.854,.267,1.189,.365,.027,pale);
    for(let j=0;j<3;j++)side(.901,.277+j*.028,1.137-j*.035,.289+j*.028,.033,shade);
    for(const x of [.135,2.36,4.706]){
      side(x,.012,x+.273,.102,.018,shade);
      side(x+.014,.024,x+.257,.089,.027,x<4?amber:pale);
    }
    // Black discharge lip and the striped end guarding the drive.
    box(length+.046,.082,s*.71,.128,.263,.118,rust);
    box(length+.116,.084,s*.71,.02,.203,.091,pale);
    box(length+.127,.086,s*.71,.013,.072,.091,red);
    pin(kit,[length,-drum,s*.894],[length,-drum,s*.989],.146,rust,12);
    pin(kit,[length,-drum,s*.985],[length,-drum,s*1.011],.116,red,12);
    yield;
  }
  // The lower elevator draws from behind the covered throat.
  box(.213,.605,0,.738,.075,1.566,red);
  box(-.137,.234,0,.072,.793,1.448,rust);
  box(.573,.447,0,.045,.329,1.497,rust);
  for(let j=-4;j<=4;j++)box(.597,.373,j*.139,.025,.141,.121,shade);
  for(let j=-1;j<=1;j++)box(.18,.652,j*.479,.587,.035,.053,coral);
  yield;
}

// A turned rim, axle cap and one offset witness mark per roller.
export function roller(kit){
  pin(kit,[0,0,-.625],[0,0,.625],drum-.006,shade,16);
  for(const s of [-1,1]){
    pin(kit,[0,0,.619*s],[0,0,.642*s],drum,iron,16);
    pin(kit,[0,0,.812*s],[0,0,.879*s],.066,iron,10);
    kit.box(0,.033,.88*s,.018,.045,.012,amber);
  }
}
