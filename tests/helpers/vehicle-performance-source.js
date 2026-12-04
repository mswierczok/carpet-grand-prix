// Earlier visual-only tasks froze source bytes. This gameplay task explicitly
// replaces these orchestration modules; native legacy checkpoint replays and
// current profile/session tests now guard their behavior. Keep every other
// module/asset/data comparison, including the unchanged base physics kernel.
// Team Abilities V1 also adds an opt-in lateral-contact response. Its default
// path is protected by frozen PR64 native replays, alongside the 30% contact
// unit cases; unrelated world/asset byte comparisons stay active.
const replaced = new Set([
  'src/racing/vehicle-contacts.js',
  'src/racing/opponents.js','src/racing/race-session.js','src/racing/race-weekend.js',
  'src/racing/qualifying-session.js','src/racing/qualifying-drivers.js','src/racing/slipstream.js',
  'src/persistence/pov-checkpoint.js','src/championship/campaign-weekend.js',
  'src/persistence/campaign-v1.js','src/championship/pov-career.js',
]);
export const unaffectedByVehicleWork = path => !replaced.has(path);
// Racing V3 explicitly adds V4 alongside the old profiles/geometry. Their
// historical decisions remain covered by exact native replay and V2 solo
// reproduction; every unrelated source comparison must still stay active.
export const unchangedByRacingV4 = path => !['src/racing/ai-difficulty.js','src/racing/opponent-line.js'].includes(path);
export function withoutVehicleGripSource(path, source) {
  if(path!=='src/racing/physics.js')return source;
  return source.replace(/  function lateralAcceleration\(p, speed\) \{[\s\S]*?  function spawn\(/,'  function spawn(')
    .replace('grip = lateralAcceleration(p, speed) * (offroad ? p.offroadGrip : 1),','grip = p.maxLateralAcceleration * (offroad ? p.offroadGrip : 1),')
    .replace('parameters, spawn, step, lateralAcceleration, cornerSpeedSquared','parameters, spawn, step');
}
