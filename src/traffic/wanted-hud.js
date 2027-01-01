// Keep a single status slot through the entire stop. Separate the countdown
// from the translated label, so changing the number does not change the key.
export function showWanted(hud, stars, status, seconds) {
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'wanted';
    hud.setAttribute?.('role', 'status');
    document.body.appendChild(hud);
  }
  hud.hidden = !stars && !status;
  hud.textContent = stars;
  hud.style?.setProperty?.('--heat', (stars || '').split('★').length - 1);
  if (status) {
    const label = document.createElement('span');
    label.textContent = status;
    hud.appendChild(label);
    if (seconds) {
      const count = document.createElement('b');
      count.textContent = seconds;
      hud.appendChild(count);
    }
  }
  return hud;
}
