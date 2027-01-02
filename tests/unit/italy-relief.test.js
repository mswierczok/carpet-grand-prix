import { expect, it } from "vitest";
import { loadArcade } from "../helpers/arcade.js";

const { api: A, data } = loadArcade({ race: true });

it("Italy – coastal gradients keep the original checkpoint stations and saved relief", () => {
  const track = data.tracks.italy;
  const legacy = A.RaceWeekend.create(track, { landscape: 1 });
  const current = A.RaceWeekend.create(track, { landscape: 2 });
  const s = current.surface;
  expect(current.exportState().config.landscape).toBe(2);
  expect(s.g.len).toBe(legacy.surface.g.len);
  expect(s.checkpoints).toEqual(legacy.surface.checkpoints);
  expect(s.terrain.rows).toEqual([[810, 1180, 1380, 1750, 38], [1810, 1970, 2010, 2200, 18]]);
  for (const [a, b, c, d, height] of s.terrain.rows) {
    for (const at of [a, b, c, d]) {
      expect(s.bridge.heightAt(at)).toBe(at === a || at === d ? 0 : height);
      expect(Math.abs(s.bridge.pitchAt(at))).toBeLessThan(.001);
    }
    for (let at = a; at < d; at += 4) {
      const car = A.Physics.spawn(s, at);
      expect(car.elevation).toBe(s.bridge.heightAt(at));
      expect(Math.abs(car.pitch)).toBeLessThan(.18);
      const body = A.VehicleContacts.footprint(car, current.parameters);
      expect(s.boundary.blocksFootprint(body, at)).toBe(false);
    }
  }
  for (const [game, heights] of [[legacy, [26, 10]], [current, [38, 18]]]) {
    expect(game.snapshot().entries).toHaveLength(13);
    expect(game.startQualifying()).toBe(true);
    game.pause(true);
    const save = JSON.parse(JSON.stringify(game.exportState()));
    const restored = A.RaceWeekend.restore(save);
    expect(JSON.parse(JSON.stringify(restored.exportState()))).toEqual(save);
    expect([1280, 1990].map(at => restored.surface.bridge.heightAt(at))).toEqual(heights);
  }
});

it("Italy GP uses the new straight, wider grid and gentle ramps for new weekends only",()=>{
  const game=A.RaceWeekend.create(data.tracks.italy),s=game.surface;
  expect(game.exportState().config.circuit).toBe(2);
  expect(s.g.len).toBeCloseTo(3525.23,1);
  expect(s.radiusAt(0)).toBeGreaterThan(s.radiusAt(750)+6);
  for(let i=-165;i<=100;i+=5)expect(s.at(i).y).toBeCloseTo(322,3);
  for(let i=0;i<s.g.len;i+=3){
    expect(Math.abs(s.bridge.pitchAt(i))).toBeLessThan(.09);
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(A.Physics.spawn(s,i),game.parameters),i)).toBe(false);
  }
  expect(game.startQualifying()).toBe(true);
  game.pause(true);
  const state=game.exportState();
  expect(A.RaceWeekend.restore(state).exportState()).toEqual(state);
});
