import { raceFormatsV1, raceFormatsV1Source } from "../helpers/race-formats-v1.js";
import { withoutVehicleGripSource, unaffectedByVehicleWork } from "../helpers/vehicle-performance-source.js";
import { withoutBahrainIteration2 } from "../helpers/bahrain-layout-source.js";
import { withoutEnvironmentCameraOptions } from "../helpers/environment-camera.js";
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { loadArcade } from "../helpers/arcade.js";
import { ROOT } from "../helpers/project.js";
const baseline = "c2e90fa61c18506d6832f1c22b6aadacc4d16b0f";
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");

it("verwendet auf allen 22 Strecken drei Rennrunden mit streckenspezifischer Zeitprognose", () => {
  const { api } = loadArcade({ race: true }),
    settings = api.RaceFormats.settings,
    reference = JSON.parse(read("docs/race-duration/clean-reference.json"));
  expect(Object.keys(settings.tracks)).toEqual(
    api.TrackCatalog.tracks.map((t) => t.id),
  );
  expect(settings.version).toBe(2);
  expect(reference.tracks).toHaveLength(22);
  for (const track of api.TrackCatalog.tracks) {
    const format = api.RaceFormats.get(track.id),
      sample = reference.tracks.find((t) => t.id === track.id).keyboard,
      expected = sample.launchSeconds + 3 * sample.referenceSeconds;
    expect(format.laps).toBe(3);
    expect(format.referenceSeconds).toBe(sample.referenceSeconds);
    expect(format.estimatedSeconds).toBeCloseTo(expected, 3);
    expect(sample.cleanLapSeconds).toHaveLength(3);
    expect(
      sample.cleanLapSeconds.every((n) => n > 0 && Number.isFinite(n)),
    ).toBe(true);
    expect(sample.referenceSeconds).toBeCloseTo(
      sample.cleanLapSeconds.reduce((a, b) => a + b) / 3,
      5,
    );
    expect(api.RaceSession.create(track).snapshot().race.laps).toBe(
      format.laps,
    );
    expect(Object.isFrozen(format)).toBe(true);
  }
  expect(() => api.RaceFormats.get("missing")).toThrow();
  expect(() => api.RaceFormats.get("toString")).toThrow();
  for (const [file, hash] of Object.entries(reference.hashes))
    expect(
      createHash("sha256")
        .update(
          execFileSync("git", ["show", `${reference.sourceCommit}:${file}`], {
            cwd: ROOT,
            maxBuffer: 16 * 1024 * 1024,
          }),
        )
        .digest("hex"),
      file,
    ).toBe(hash);
});

it("erhält die ursprüngliche Kalibrierung aller historischen Messungen", () => {
  const { targetSeconds, minLaps, maxLaps } = raceFormatsV1.settings;
  for (const { id, keyboard } of JSON.parse(read("docs/race-duration/clean-reference.json")).tracks) {
    const format = raceFormatsV1.get(id);
    const laps = Math.round((targetSeconds - keyboard.launchSeconds) / keyboard.referenceSeconds);
    expect(format.laps).toBe(id === "bahrain" ? 8 : Math.max(minLaps, Math.min(maxLaps, laps)));
    expect(format.estimatedSeconds).toBeGreaterThanOrEqual(180);
    expect(format.estimatedSeconds).toBeLessThanOrEqual(240);
  }
  // Keep the byte comparisons from the original world and balance tests.
  for (const ref of [
    "34a7c07ac683ababd4e5f130b3a75e9029448560",
    "d5a9e933d648dc72e51ad3e029befecac92494db",
    "1760fc07d0ce5d4e480fbdbe662aaf92e3063d45",
  ]) {
    expect(execFileSync("git", ["show", ref + ":src/data/race-formats.js"], { cwd: ROOT, encoding: "utf8" }))
      .toBe(raceFormatsV1Source);
  }
});

it("behält beim Laden die Renndistanz aus dem Wochenende, auch im Qualifying", () => {
  const { api } = loadArcade({ race: true });
  const track = api.TrackCatalog.get("bahrain");
  for (const laps of [3, 8]) {
    const weekend = api.RaceWeekend.create(track, laps === 3 ? {} : { laps });
    expect(weekend.startQualifying()).toBe(true);
    const saved = weekend.exportState();
    expect(saved.config.laps).toBe(laps);
    expect(saved.session.race.config.laps).toBe(1);
    const restored = api.RaceWeekend.restore(saved);
    expect(restored.cancelQualifying()).toBe(true);
    expect(restored.snapshot().race.laps).toBe(laps);
    restored.pause(false);
    restored.advance({ throttle: 1, steer: 0, brake: 0 }, 4 / 120);
    restored.pause(true);
    const checkpoint = restored.exportState();
    expect(api.RaceWeekend.restore(checkpoint).exportState()).toEqual(checkpoint);
  }
});

it("erhält Neustart, Teamwechsel und explizite Test-Rundenzahlen ohne Speicherzugriff", () => {
  const { api } = loadArcade({ race: true }),
    track = api.TrackCatalog.get("bahrain"),
    race = api.RaceSession.create(track);
  expect(race.snapshot().race.laps).toBe(3);
  race.selectTeam("t05");
  race.pause(false);
  race.advance({ throttle: 1, brake: 0, steer: 0 }, 0.1);
  race.restart();
  expect(race.snapshot().race.laps).toBe(3);
  expect(race.snapshot().race.playerTeam).toBe("t05");
  expect(api.RaceSession.create(track, { laps: 8 }).snapshot().race.laps).toBe(
    8,
  );
  for (const laps of [0, -1, 1.5, NaN, Infinity])
    expect(() => api.RaceSession.create(track, { laps })).toThrow("Rundenzahl");
});

it("schützt Physik, Kameraführung und Daten trotz freigegebener KI-Änderungen bytegenau", () => {
  // Team Abilities V1 explicitly adds an optional lateral-contact response.
  // Its untagged path is replayed against frozen PR64 native checkpoints;
  // the original physics, timing, geometry and camera remain byte-protected.
  const files = [
    "src/racing/physics.js",
    "src/racing/bridge-physics.js",
    "src/racing/track-surface.js",
    "src/racing/bridge-surface.js",
    "src/racing/track-shape.js",
    "src/racing/timing.js",
    "src/data/arcade-roster.js",
    "src/data/arcade-tracks.js",
    "src/data/arcade-boundaries.js",
    "src/rendering/camera3d.js",
    // vehicles3d.js is now covered by the pose and livery comparisons in daylight.test.js.
  ];
  for (const file of files) {
    const current = withoutBahrainIteration2(file, withoutVehicleGripSource(file, read(file)), baseline),
      original = execFileSync("git", ["show", `${baseline}:${file}`], {
        cwd: ROOT,
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
      });
    expect(
      file === "src/rendering/camera3d.js"
          ? withoutEnvironmentCameraOptions(current)
          : current,
    ).toBe(original);
  }
});

it("reproduziert die versionierte Rundentabelle aus den protokollierten sauberen Referenzrunden", () => {
  expect(() =>
    execFileSync(
      process.execPath,
      ["scripts/build-race-formats.js", "--check"],
      { cwd: ROOT },
    ),
  ).not.toThrow();
});
