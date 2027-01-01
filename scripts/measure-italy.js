import assert from "node:assert/strict";
import { loadArcade } from "../tests/helpers/arcade.js";

const { api: A, data } = loadArcade({ race: true, processRealm: true });
const difficulty = "expert", playerTeam = "t13", performance = A.VehiclePerformance.current.campaign;

// Count vehicle-laps with contact per sector. A prolonged scrape counts once,
// and both cars in a collision can report contact. Stations are in road units.
function race(seed, circuit) {
  const driving = A.DriverPersonalities.create(A.CampaignConfig.lineup(playerTeam, "d012", "italy"), seed, 3);
  const w = A.RaceWeekend.create(data.tracks.italy, { difficulty, playerTeam, performance, driving, ...(circuit===1?{landscape:2}:{}) });
  const bot = A.Opponents.create(w.surface, w.parameters, { difficulty });
  const memory = bot.memory(12, -6);
  const length = w.surface.g.len;
  const sectors = [420, 810, 1750, 2200, length].map(end => ({ end, wall: new Set(), traffic: new Set() }));
  let command,order,changes=0;
  assert.equal(w.exportState().config.circuit??1,circuit);
  w.pause(false);
  for (let tick = 0; tick < 120 * 240; tick++) {
    const snap = w.snapshot();
    if(tick%60===0&&snap.race.phase==="racing"&&!snap.race.finished){
      const ids=snap.race.standings.map(e=>e.id);
      if(order)changes+=ids.filter((id,i)=>order[i]!==id).length;
      order=ids;
    }
    for (const { id, car, timing, finishTime } of snap.entries) {
      if (finishTime !== null || (!car.hitWall && !car.hitCar)) continue;
      const station = ((car.s % length) + length) % length;
      const sector = sectors.find(s => station < s.end);
      const key = id + "-" + timing.completed;
      if (car.hitWall) sector.wall.add(key);
      if (car.hitCar) sector.traffic.add(key);
    }
    if (snap.race.phase === "finished") {
      const standings = snap.race.standings;
      assert.equal(snap.race.finished, 13);
      for (const [i, e] of standings.entries()) {
        assert.equal(e.completed, 3);
        assert.ok(e.finishTime > 0 && (!i || standings[i - 1].finishTime <= e.finishTime));
      }
      return { seed, circuit, length, changes, first: standings[0].finishTime, last: standings.at(-1).finishTime,
        sectors: sectors.map(({ end, wall, traffic }) => ({ end, wall: wall.size, traffic: traffic.size })) };
    }
    // Same automated driver in the player slot for both profiles.
    if (tick % 4 === 0) {
      const field = bot.prepare(snap.entries.map(e => ({ ...e.car, id: e.id, slipstream: e.slipstream })));
      command = bot.input(field.find(c => c.id === playerTeam), field, memory);
    }
    w.advance(command, 1 / 120);
  }
  throw Error("Feld nach 240 Sekunden nicht vollständig im Ziel");
}

for (const seed of [4171, 4172, 4173]) {
  for (const circuit of [1, 2]) console.log(JSON.stringify(race(seed, circuit)));
}
