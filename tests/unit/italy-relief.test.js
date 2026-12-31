import { expect, it } from "vitest";
import { loadArcade } from "../helpers/arcade.js";

const { api: A, data } = loadArcade({ race: true });

it("Italy – coastal gradients keep the original checkpoint stations and saved relief", () => {
  const track = data.tracks.italy;
  const legacy = A.RaceWeekend.create(track, { landscape: 1 });
  const current = A.RaceWeekend.create(track);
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
