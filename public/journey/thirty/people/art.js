// A stop seen from the pavement. No external images or fonts.
const ns = 'http://www.w3.org/2000/svg';
let serial = 0;
function shape(parent, tag, attrs) {
  const el = document.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.append(el);
  return el;
}

function box(parent, x, y, width, height, fill, rx = 0) {
  return shape(parent, 'rect', { x, y, width, height, fill, rx });
}

function disc(parent, cx, cy, r, fill) {
  return shape(parent, 'circle', { cx, cy, r, fill });
}

function path(parent, d, fill, stroke = 'none', width = 0) {
  return shape(parent, 'path', { d, fill, stroke, 'stroke-width': width,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
}

function gradient(defs, id, first, last) {
  const el = shape(defs, 'linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  shape(el, 'stop', { offset: 0, 'stop-color': first });
  shape(el, 'stop', { offset: 1, 'stop-color': last });
  return 'url(#' + id + ')';
}

const coats = ['#f2a251', '#9a91e8', '#60caae', '#dc7076', '#77b6e7', '#d8cc82'];
const hair = ['#291f32', '#36283a', '#523940', '#36344a', '#253040', '#59414a'];
const faces = ['#e7a781', '#f3c497', '#cf916d', '#f2b789'];

function person(parent, x, y, id, outside) {
  const group = shape(parent, 'g', { transform: 'translate(' + x + ' ' + y + ')' });
  const coat = coats[id % coats.length];
  const skin = faces[id % faces.length];
  const ink = hair[id % hair.length];
  const side = outside ? 1 : -1;
  if (outside) {
    path(group, 'M-8 42 L-10 73 L-30 95 M7 44 L17 69 L22 97', 'none', '#18263d', 14);
    path(group, 'M-31 95 l10 6 M21 97 l13 1', 'none', '#d0e2e8', 7);
  } else {
    box(group, -37, 9, 71, 45, '#32425b', 12);
  }
  if (id % 4 === 1) disc(group, 15, -14, 12, ink);
  if (id % 4 === 2) box(group, -22, -16, 44, 43, ink, 17);
  path(group, 'M-25 54 L-23 26 Q-21 10 -6 10 H7 Q23 12 24 29 L27 54 Z', coat);
  box(group, -7, 1, 14, 16, skin, 6);
  const head = shape(group, 'g', { transform: 'scale(' + side + ' 1)' });
  disc(head, 0, -7, 19, ink);
  disc(head, 3, -5, 16, skin);
  path(head, 'M-17 -6 Q-18 -26 0 -27 Q16 -28 20 -12 Q12 -11 6 -16 Q1 -5 -10 -4 V1 Z', ink);
  disc(head, 11, -5, 1.75, '#241c33');
  disc(head, -10, -2, 4, skin);
  path(head, 'M11 4 Q13 5 15 3', 'none', '#854d41', 1.4);
  if (id % 3 === 1) {
    shape(head, 'circle', { cx: 11, cy: -5, r: 5, fill: 'none', stroke: '#422839', 'stroke-width': 1.5 });
    path(head, 'M6 -5 L-8 -7', 'none', '#422839', 1.4);
  }
  if (id % 5 === 3) {
    path(head, 'M-21 -10 Q-22 -30 -1 -31 Q17 -31 20 -15 Z', '#de7067');
    path(head, 'M-4 -13 l31 -4', 'none', '#b64b55', 5);
  }
  path(group, 'M-20 26 Q-20 43 1 44 H15', 'none', coat, 11);
  if (outside) {
    const story = Math.floor(id / 3);
    const prop = shape(group, 'g', { transform: 'translate(22 31) rotate(-9)' });
    if (story === 0) {
      box(prop, -9, -32, 12, 30, '#ffd388', 6);
      box(prop, 4, -28, 12, 29, '#e7a951', 6);
      path(prop, 'M-16 -16 L20 -16 L16 19 L-12 19 Z', '#c7834c');
      path(prop, 'M-10 -6 h22 M-9 0 h19', 'none', '#fac37a', 2);
    } else if (story === 3) {
      for (let n = 0; n < 3; n++) {
        const color = ['#f5ab71', '#82d0d3', '#db7f90'][n];
        const item = shape(prop, 'g', { transform: 'translate(' + (n * 6) + ' 0) rotate(' + (n * -8) + ')' });
        path(item, 'M0 43 V-21 q0 -8 7 -4', 'none', color, 3);
        path(item, 'M-5 -8 L0 38 L5 -8 Z', '#253849');
      }
    } else if (story === 4) {
      path(prop, 'M-30 17 L22 -39', 'none', '#e9dba8', 12);
      path(prop, 'M17 -39 l7 7', 'none', '#967664', 6);
    } else if (story === 2 || story === 6) {
      box(prop, -10, -4, 20, 22, '#533648', 5);
      path(prop, 'M-9 2 H9', 'none', '#d49b6d', 2);
    } else {
      box(prop, -14, -13, 35, 30, story === 7 ? '#b68ee7' : '#f7e9c0', 3);
      box(prop, -14, -9, 35, 4, '#bd6875');
      box(prop, 2, -13, 4, 30, '#bd6875');
    }
  } else {
    path(group, 'M-13 36 L9 26 L15 39 L-8 48 Z', id % 2 ? '#f7d995' : '#b5e3e6');
  }
  disc(group, outside ? 12 : -10, 39, 5, skin);
}

function skyline(parent, scene, level) {
  const tone = scene.colors[2];
  const lit = '#ffe3a1';
  disc(parent, 177, 44, 18, '#ffeac7');
  if (level > 2) disc(parent, 185, 39, 16, scene.colors[0]);
  path(parent, 'M0 100 L26 79 L49 75 L86 91 L144 71 L162 86 L218 68 L275 88 L344 63 L419 103 L489 89 L550 40 L640 80 L727 72 L800 82 V180 H0 Z',
    tone).setAttribute('opacity', '.55');
  const distant = shape(parent, 'g', { opacity: .87 });
  for (let n = 0; n < 30; n++) {
    const x = n * 28 - 10;
    const h = 20 + ((n * 19 + level * 11) % 51);
    box(distant, x, 145 - h, 24, h, tone);
    for (let w = 0; w < 3; w++) {
      if ((n + w + level) % 4) box(distant, x + 4 + w * 6, 151 - h, 3, 5, lit);
    }
  }
  switch (scene.landmark) {
    case 'bridge':
    case 'river':
      box(parent, 0, 145, 800, 31, '#344562');
      for (let x = 10; x < 800; x += 23) {
        box(parent, x, 151 + x % 13, 11, 2, x % 2 ? '#829db1' : '#efab8e');
      }
      path(parent, 'M-10 124 Q64 115 109 62 Q173 143 256 124 H350', 'none', '#d6a18e', 3);
      box(parent, 104, 56, 8, 105, '#543849');
      box(parent, 0, 124, 300, 6, '#263c54');
      break;
    case 'factory':
      for (const x of [31, 85]) {
        box(parent, x, 37 + x % 15, 16, 120, tone);
        box(parent, x - 2, 37 + x % 15, 20, 6, '#af7169');
        disc(parent, x + 8, 34 + x % 15, 2.5, '#fd8774');
      }
      path(parent, 'M0 120 L46 96 V120 L95 96 V120 L143 96 V176 H0 Z', '#784a50');
      for (let x = 10; x <= 110; x += 24) box(parent, x, 132, 13, 24, lit);
      break;
    case 'rail':
      box(parent, 0, 70, 800, 10, '#1d2841');
      for (let x = 12; x < 800; x += 80) {
        box(parent, x, 81, 11, 88, '#24334b');
        box(parent, x, 39, 77, 29, '#b5bfca', 5);
        for (let j = 0; j < 3; j++) box(parent, x + 6 + j * 24, 45, 16, 12, lit, 3);
      }
      break;
    case 'hill':
      for (let i = 0; i < 7; i++) {
        box(parent, i * 38, 148 - i * 6, 40, 70, tone);
        box(parent, i * 38 + 6, 155 - i * 6, 16, 8, lit);
      }
      break;
    default:
      box(parent, 0, 96, 180, 80, '#59395b');
      for (let x = 0; x < 180; x += 20) {
        box(parent, x, 97, 20, 20, x % 40 ? '#e98c78' : '#ffdbad', 4);
        box(parent, x + 2, 126, 15, 35, '#fbc187');
      }
  }
  if (scene.landmark === 'rain') {
    const streaks = shape(parent, 'g', { opacity: .27 });
    for (let n = 1; n < 55; n++) {
      const x = (31 * n) % 800, y = (41 * n) % 144;
      line(streaks, x, y, x - 2, y + 5, '#c0e7ec', 1);
    }
  }
}

function line(parent, x1, y1, x2, y2, stroke, width) {
  shape(parent, 'line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
}

export function street(parent, scene, level) {
  const id = 'ts-people-view-' + ++serial;
  const svg = shape(parent, 'svg', { viewBox: '0 0 800 264', 'aria-hidden': 'true', focusable: 'false' });
  const defs = shape(svg, 'defs', {});
  const sky = gradient(defs, id + '-sky', ...scene.colors);
  const glass = gradient(defs, id + '-glass', '#f7d68f', '#cf9385');
  box(svg, 0, 0, 800, 180, sky);
  skyline(svg, scene, level);
  box(svg, 0, 175, 800, 90, '#293952');
  box(svg, 0, 230, 800, 35, '#46526b');
  box(svg, 0, 228, 800, 3, '#d7ab86');
  for (let x = 0; x < 800; x += 65) box(svg, x, 246, 56, 7, '#dfa754', 1);
  box(svg, 246, 64, 6, 171, '#111f38');
  box(svg, 222, 49, 54, 60, '#e1f2e6', 10);
  box(svg, 228, 55, 42, 26, '#4478ad', 6);
  box(svg, 235, 59, 28, 10, '#e7f3fb', 2);
  disc(svg, 236, 77, 2, '#fbd078');
  disc(svg, 262, 77, 2, '#fbd078');
  box(svg, 231, 90, 35, 5, '#51667d', 2);
  path(svg, 'M280 188 L85 224 H312 Z', '#ffde881c');
  box(svg, 285, 38, 568, 172, '#4278b4', 28);
  box(svg, 288, 45, 569, 125, '#132640', 22);
  box(svg, 288, 174, 560, 9, '#75cfbd');
  box(svg, 298, 188, 22, 11, '#fff2ab', 5);
  box(svg, 307, 56, 74, 19, '#152035', 3);
  for (let i = 0; i < 6; i++) box(svg, 313 + i * 11, 60, 6, 10, '#ffc56a', 1);
  box(svg, 300, 80, 81, 77, '#446680', 12);
  path(svg, 'M303 111 L331 82 H354 L304 136 Z', '#b3e0ef46');
  box(svg, 391, 56, 86, 151, '#18283b', 4);
  box(svg, 399, 62, 70, 119, glass, 3);
  box(svg, 407, 62, 6, 124, '#d7815c');
  box(svg, 399, 183, 69, 6, '#81caba');
  box(svg, 399, 195, 69, 6, '#81caba');
  for (let n = 0; n < 3; n++) {
    const x = 488 + n * 137;
    box(svg, x, 57, 128, 102, glass, 9);
    box(svg, x + 9, 62, 111, 6, '#fff0cb', 3);
    box(svg, x + 11, 72, 3, 81, '#a6685d');
    path(svg, 'M' + (x + 23) + ' 58 v21 l-6 12 h13 l-7 -12', 'none', '#694f59', 3);
  }
  person(svg, 551, 109, level * 3 + 1, false);
  person(svg, 695, 109, level * 3 + 2, false);
  box(svg, 484, 157, 316, 11, '#132640');
  for (const x of [345, 739]) {
    disc(svg, x, 202, 27, '#0c162a');
    disc(svg, x, 202, 15, '#8993a6');
    disc(svg, x, 202, 6, '#263149');
  }
  shape(svg, 'ellipse', { cx: 132, cy: 240, rx: 48, ry: 7, fill: '#15203e99' });
  person(svg, 128, 138, level * 3, true);
  const markers = [[129, 83], [552, 32], [696, 32]].map(([x, y], i) => {
    const indicator = shape(svg, 'g', {});
    const circle = disc(indicator, x, y, 19, '#142942');
    circle.setAttribute('stroke', '#d5ebfa');
    circle.setAttribute('stroke-width', 2);
    const number = shape(indicator, 'text', {
      x, y: y + 8, 'font-family': 'sans-serif', 'text-anchor': 'middle',
      'font-weight': 700, 'font-size': 24
    });
    number.textContent = i + 1;
    return { circle, number };
  });
  return index => {
    markers.forEach(({ circle, number }, i) => {
      circle.setAttribute('fill', i === index ? '#83f0cf' : '#132640');
      number.setAttribute('fill', i === index ? '#132640' : '#e8f4fb');
    });
  };
}
