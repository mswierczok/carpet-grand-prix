import { expect, it } from "vitest";
import { loadArcade } from "../helpers/arcade.js";

const { api: A, data } = loadArcade({ race: true, processRealm: true });
const playerTeam = "t13", track = data.tracks.bahrain;
const game = A.RaceSession.create(track, {
  playerTeam, circuit: 3, landscape: 3, isolated: true,
  performance: A.VehiclePerformance.current.historical,
});
const { surface, parameters } = game;
const kmh = car => car.speed * parameters.metersPerUnit * 3.6;
const player = save => save.state.entries.find(e => e.id === playerTeam);
const gas = { throttle: 1, brake: 0, steer: 0 };
const brake = { throttle: 0, brake: 1, steer: 0 };
const dt = 1 / 120;

// Isolated sessions disable traffic, slipstream and catch-up, but still run
// the real contact, terrain and per-driver parameter pipeline at 120 Hz.
function start(landscape, s, lane, speed, angle) {
  const save = game.exportState(), entry = player(save);
  save.config.landscape = landscape;
  save.state.phase = "racing";
  save.state.countdown = 0;
  const { x, y, ang } = surface.at(s, lane), heading = ang + angle;
  Object.assign(entry.car, {
    x, y, s, heading, vx: speed * Math.cos(heading), vy: speed * Math.sin(heading),
    speed, longitudinalSpeed: speed, offroad: true,
    elevation: surface.bridge.heightAt(s), pitch: surface.bridge.pitchAt(s),
  });
  entry.previous = { ...entry.car };
  expect(surface.boundary.blocksFootprint(A.VehicleContacts.footprint(entry.car, parameters), s)).toBe(false);
  const race = A.RaceSession.restore(save);
  race.pause(false);
  return race;
}

it.each([
  ["Spitzkehrenausgang", 2630, 22, -.04, 120, 31.59],
  ["Dünensand", 1460, 22, 0, 120, 33.32],
  ["Auslaufzone", 3150, 23, 0, 360, 31.10],
])("Bahrain – nach dem Bremsen am Rand wieder beschleunigen (%s)", (_, s, lane, angle, ticks, legacy) => {
  function probe(version) {
    const race = start(version, s, lane, 65, angle);
    for (let i = 0; i < 18; i++) race.advance(brake, dt);
    const slow = race.snapshot().car;
    expect(slow.speed).toBeLessThan(65);
    for (let i = 18; i < ticks; i++) race.advance(gas, dt);
    const car = race.snapshot().car;
    expect(car.offroad).toBe(true);
    return kmh(car);
  }
  expect(probe(2)).toBeCloseTo(legacy, 1);
  expect(probe(3)).toBeGreaterThan(ticks === 360 ? 85 : 60);
});

it.each([[2620, 30], [2620, 98], [3150, 98]])(
  "Bahrain – wiederholtes Streifen bei Station %i mit Tempo %i und freie Fahrt nach Gegenlenken", (s, speed) => {
    const race = start(3, s, 21, speed, .14);
    let touches = 0, car = race.snapshot().car, rejoined = false;
    for (let tick = 1; tick <= (s === 3150 ? 300 : 240); tick++) {
      let steer = 0;
      if (tick >= 95) {
        const { x, y, ang } = surface.at(car.s);
        const lane = (car.y - y) * Math.cos(ang) - (car.x - x) * Math.sin(ang);
        const error = ang - Math.atan(lane / 40) - car.heading;
        steer = Math.max(-1, Math.min(1, 1.3 * Math.atan2(Math.sin(error), Math.cos(error))));
      }
      const input = { ...gas, steer }, previous = car;
      race.advance(input, dt);
      car = race.snapshot().car;
      if (car.hitWall) {
        if (!touches) expect(car.speed).toBeLessThan(previous.speed);
        touches++;
      }
      if (!previous.offroad) {
        // Once clear, acceleration must match the unmodified integrator on
        // every tick, including the first one back on the asphalt.
        rejoined = true;
        const clean = A.Physics.step(previous, input, surface, parameters, dt);
        expect(car.speed).toBeCloseTo(clean.speed, 9);
      }
    }
    expect(touches).toBeGreaterThan(10);
    expect(rejoined).toBe(true);
    expect(car.offroad || car.hitWall).toBe(false);
    expect(player(race.exportState()).contactRecovery).toBeUndefined();
    expect(kmh(car)).toBeGreaterThan(85);
    if (s === 3150) expect(car.longitudinalSpeed).toBeCloseTo(parameters.maxSpeed, 6);
  },
);
