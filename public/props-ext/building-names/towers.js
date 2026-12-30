// Tower names outside Seoul (public/data/building-names/towers.json, scripts/bake-regional-names.mjs, OpenStreetMap names, ODbL).
// Rows are those of public/data/tower-names.json, so sign-extras.js draws both lists in one mesh. The list is one small file: tiles of a
// few names each would cost more requests than bytes saved.
export const loadTowers = () => fetch(new URL('data/building-names/towers.json', document.baseURI)).then(r => r.ok ? r.json() : Promise.reject(Error('towers.json')));
