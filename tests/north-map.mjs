// Use the same offline integration check in CI and after an atlas rebuild.
import '../scripts/north/verify.mjs';
await import('./north-homes.mjs');
await import('./north-pages.mjs');
await import('./north-settlements.mjs');
await import('./north-studies.mjs');
await import('./north-wardrobe.mjs');
await import('./dmz-border.mjs');
await import('./dmz-cranes.mjs');
await import('./dmz-heron.mjs');
await import('./north-cycles.mjs');
await import('./north-park.mjs');
await import('./north-waiting.mjs');
await import('./north-signals.mjs');
await import('./north-pier.mjs');
await import('./north-fair.mjs');
await import('./dmz-goral.mjs');
