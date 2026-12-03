import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../dist/combat.js';
import { bossHazardHits, bossWave } from '../dist/bosses.js';

test('Clicky presses each key in order and opens for a sword strike after the fourth', () => {
  const cues = [];
  const battle = new Battle({ type: 'clicky', onCue: (kind, index) => cues.push([kind, index]) });
  const patterns = ['snake', 'square', 'fang', 'laser'];
  battle.invulnerability = 60;
  for (const kind of patterns) {
    assert.equal(battle.phase, 'dodge');
    assert.ok(battle.hazards.length > 0 && battle.hazards.every(h => h.kind === kind));
    battle.update(battle.waveLength);
  }
  assert.deepEqual(cues, patterns.map((_, i) => ['key', i]));
  assert.equal(battle.phase, 'attack');
  assert.equal(battle.attack(), true);
  assert.equal(battle.hazards[0].kind, 'snake');
});

test('Clicky marks precisely one half before the laser fires', () => {
  const battle = new Battle({ type: 'clicky' });
  battle.wavesSpawned = 3;
  const [laser] = bossWave(battle);
  const safe = { x: 960 - laser.x, y: laser.y };
  assert.equal(laser.w, battle.arena.w / 2);
  assert.equal(bossHazardHits(battle.arena, laser, laser), false);
  laser.age = laser.warning;
  assert.equal(bossHazardHits(battle.arena, laser, laser), true);
  assert.equal(bossHazardHits(battle.arena, laser, safe), false);
});

test('Paper Man uses all four attacks and the plane crosses the same lane again', () => {
  const battle = new Battle({ type: 'paperMan' });
  battle.invulnerability = 60;
  for (const kind of ['blast', 'plane', 'knife', 'scrap']) {
    assert.ok(battle.hazards.length > 0 && battle.hazards.every(h => h.kind === kind));
    if (kind === 'plane') {
      const [plane] = battle.hazards;
      const target = { x: battle.player.x, y: plane.y };
      const halfway = battle.arena.w / 2 / Math.abs(plane.vx);
      plane.age = plane.warning + halfway;
      assert.equal(bossHazardHits(battle.arena, plane, target), true);
      plane.age = plane.warning + halfway * 2;
      assert.equal(bossHazardHits(battle.arena, plane, target), false);
      plane.age = plane.warning + halfway * 3;
      assert.equal(bossHazardHits(battle.arena, plane, target), true);
      plane.age = .0;
    }
    battle.update(battle.waveLength);
  }
  assert.equal(battle.phase, 'attack');
});

test('Paper Man reports a defeat once and taunts Yips', () => {
  const results = [];
  const battle = new Battle({ type: 'paperMan', playerHp: 4, onFinish: result => results.push(result) });
  battle.update(2);
  assert.equal(battle.phase, 'lost');
  assert.equal(battle.status, 'Thought you were stronger.');
  battle.update(30);
  assert.deepEqual(results, [{ won: false, playerHp: 0, type: 'paperMan' }]);
});
