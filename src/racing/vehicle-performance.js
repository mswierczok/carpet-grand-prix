(() => {
  "use strict";
  const A = globalThis.CGPArcade, cache = new Map();
  const historical = Object.freeze({ version: 1, context: "historical" });
  const campaign = Object.freeze({ version: 1, context: "campaign" });
  // Named v1 descriptors stay pinned for old callers and reproducible reports.
  const current = Object.freeze({
    historical: Object.freeze({version:2,context:"historical"}),
    campaign: Object.freeze({version:2,context:"campaign"}),
  });
  function validate(value) {
    if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).length !== 2 || ![1,2].includes(value.version) ||
      !["historical", "campaign"].includes(value.context))
      throw Error("Unbekanntes Fahrzeugleistungsmodell. Der Spielstand bleibt erhalten.");
    return value.version===2 ? current[value.context] : value.context === "campaign" ? campaign : historical;
  }
  function get(teamId, model = current.historical) {
    if (model !== null) model = validate(model);
    const key = (model?.version || 0) + ":" + (model?.context || "legacy") + ":" + teamId;
    if (cache.has(key)) return cache.get(key);
    const team = model?.context === "campaign"
      ? A.CampaignConfig?.getTeam(teamId)
      : CGPArcadeData.roster.teams.find(t => t.id === teamId);
    if (!team || !Number.isFinite(team.baseStrength) || !["power", "handling", "aero"].includes(team.focus))
      throw Error("Kein gültiges Fahrzeugprofil für dieses Team.");
    const base = A.Physics.parameters, strength = team.baseStrength,
      quality = Math.max(0, Math.min(1, (strength - 64) / 23)),
      power = team.focus === "power", handling = team.focus === "handling", aero = team.focus === "aero";
    // Frozen model v1. A future rebalance requires a NEW version, so an
    // already saved weekend never silently changes its vehicle performance.
    const originalFactors = model === null ? null : Object.freeze({
      acceleration: .82 + .18 * quality + (power ? .025 : 0),
      topSpeed: .91 + .09 * quality + (power ? .008 : aero ? .002 : -.004),
      braking: .90 + .10 * quality + (handling ? .025 : power ? -.005 : 0),
      handling: .90 + .10 * quality + (handling ? .045 : power ? -.005 : .005),
      grip: .88 + .12 * quality + (handling ? .018 : power ? -.005 : 0),
      highSpeedGrip: aero ? .04 : 0,
    });
    // V2: a common arcade platform plus 20% of v1's quality/focus deviations.
    // These are physical parameters, never time/rank corrections. V1 is exact.
    const centers = {acceleration:.91,topSpeed:.955,braking:.95,handling:.95,grip:.94,highSpeedGrip:0},
      anchors = {acceleration:.94,topSpeed:.975,braking:.97,handling:.97,grip:.97,highSpeedGrip:0},
      factors = model?.version===2 ? Object.freeze(Object.fromEntries(Object.keys(anchors)
        .map(k=>[k,anchors[k]+.20*(originalFactors[k]-centers[k])]))) : originalFactors;
    const parameters = !factors ? base : Object.freeze({ ...base,
      acceleration: base.acceleration * factors.acceleration,
      maxSpeed: base.maxSpeed * factors.topSpeed,
      braking: base.braking * factors.braking,
      steerResponse: base.steerResponse * factors.handling,
      steerReturnResponse: base.steerReturnResponse * factors.handling,
      maxLateralAcceleration: base.maxLateralAcceleration * factors.grip,
      highSpeedGrip: factors.highSpeedGrip,
      gripSpeedReference: base.maxSpeed * factors.topSpeed,
    });
    const profile = Object.freeze({ version: model?.version || 0,
      context: model?.context || "legacy", teamId, strength, focus: team.focus,
      developmentPotential: team.developmentPotential, factors, parameters });
    cache.set(key, profile); return profile;
  }
  const developmentCache = new WeakMap();
  function develop(profile, modifiers) {
    const names = ['acceleration','topSpeed','braking','handling','grip','highSpeedGrip'];
    if (!modifiers || Object.keys(modifiers).length !== names.length || names.some(k =>
      !Number.isFinite(modifiers[k]) || (k === 'highSpeedGrip'
        ? modifiers[k] < 0 || modifiers[k] > .08 : modifiers[k] < .8 || modifiers[k] > 1.25)))
      throw Error('Ungültige technische Fahrzeugentwicklung.');
    if (names.every(k => modifiers[k] === (k === 'highSpeedGrip' ? 0 : 1))) return profile;
    if (!developmentCache.has(profile)) developmentCache.set(profile, new Map());
    const cache = developmentCache.get(profile), key = JSON.stringify(names.map(k => modifiers[k]));
    if (!cache.has(key)) {
      const p = profile.parameters;
      cache.set(key, Object.freeze({ ...profile, development: Object.freeze({...modifiers}),
        parameters: Object.freeze({ ...p,
          acceleration: p.acceleration * modifiers.acceleration, maxSpeed: p.maxSpeed * modifiers.topSpeed,
          braking: p.braking * modifiers.braking,
          steerResponse: p.steerResponse * modifiers.handling, steerReturnResponse: p.steerReturnResponse * modifiers.handling,
          maxLateralAcceleration: p.maxLateralAcceleration * modifiers.grip,
          highSpeedGrip: p.highSpeedGrip + modifiers.highSpeedGrip,
          gripSpeedReference: p.gripSpeedReference * modifiers.topSpeed,
        }) }));
    }
    return cache.get(key);
  }
  A.VehiclePerformance = Object.freeze({ version: 2, historical, campaign, current, validate, get, develop });
})();
