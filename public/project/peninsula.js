// Peninsula figures. The snapshot comes from scripts/project-peninsula.mjs.
(() => {
  'use strict';
  const lang = document.documentElement.lang;
  const $ = selector => document.querySelector(selector);
  const box = $('#kr');
  const BLUE = '#204fbc', RUST = '#c94a29', INK = '#102345';
  const ko = lang === 'ko';
  const words = {
    'The map data could not load.': '지도 자료를 불러오지 못했습니다.',
    'Try again': '다시 시도',
    'Map of landmarks and buildings across the Korean peninsula': '한반도 랜드마크와 건물 분포도',
    'Zoom in': '확대',
    'Zoom out': '축소',
    'Building grid size': '건물 밀도 격자 크기',
    'Area': '지역',
    'Show all types': '모든 유형 보기',
    'Ryugyong, Bulguksa': '류경호텔, 불국사',
    'Previous match': '이전 검색 결과',
    'Next match': '다음 검색 결과',
    'Landmark heights by latitude, press Enter to show the site on the map': '위도별 랜드마크 높이입니다. Enter를 누르면 지도에 표시됩니다.',
    'Distance to the nearest landmark': '가장 가까운 랜드마크까지의 거리',
    'Share of buildings by distance to the nearest landmark': '가장 가까운 랜드마크까지 거리별 건물 비율',
    'North': '북한',
    'South': '남한',
    'Heritage and worship': '문화유산과 종교',
    'Transport': '교통',
    'Civic, campus, hospital': '공공시설, 학교, 병원',
    'Culture, sport, monuments': '문화, 체육, 기념물',
    'Nature and leisure': '자연과 여가',
    'Towers, homes, shops': '고층 건물, 주거, 상업',
    'Peninsula': '한반도',
    'Seoul': '서울',
    'Pyongyang': '평양',
    'Busan': '부산',
    'Daegu': '대구',
    'Daejeon': '대전',
    'Gwangju': '광주',
    'Jeju': '제주',
    'Kaesong': '개성',
    'Hamhung': '함흥',
    'Sinuiju': '신의주',
    'Rason': '라선',
    'Gangneung': '강릉',
    'Gwanghwamun': '광화문',
    'Namsan': '남산',
    'Jamsil': '잠실',
    'Yeouido': '여의도',
    'Gimpo Airport': '김포공항',
    'Gangnam': '강남',
    'Ryugyong Hotel': '류경호텔',
    'Pyongyang Station': '평양역',
    'Rungra Island': '릉라도',
    'Mangyongdae': '만경대',
    'Busan Tower': '부산타워',
    'Haeundae': '해운대',
    'Gimhae Airport': '김해공항',
    'Busan City Hall': '부산시청',
    'Lotte World Tower': '롯데월드타워',
    'Haeundae LCT': '해운대 엘시티',
    '100 m grid': '100 m 격자',
    '2 km grid': '2 km 격자',
    'model height': '모델 높이',
    'Select a dot or type a name.': '점을 선택하거나 이름을 입력하세요.',
    'No matching landmark.': '일치하는 랜드마크가 없습니다.',
    'No match in this type. Select the type again to clear the filter.': '선택한 유형에서 찾을 수 없습니다. 유형을 다시 누르면 전체에서 검색합니다.',
    'Select a line to find the site on the map.': '선을 선택해 지도에서 위치를 확인하세요.',
    'The map data could not load. Please refresh the page.': '지도 자료를 불러오지 못했습니다. 페이지를 새로고침하세요.',
  };
  const text = key => ko && Object.hasOwn(words, key) ? words[key] : key;
  const siteName = s => s[ko ? 0 : 1];
  const heightLabel = s => text('model height') + ' ' + metres(s);
  if (ko) {
    for (const attr of ['aria-label','placeholder','title']) {
      for (const el of box.querySelectorAll('['+attr+']')) el.setAttribute(attr,text(el.getAttribute(attr)));
    }
    $('#kr-grid').value = text('2 km grid');
  }
  const side = s => text(s[6] ? 'North' : 'South');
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
    const name = siteName;
    const pts = data.sites.map(s => ({ s, x: (s[3] - lon0) * kx, z: (lat0 - s[2]) * kz, keys: [normalize(s[0]), normalize(s[1])] }));
    // Keep the pin at the model centre. The photo links start at a nearby
    // viewpoint, so use those three approaches when entering the game.
    const arrivals = new Map();
    for (const figure of document.querySelectorAll('.north-scenes figure')) {
      const ko = figure.querySelector('a[lang="ko"]');
      const target = figure.querySelector('a[lang="'+lang+'"]');
      if (ko && target) {
        const item = {href:target.href, photo:figure.querySelector('img')};
        arrivals.set(ko.textContent.trim(),item);
        arrivals.set(new URL(ko.href).searchParams.get('label'),item);
      }
    }
    // Reuse the small atlas and north photos without opening the viewer
    // or changing the selection of the full-size atlas.
    const thumb = $('#kr-thumb'), atlas = $('landmark-atlas');
    const sheet = atlas?.shadowRoot?.querySelector('#sheet img');
    const sheetLink = atlas?.shadowRoot?.querySelector('.help a')?.href;
    function thumbnail() {
      thumb.hidden = true;
      if (!chosen) return;
      const s = chosen.s;
      const img = s[6] ? arrivals.get(s[0])?.photo : sheet;
      if (!img) return;
      // A direct link can open the map while the atlas is still off screen.
      if (!img.naturalWidth) {
        if (navigator.connection?.saveData) return;
        if (img === sheet && !img.src && sheetLink?.includes('/landmarks-full.webp')) {
          img.src = sheetLink.replace('/landmarks-full.webp','/landmarks.webp');
        }
        if (img.loading !== 'eager') img.loading = 'eager';
        return;
      }
      let x = 0, y = 0, w = img.naturalWidth, h = img.naturalHeight;
      if (img === sheet) {
        // 60 px cells are the published thumbnail format. Never assume the
        // current registry has the same order or size as the last atlas bake.
        const i = atlas.sites.indexOf(s[lang === 'ko' ? 0 : 1]);
        const cols = w / 60;
        if (i < 0 || frequencies.get(s[1]) !== 1 || !Number.isInteger(cols) || h !== Math.ceil(atlas.sites.length/cols)*60) return;
        x = i%cols*60;
        y = Math.floor(i/cols)*60;
        w = h = 60;
      }
      thumb.width = img === sheet ? 60 : 240;
      thumb.height = Math.round(thumb.width*h/w);
      thumb.getContext('2d').drawImage(img,x,y,w,h,0,0,thumb.width,thumb.height);
      thumb.hidden = false;
    }
    for (const img of new Set([sheet,...Array.from(arrivals.values(),v => v.photo)])) {
      img?.addEventListener('load',thumbnail);
    }
    const params = new URLSearchParams(location.search);
    const frequencies = new Map();
    // Keep the canonical link independent of the current display language.
    for (const p of pts) frequencies.set(p.s[1], (frequencies.get(p.s[1]) || 0)+1);
    const reference = s => frequencies.get(s[1]) === 1 ? s[1] : s[1]+'@'+s[2]+','+s[3];
    function remember(p, area, publish) {
      // Carry a public site or preset across language changes. Never store search text.
      function set(url) {
        url.searchParams.delete('mark');
        url.searchParams.delete('area');
        if (p) url.searchParams.set('mark',reference(p.s));
        if (area) url.searchParams.set('area',area.label.toLowerCase());
        if (area || p || publish) url.hash = 'peninsula';
        return url.href;
      }
      for (const link of document.querySelectorAll('.switch')) link.href = set(new URL(link.href));
      if (publish) history.replaceState(history.state,'',set(new URL(location.href)));
    }
    function forget() {
      const u = new URL(location.href);
      if (u.searchParams.has('area') || u.searchParams.has('mark')) {
        u.searchParams.delete('area');
        u.searchParams.delete('mark');
        history.replaceState(history.state,'',u.href);
      }
      remember(null,null,false);
    }
    // Keep rows in draw order within each density level. Panning a city
    // only visits its latitude range, even during a missing tile fallback.
    const levels = [];
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return;
      const north = c >= 'a', level = north ? c.charCodeAt(0) - 97 : +c;
      const band = levels[level] ||= [];
      const z = z0 + (j + .5)*step;
      let line = band.at(-1);
      if (!line || line.z !== z || line.north !== north) {
        line = {z,north,xs:[]};
        band.push(line);
      }
      line.xs.push(x0 + (i + .5)*step);
    }));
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

    // Keep the overview usable while a city loads. Only the destination
    // requests images, never the intervening frames of an animated move.
    const detail = data.detail, cache = new Map(), scale = $('#kr-grid');
    const [closer, wider] = $('#kr-scale').querySelectorAll('button');
    const overview = views[0].h, minHeight = 5000;
    let destination = { ...view };
    function visibleTiles(v) {
      if (!detail || v.h > 60000 || !canvas.clientHeight) return [];
      const width = v.h * canvas.clientWidth / canvas.clientHeight;
      const {x0, z0, cell, pixels, tiles} = detail, span = cell*pixels;
      const visible = [];
      for (const [i,j,,version] of tiles) {
        const x = x0 + i*span, z = z0 + j*span;
        if (x+span <= v.x-width/2 || x >= v.x+width/2 || z+span <= v.z-v.h/2 || z >= v.z+v.h/2) continue;
        visible.push({x,z,span,key:i+'_'+j+'.webp?v='+version});
      }
      return visible;
    }
    function prepare(v) {
      const tiles = visibleTiles(v);
      const needed = new Set(tiles.map(t => t.key));
      for (const [key, img] of cache) {
        if (!needed.has(key)) {
          img.onload = img.onerror = null;
          if (!img.complete) img.removeAttribute('src');
          cache.delete(key);
        }
      }
      for (const {key} of tiles) {
        if (cache.has(key)) continue;
        const img = new Image();
        img.decoding = 'async';
        cache.set(key,img);
        img.onload = img.onerror = draw;
        img.src = 'img/density/' + key;
      }
    }
    function paintDensity(g, px, py, k) {
      const tiles = visibleTiles(view);
      if (!tiles.length || tiles.some(t => cache.get(t.key)?.naturalWidth !== detail.pixels)) return false;
      g.globalAlpha = .80;
      for (const {x,z,span,key} of tiles) {
        // Crop in source space. At 5 km the full image can be 24 screens wide.
        const img = cache.get(key), pixel = k*detail.cell;
        const left = px(x), top = py(z);
        const u = Math.max(0,-left), v = Math.max(0,-top);
        const w = Math.min(span*k, canvas.clientWidth-left)-u;
        const h = Math.min(span*k, canvas.clientHeight-top)-v;
        g.drawImage(img,u/pixel,v/pixel,w/pixel,h/pixel,left+u,top+v,w,h);
      }
      g.globalAlpha = 1;
      return true;
    }
    function zoom(factor) {
      const h = Math.min(overview,Math.max(minHeight,destination.h*factor));
      const centre = chosen || destination;
      if (h === overview) return buttons[0].click();
      travel({x:centre.x,z:centre.z,h});
    }
    closer.onclick = () => zoom(.5);
    wider.onclick = () => zoom(2);

    function project() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      // Fit Jeju above the controls in the full view. Ease the margin out
      // during the first zoom so a city can use the entire canvas.
      const space = h - 64 * Math.max(0, 2*view.h/overview-1), k = space / view.h;
      return { w, h, k, px: x => w / 2 + (x - view.x) * k, py: z => space / 2 + (z - view.z) * k };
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
      const fine = paintDensity(g,px,py,k);
      const legend = text(fine ? '100 m grid' : '2 km grid');
      if (scale.value !== legend) scale.value = legend;
      const pitch = step * k;
      if (!fine) levels.forEach((band, level) => {
        const r = pitch < 12 ? pitch * (.26 + .028 * level) : 1 + .22 * level;
        g.globalAlpha = level ? .16 + (pitch < 12 ? .075 : .03) * level : .3;
        for (const {z,north,xs} of band) {
          const b = py(z);
          if (b < -pitch) continue;
          if (b > h + pitch) break;
          g.fillStyle = level ? (north ? '#b9826f' : '#7a92c0') : '#c3cddd';
          for (const x of xs) {
            const a = px(x);
            if (a < -pitch) continue;
            if (a > w + pitch) break;
            if (pitch < 4) g.fillRect(a - r, b - r, 2 * r, 2 * r);
            else { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
          }
        }
      });
      const close = view.h < 200000, dot = close ? (chosen ? 3.7 : 4.4) : Math.max(1.5, w / 290);
      for (const p of pts) {
        if (type >= 0 && p.s[5] !== type) continue;
        const a = px(p.x), b = py(p.z);
        if (a < -9 || b < -9 || a > w + 9 || b > h + 9) continue;
        g.globalAlpha = chosen ? .66 : close ? .9 : .82;
        g.fillStyle = p.s[6] ? RUST : BLUE;
        g.beginPath(); g.arc(a, b, dot, 0, 7); g.fill();
        if (close) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      }
      g.globalAlpha = 1;
      {
        g.font = '600 ' + (w < 420 ? 11 : 13) + 'px ' + getComputedStyle(canvas).fontFamily;
        g.lineWidth = 3.5; g.strokeStyle = '#f4f7fce6'; g.fillStyle = INK; g.lineJoin = 'round';
        // Reserve the distance scale and the selected dot before placing names.
        const used = [[w * .67, h - 44, w, h],[0,h-62,194,h]];
        if (chosen) {
          const x = px(chosen.x), y = py(chosen.z);
          g.save();
          const ink = chosen.s[6] ? RUST : BLUE;
          let title = name(chosen.s);
          const max = w - 40;
          if (g.measureText(title).width > max) {
            while (title.length && g.measureText(title+'…').width > max) title = title.slice(0,-1);
            title += '…';
          }
          const width = Math.ceil(g.measureText(title).width)+20;
          const left = Math.max(6,Math.min(w-width-6,x-width/2));
          const top = y > 51 ? y-47 : y+18;
          g.fillStyle = INK;
          g.strokeStyle = 'white';
          g.lineWidth = 1.5;
          g.beginPath();
          g.roundRect(left,top,width,28,7);
          g.fill();
          g.stroke();
          g.fillStyle = '#fff';
          g.fillText(title,left+10,top+18);
          used.push([x-11,y-11,x+11,y+11],[left-3,top-2,left+width+3,top+30]);
          // Draw the exact selected point last, even in a cluster with coincident sites.
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath(); g.arc(x,y,10,0,7); g.fill(); g.stroke();
          g.fillStyle = ink;
          g.beginPath(); g.arc(x,y,6,0,7); g.fill();
          g.restore();
        }
        function label(text, x, y) {
          if (x < 0 || x > w || y < 0 || y > h) return;
          const len = g.measureText(text).width, offset = 7;
          const top = y - offset, bottom = y + offset + 10;
          for (const [a, b] of [[x+offset,top],[x-offset-len,top],[x+offset,bottom],[x-offset-len,bottom],
            [x-len/2,top],[x-len/2,bottom]]) {
            if (a < 4 || a + len > w-4 || b < 14 || b > h-5) continue;
            if (used.some(([l,t,r,d]) => a-3 < r && a+len+3 > l && b-12 < d && b+4 > t)) continue;
            g.strokeText(text,a,b);
            g.fillText(text,a,b);
            used.push([a-2,b-11,a+len+2,b+3]);
            return;
          }
        }
        for (const [en, lat, lon] of close ? anchors : places) {
          if (chosen && chosen.s[2] === lat && chosen.s[3] === lon) continue;
          label(text(en), px((lon - lon0) * kx), py((lat0 - lat) * kz));
        }
      }
      const bar = [200, 100, 50, 20, 10, 5, 2].find(km => km * 1000 * k < w * .26) || 1, len = bar * 1000 * k;
      g.fillStyle = '#f4f7fce8';
      g.beginPath();
      g.roundRect(w-25-Math.max(53,len),h-42,Math.max(53,len)+15,31,5);
      g.fill();
      g.strokeStyle = g.fillStyle = '#354b6d'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(w - 18 - len, h - 18); g.lineTo(w - 18, h - 18); g.stroke();
      g.font = '500 12px ' + getComputedStyle(canvas).fontFamily;
      g.textAlign = 'right'; g.fillText(bar + ' km', w - 18, h - 25); g.textAlign = 'left';
    }
    function travel(to) {
      cancelAnimationFrame(frame);
      tip.hidden = true;
      destination = to;
      closer.disabled = to.h <= minHeight;
      wider.disabled = to.h >= overview;
      prepare(to);
      const from = { ...view }, start = performance.now();
      const span = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 650;
      const tick = now => {
        const t = span ? Math.min(1, Math.max(0, (now - start) / span)) : 1, e = t * t * (3 - 2 * t);
        view.h = from.h * (to.h / from.h) ** e;
        // Tie the pan to the zoom so the target stays in sight.
        const f = Math.abs(to.h - from.h) < 1 ? e : (view.h - from.h) / (to.h - from.h);
        view.x = from.x + (to.x - from.x) * f;
        view.z = from.z + (to.z - from.z) * f;
        if (t === 1) view = { ...to };
        draw();
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    const pager = $('#kr-pages');
    const [prev, next] = pager.querySelectorAll('button');
    const buttons = views.map((v, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text(v.label); b.setAttribute('aria-pressed', i === 0);
      b.onclick = () => {
        // A city switch also ends the previous search and its game link.
        press(b);
        clearSearch();
        choose(null);
        remember(null,v,true);
        travel(v);
      };
      $('#kr-views').append(b);
      return b;
    });
    const press = on => { for (const b of buttons) b.setAttribute('aria-pressed', b === on); };

    function clearSearch() {
      find.value = '';
      hits = [];
      hit = 0;
    }
    function choose(p, note) {
      if (!p) canvas.closest('.kr-map').classList.remove('from-model');
      chosen = p;
      thumbnail();
      tip.hidden = true;
      pager.hidden = hits.length < 2;
      $('#kr-count').textContent = pager.hidden ? '' : (hit + 1) + ' / ' + hits.length;
      $('#kr-name').textContent = p ? name(p.s) : '';
      $('#kr-info').textContent = p ? [side(p.s), text(typeNames[data.types[p.s[5]]]), heightLabel(p.s)].join(', ')
        : text(note || 'Select a dot or type a name.');
      go.hidden = !p;
      if (p) {
        const label = name(p.s);
        const approach = p.s[6] && arrivals.get(p.s[0]);
        go.href = approach?.href || '../?' + new URLSearchParams({lang,lat:p.s[2],lon:p.s[3],label});
      } else go.removeAttribute('href');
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
    // Pan after zooming. Keep vertical touch scroll available for reading.
    let drag = null, moved = false;
    function moveBy(x, z) {
      const bound = (t, a, b) => Math.min(b, Math.max(a,t));
      const h = view.h, span = h*canvas.clientWidth/canvas.clientHeight;
      view = destination = {
        x:bound(x,x0+span/2,x0+rows[0].length*step-span/2),
        z:bound(z,z0+h/2,z0+rows.length*step-h/2), h
      };
      const outside = chosen && (Math.abs(chosen.x-view.x)>span/2 || Math.abs(chosen.z-view.z)>h/2);
      if (outside) {
        clearSearch();
        choose(null);
        forget();
      }
      press(null);
      draw();
    }
    canvas.onpointerdown = e => {
      moved = false;
      if (!e.isPrimary || e.button || view.h >= overview || destination.h !== view.h) return;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:{...view}};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointerup = canvas.onpointercancel = e => {
      if (e.pointerId === drag?.id) {
        drag = null;
        if (moved) prepare(view);
      }
    };
    canvas.onpointermove = e => {
      if (e.pointerId === drag?.id) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!moved && Math.hypot(dx,dy) < 5) return;
        if (!moved && !chosen) forget();
        moved = true;
        cancelAnimationFrame(frame);
        tip.hidden = true;
        const k = drag.start.h / canvas.clientHeight;
        moveBy(drag.start.x-dx*k,drag.start.z-dy*k);
        return;
      }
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
    canvas.onlostpointercapture = canvas.onpointerup;
    canvas.onpointerleave = () => { tip.hidden = true; };
    canvas.onclick = e => {
      if (moved) return;
      const p = nearest(e);
      if (!p) return;
      cancelAnimationFrame(frame);
      clearSearch();
      focus(p, Math.min(view.h,30000));
    };

    function focus(p, h = 30000, publish = true) {
      choose(p);
      remember(p,null,publish);
      press(null);
      travel({ x: p.x, z: p.z, h });
    }
    function search() {
      forget();
      const q = normalize(find.value);
      hits = q ? pts.filter(p => (type < 0 || p.s[5] === type) && p.keys.some(k => k.includes(q))) : [];
      // Put the requested landmark ahead of other sites that contain its name.
      const exact = hits.findIndex(p => p.keys.includes(q));
      if (exact > 0) hits.unshift(hits.splice(exact, 1)[0]);
      hit = 0;
      if (hits.length) focus(hits[0],30000,false);
      else {
        const none = type < 0 ? 'No matching landmark.' : 'No match in this type. Select the type again to clear the filter.';
        choose(null, q ? none : '');
        if (!q) { press(buttons[0]); travel(views[0]); }
      }
    }
    function move(step) {
      if (hits.length === 1) return focus(hits[0]);
      if (!hits.length) return;
      hit = (hit + step + hits.length) % hits.length;
      focus(hits[hit]);
    }
    prev.onclick = () => move(-1);
    next.onclick = () => move(1);
    find.oninput = search;
    find.onkeydown = e => {
      if (e.key !== 'Enter' || e.isComposing || !hits.length) return;
      e.preventDefault();
      move(e.shiftKey ? -1 : 1);
    };

    const total = [0, 1].map(n => data.sites.filter(s => s[6] === n).length);
    const share = data.types.map((_, i) => [0, 1].map(n => data.sites.filter(s => s[6] === n && s[5] === i).length / total[n]));
    const top = Math.max(...share.flat());
    const types = data.types.map((key, i) => {
      const b = document.createElement('button'), label = document.createElement('span'), bars = document.createElement('span');
      b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      label.textContent = text(typeNames[key]);
      share[i].forEach((v, n) => {
        const row = document.createElement('i'), bar = document.createElement('u'), value = document.createElement('span');
        bar.style.width = 76 * v / top + '%';
        value.textContent = Math.round(v * 100) + '%';
        row.append(bar, value);
        row.title = text(n ? 'North' : 'South') + ' ' + Math.round(v * total[n]);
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
      const reset = $('#kr-clear');
      reset.hidden = i < 0;
      reset.textContent = i < 0 ? '' : text(typeNames[data.types[i]]) + ' ×';
      if (normalize(find.value)) search();
      else if (chosen && i >= 0 && chosen.s[5] !== i) {
        choose(null);
        forget();
      }
      else draw();
    }
    $('#kr-clear').onclick = () => { filter(-1); find.focus({preventScroll:true}); };
    const preset = views.find(v => v.label.toLowerCase() === params.get('area'));
    const ref = params.get('mark');
    const pin = ref && pts.find(p => reference(p.s) === ref || p.s[0] === ref);
    // A reader can already have typed while the data was arriving.
    if (normalize(find.value)) search();
    else if (pin) focus(pin,30000,false);
    else {
      choose(null);
      if (preset) {
        press(buttons[views.indexOf(preset)]);
        remember(null,preset,false);
        travel(preset);
      }
    }
    new ResizeObserver(() => { prepare(destination); draw(); }).observe(canvas);
    return (site, fromModel = false) => {
      clearSearch();
      filter(-1);
      focus(pts.find(p => p.s === site));
      go.focus({preventScroll:true});
      if (!fromModel) return canvas.scrollIntoView({block:'start'});
      canvas.closest('.kr-map').classList.add('from-model');
      // The controls are below the map in portrait. Wait for the preview to
      // update, then show the pin and the route into the game together.
      requestAnimationFrame(() => {
        if (document.activeElement !== go) return;
        const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const rect = canvas.getBoundingClientRect();
        const end = go.getBoundingClientRect().bottom + 12 - innerHeight;
        const pin = rect.top + rect.height / 2 - top - 42;
        window.scrollBy({top:Math.min(pin, Math.max(rect.top - top, end)), behavior:'instant'});
      });
    };
  }

  function skyline(data, locateSite) {
    const svg = $('#kr-sky'), out = $('#kr-sky-name');
    const list = data.sites.filter(s => !['heritage', 'leisure'].includes(data.types[s[5]]));
    list.sort((a,b) => a[2]-b[2] || a[3]-b[3]);
    const rest = text('Select a line to find the site on the map.');
    const locate = $('#kr-locate'), start = list.reduce((a,b) => a[4] > b[4] ? a : b);
    let pinned = null;
    svg.setAttribute('aria-valuemax', list.length);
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
      const mark = add('line', { class: 'on', visibility: 'hidden' });
      for (const [en,lat] of cities) {
        if (w <= 500 && ['Daejeon','Hamhung'].includes(en)) continue;
        const align = w < 405 && en === 'Seoul' ? 'end' : 'middle';
        add('text', {x:x(lat),y:h-8,'text-anchor':align}, text(en));
      }
      for (const [key, en] of labels) {
        const s = list.find(v => v[0] === key);
        if (s) add('text', { class: 'name', x: x(s[2]), y: y(s[4]) - 8, 'text-anchor': 'middle' }, text(en) + ' ' + metres(s));
      }
      function indicate(site) {
        if (!site) {
          mark.setAttribute('visibility', 'hidden');
          out.textContent = rest;
          return;
        }
        const a = x(site[2]);
        for (const [k, v] of Object.entries({ x1: a, x2: a, y1: bottom, y2: y(site[4]), visibility: 'visible' })) mark.setAttribute(k, v);
        out.textContent = siteName(site) + ', ' + metres(site);
      }
      // Compare with the whole vertical line, then prefer the closest rooftop.
      function nearest(e) {
        const r = svg.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top;
        let best = null, distance = 24;
        if (b > bottom + 5) return null;
        for (const s of list) {
          const dy = y(s[4]) - b;
          const d = Math.hypot(x(s[2]) - a, Math.max(0,dy)) + Math.max(0,-dy)*.04;
          if (d < distance) { distance = d; best = s; }
        }
        return best;
      }
      function pin(s) {
        pinned = s;
        indicate(s);
        locate.hidden = !s;
        const current = s || start;
        svg.setAttribute('aria-valuenow', list.indexOf(current) + 1);
        svg.setAttribute('aria-valuetext', siteName(current) + ', ' + heightLabel(current));
      }
      pin(pinned);
      svg.onpointermove = e => { if (e.pointerType === 'mouse' && !pinned) indicate(nearest(e)); };
      svg.onpointerleave = () => indicate(pinned);
      svg.onclick = e => {
        const s = nearest(e);
        pin(s === pinned ? null : s);
      };
      svg.onkeydown = e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'Escape') { pin(null); return; }
        const i = list.indexOf(pinned || start);
        const keys = { ArrowLeft:i-1, ArrowDown:i-1, ArrowRight:i+1, ArrowUp:i+1,
          PageUp:i+10, PageDown:i-10, Home:0, End:list.length-1 };
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          locateSite(pinned || start);
        } else if (Object.hasOwn(keys, e.key)) {
          e.preventDefault();
          pin(list[Math.min(list.length-1,Math.max(0,keys[e.key]))]);
        }
      };
      svg.onfocus = () => {
        if (svg.matches(':focus-visible') && !pinned) pin(start);
      };
    };
    locate.onclick = () => { if (pinned) locateSite(pinned); };
    out.textContent = rest;
    new ResizeObserver(draw).observe(svg);
  }

  function reach(data) {
    const svg = $('#kr-curve'), { km, share } = data.reach;
    const limit = $('#kr-radius'), south = $('#kr-south'), north = $('#kr-north');
    // Keep the horizontal axis linear and snap to actual samples, including the three under 1 km.
    const stops = km.filter(d => d <= 20);
    for (const d of stops) limit.add(new Option(d < 1 ? d * 1000 + ' m' : d + ' km', String(d)));
    let index = stops.indexOf(5), place;
    function select(i) {
      index = i;
      limit.selectedIndex = i;
      for (const [n, field] of [south,north].entries()) {
        field.textContent = (100 * share[n][i]).toFixed(1) + '%';
      }
      place?.(i);
    }
    limit.onchange = () => select(limit.selectedIndex);
    select(index);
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
      const line = add('line', { y1: y(1), y2: bottom, stroke: INK, 'stroke-dasharray': '3 3' });
      const dots = share.map((values, n) => {
        const cls = n ? 'n' : 's';
        add('path', { class: cls, d: 'M' + x(0) + ' ' + y(0) + stops.map((d, i) => 'L' + x(d) + ' ' + y(values[i])).join('') });
        return add('circle', { class: cls, r: 6 });
      });
      place = i => {
        const a = x(stops[i]);
        line.setAttribute('x1', a);
        line.setAttribute('x2', a);
        dots.forEach((dot, n) => {
          dot.setAttribute('cx', a);
          dot.setAttribute('cy', y(share[n][i]));
        });
      };
      place(index);
      // A tap works without dragging. Leave vertical scrolling and browser zoom available.
      svg.onpointerdown = e => { if (e.isPrimary && !e.button) svg.setPointerCapture(e.pointerId); };
      svg.onpointermove = svg.onclick = e => {
        if (e.type !== 'click' && !svg.hasPointerCapture(e.pointerId)) return;
        const a = e.clientX - svg.getBoundingClientRect().left;
        let best = 0;
        for (let i = 1; i < stops.length; i++) {
          if (Math.abs(x(stops[i])-a) < Math.abs(x(stops[best])-a)) best = i;
        }
        if (best !== index) select(best);
      };
    };
    new ResizeObserver(draw).observe(svg);
  }

  // A 3D viewer can open from a direct link before the map has entered the viewport.
  // Keep its requested name through a failed fetch. New typing always takes priority.
  let reveal, pendingModel, errorPanel;
  box.addEventListener('koop:locate-model', event => {
    const label = event.detail;
    if (typeof label !== 'string' || !label) return;
    event.preventDefault();
    if (reveal) return reveal(label);
    pendingModel = label;
    (errorPanel || box).scrollIntoView({block:'start'});
    errorPanel?.querySelector('button')?.focus({preventScroll:true});
  });
  $('#kr-find').addEventListener('input', () => { pendingModel = null; });

  async function load() {
    let loaded = false;
    box.setAttribute('aria-busy','true');
    try {
      const response = await fetch('peninsula.json');
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      loaded = true;
      const locateSite = map(data);
      skyline(data, locateSite);
      reach(data);
      reveal = label => {
        const site = data.sites.find(s => siteName(s) === label);
        if (site) return locateSite(site, true);
        // A cached copy may have an older catalogue. Offer its search instead.
        const field = $('#kr-find');
        field.value = label;
        field.dispatchEvent(new Event('input'));
        field.scrollIntoView({block:'center'});
        field.focus({preventScroll:true});
      };
      if (pendingModel) {
        reveal(pendingModel);
        pendingModel = null;
      }
    } catch (error) {
      console.warn('Peninsula figures', error);
      const note = document.createElement('p');
      note.className = 'minor';
      note.id = 'kr-error';
      errorPanel = note;
      note.setAttribute('role','status');
      note.textContent = text(loaded ? 'The map data could not load. Please refresh the page.' : 'The map data could not load.');
      if (!loaded) {
        // A failed fetch has installed no map listeners. Reuse the original
        // field so a delayed request never costs the reader their query.
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'more';
        retry.textContent = text('Try again');
        retry.onclick = () => {
          retry.disabled = true;
          note.remove();
          errorPanel = null;
          box.hidden = false;
          $('#kr-find').focus({preventScroll:true});
          load();
        };
        note.append(' ',retry);
      }
      box.hidden = true;
      box.before(note);
    } finally {
      box.removeAttribute('aria-busy');
    }
  }
  // Reserve the same space before the browser follows a section link. Readers
  // staying on the opening view do not need the map or its drawing buffers.
  box.hidden = false;
  const params = new URLSearchParams(location.search);
  if (location.hash === '#peninsula' || params.has('mark') || params.has('area') ||
      !('IntersectionObserver' in window)) {
    load();
  } else {
    const link = $('a[href="#peninsula"]');
    let observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) start();
    }, {rootMargin:'500px 0px'});
    function start() {
      if (!observer) return;
      observer.disconnect();
      observer = null;
      link?.removeEventListener('click',start);
      box.removeEventListener('focusin',start);
      box.removeEventListener('koop:locate-model',start);
      load();
    }
    link?.addEventListener('click',start);
    box.addEventListener('focusin',start);
    box.addEventListener('koop:locate-model',start);
    observer.observe(box);
  }
})();
