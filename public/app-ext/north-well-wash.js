// Draw in the same plan view as the landing. The low, soft marks
// under the vessels are part of the finish and need no extra planes.
export function tideMarks(c,kind,rand){
  function patch(x,z,w,d,r,col){
    c.fillStyle=col;
    c.beginPath();c.ellipse(x,z,w,d,r,0,Math.PI*2);c.fill();
  }
  function shade(x,z,w,d,size){
    for(let i=0;i<8;i++){
      const k=i*size/8;
      patch(x,z,w+k,d+k,0,'#301c1430');
    }
  }
  function spill(x,z,w,d){
    for(let j=0;j<37;j++){
      const a=j*2.39,r=rand();
      const u=x+w*Math.sin(a)*r,v=z+d*Math.cos(a)*r;
      patch(u,v,w*(.08+rand()*.27),d*.27,.09,'#3c3c3220');
      if(j%2)patch(u,v,.009,.027,.71,'#fffbc348');
    }
  }
  c.save();
  c.translate(122,122);c.scale(60,60);
  const path=kind==='path',lane=kind==='lane';
  const rim=lane ? .732 : path ? .612 : .715;
  shade(0,0,rim,rim,.182);
  if(lane){
    shade(-1.38,-.274,.173,.108,.11);
    shade(-1.121,.194,.108,.111,.12);
    shade(-1.185,.835,.116,.116,.13);
    spill(-.65,.86,.256,.64);spill(-1.065,.84,.427,.327);
    for(let k=0;k<220;k++)patch(rand()*2.64-1.87,.48-rand()**3*.141,
      rand()*.073+.012,.006+rand()*.025,0,'#543d213f');
  }else if(path){
    shade(-.841,.456,.086,.092,.096);
    shade(.919,-.147,.086,.092,.096);
    spill(0,.924,.41,.174);spill(-.864,.51,.168,.158);
    for(let k=0;k<470;k++){
      const u=(.768+rand()**.4*.446)*(rand()>.5?1:-1),v=-.925+2.47*rand();
      patch(u,v,.01+rand()*.091,.02+rand()*.044,0,k%2?'#565b2442':'#4642234d');
    }
    c.fillStyle='#25281b1f';
    for(let i=-3;i<5;i++)for(let j=0;j<8;j++)
      c.fillRect(-1.26,i*.3,2.52,.009*j);
  }else{
    shade(-1.15,.194,.119,.119,.104);shade(-1.137,.631,.124,.124,.104);
    spill(-.908,.57,.432,.343);spill(-.071,1.298,.336,.782);
    for(let i=0;i<196;i++){
      const t=rand()*Math.PI*2,r=1.71-.275*rand()**3;
      patch(r*Math.cos(t),r*Math.sin(t),.014+rand()*.081,.016,t,'#5a3b2749');
    }
  }
  c.restore();
}

// Project the floor once across all fan triangles and stone joints.
// The sides of the steps keep their own aggregate and moss textures.
export function projectFloor(geo,limit){
  const {position,normal,uv}=geo.attributes;
  for(let i=0;i<limit;i++){
    if(normal.getY(i)<.999)continue;
    const x=position.getX(i),z=position.getZ(i);
    if(Math.abs(x)>2||Math.abs(z)>2)continue;
    uv.setXY(i,(384+x*60)/512,1-(128+z*60)/512);
  }
}
