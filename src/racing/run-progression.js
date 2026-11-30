(() => {
  "use strict";
  const A = globalThis.CGPArcade, plannerCache = new WeakMap(), decisionCache = new WeakMap();
  const identity = Object.freeze({ acceleration: 1, topSpeed: 1, braking: 1, handling: 1, grip: 1, highSpeedGrip: 0 });
  const level = (number, qualifyingPace, racePace, execution, brakeAdvance, cornerReserve, development) => Object.freeze({
    level: number, qualifyingPace, racePace, execution, brakeAdvance, cornerReserve,
    development: Object.freeze({ ...identity, ...development }),
  });
  // Published model 1 is immutable. Future balancing gets a separate version.
  const levels = Object.freeze([
    level(1, 0, 0, 1, 0, 0, {}),
    level(2, .002, .003, .94, 1, .02, { acceleration: 1.015, topSpeed: 1.006, braking: 1.02, handling: 1.02, grip: 1.02, highSpeedGrip: .005 }),
    level(3, .004, .006, .88, 2, .04, { acceleration: 1.045, topSpeed: 1.021, braking: 1.06, handling: 1.05, grip: 1.06, highSpeedGrip: .015 }),
    level(4, .006, .009, .82, 3, .06, { acceleration: 1.06, topSpeed: 1.028, braking: 1.07, handling: 1.06, grip: 1.07, highSpeedGrip: .02 }),
  ]);
  const descriptors = levels.map(step => Object.freeze({version:1,level:step.level}));
  function validate(value) {
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 2 ||
      value.version !== 1 || !Number.isInteger(value.level) || value.level < 1 || value.level > levels.length)
      throw Error("Unbekanntes Run-Progressionsmodell. Der Spielstand bleibt erhalten.");
    return descriptors[value.level - 1];
  }
  const get = value => levels[validate(value).level - 1];
  function planner(profile, value) {
    if (!value) return profile;
    const step = get(value), index = step.level - 1;
    if (step.level === 1) return profile;
    if (!plannerCache.has(profile)) plannerCache.set(profile, new Map());
    const cache = plannerCache.get(profile);
    if (!cache.has(step.level)) cache.set(step.level, Object.freeze({ ...profile,
      cacheKey: (profile.cacheKey || profile.id) + ":run-progression-1:" + step.level,
      brakeDistance: Math.max(2, profile.brakeDistance - step.brakeAdvance),
      brakeConfidence: Math.min(.95, profile.brakeConfidence + .025 * index),
      cornerConfidence: profile.cornerConfidence + step.cornerReserve,
      passingConfidence: profile.passingConfidence + .025 * index,
      steeringPrecision: profile.steeringPrecision + (1 - profile.steeringPrecision) * .15 * index,
      steeringAnticipation: profile.steeringAnticipation + .05 * index,
      inconsistency: profile.inconsistency * (1 - .1 * index),
    }));
    return cache.get(step.level);
  }
  function decision(original, value, mode) {
    if (!value) return original;
    const step = get(value), increment = mode === "qualifying" ? step.qualifyingPace : step.racePace,
      pace = original.paceScale, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), index = step.level - 1;
    if (step.level === 1) return original;
    if (!decisionCache.has(original)) decisionCache.set(original, new Map());
    const cache = decisionCache.get(original), key = mode + ':' + step.level;
    if (!cache.has(key)) cache.set(key, Object.freeze({ ...original,
      paceScale: pace + increment,
      cornerScale: clamp(pace + increment + (original.cornerScale - pace) * step.execution, .9, 1.055),
      brakeLead: original.brakeLead * step.execution,
      lineOffset: original.lineOffset * step.execution,
      executionError: original.executionError * step.execution,
      reactionGap: original.reactionGap * (1 - .02 * index),
      attackDistance: original.attackDistance * (1 + .02 * index),
      maneuverHold: original.maneuverHold * (1 - .02 * index),
    }));
    return cache.get(key);
  }
  A.RunProgression = Object.freeze({ version: 1, levels, validate, get, planner, decision });
})();
