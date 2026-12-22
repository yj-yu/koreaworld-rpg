// Station nameplates, directional light boxes and LED displays are different
// objects. Paint each at its physical aspect ratio. Shrink type uniformly
// for long destinations and never use fillText's width scaling.
const paper='#eef0e9', ink='#20262a', yellow='#ffc932';
const grey='#394349';
export function makePlate(T,parent,kind,w,h,x,y,z,angle=0) {
  const canvas=document.createElement('canvas');
  const density=kind==='banner'?102:['speed','cabRoute','caution','boarding'].includes(kind)?768:320;
  canvas.width=Math.min(1536,Math.round(w*density));
  canvas.height=Math.round(canvas.width*h/w);
  const c=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map:texture,toneMapped:false,alphaTest:.45
  }));
  panel.name='metro-sign-'+kind;
  parent.add(panel);
  panel.position.set(x,y,z);
  panel.rotation.y=angle;
  c.textBaseline='middle';
  c.textAlign='center';
  function text(value,cx,cy,width,height,colour,weight=700) {
    if (!value) return;
    const font=' "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    const size=Math.floor(H*height);
    c.font=weight+' '+size+'px'+font;
    const fit=Math.min(1,W*width/Math.max(1,c.measureText(value).width));
    if (fit<1) c.font=weight+' '+Math.floor(size*fit)+'px'+font;
    c.fillStyle=colour;
    c.fillText(value,W*cx,H*cy);
  }
  function box(a,b,u,v,colour) {
    c.fillStyle=colour;
    c.fillRect(W*a,H*b,W*u,H*v);
  }
  function disc(cx,cy,r,colour) {
    c.fillStyle=colour;
    c.beginPath();
    c.arc(cx*W,cy*H,r*H,0,Math.PI*2);
    c.fill();
  }
  function capsule(pad,colour) {
    const r=.5-pad;
    box(.5*H/W,pad,1-H/W,2*r,colour);
    for (const cx of [.5*H/W,1-.5*H/W]) disc(cx,.5,r,colour);
  }
  function arrow(x,colour,side=0) {
    c.save();
    c.translate(W*x,H*.5);
    c.scale(H,H);
    if(side) c.rotate(side*Math.PI/2);
    c.strokeStyle=colour;
    c.lineWidth=.065;
    c.beginPath();
    c.moveTo(0,.245); c.lineTo(0,-.235);
    c.moveTo(-.21,-.03); c.lineTo(0,-.24); c.lineTo(.21,-.03);
    c.stroke();
    c.restore();
  }
  function badge(id,cx,col,r) {
    disc(cx,.5,r,col);
    text(id,cx,.518,1.68*r*H/W,.34,paper,800);
  }
  function frame(bg) {
    box(0,0,1,1,'#30383a');
    box(.005,.021,.99,.956,'#818888');
    box(.009,.039,.982,.913,bg);
  }
  let previous;
  function paint(main,sub,line,code) {
    if (previous && previous.main===main && previous.sub===sub &&
        previous.line===line && previous.code===code) return;
    previous={main,sub,line,code};
    const col=line?.color || grey;
    c.clearRect(0,0,W,H);
    if(kind==='banner') {
      // A skyline cut from layered mountain silhouettes, below the title.
      box(0,0,1,1,col);
      text(main,.5,.183,.85,.122,paper,800);
      text(sub,.5,.29,.88,.051,paper);
      disc(.7,.564,.105,'#edac61');
      for(let j=0;j<3;j++) {
        c.fillStyle=['#92bfc1','#4e909a','#183c56'][j];
        c.beginPath();c.moveTo(0,H);
        for(let i=0;i<=15;i++) c.lineTo(W*i/15,H*(.66+j*.105+.042*Math.cos(.7*i+j*3)+.012*Math.sin(i*17)));
        c.lineTo(W,H);c.closePath();c.fill();
      }
      box(.314,.435,.014,.24,paper);box(.29,.51,.062,.038,paper);
      box(.307,.54,.028,.135,paper);
    } else if(kind==='departures') {
      frame('#0c1b26');
      box(.01,.022,.98,.136,'#14517d');
      for(const [i,heading] of ['열차','행선지','타는 곳','도착'].entries())
        text(heading,[.213,.514,.725,.891][i],.091,.17,.084,paper);
      main.forEach((row,i)=>{
        const cy=.231+i*.132;
        if(i%2) box(.01,cy-.06,.98,.119,'#192e40');
        text(row.name,.213,cy,.36,.088,paper);
        text(row.dest,.514,cy,.21,.093,'#ffdd76');
        text(String(row.number),.725,cy,.12,.091,paper);
        text(row.wait?row.wait+'s':'승차',.891,cy,.14,.084,row.wait?paper:'#68edbe');
      });
    } else if(kind==='rail-name') {
      text(main,.5,.345,.96,.61,paper,800);
      text(sub,.5,.81,.94,.25,paper,600);
    } else if(kind==='rail-entry') {
      frame(col);
      text(main,.325,.507,.55,.624,paper,800);
      box(.615,.184,.005,.632,paper);
      text(sub,.797,.501,.33,.35,paper);
    } else if(kind==='neighbours') {
      // Looking from the platform, positive track X runs to the left.
      box(0,0,1,1,'#e2e7e6');
      function neighbour(stop,x) {
        if(!stop) return;
        badge(stop.codes?.[line.id] || line.id,x-.091,col,.121);
        text(stop.labelName,x+.019,.393,.162,.216,ink);
        text(stop.signEn,x+.019,.667,.162,.119,grey,500);
      }
      neighbour(sub,.141);
      neighbour(code,.863);
      if(sub) {
        c.beginPath();
        c.strokeStyle=ink;
        c.lineWidth=H*.027;
        c.moveTo(.313*W,.5*H); c.lineTo(.269*W,.5*H);
        c.moveTo(.285*W,.365*H); c.lineTo(.269*W,.5*H); c.lineTo(.285*W,.635*H);
        c.stroke();
      }
      badge(main.codes?.[line.id] || line.id,.374,col,.194);
      text(main.labelName,.493,.508,.169,.372,ink,800);
      text(main.signEn,.661,.52,.154,.16,grey,600);
    } else if(kind==='caution') {
      capsule(.012,'#493838');
      c.beginPath();
      c.moveTo(W*.166,H*.174); c.lineTo(W*.07,H*.768); c.lineTo(W*.264,H*.768);
      c.closePath(); c.fillStyle=yellow; c.fill();
      text('!',.166,.568,.076,.407,ink,900);
      text('발빠짐 주의',.594,.384,.598,.344,yellow,800);
      text('Watch your step',.594,.716,.604,.173,paper,600);
    } else if(kind==='boarding') {
      // Centre lane is for alighting. Wait for the train on either side.
      for(const [x,d] of [[.137,1],[.5,-1],[.863,1]]) {
        c.fillStyle=d>0?ink:'#486c51';
        c.beginPath(); c.moveTo(W*x,H*(.5-d*.393));
        c.lineTo(W*(x-.063),H*(.5+d*.393));
        c.lineTo(W*(x+.063),H*(.5+d*.393)); c.closePath(); c.fill();
      }
      box(.21,.163,.158,.674,ink);
      text(main,.289,.526,.126,.46,paper,800);
    } else if(kind==='station') {
      capsule(0,'#182327');
      capsule(.016,col);
      capsule(.078,'#a8b4ae');
      capsule(.094,paper);
      badge(code || line.id,.14,col,.295);
      if(code==='214' && line.id==='2') {
        text(main,.399,.374,.297,.355,ink,800);
        text('(동서울터미널)',.698,.391,.322,.165,ink,600);
        text(sub,.4,.67,.302,.158,grey,700);
        text('(Dongseoul Bus Terminal)',.703,.676,.323,.127,grey,500);
      } else {
        text(main,.56,.36,.62,.378,ink,800);
        text(sub,.56,.694,.64,.202,grey,600);
      }
    } else if (kind==='fire') {
      box(0,0,1,1,'#bac1c1');
      text(main,.5,.357,.89,.59,'#a61810');
      text(sub,.5,.794,.88,.188,'#92302a');
    } else if(kind==='exitPost') {
      const bright=sub==='yellow',type=bright?ink:paper;
      box(0,0,1,1,bright?yellow:ink);
      text('↖',.5,.147,.68,.119,type);
      text('나가는 곳',.5,.289,.89,.054,type);
      text('Exit',.5,.344,.82,.049,type,500);
      box(.174,.407,.652,.103,bright?ink:yellow);
      text(main,.5,.459,.58,.083,bright?yellow:ink);
    } else if(kind==='exit') {
      frame(ink);
      box(.01,.04,.227,.91,yellow);
      arrow(.12,ink,code);
      text('나가는 곳',.48,.367,.412,.356,yellow);
      text('Exit',.48,.73,.36,.227,paper,500);
      box(.747,.146,.207,.703,yellow);
      text(main,.85,.526,.186,.537,ink,800);
    } else if(kind==='speed') {
      frame('#10232c');
      text('열차 속도',.22,.209,.337,.147,'#9fb5bf',500);
      text(String(main),.29,.548,.393,.428,'#eefffa');
      text('km/h',.673,.556,.287,.192,'#9fb5bf');
      for(let i=0;i<30;i++)
        box(.048+i*.03,.814,.023,.062,i*(line?.maxKmh ?? 300)<main*30?'#61dda3':'#3b5362');
    } else if(kind==='cabRoute') {
      frame('#12262e');
      box(.044,.157,.034,.676,col);
      text(sub?'정차 중':'운행 정보',.38,.25,.478,.155,'#aabfc6');
      text(main,.52,.586,.804,.289,'#ddf3ee');
      box(.787,.173,.122,.087,sub?'#f9be68':'#71deac');
    } else if(kind==='headcode') {
      frame('#181f21');
      text(sub,.186,.52,.295,.58,'#b9edb3');
      text(main,.651,.52,.625,.711,'#ff9a49');
    } else if(kind==='route') {
      frame(paper);
      const span=.94/main.length;
      box(.03,.62,.94,.086,col);
      main.forEach((name,i)=>{
        const x=.03+span*(i+.5);
        disc(x,.66,i===sub ? .166 : .121,i===sub?'#d0322e':col);
        disc(x,.66,.067,paper);
        text(name,x,.344,span*.916,.26,i===sub?'#ad291f':ink,600);
      });
    } else if(kind==='led') {
      frame('#101915');
      text(main,.5,.331,.9,.41,'#f8d980');
      text(sub,.5,.735,.92,.243,'#b6dcc7',500);
      for(let i=2;i<H-2;i+=3) box(.01,i/H,.98,.65/H,'#111b1750');
    } else if(kind==='change') {
      frame('#22252b');
      arrow(.071,paper);
      badge(line.id,.208,col,.322);
      text(main,.493,sub?.35:.51,.38,.339,paper);
      text(sub,.493,.719,.38,.197,'#ccd1d1',500);
      box(.713,.176,.003,.648,'#818888');
      text('갈아타는 곳',.852,.369,.24,.218,paper);
      text('Transfer',.852,.689,.24,.164,'#ccd1d1',500);
    } else if(kind==='platform' || kind==='passage') {
      frame(paper);
      box(.01,.04,.233,.91,col);
      disc(.126,.5,.324,paper);
      text(line.id,.126,.515,.162,.433,ink,800);
      text(main,.548,.37,.545,.334,ink);
      text(sub,.548,.726,.55,.195,grey,500);
      arrow(.91,ink,kind==='platform'?code:0);
    } else {
      frame(ink);
      text(main,.5,.357,.89,.366,paper);
      text(sub,.5,.721,.9,.211,'#b8c9cc',500);
    }
    if(kind==='boarding' || kind==='caution') {
      texture.needsUpdate=true;
      return;
    }
    // A broad highlight under the diffuser lip and a shaded bottom seam.
    for(let i=0;i<8;i++) {
      const pad=kind==='station'?.5*H/W:.012;
      box(pad,.03+i*.015,1-2*pad,.016,'rgba(255,255,255,'+(.155-.018*i)+')');
      box(pad,.968-i*.01,1-2*pad,.011,'rgba(0,0,0,'+(.18-.02*i)+')');
    }
    texture.needsUpdate=true;
  }
  return {panel,paint};
}
