// The map locates the player, independent of the scenario selected in the panel.
const seoul = new URL('./seoul.svg', import.meta.url);
export function districtContext(panel, game) {
  const [, district, city] = game?.place?.() || [];
  const local = district && (!city || city.includes('서울')) && district.endsWith('구');
  panel.style.setProperty('--district-map', `url("${seoul.href}#${local ? encodeURIComponent(district) : ''}")`);
  panel.dataset.mapLabel = local ? `서울  /  ${district}` : '서울  /  25개 자치구';
}
