function meter(ic, key, title) {
  return `<div class="meter">${ic(key,17)}<span>${title}</span><i></i><strong></strong></div>`;
}
function updateMeter(row, percent, low) {
  if (row.hidden !== (percent == null)) row.hidden = percent == null;
  if (percent == null || row.dataset.value === String(percent)) return;
  row.dataset.value = percent;
  row.classList.toggle('low', low);
  row.style.setProperty('--amount', percent + '%');
  row.lastChild.textContent = percent + '%';
}

// Aircraft keep the original compact speed indicator and add the fuel and condition rows.
export function instruments(game, ic) {
  const host = document.getElementById('speed');
  const unit = document.createElement('div');
  unit.className = 'instruments';
  unit.innerHTML = '<div class="steps">' + '<i></i>'.repeat(28) + '</div>' + meter(ic, 'fuel', '연료') + meter(ic, 'fix', '내구도') + meter(ic, 'bolt', '부스트');
  const [face, fuel, hp, nitro] = unit.children;
  nitro.classList.add('nitro');
  nitro.hidden = true;
  const gear = document.createElement('span');
  gear.className = 'drive-gear';
  gear.hidden = true;
  host.prepend(gear);
  host.append(unit);
  let level, driving = false, flying = false;
  function status(car, racing) {
    const fg = document.getElementById('spd-fuel');
    const value = fg && fg.style.display !== 'none' ? parseInt(String(fg._p).replace(/\D/g, ''), 10) : null;
    updateMeter(fuel, racing ? null : value, value <= 10);
    updateMeter(hp, Math.round(car.hp ?? 100), car.hp < 35);
  }
  return () => {
    const active = game.st.mode === 'drive' && !game.fleet?.isAircraft;
    if (active !== driving) {
      document.body.classList.toggle('road-drive', active);
      driving = active;
      if (!active) {
        gear.textContent = '';
        gear.hidden = nitro.hidden = true;
      }
    }
    const air = game.st.mode === 'drive' && !active;
    if (air !== flying) document.body.classList.toggle('air-drive', flying = air);
    if (!active && !air) return;
    const car = game.st.car;
    if (air) return status(car, false);
    const range = 20 * Math.ceil((game.fleet?.currentSpec?.boostSpeed || 50) * 3.6 / 20);
    const v = Math.abs(Math.round(car.speed * 3.6));
    const racing = car.raceMode;
    // During a race the existing segments show revs within each gear.
    const rpm = v < 2 ? .12 : v % 45 / 45 * .72 + (v > 210 ? .28 : .18);
    const next = Math.min(28, Math.round(28 * (racing ? rpm : v / range)));
    const label = racing ? car.speed < -.5 ? 'R' : 'G' + Math.min(6, Math.floor(v / 42) + 1) : '';
    if (gear.textContent !== label) {
      gear.textContent = label;
      gear.hidden = !racing;
    }
    // Shift drains the same charge on the road and in a race. Held at empty, the
    // boost cuts in and out around 3%, so the colour only follows a real charge.
    const charge = car.nitro ?? 1;
    updateMeter(nitro, game.fleet?.isBoat ? null : Math.round(charge * 100), charge < .1); // 배에는 부스트 통이 없다
    nitro.classList.toggle('boosting', !!car.boosting && charge > .05);
    if (next !== level) {
      level = next;
      for (let i = 0; i < 28; i++) face.children[i].classList.toggle('hit', i < level);
    }
    status(car, racing);
  };
}
