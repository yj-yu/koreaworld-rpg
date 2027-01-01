// The skyline is decorative. No map or real departure data is loaded.
export function stopArt() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 360 192');
  svg.setAttribute('aria-hidden','true');
  svg.innerHTML = `
    <defs>
      <linearGradient id="ts-lamp" x1=".4" y1="0" x2=".4" y2="1">
        <stop stop-color="#fff4b6" stop-opacity=".65"/>
        <stop offset="1" stop-color="#ffe998" stop-opacity=".04"/>
      </linearGradient>
    </defs>
    <circle cx="286" cy="51" r="33" fill="#ffd893"/>
    <path fill="#596089" d="M0 140Q40 85 62 88T148 65T234 77T360 64V190H0"/>
    <path fill="#364365" d="M0 143L83 102L130 106L178 78L237 99L312 76L360 88V180H0"/>
    <g fill="#192840">
      <path d="M0 164V123H38V83H65V104H88V115H130V66H154V120H174V91H200V107H219V130H360V192H0"/>
      <path d="M293 132V91H314V109H333V69H360V166"/>
      <rect x="138" y="48" width="2" height="30"/>
    </g>
    <path stroke="#ffdb8f" stroke-width="5" stroke-dasharray="6 5 0 11 6 5"
      d="M42 91h20 M42 101h20 M133 76h18 M133 85h18 M337 80h20 M337 90h20 M337 100h20 M177 100h20"/>
    <path d="M0 173H360" stroke="#40526b" stroke-width="8"/>
    <path d="M0 186H360" stroke="#f1c582" stroke-width="2" stroke-dasharray="48 16"/>
    <path d="M222 168V81H304V168" stroke="#80a5ae" stroke-width="5" fill="none"/>
    <path d="M212 81H314" stroke="#c9e2ef" stroke-width="7"/>
    <path d="M219 86H308L352 169H178" fill="url(#ts-lamp)"/>
    <path d="M234 145h58v6h-58z M239 151v12 M287 151v12" stroke="#192840" stroke-width="5"/>
    <g transform="translate(251 115)" fill="#f6bb80">
      <circle cx="5" cy="0" r="6"/>
      <path d="M2 8h9l6 21H2z"/>
      <path d="M9 27h-15l-6 20" fill="none" stroke="#172138" stroke-width="6"/>
    </g>
    <path d="M279 163v-28h10v28" fill="#ce765b"/>
    <g transform="translate(14 92)">
      <path d="M0 64V12Q0 2 12 2H154Q167 2 170 16L178 46V68H0Z" fill="#80e1c4"/>
      <path d="M3 18H165L172 45H3Z" fill="#1b3550"/>
      <path d="M11 23h80v16H11z M102 23h27v16h-27z M147 23h14l5 16h-19z" fill="#fdd89c"/>
      <path d="M21 22V40M45 22V40M70 22V40M116 22V40" stroke="#1b3550" stroke-width="3"/>
      <path d="M134 17h10v48h-10z" fill="#2e4866"/>
      <path d="M0 59H131M146 59H178" stroke="#2e9b9c" stroke-width="5"/>
      <path d="M168 51H178" stroke="#fff4b6" stroke-width="5"/>
      <g fill="#7b929f" stroke="#0a182a" stroke-width="7">
        <circle cx="32" cy="67" r="9"/><circle cx="114" cy="67" r="9"/>
      </g>
    </g>
    <path d="M192 141L239 164H192" fill="url(#ts-lamp)"/>
    <path d="M28 42h6m-3-3v6M194 25h6m-3-3v6M89 63h4m-2-2v4" stroke="#fff7d7"/>
  `;
  return svg;
}
