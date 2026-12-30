import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { createContext, Script } from "node:vm";
import { ROOT } from "./project.js";
export function loadArcade({
  race = false,
  formats = true,
  historicalBahrain = false,
  ropeContacts = true,
  sourceRoot = ROOT,
  processRealm = false,
} = {}) {
  const math = Object.create(Math);
  math.random = () => {
    throw Error("Der Fahrtest darf keine Zufallssteuerung verwenden.");
  };
  // Batch measurements can use one engine per dedicated Node process. This
  // avoids cross-realm Math overhead; ordinary tests retain their isolated VM.
  if(processRealm&&(historicalBahrain||globalThis.CGPArcade||globalThis.CGPArcadeData))
    throw Error("Prozessmessungen benötigen einen eigenen frischen Node-Prozess.");
  const scope = processRealm ? globalThis : createContext({ Math: math });
  if(processRealm)Math.random=math.random;
  for (const file of [
    "data/arcade-tracks",
    ...(existsSync(new URL("src/data/france-v2.js",sourceRoot))?["data/france-v2"]:[]),
    "data/arcade-roster",
    "data/arcade-boundaries",
    "racing/boundary-field",
    "racing/bridge-surface",
    "racing/track-shape",
    "racing/track-surface",
    "racing/track-catalog",
    "racing/physics",
    ...(existsSync(new URL("src/racing/snow-drive.js",sourceRoot))?["racing/snow-drive"]:[]),
    ...(ropeContacts ? ["racing/rope-contact"] : []),
    ...(existsSync(new URL("src/racing/japan-west.js",sourceRoot))?["racing/japan-west"]:[]),
    ...(existsSync(new URL("src/racing/france-road.js",sourceRoot))?["racing/france-ai","racing/france-road"]:[]),
    ...(existsSync(new URL("src/racing/japan-road.js",sourceRoot))?["racing/japan-road"]:[]),
    "racing/bridge-physics",
    ...(!race ? ["racing/pitlane"] : []),
    "racing/timing",
    "racing/session",
    ...(race
      ? [
          ...(formats ? ["data/race-formats"] : []),
          "racing/ai-difficulty",
          "persistence/pov-preferences",
          "persistence/pov-selection",
          "racing/vehicle-performance",
          ...(existsSync(new URL("src/racing/run-progression.js", sourceRoot)) ? ["racing/run-progression"] : []),
          ...(["data/team-abilities","data/run-rewards","data/special-items","championship/team-ability-strategy","racing/team-ability-racing","racing/special-racing"].filter(f=>existsSync(new URL("src/"+f+".js",sourceRoot)))),
          "data/driver-attributes",
          "racing/driver-personalities",
          "racing/obstacle-avoidance",
          "persistence/pov-checkpoint",
          "racing/vehicle-contacts",
          "racing/opponent-line",
          "racing/opponents",
          "racing/slipstream",
          "racing/race-gaps",
          "racing/catchup",
          "racing/pitlane",
          "racing/qualifying-approach",
          "racing/race-session",
          "racing/qualifying-drivers",
          "racing/qualifying-session",
          "racing/race-weekend",
          "championship/pov-career",
          "management/pov-workshop",
          "persistence/pov-game-store",
          "data/campaign-config",
          "persistence/campaign-v1",
          "championship/campaign",
          "championship/campaign-weekend",
          "persistence/campaign-store",
          "data/run-map",
          "championship/roguelite-run",
          "persistence/run-store",
          "championship/run-weekend",
          ...(existsSync(new URL("src/championship/campaign-navigation.js", sourceRoot))
            ? ["championship/campaign-navigation"] : []),
          "ui/race-presentation",
        ]
      : []),
  ]) {
    const script=new Script(readFileSync(new URL(`src/${file}.js`,sourceRoot),"utf8"));
    if(processRealm)script.runInThisContext();else script.runInContext(scope);
  }
  if (historicalBahrain) {
    // A named, immutable regression track for old pace/projection comparisons.
    // The normal helper and every gameplay/browser test use the new layout.
    const old = createContext({});
    for (const name of ["arcade-tracks", "arcade-boundaries"])
      new Script(
        execFileSync(
          "git",
          [
            "show",
            `721022f238e85002d8f285c4015a8f02257c3b50:src/data/${name}.js`,
          ],
          { maxBuffer: 8 * 1024 * 1024 },
        ).toString(),
      ).runInContext(old);
    for (const key of ["tracks", "boundaries"])
      scope.CGPArcadeData[key] = {
        ...scope.CGPArcadeData[key],
        bahrain: old.CGPArcadeData[key].bahrain,
      };
  }
  return { api: scope.CGPArcade, data: scope.CGPArcadeData };
}
// Test-only feedback driver. Produces the same binary commands as keyboard buttons;
// it never changes a pose, physics parameter, clock or checkpoint.
export function driveBahrain(
  session,
  { laps = 3, maxSeconds = 240, binary = true } = {},
) {
  const surface = session.surface,
    p = session.parameters,
    trace = [],
    lapTimes = [];
  let priorCompleted = 0;
  session.pause(false);
  for (let frame = 0; frame < maxSeconds * 30; frame++) {
    const snap = session.snapshot(),
      car = snap.car,
      look = Math.max(12, Math.min(30, 12 + car.speed * 0.18)),
      target = surface.at(car.s + look),
      angle = Math.atan2(
        Math.sin(Math.atan2(target.y - car.y, target.x - car.x) - car.heading),
        Math.cos(Math.atan2(target.y - car.y, target.x - car.x) - car.heading),
      );
    let curvature = 0.001;
    for (let ahead = 0; ahead < 70; ahead += 7) {
      const a = surface.at(car.s + ahead),
        b = surface.at(car.s + ahead + 8),
        turn = Math.atan2(Math.sin(b.ang - a.ang), Math.cos(b.ang - a.ang));
      curvature = Math.max(curvature, Math.abs(turn) / 8);
    }
    const targetSpeed = Math.min(
      92,
      Math.sqrt((p.maxLateralAcceleration * 0.62) / curvature),
    );
    const steer = binary
      ? Math.abs(angle) > 0.065
        ? Math.sign(angle)
        : 0
      : Math.max(
          -1,
          Math.min(
            1,
            Math.atan2(2 * p.wheelbase * Math.sin(angle), look) / p.maxSteer,
          ),
        );
    const input = {
      throttle: Number(car.speed < targetSpeed),
      brake: Number(car.speed > targetSpeed + 3),
      steer,
    };
    trace.push(input);
    session.advance(input, 1 / 30);
    const next = session.snapshot();
    if (next.timing.completed > priorCompleted) {
      lapTimes.push(next.timing.lastLap);
      priorCompleted = next.timing.completed;
      if (priorCompleted >= laps)
        return {
          trace,
          lapTimes,
          seconds: next.timing.elapsed,
          contacts: next.contacts,
        };
    }
  }
  const last = session.snapshot();
  throw Error(
    `Fahrprobe nicht beendet: ${JSON.stringify({ s: last.car.s, speed: last.car.speed, car: last.car, timing: last.timing, contacts: last.contacts })}`,
  );
}
