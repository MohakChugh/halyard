// The words and numbers of all milestones, without a browser: see miles.mjs. A slip in the data of a city (src/game/extra) shows here at once
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
test('milestones: ids, words and ways of counting', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('miles.mjs', import.meta.url)), 'words'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
