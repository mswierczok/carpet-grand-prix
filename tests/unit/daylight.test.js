import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { runInNewContext } from "node:vm";
import * as THREE from "three";
import { loadArcade } from "../helpers/arcade.js";

// Last published renderer before the daylight work (PR #71).
const previous = "ee2dc8587a56aa933d552a5ece488435fb1cba4f";
const published = file => execFileSync("git", ["show", previous + ":src/rendering/" + file + ".js"], { encoding: "utf8" });
const current = file => readFileSync("src/rendering/" + file + ".js", "utf8");

it("erhält alle Fahrbahndreiecke und Texturkoordinaten der 22 Strecken", () => {
  const { api, data } = loadArcade();
  const build = source => {
    const scope = { CGPThree: THREE, CGPArcade: {} };
    runInNewContext(source, scope);
    return scope.CGPArcade.Tracks3D.roadGeometry;
  };
  const oldRoad = build(published("tracks3d")), road = build(current("tracks3d"));
  expect(Object.keys(data.tracks)).toHaveLength(22);
  for (const track of Object.values(data.tracks)) {
    const surface = api.Surface.create(track);
    const before = oldRoad(surface, surface.roadRadius, 0.07);
    const after = road(surface, surface.roadRadius, 0.07);
    for (const name of ["position", "normal", "uv"]) {
      const bytes = geometry => Buffer.from(geometry.attributes[name].array.buffer);
      expect(bytes(before).equals(bytes(after)), track.id + " " + name).toBe(true);
    }
    const { course, position } = after.attributes;
    expect(course.count).toBe(position.count);
    expect(course.array.every((v, i) => Number.isFinite(v) &&
      (i % 2 ? Math.abs(v) <= surface.roadRadius + 0.001 : v >= 0 && v <= surface.g.len + 0.001))).toBe(true);
    before.dispose();
    after.dispose();
  }
});

it("bewahrt Fahrzeugpose, Lenkung, Radbewegung, Teamlackierungen und die Bahrain-Aufstellung", () => {
  for (const [file, start, end] of [
    ["vehicles3d", "function update(pose, id)", "    }\n"],
    ["vehicles3d", "function livery(id)", "const top ="],
    ["fleet3d", "function update(entries)", "return Object.freeze"],
    ["bahrain3d", "const posts =", "group.add(kit.finishShadows())"],
  ]) {
    const extract = source => {
      const a = source.indexOf(start), b = source.indexOf(end, a);
      expect(a).toBeGreaterThan(0);
      expect(b).toBeGreaterThan(a);
      return source.slice(a, b).replace("group.add(kit.tracksideBoards(surface, layout, sceneConfig.room));", "").trim();
    };
    // Only the optional bank rotation may extend the historical vehicle pose.
    const expected = extract(published(file))
      .replace("group.rotation.z = pose.pitch || 0;",
        'group.rotation.z = pose.pitch || 0;\n      if(pose.roll!==undefined)group.rotation.set(pose.roll,-pose.heading,pose.pitch||0,"YZX");')
      .replace("model.rotation.z = entry.visual.pitch || 0;",
        'model.rotation.z = entry.visual.pitch || 0;\n        if(entry.visual.roll!==undefined)model.rotation.set(entry.visual.roll,-entry.visual.heading,entry.visual.pitch||0,"YZX");');
    expect(extract(current(file)), file).toBe(expected);
  }
});
