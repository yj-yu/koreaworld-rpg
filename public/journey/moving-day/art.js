const ns = 'http://www.w3.org/2000/svg';

function svg(tag,attrs) {
  const node = document.createElementNS(ns,tag);
  for (const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
  return node;
}

// Original single-stroke symbols for the shipping labels.
const drawings = {
  bread: [
    'M7 32 Q1 21 12 15 Q24 7 36 15 Q47 21 41 32 L38 36 H10 Z',
    'M13 15 L18 23 M22 13 L27 21 M32 14 L36 21'
  ],
  camera: [
    'M6 15 H14 L17 10 H30 L34 15 H42 V38 H6 Z',
    'M32 26 A8 8 0 1 1 16 26 A8 8 0 1 1 32 26 M36 20 H38'
  ],
  leaf: [
    'M24 39 V25 Q7 27 7 11 Q22 11 24 25 Q25 8 41 7 Q41 25 24 25',
    'M15 39 H33 M16 19 L24 25 L32 17'
  ],
  bowl: [
    'M5 21 H43 Q40 36 24 36 Q8 36 5 21 Z',
    'M17 40 H31 M16 15 Q12 11 16 7 M24 15 Q20 11 24 7 M32 15 Q28 11 32 7'
  ],
  pair: [
    'M4 24 L15 12 L26 24 H23 V36 H7 V24 Z',
    'M24 22 L33 12 L44 24 H41 V36 H26 M13 36 V29 H17 V36 M31 36 V29 H35 V36'
  ],
  spool: [
    'M10 8 H38 V14 H34 V34 H38 V40 H10 V34 H14 V14 H10 Z',
    'M14 14 H34 L14 21 L34 27 L14 34 H34 L42 29'
  ],
  book: [
    'M24 14 Q15 7 5 12 V36 Q15 31 24 38 Q33 31 43 36 V12 Q33 7 24 14 V38',
    'M11 17 L18 19 M11 24 L18 26 M30 19 L37 17 M30 26 L37 24'
  ],
  table: [
    'M5 20 H43 V26 H5 Z M10 26 V40 H14 V26 M34 26 V40 H38 V26',
    'M17 13 H31 Q30 20 24 20 Q18 20 17 13 M24 9 V5'
  ]
};

export function stamp(house) {
  const icon = svg('svg',{viewBox:'0 0 48 48',width:48,height:48,'aria-hidden':'true'});
  icon.append(svg('rect',{x:0,y:0,width:48,height:48,rx:14,fill:house.tint}));
  for (const d of drawings[house.icon]) icon.append(svg('path',{
    d,fill:'none',stroke:'#162331','stroke-linejoin':'round','stroke-linecap':'round','stroke-width':2.5
  }));
  return icon;
}

export function truck() {
  const art = svg('svg',{viewBox:'0 0 248 100',width:248,height:100,'aria-hidden':'true'});
  const rect = (x,y,width,height,fill,rx=2) => art.append(svg('rect',{x,y,width,height,fill,rx}));
  const circle = (cx,cy,r,fill) => art.append(svg('circle',{cx,cy,r,fill}));
  const ink = '#101923';
  const gold = '#ffda88';
  circle(184,40,32,gold);
  for (const [x,h] of [[4,37],[26,55],[50,45],[72,64],[96,41],[180,35],[200,52],[222,38]]) {
    rect(x,82-h,20,h,'#385066');
    for (let y=88-h;y<73;y+=11) {
      rect(x+4,y,4,5,'#7492a7');
      rect(x+12,y,4,5,y%3 ? '#7492a7' : gold);
    }
  }
  rect(0,82,248,3,'#80e3c5');
  rect(48,20,93,52,'#e4f1f8',4);
  rect(145,36,31,36,'#80e3c5',4);
  rect(166,53,21,19,'#80e3c5',4);
  rect(153,41,19,13,ink);
  rect(44,69,147,8,ink);
  rect(181,59,6,5,gold);
  for (const x of [69,163]) {
    circle(x,76,12,ink);
    circle(x,76,6,'#f3f7fb');
    circle(x,76,2,ink);
  }
  rect(79,31,31,29,'#dc8644');
  rect(91,31,7,12,gold,0);
  rect(63,40,11,3,ink);
  rect(58,49,16,3,ink);
  art.classList.add('md-van');
  return art;
}
