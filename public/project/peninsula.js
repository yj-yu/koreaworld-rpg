// Peninsula figures. The snapshot comes from scripts/project-peninsula.mjs.
(() => {
  'use strict';
  // This section is in English on both versions of the page. Search also accepts Korean names.
  const lang = document.documentElement.lang;
  const $ = selector => document.querySelector(selector);
  const box = $('#kr');
  const BLUE = '#204fbc', RUST = '#c94a29', INK = '#102345';
  const side = s => s[6] ? 'North' : 'South';
  const typeNames = {
    heritage: 'Heritage and worship', transport: 'Transport',
    civic: 'Civic, campus, hospital', culture: 'Culture, sport, monuments',
    leisure: 'Nature and leisure', urban: 'Towers, homes, shops',
  };
  const metres = s => Math.round(s[4]).toLocaleString('en-US') + ' m';
  const normalize = s => s.normalize('NFC').toLowerCase().replace(/[\s'’-]/g, '');

  function svgTools(svg) {
    return (tag, attrs, text) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (text != null) el.textContent = text;
      svg.append(el);
      return el;
    };
  }

  function map(data) {
    const canvas = $('#kr-canvas'), tip = $('#kr-tip'), find = $('#kr-find'), go = $('#kr-go');
    const [lat0, lon0, kx, kz] = data.origin, { x0, z0, step, rows } = data.grid;
    const name = s => s[1];
    const pts = data.sites.map(s => ({ s, x: (s[3] - lon0) * kx, z: (lat0 - s[2]) * kz, keys: normalize(s[0] + ' ' + s[1]) }));
    const cells = [];
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return;
      const north = c >= 'a', level = north ? c.charCodeAt(0) - 97 : +c;
      cells.push([x0 + (i + .5) * step, z0 + (j + .5) * step, north, level]);
    }));
    cells.sort((a, b) => a[3] - b[3]);
    // Centre longitude and latitude, then the height of the view in km.
    const views = [
      ['Peninsula', 127.95, 38.06, 1165], ['Seoul', 126.985, 37.545, 46],
      ['Pyongyang', 125.755, 39.03, 30], ['Busan', 129.09, 35.165, 42],
    ].map(([label, lon, lat, km]) => ({ label, x: (lon - lon0) * kx, z: (lat0 - lat) * kz, h: km * 1000 }));
    const places = [['Seoul', 37.5665, 126.978], ['Pyongyang', 39.0197, 125.7526], ['Busan', 35.1796, 129.0756],
      ['Daegu', 35.8714, 128.6014], ['Gwangju', 35.1595, 126.8526], ['Jeju', 33.4996, 126.5312], ['Kaesong', 37.9717, 126.5528],
      ['Hamhung', 39.9165, 127.5384], ['Sinuiju', 40.1, 124.398], ['Rason', 42.249, 130.301], ['Gangneung', 37.7519, 128.8761]];
    // A few familiar names orient the city views.
    const anchors = [['광화문, 경복궁', 'Gwanghwamun'], ['남산서울타워', 'Namsan'], ['롯데월드타워', 'Jamsil'], ['63빌딩', 'Yeouido'],
      ['김포국제공항 청사 & 관제탑', 'Gimpo Airport'], ['포스코센터', 'Gangnam'], ['류경호텔', 'Ryugyong Hotel'], ['평양역', 'Pyongyang Station'], ['릉라도 5.1경기장', 'Rungra Island'],
      ['만경대고향집', 'Mangyongdae'], ['부산타워', 'Busan Tower'], ['해운대 엘시티 랜드마크타워', 'Haeundae'], ['김해국제공항 여객터미널', 'Gimhae Airport'], ['부산광역시청', 'Busan City Hall']]
      .flatMap(([key, en]) => data.sites.filter(s => s[0] === key).map(s => [en, s[2], s[3]]));
    let view = { ...views[0] }, type = -1, chosen = null, frame = 0, hits = [], hit = 0;

    function project() {
      const w = canvas.clientWidth, h = canvas.clientHeight, k = h / view.h;
      return { w, h, k, px: x => w / 2 + (x - view.x) * k, py: z => h / 2 + (z - view.z) * k };
    }
    function draw() {
      const { w, h, k, px, py } = project();
      if (!w) return;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      const g = canvas.getContext('2d');
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);
      const pitch = step * k;
      for (const [x, z, north, level] of cells) {
        const a = px(x), b = py(z);
        if (a < -pitch || b < -pitch || a > w + pitch || b > h + pitch) continue;
        const r = pitch * (pitch < 12 ? .26 + .028 * level : .06 + .035 * level);
        g.globalAlpha = level ? .16 + (pitch < 12 ? .075 : .03) * level : .3;
        g.fillStyle = level ? (north ? '#b9826f' : '#7a92c0') : '#c3cddd';
        if (pitch < 4) g.fillRect(a - r, b - r, 2 * r, 2 * r);
        else { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
      }
      const close = view.h < 200000, dot = close ? 4.4 : Math.max(1.5, w / 290);
      for (const p of pts) {
        if (type >= 0 && p.s[5] !== type) continue;
        const a = px(p.x), b = py(p.z);
        if (a < -9 || b < -9 || a > w + 9 || b > h + 9) continue;
        g.globalAlpha = close ? .9 : .82;
        g.fillStyle = p.s[6] ? RUST : BLUE;
        g.beginPath(); g.arc(a, b, dot, 0, 7); g.fill();
        if (close) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      }
      g.globalAlpha = 1;
      {
        g.font = '600 ' + (w < 420 ? 11 : 13) + 'px ' + getComputedStyle(canvas).fontFamily;
        g.lineWidth = 3.5; g.strokeStyle = '#f4f7fce6'; g.fillStyle = INK; g.lineJoin = 'round';
        for (const [en, lat, lon] of close ? anchors : places) {
          const a = px((lon - lon0) * kx) + 7, b = py((lat0 - lat) * kz) - 7;
          g.strokeText(en, a, b); g.fillText(en, a, b);
        }
      }
      const bar = [200, 100, 50, 20, 10, 5, 2].find(km => km * 1000 * k < w * .26) || 1, len = bar * 1000 * k;
      g.strokeStyle = g.fillStyle = '#546581'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(w - 18 - len, h - 18); g.lineTo(w - 18, h - 18); g.stroke();
      g.font = '500 12px ' + getComputedStyle(canvas).fontFamily;
      g.textAlign = 'right'; g.fillText(bar + ' km', w - 18, h - 25); g.textAlign = 'left';
      if (chosen) {
        g.strokeStyle = INK; g.lineWidth = 2.5;
        g.beginPath(); g.arc(px(chosen.x), py(chosen.z), dot + 5, 0, 7); g.stroke();
      }
    }
    function travel(to) {
      cancelAnimationFrame(frame);
      tip.hidden = true;
      const from = { ...view }, start = performance.now();
      const span = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 650;
      const tick = now => {
        const t = span ? Math.min(1, Math.max(0, (now - start) / span)) : 1, e = t * t * (3 - 2 * t);
        view.h = from.h * (to.h / from.h) ** e;
        // Tie the pan to the zoom so the target stays in sight.
        const f = Math.abs(to.h - from.h) < 1 ? e : (view.h - from.h) / (to.h - from.h);
        view.x = from.x + (to.x - from.x) * f;
        view.z = from.z + (to.z - from.z) * f;
        draw();
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    const buttons = views.map((v, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = v.label; b.setAttribute('aria-pressed', i === 0);
      b.onclick = () => { press(b); find.value = ''; hits = []; travel(v); };
      $('#kr-views').append(b);
      return b;
    });
    const press = on => { for (const b of buttons) b.setAttribute('aria-pressed', b === on); };

    function choose(p, note) {
      chosen = p;
      $('#kr-name').textContent = p ? name(p.s) : '';
      $('#kr-info').textContent = p ? [side(p.s), typeNames[data.types[p.s[5]]], 'model height ' + metres(p.s)].join(', ') + (note ? '  ' + note : '')
        : note || 'Select a dot or type a name.';
      go.hidden = !p;
      if (p) go.href = '../?' + new URLSearchParams({ lang, lat: p.s[2], lon: p.s[3], label: name(p.s) });
      draw();
    }
    function nearest(e) {
      const r = canvas.getBoundingClientRect(), { px, py } = project(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null, d = e.pointerType === 'mouse' ? 13 : 24;
      for (const p of pts) {
        if (type >= 0 && p.s[5] !== type) continue;
        const q = Math.hypot(px(p.x) - x, py(p.z) - y);
        if (q < d) { d = q; best = p; }
      }
      return best;
    }
    canvas.onpointermove = e => {
      if (e.pointerType !== 'mouse') return;
      const p = nearest(e);
      tip.hidden = !p;
      if (!p) return;
      tip.textContent = name(p.s);
      const { w, px, py } = project(), a = px(p.x), b = py(p.z);
      const left = Math.max(6, Math.min(w - tip.offsetWidth - 6, a - tip.offsetWidth / 2));
      const top = b - tip.offsetHeight - 12;
      tip.style.transform = 'translate(' + left + 'px,' + (top < 4 ? b + 14 : top) + 'px)';
    };
    canvas.onpointerleave = () => { tip.hidden = true; };
    canvas.onclick = e => { const p = nearest(e); if (p) choose(p); };

    function show() {
      const p = hits[hit];
      choose(p, hits.length > 1 ? '(' + (hit + 1) + ' / ' + hits.length + ', Enter for next' + ')' : '');
      press(null);
      travel({ x: p.x, z: p.z, h: 60000 });
    }
    find.oninput = () => {
      const q = normalize(find.value);
      hits = q ? pts.filter(p => p.keys.includes(q)) : [];
      hit = 0;
      if (type >= 0) filter(-1);
      if (hits.length) show();
      else {
        choose(null, q ? 'No matching landmark.' : '');
        if (!q) { press(buttons[0]); travel(views[0]); }
      }
    };
    find.onkeydown = e => {
      if (e.key !== 'Enter' || e.isComposing || !hits.length) return;
      e.preventDefault();
      hit = (hit + (e.shiftKey ? -1 : 1) + hits.length) % hits.length;
      show();
    };

    const total = [0, 1].map(n => data.sites.filter(s => s[6] === n).length);
    const share = data.types.map((_, i) => [0, 1].map(n => data.sites.filter(s => s[6] === n && s[5] === i).length / total[n]));
    const top = Math.max(...share.flat());
    const types = data.types.map((key, i) => {
      const b = document.createElement('button'), label = document.createElement('span'), bars = document.createElement('span');
      b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      label.textContent = typeNames[key];
      share[i].forEach((v, n) => {
        const row = document.createElement('i'), bar = document.createElement('u'), value = document.createElement('span');
        bar.style.width = 76 * v / top + '%';
        value.textContent = Math.round(v * 100) + '%';
        row.append(bar, value);
        row.title = (n ? 'North' : 'South') + ' ' + Math.round(v * total[n]);
        bars.append(row);
      });
      b.append(label, bars);
      b.onclick = () => filter(type === i ? -1 : i);
      $('#kr-types').append(b);
      return b;
    });
    function filter(i) {
      type = i;
      types.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
      if (chosen && i >= 0 && chosen.s[5] !== i) choose(null);
      else draw();
    }
    choose(null);
    new ResizeObserver(draw).observe(canvas);
  }

  function skyline(data) {
    const svg = $('#kr-sky'), out = $('#kr-sky-name');
    const list = data.sites.filter(s => !['heritage', 'leisure'].includes(data.types[s[5]]));
    const rest = 'Point to a line or tap it.';
    const labels = [['롯데월드타워', 'Lotte World Tower'], ['해운대 엘시티 랜드마크타워', 'Haeundae LCT'], ['류경호텔', 'Ryugyong Hotel']];
    const cities = [['Jeju', 33.5], ['Busan', 35.16], ['Daejeon', 36.35], ['Seoul', 37.54], ['Pyongyang', 39.03], ['Hamhung', 39.92], ['Rason', 42.25]];
    const draw = () => {
      const w = svg.clientWidth, h = svg.clientHeight;
      if (!w) return;
      svg.replaceChildren();
      const add = svgTools(svg), left = w < 500 ? 40 : 48, bottom = h - 28;
      const x = lat => left + (lat - 33) / 9.6 * (w - left - 8), y = m => bottom - m / 600 * (bottom - 18);
      for (let m = 0; m <= 600; m += 100) {
        add('line', { class: 'grid', x1: left, x2: w, y1: y(m), y2: y(m) });
        if (m % 200 === 0) add('text', { x: left - 7, y: y(m) + 4, 'text-anchor': 'end' }, m + (m === 600 ? ' m' : ''));
      }
      for (const n of [0, 1]) add('path', { class: n ? 'n' : 's', d: list.filter(s => s[6] === n).map(s => `M${x(s[2]).toFixed(1)} ${bottom}V${y(s[4]).toFixed(1)}`).join('') });
      for (const [en, lat] of cities) if (w > 500 || !['Daejeon', 'Hamhung'].includes(en)) add('text', { x: x(lat), y: h - 8, 'text-anchor': 'middle' }, en);
      for (const [key, en] of labels) {
        const s = list.find(v => v[0] === key);
        if (s) add('text', { class: 'name', x: x(s[2]), y: y(s[4]) - 8, 'text-anchor': 'middle' }, en + ' ' + metres(s));
      }
      const mark = add('line', { class: 'on', visibility: 'hidden' });
      svg.onpointermove = svg.onpointerdown = e => {
        const r = svg.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top;
        let best = null, d = 1e9;
        for (const s of list) {
          const q = Math.hypot((x(s[2]) - a) * 2, y(s[4]) - b);
          if (q < d) { d = q; best = s; }
        }
        if (!best || d > 60) { out.textContent = rest; return mark.setAttribute('visibility', 'hidden'); }
        for (const [k, v] of Object.entries({ x1: x(best[2]), x2: x(best[2]), y1: bottom, y2: y(best[4]), visibility: 'visible' })) mark.setAttribute(k, v);
        out.textContent = best[1] + ', ' + metres(best);
      };
      svg.onpointerleave = e => {
        if (e.pointerType !== 'mouse') return;
        mark.setAttribute('visibility', 'hidden');
        out.textContent = rest;
      };
    };
    out.textContent = rest;
    new ResizeObserver(draw).observe(svg);
  }

  function reach(data) {
    const svg = $('#kr-curve'), { km, share } = data.reach;
    const draw = () => {
      const w = svg.clientWidth, h = svg.clientHeight;
      if (!w) return;
      svg.replaceChildren();
      const add = svgTools(svg), left = 44, bottom = h - 30, right = w - 14;
      const x = d => left + d / 20 * (right - left), y = v => bottom - v * (bottom - 14);
      for (const v of [0, .25, .5, .75, 1]) {
        add('line', { class: 'grid', x1: left, x2: right, y1: y(v), y2: y(v) });
        add('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, v * 100 + '%');
      }
      for (const d of [0, 5, 10, 15, 20]) add('text', { x: x(d), y: h - 8, 'text-anchor': d === 20 ? 'end' : 'middle' }, d === 20 ? '20 km' : d);
      add('line', { class: 'grid', x1: x(5), x2: x(5), y1: y(1), y2: bottom, 'stroke-dasharray': '3 3' });
      share.forEach((values, n) => {
        const cls = n ? 'n' : 's';
        add('path', { class: cls, d: 'M' + x(0) + ' ' + y(0) + km.map((d, i) => d <= 20 ? 'L' + x(d) + ' ' + y(values[i]) : '').join('') });
        const v = values[km.indexOf(5)], end = values[km.indexOf(15)];
        add('circle', { class: cls, cx: x(5), cy: y(v), r: 6 });
        add('text', { class: cls, x: x(5) + 11, y: y(v) + 16 }, Math.round(v * 100) + '%');
        add('text', { class: cls, x: x(15), y: y(end) + (n ? 24 : 22), 'text-anchor': 'middle' }, n ? 'North' : 'South');
      });
    };
    new ResizeObserver(draw).observe(svg);
  }

  async function load() {
    box.hidden = false; // Reserve the space so later sections stay put.
    try {
      const response = await fetch('peninsula.json');
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      map(data);
      skyline(data);
      reach(data);
    } catch (error) {
      console.warn('Peninsula figures', error);
      const note = document.createElement('p');
      note.className = 'minor';
      note.textContent = 'The map data could not load. Please refresh the page.';
      box.hidden = true;
      box.before(note);
    }
  }
  load();
})();
