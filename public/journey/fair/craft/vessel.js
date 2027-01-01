import {element} from '../../directory-controls.js';
import {pigment} from './glaze.js';

function svg(tag, parent, attrs = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  parent.appendChild(node);
  return node;
}

export function contour(rows, height) {
  const top = 214 - height;
  const dy = height / (rows.length - 1);
  let d = 'M ' + (155 - rows[0] * 10) + ' ' + top;
  // Cubic sections with vertical tangents stay inside the endpoint
  // bounds. The opposing sides share the same integer samples.
  for (let i = 1; i < rows.length; i++) {
    const y = top + i * dy;
    const a = 155 - rows[i - 1] * 10;
    const b = 155 - rows[i] * 10;
    d += ' C ' + a + ' ' + (y - .66 * dy) + ' ' + b + ' ' + (y - .34 * dy) + ' ' + b + ' ' + y;
  }
  const bottom = rows.at(-1) * 10;
  d += ' Q 155 228 ' + (155 + bottom) + ' 214';
  for (let i = rows.length - 2; i >= 0; i--) {
    const y = top + i * dy;
    const a = 155 + rows[i + 1] * 10;
    const b = 155 + rows[i] * 10;
    d += ' C ' + a + ' ' + (y + .66 * dy) + ' ' + b + ' ' + (y + .34 * dy) + ' ' + b + ' ' + y;
  }
  return d + ' Z';
}

function vignette(defs) {
  const shade = svg('linearGradient', defs, {id:'clay-shade'});
  for (const [offset, color, opacity] of [
    [0,'#271e2b',.46], [.11,'#070416',.13], [.31,'white',.29],
    [.52,'white',.06], [.76,'#151632',.17], [1,'#352035',.56],
  ]) {
    svg('stop', shade, {offset,'stop-color':color,'stop-opacity':opacity});
  }
}

function decoration(body, motif, y) {
  const ink = '#fff5d6';
  const belt = svg('g', body, {transform:'translate(155 ' + y + ')', opacity:.88});
  for (const shift of [-17, 17]) {
    svg('path', belt, {
      d:'M -105 ' + (shift - 6) + ' Q 0 ' + (shift + 6) + ' 105 ' + (shift - 6),
      fill:'none', stroke:ink, 'stroke-width':1.5,
    });
  }
  for (let x = -90; x <= 90; x += 30) {
    const stamp = svg('g', belt, {transform:'translate(' + x + ' ' + (-x*x/1600) + ')'});
    if (motif === 0) {
      for (let a = 0; a < 360; a += 60) {
        svg('ellipse', stamp, {cx:0,cy:-7,rx:2.6,ry:5,fill:ink,transform:'rotate(' + a + ')'});
      }
      svg('circle', stamp, {cx:0,cy:0,r:2,fill:'#392c37'});
    } else if (motif === 1) {
      for (const dy of [-5, 0, 5]) {
        svg('path', stamp, {
          d:'M -15 ' + dy + ' q 8 -12 15 0 t 15 0',
          stroke:ink,'stroke-width':2,fill:'none',
        });
      }
    } else {
      svg('path', stamp, {d:'M -12 8 L 0 -10 L 12 8 L 0 1 Z', fill:ink});
      svg('circle', stamp, {cx:10,cy:-7,r:2.5,fill:ink});
    }
  }
}

