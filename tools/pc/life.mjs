// Explicit JSON on stdin only. The web app never loads this developer CLI.
import { RESUME, captureLife, stageLife, validateLife } from './life-state.mjs';
import { buildShareUrl } from '../../public/share/share.js';

async function input() {
  const blocks = [];
  let bytes = 0;
  for await (const piece of process.stdin) {
    bytes += piece.length;
    if (bytes > 64 * 1024 * 1024) throw Error('KO-OP life: input too large');
    blocks.push(piece);
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(blocks)));
  } catch {
    throw Error('KO-OP life: invalid JSON');
  }
}

async function run(action) {
  const data = await input();
  if (action === 'pack') return captureLife(data);
  if (action === 'unpack') return stageLife(data);
  if (action === 'location') {
    const { rows } = await validateLife(data);
    if (!rows[RESUME]) throw Error('KO-OP life: no continuation');
    const { lat, lon } = JSON.parse(rows[RESUME]);
    if (Math.abs(lat) > 85) throw Error('KO-OP life: location outside map projection');
    return buildShareUrl(undefined, { lat, lon });
  }
  if (action === 'stage') {
    if (!data?.local || !Object.hasOwn(data, 'expected') || Object.keys(data).length !== 3)
      throw Error('KO-OP life: expected local, incoming and expected');
    return stageLife(data.incoming, data.local, data.expected);
  }
  if (action === 'check') {
    const { format, version, world, revision, rows } = await validateLife(data);
    return { format, version, world, revision, count: Object.keys(rows).length };
  }
  throw Error('KO-OP life: choose pack, unpack, check, location or stage');
}

try {
  const result = await run(process.argv[2]);
  console.log(typeof result === 'string' ? result : JSON.stringify(result));
} catch (err) {
  // Input may contain private conversations. Do not echo parser diagnostics.
  console.error(err.message?.startsWith('KO-OP life: ') ? err.message : 'KO-OP life: conversion failed');
  process.exitCode = 1;
}
