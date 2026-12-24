// Development measurement only. No production module imports human references.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { loadArcade } from '../tests/helpers/arcade.js';
import { vehicleBench, technicalSolo } from './lib/vehicle-balance-bench.js';

const opt = (key, fallback) => process.argv.find(a => a.startsWith(key + '='))?.slice(key.length + 1) ?? fallback;
const controllerId = opt('--controller', 'technical'), output = opt('--output', `dist/human-reference/${controllerId}.json`);
const seeds = controllerId === 'technical' ? [null] : [4171, 9011, 24017];
assert.ok(['technical', 'colbe-v5'].includes(controllerId), 'Unknown test controller');
const { api: A, data } = loadArcade({ race: true, processRealm: true });
const sourceCommit = '57844a7881e55d9dd04cf7c96b0786f48e1a5005';
// Hash every active source, not just the direct performance dependencies.
const sourcePaths = execFileSync('git', ['ls-tree', '-r', '--name-only', sourceCommit, 'src'], { encoding: 'utf8' }).trim().split('\n').filter(p => p.endsWith('.js'));
const hashes = Object.fromEntries(sourcePaths.map(path => {
  const bytes = readFileSync(path);
  assert.ok(bytes.equals(execFileSync('git', ['show', sourceCommit + ':' + path], { maxBuffer: 4 * 1024 * 1024 })), 'Changed runtime: ' + path);
  return [path, createHash('sha256').update(bytes).digest('hex')];
}));
const reference = JSON.parse(readFileSync('docs/human-reference/bahrain-reference.json'));
const track = A.TrackCatalog.get('bahrain'), surface = A.Surface.create(track);
const result = {
  schemaVersion: 1, sourceCommit, hashes, controllerId, referenceId: reference.id,
  protocol: 'Unchanged PR59 engine; 120Hz physics, ordinary 30Hz player commands, Expert fixed in BOTH contexts. No traffic, slipstream or catchup. Technical controller: identical legacy Expert, no driver/qualifying variation. Colbe: same actual d012 V5 decisions and seed in both contexts. Native qualifying: standing shared field approach then exactly one timed lap. Native race: identical isolated standing spawn at -22, green-to-finish clock, eight complete laps. Other isolated entrant times/places are excluded. Human times are never supplied to the engine. No time/rank/pose/speed corrections.',
  contexts: ['historical', 'campaign'].map(context => {
    const model = { version: 2, context }, profile = A.VehiclePerformance.get('t13', model);
    return { context, profile, bench: vehicleBench(A, profile.parameters),
      approach: A.QualifyingApproach.select(surface, Object.fromEntries(data.roster.teams.map(t => [t.id, A.VehiclePerformance.get(t.id, model).parameters]))),
      technicalSolo: technicalSolo(A, surface, profile.parameters) };
  }), runs: [],
};
if (process.argv.includes('--resume') && existsSync(output)) {
  const previous = JSON.parse(readFileSync(output));
  for (const key of ['sourceCommit', 'hashes', 'controllerId', 'referenceId', 'contexts']) assert.deepEqual(previous[key], result[key], 'Resume mismatch: ' + key);
  assert.equal(new Set(previous.runs.map(r => r.context + ':' + r.seed)).size, previous.runs.length);
  assert.ok(previous.runs.every(r => result.contexts.some(c => c.context === r.context) && seeds.includes(r.seed)));
  result.runs = previous.runs;
}
mkdirSync(dirname(output), { recursive: true });
const save = () => writeFileSync(output, JSON.stringify(result) + '\n');

function nativeAttempt(context, seed, qualifying) {
  const model = { version: 2, context }, p = A.VehiclePerformance.get('t13', model).parameters;
  const driving = controllerId === 'colbe-v5' ? A.DriverPersonalities.create(A.CampaignConfig.lineup('t13', 'd012', 'bahrain'), seed) : null;
  const options = { playerTeam: 't13', performance: model, driving, difficulty: 'expert', isolated: true, slipstream: false, catchup: false, diagnostics: true, laps: 8 };
  const session = qualifying ? A.QualifyingSession.create(track, options) : A.RaceSession.create(track, options);
  const controller = A.Opponents.create(session.surface, p, { difficulty: 'expert', drivingVersion: driving?.version, diagnostics: true });
  const memory = controller.memory(12);
  if (driving) memory.personality = { id: 'd012', seed, mode: qualifying ? 'qualifying' : 'race', model: driving.version };
  let snapshot = session.snapshot(), player = snapshot.entries.find(e => e.player), completed = 0, firstCrossing = null, offroadSamples = 0, wallSamples = 0;
  const laps = [], originalTiming = A.Timing, initial = { s: player.car.s, speed: player.car.speed, x: player.car.x, y: player.car.y, heading: player.car.heading };
  // Read-only observation at the real 120Hz gate passage, before any car can
  // finish. Restore immediately after observing the player's first passage.
  const ids = snapshot.entries.map(e => e.id); let calls = 0;
  A.Timing = { ...originalTiming, step(old, from, to, road, dt) {
    const id = ids[calls++ % ids.length], next = originalTiming.step(old, from, to, road, dt);
    if (id === 't13' && !old.started && next.started) {
      const f = (next.lapStart - old.elapsed) / dt;
      firstCrossing = { seconds: next.lapStart, kmh: Math.hypot(from.vx + (to.vx - from.vx) * f, from.vy + (to.vy - from.vy) * f) * p.metersPerUnit * 3.6 };
      A.Timing = originalTiming;
    }
    return next;
  } };
  try {
    session.pause(false);
    for (let frame = 0; frame < 420 * 30; frame++) {
      const cars = controller.prepare([{ ...snapshot.car, id: 't13', inRace: true }]);
      session.advance(controller.input(cars[0], cars, memory), 1 / 30);
      snapshot = session.snapshot(); player = snapshot.entries.find(e => e.player);
      offroadSamples += Number(player.car.offroad); wallSamples += Number(player.car.hitWall);
      if (player.timing.completed > completed) {
        assert.equal(player.timing.completed, completed + 1);
        assert.equal(player.timing.lastLap.valid, true);
        laps.push(player.timing.lastLap.seconds); completed++;
      }
      if (player.finishTime !== null) {
        assert.equal(completed, qualifying ? 1 : 8); assert.ok(firstCrossing);
        assert.ok(laps.every(t => t > 0 && Number.isFinite(t)));
        const mean = laps.reduce((a, b) => a + b, 0) / laps.length;
        return { initial, firstCrossing, finishTime: player.finishTime, completed, laps, mean,
          standardDeviation: Math.sqrt(laps.reduce((sum, t) => sum + (t - mean) ** 2, 0) / laps.length),
          offroadSamples, wallSamples, format: qualifying ? snapshot.qualifying.format : null,
          config: qualifying ? session.exportState().race.config : session.exportState().config };
      }
    }
    throw Error('Native attempt did not finish: ' + context);
  } finally { A.Timing = originalTiming; }
}

for (const { context } of result.contexts) for (const seed of seeds) {
  if (result.runs.some(r => r.context === context && r.seed === seed)) continue;
  const qualifying = nativeAttempt(context, seed, true), race = nativeAttempt(context, seed, false);
  result.runs.push({ context, seed, qualifying, race }); save();
  console.log(context, controllerId, seed, 'Q', qualifying.laps[0].toFixed(6), 'R', race.finishTime.toFixed(6));
}
