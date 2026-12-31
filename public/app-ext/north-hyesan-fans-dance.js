import {reach} from './north-pedestrian.js';
import {articulate} from './north-hyesan-fans-fold.js';
import {flutter} from './north-hyesan-fans-silk.js';

const {PI,cos,sin,max,min}=Math;

export function dance(T,q,i){
  const move=reach(T),fold=articulate(T,q),drape=flutter(T,q);
  const dir=new T.Vector3(),joint=new T.Vector3();
  const row=i%2,stagger=(i-2)*.41;
  return (time,still)=>{
    const beat=2*PI*time/4.8;
    const phrase=beat*.25;
    const a=beat+stagger*(1.31+.78*sin(phrase));
    const sweep=.5+.5*cos(a*.5+row*.462);
    const shoulder=.012*sin(4*a);
    const lean=.108*cos(a),turn=.452*sin(a*.5)+.187*sin(phrase);
    const x=.096*sin(beat)+.017*sin(a*2);
    const z=.033*cos(beat*2),y=.892+.033*cos(beat*2)+shoulder-.053*sweep;
    q.base.position.set(x*.44,0,z*.41);
    q.top.position.set(x,y,z);
    q.top.rotation.set(.042+.084*sweep,turn,lean,'YXZ');
    q.head.position.set(0,.578,.047).applyQuaternion(q.top.quaternion).add(q.top.position);
    q.head.rotation.set(.016+.134*cos(a),turn-.34+.211*sin(a),lean*.73,'YXZ');
    q.gown.position.copy(q.top.position);
    q.gown.rotation.y=turn;
    q.hem.rotation.y=.384*sin(.5*a-.438)+.186*sin(phrase-.233);
    q.hem.position.set(.043*sin(beat-.45),y,z*.45);
    q.hem.scale.y=(y-.065-.033*sweep)/.824;
    for(const s of [-1,1]){
      const foot=q['shoe'+s],ankle=q['shin'+s];
      const lift=max(0,s*cos(beat))**2;
      foot.position.set(s*(.117+.11*lift),.064*lift,-.013*s+.102*lift);
      foot.rotation.set(.275*lift,s*.173,0);
      ankle.position.set(0,.115,0).applyQuaternion(foot.quaternion).add(foot.position);
      ankle.rotation.set(-.213*lift,0,(.148+.34*lift)*s);
      const arm=q['arm'+s],fore=q['sleeve'+s],hand=q['hand'+s];
      arm.position.set(.165*s,.381+s*shoulder,.001)
        .applyQuaternion(q.top.quaternion).add(q.top.position);
      const high=s<0?.5-.5*cos(a):.5+.5*cos(a);
      const out=s<0?.469-.331*high:.438-.212*high;
      dir.set(s*out,-.293+.829*high,.207+.128*sin(a+.3*s));
      dir.applyAxisAngle(joint.set(0,1,0),turn*.56);
      dir.clampLength(.323,.557);
      if(s>0){
        // Keep the streamer clear of the hem without letting a
        // sideways lean pull the wrist beyond the sleeve.
        dir.x=max(.406-arm.position.x,dir.x);
        const span=Math.sqrt(.562**2-dir.x**2);
        const limit=min(1,span/Math.hypot(dir.y,dir.z));
        dir.y*=limit;dir.z*=limit;
      }
      hand.position.copy(arm.position).add(dir);
      move(arm,fore,hand.position,.307,.273,.782*s,-1,-.403);
      hand.rotation.set(-.254+.714*high,turn*.74+.296*sin(a),
        -s*(.292+1.437*(1-high)-.481*sin(a)),'YXZ');
    }
    fold(q['hand-1'],.435+.565*(.5-.5*cos(a-.731)));
    drape(time,q.hand1.position,still);
  };
}
