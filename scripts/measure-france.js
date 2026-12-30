import assert from "node:assert/strict";
import { loadArcade } from "../tests/helpers/arcade.js";

const { api: A, data } = loadArcade({ race: true, processRealm: true });
const difficulty = "expert", playerTeam = "t13", performance = A.VehiclePerformance.current.campaign;
const options = { difficulty, playerTeam, performance };
const dt = 1 / 120;
const ms = value => Number(value.toFixed(3));

// Matched solo runs with the production physics, checkpoint timer and driver.
// Only the route request changes between runs; no traffic or catch-up.
const { surface, parameters } = A.RaceWeekend.create(data.tracks.france, options);
const f = surface.fork;
assert.ok(f?.cellar);
const bot = A.Opponents.create(surface, parameters, { difficulty });
function solo(choose, index) {
  const memory = bot.memory(index);
  let car = A.Physics.spawn(surface, -22), timing = A.Timing.create(), command;
  let wall = 0, verge = 0, entrance, exit, below;
  let brakeTicks = 0, mergeSpeed, turnSpeed = Infinity;
  for (let tick = 0; tick < 120 * 120; tick++) {
    if (tick % 4 === 0) {
      const field = bot.prepare([{ ...car, id: playerTeam }]);
      command = f.follow(car, bot.input(field[0], field, memory), choose, [], index);
    }
    const previous = car;
    car = f.constrain(previous, A.Physics.step(previous, command, surface, parameters, dt), parameters);
    timing = A.Timing.step(timing, previous, car, f.lower(previous) ? f.timing : surface, dt);
    if (car.hitWall) wall++;
    if (car.offroad) verge++;
    if (car.s >= f.from - 110) entrance ??= tick;
    if (car.s >= f.enter && car.s <= f.leave) {
      below ??= f.lower(car);
      assert.equal(f.lower(car), below, "Routenwechsel zwischen den Portalen");
    }
    if (car.s >= f.to && car.s < f.to + 140) {
      mergeSpeed ??= car.speed;
      if (command.brake > 0) brakeTicks++;
      turnSpeed = Math.min(turnSpeed, car.speed);
    }
    if (car.s >= f.to + 140) exit ??= tick;
    if (timing.completed === 1) {
      assert.equal(below, choose);
      const kmh = speed => ms(speed * parameters.metersPerUnit * 3.6);
      return { lap: ms(timing.lastLap.seconds), section: ms((exit - entrance) * dt), wall, verge,
        braking: ms(brakeTicks * dt), mergeKmh: kmh(mergeSpeed), turnKmh: kmh(turnSpeed) };
    }
  }
  throw Error("Keine vollständige Vergleichsrunde");
}

function race(seed, choose) {
  const driving = A.DriverPersonalities.create(A.CampaignConfig.lineup(playerTeam, "d012", "france"), seed, 3);
  const w = A.RaceWeekend.create(data.tracks.france, { ...options, driving });
  const memory = bot.memory(12, -6);
  const routes = new Map(), merge = new Set(), walls = new Set();
  let command;
  w.pause(false);
  for (let tick = 0; tick < 120 * 240; tick++) {
    const snap = w.snapshot();
    for (const { id, car, timing, finishTime } of snap.entries) {
      if (finishTime !== null) continue;
      const key = id + "-" + timing.completed;
      const s = f.station(car.s);
      if (s >= f.enter && s <= f.leave) {
        const path = f.lower(car) ? "cellar" : "hill";
        if (routes.has(key)) assert.equal(routes.get(key), path);
        else routes.set(key, path);
      }
      if (car.hitCar && s >= f.leave && s <= f.to + 65) merge.add(key);
      if (car.hitWall && s >= f.from - 110 && s <= f.to + 65) walls.add(key);
    }
    if (snap.race.phase === "finished") {
      const standings = snap.race.standings;
      assert.equal(snap.race.finished, 13);
      assert.equal(routes.size, 39);
      for (const [i, e] of standings.entries()) {
        assert.equal(e.completed, 3);
        assert.ok(e.finishTime > 0 && (!i || standings[i - 1].finishTime <= e.finishTime));
      }
      const ai = [...routes].filter(([key]) => !key.startsWith(playerTeam + "-"));
      const cellar = ai.filter(([, path]) => path === "cellar").length;
      assert.ok(cellar > 0 && cellar < ai.length);
      return { seed, aiHill: ai.length - cellar, aiCellar: cellar, mergeContactPassages: [...merge],
        wallPassages: [...walls], first: ms(standings[0].finishTime), last: ms(standings.at(-1).finishTime) };
    }
    if (tick % 4 === 0) {
      const field = bot.prepare(snap.entries.map(e => ({ ...e.car, id: e.id, slipstream: e.slipstream })));
      const player = field.find(c => c.id === playerTeam);
      command = f.follow(player, bot.input(player, field, memory), choose, field, 12);
    }
    w.advance(command, dt);
  }
  throw Error(JSON.stringify(w.snapshot().race.standings));
}

for (const index of [0, 1, 2]) {
  const hill = solo(false, index), cellar = solo(true, index);
  const delta = ms(cellar.lap - hill.lap);
  console.log(JSON.stringify({ index, hill, cellar, delta }));
  for (const run of [hill, cellar]) {
    assert.equal(run.wall + run.verge, 0, "Kontakt in Solofahrt");
    assert.ok(run.braking > 0 && run.turnKmh < run.mergeKmh, "Bremszone nach Zusammenführung");
  }
  assert.ok(Math.abs(delta) <= .5, "Routenabstand über 0,5 s");
}
for (const seed of [4171, 4172, 4173]) console.log(JSON.stringify(race(seed, seed % 2 === 0)));
