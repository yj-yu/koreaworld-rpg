// Folded metal tiles and the fascia below the slopes. Put each
// end of the ridge in its own vertical plane for the end glazing.
export function gable(m,trim,y,w,d,rise,tone,edge){
  const b=w/2+.48,t=d/2+.741,h=y+rise;
  for(const j of [-1,1]){
    const l=-b*j,r=b*j,z=t*j;
    m?.face([[l,y,z],[r,y,z],[r,h,0],[l,h,0]],tone);
    m?.face([[l,y-.214,z],[l,h-.214,0],[r,h-.214,0],[r,y-.214,z]],edge);
    m?.face([[r,y,z],[r,y,-z],[r,h,0]],edge);
    m?.face([[r-.507*j,y-.271,z],[r-.507*j,h-.266,0],[r-.507*j,y-.271,-z]],edge);
    m?.block(0,y-.204,z,w+1.061,.219,.117,edge);
    if(!trim)continue;
    const n=Math.ceil(w/1.241);
    for(let i=0;i<=n;i++){
      const x=(w+.632)*(i/n-.5);
      trim.face([[x-.022*j,y+.043,z],[x+.022*j,y+.043,z],
        [x+.022*j,h+.042,0],[x-.022*j,h+.042,0]],tone<0x400000?0x254d5e:0x66332c);
    }
  }
  m?.block(0,h-.067,0,w+1.042,.135,.296,tone);
}
export function glazing(m,trim,x,h,v,w,H,s=1){
  const a=w*.477,z=v+.083*s;
  m?.pane(x,h,z,w,H,0x425967,s,0);
  if(!trim)return;
  for(const u of [x-a,x+a])trim.block(u,h-.085,z,.092,H+.17,.102,0xe6e3d7);
  trim.block(x,h-.052,z,w+.151,.125,.154,0xd4d9d8);
  trim.block(x,h+H,z,w+.15,.096,.154,0xf2ebd8);
  trim.block(x,h,z,.057,H,.117,0xd9d9c8);
  trim.block(x,h+.723*H,z,w,.047,.127,0xdee4db);
}
