// One still per selection, drawn with the renderer of the game.
import { citizenAvatar } from '../npc/citizen-avatar.js';

export async function portrait(game, canvas, citizen, thumbnail) {
  const mgr = game.avatar?.makeDouble ? game.avatar : await game.ensureAvatar();
  const stillNeeded = () => canvas.isConnected;
  const actor = await mgr.makeDouble(citizen ? citizenAvatar(citizen) : mgr.profile, { stillNeeded, alone: true, id: citizen?.uuid, age: +citizen?.age || undefined });
  if (!actor) { if (stillNeeded()) throw Error('no avatar double'); return; }
  canvas.width = thumbnail ? 134 : 536; canvas.height = thumbnail ? 200 : 800;
  try { const { photograph } = await import('./people-photo.js'); if (stillNeeded()) await photograph(game.THREE, game.renderer, actor, canvas, { view: 'half' }); } finally { actor.dispose(); }
}
