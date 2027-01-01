# Trail expedition visual comparison

Cloud-only visual QA for PR #3570 (`55c5acd1c6ca1d167d13d4d1b11db21e90db4280`) against main (`5202d39d690c29c12422e06f20e41b3ec3362d42`).

Conditions: Chromium headless with SwiftShader, PC viewport 1280×720 and mobile viewport 390×844. Each scenario was run in Korean and English with identical deterministic trail data and route interception. Before/after/diff PNGs are grouped by language and scene. This is screenshot emulation, not a physical-device measurement.

Scenarios: list, journals, region, departure, lookout, rewards, album. Tests: `tests/trail-expedition-play.mjs`, `tests/trail-expedition-progress.mjs`.
