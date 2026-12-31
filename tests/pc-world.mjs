// One small generated frame and mesh check both sides of the protocol.
// The 17 visits and the playable bundle stay in the manual test suite.
import '../tools/pc/world/test.mjs';
import '../tools/pc/world/test-slots.mjs';
import '../tools/pc/world/test-detail.mjs';
import '../tools/pc/world/test-entrances.mjs';
import '../tools/pc/world/test-wardrobe.mjs';
// These two suites share the private PC profile hook. Wait for the
// import-time setup and teardown before testing the worker in this VM.
await import('../tools/pc/world/test-minds.mjs');
await import('../tools/pc/world/test-skate-bindings.mjs');
// Nothing else ran this one, so it stayed broken after the road input it reads changed.
await import('../tools/pc/world/test-crossings.mjs');