export function vessel(root, shape, rows, marks, motif, caption, selected = -1) {
  const height = shape.height;
  const top = 214 - height;
  const display = svg('svg', root, {
    viewBox:'0 0 310 240', class:'clay-vessel', role:'img', 'aria-label':caption,
  });
  const defs = svg('defs', display);
  vignette(defs);
  const d = contour(rows, height);
  const clip = svg('clipPath', defs, {id:'clay-profile'});
  svg('path', clip, {d});
  svg('ellipse', display, {cx:155,cy:219,rx:115,ry:11,fill:'#0d1621'});
  const colour = pigment(marks || [0, 0, 0]);
  svg('path', display, {d,fill:colour});
  const body = svg('g', display, {'clip-path':'url(#clay-profile)'});
  if (marks) decoration(body, motif, top + height * .56);
  svg('path', body, {d,fill:'url(#clay-shade)'});
  for (const y of [211, 215]) {
    svg('path', body, {d:'M 55 ' + y + ' Q 155 ' + (y + 10) + ' 255 ' + y,
      stroke:'#502d28','stroke-width':2,opacity:.36,fill:'none'});
  }
  const mouth = rows[0] * 10;
  svg('ellipse', display, {cx:155,cy:top,rx:mouth,ry:Math.max(5, mouth/9),
    fill:'#312932',stroke:colour,'stroke-width':4});
  if (!marks) {
    svg('path', display, {
      d:contour(shape.target, height), 'stroke-dasharray':'4 4',
      fill:'none',stroke:'#ffe9a8','stroke-width':2,
    });
    for (const [i, radius] of rows.entries()) {
      const y = top + height * i / (rows.length - 1);
      const selectedRow = selected === i;
      const ink = selectedRow ? '#ffe28b' : '#fff8dc';
      svg('line', display, {
        x1:28,x2:155 - 10 * radius,y1:y,y2:y,stroke:ink,
        'stroke-width':selectedRow ? 3 : 1,opacity:selectedRow ? 1 : .54,
      });
      const n = svg('text', display, {x:9,y:y + 5,fill:ink,'font-size':16});
      n.textContent = String(i + 1);
      svg('circle', display, {cx:155 - 10 * radius,cy:y,r:selectedRow ? 5 : 3,fill:ink});
      const delta = shape.target[i] - radius;
      const amount = svg('text', display, {x:278,y:y + 5,fill:delta < 0 ? '#ffb299' : '#a8eed6','font-size':16});
      amount.textContent = delta > 0 ? '+' + delta : delta < 0 ? String(delta) : '✓';
    }
  }
  return display;
}

export function style(root) {
  element('style',root,`
.clay-shop { overflow-wrap:anywhere; color:#ecf4fc; line-height:1.5 }
.clay-shop .clay-vessel {
  display:block;
  width:min(100%,300px);
  margin:8px auto;
  border-radius:16px;
  background:radial-gradient(ellipse at 45% 60%,#495261,#182939 72%);
}
.clay-shop .clay-selectable { cursor:crosshair; touch-action:none }
.clay-shop .clay-grid {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(min(105px,100%),1fr));
  gap:7px;
  margin:8px 0;
}
.clay-shop .clay-controls { display:flex; flex-wrap:wrap; gap:7px; margin:8px 0 }
.clay-shop .clay-controls button { flex:1 0 auto }
.clay-shop button[type=button] {
  min-width:0;
  min-height:44px;
  border-radius:9px;
  background:#243f50;
  color:#f2f8ff;
  font-size:15px;
  border:1px solid #718998;
  padding:7px;
  white-space:pre-line;
  cursor:pointer;
}
.clay-shop button[type=button]:disabled { opacity:.59; cursor:default }
.clay-shop button[type=button]:focus-visible { outline:3px solid #fff6c4; outline-offset:2px }
.clay-shop button[type=button][aria-pressed=true], .clay-shop .clay-main[type=button] {
  background:#ffdc95;
  color:#302332;
  border-color:#ffdc95;
}
.clay-shop .clay-message { color:#ffdd97; font-weight:600 }
.clay-shop .clay-aqua { color:#a8eed6 }
.clay-shop .clay-cards { display:grid; grid-template-columns:1fr 1fr; gap:8px }
.clay-shop .clay-chip {
  display:block;
  height:20px;
  margin:5px 0;
  border-radius:6px;
  border:1px solid #ffffff40;
}
.clay-shop .clay-chart { width:100%; max-width:420px; display:block; margin:auto; background:#142432; border-radius:9px }
.clay-shop .clay-summary { border-left:3px solid #c89568; padding-left:12px }
`);
}
