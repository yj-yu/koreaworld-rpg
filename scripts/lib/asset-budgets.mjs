// Budgets for community assets, shared by scripts/validate-assets.mjs (Node) and tools/asset-preview.html (browser).
// Keep in sync with docs/CONTRIBUTING-ASSETS.md (tests/validate-assets.mjs checks the table).
export const KINDS = {
  prop:     { dir: 'models',        maxBytes: 256 * 1024,  maxTris: 5000,   maxMeshes: 3,  maxTex: 2, maxTexPx: 512,  maxExtent: 30,   skirt: 2,  centered: true },
  landmark: { dir: 'models/heroes', maxBytes: 1536 * 1024, maxTris: 60000,  maxMeshes: 8,  maxTex: 4, maxTexPx: 1024, maxExtent: 600,  skirt: 20, centered: false },
  zone:     { dir: 'zones',         maxBytes: 1536 * 1024, maxTris: 120000, maxMeshes: 24, maxTex: 6, maxTexPx: 1024, maxExtent: 2500, skirt: 0,  centered: false },
  texture:  { dir: 'textures',      maxBytes: 256 * 1024,  maxTexPx: 1024 },
};
export const LICENSES = ['CC0-1.0', 'CC-BY-4.0', 'MIT'];
