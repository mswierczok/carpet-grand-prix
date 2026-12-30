(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  // Follow the physical centreline. Only station and timing are in units
  // of the longer vineyard route. Look through the portals, including the
  // first bend beyond the exit, instead of extrapolating the last segment.
  function cellarPoint(surface, f, s, lane) {
    if (s < f.from) return surface.at(f.from + (s - f.from) * f.scale, f.offset + lane);
    if (s > f.to) return surface.at(f.to + (s - f.to) * f.scale, f.offset + lane);
    return f.at(s, lane);
  }

  function cornerLimit(surface, f, s, cellar) {
    let speed = Infinity;
    for (let d = 0; d <= 72; d += 8) {
      const a = cellar ? cellarPoint(surface, f, s + (d - 11) / f.scale, 0) : surface.at(s + d - 11);
      const b = cellar ? cellarPoint(surface, f, s + (d + 11) / f.scale, 0) : surface.at(s + d + 11);
      const bend = Math.abs(Math.sin(b.ang - a.ang)) / 22;
      // Leave grip for corrections in the narrower passage and reserve
      // enough braking distance before each upcoming change of direction.
      speed = Math.min(speed, Math.sqrt(168 / Math.max(.001, bend) + 200 * d));
    }
    return speed;
  }

  function steerTo(car, target) {
    const p = A.Physics.parameters;
    const dx = target.x - car.x, dy = target.y - car.y;
    const angle = Math.atan2(dy, dx) - car.heading;
    const lock = p.maxSteer / (1 + p.steerSpeedReduction * (car.speed / p.steerSpeedReference) ** 2);
    const wanted = Math.atan2(2 * p.wheelbase * Math.sin(angle), Math.hypot(dx, dy));
    return clamp((wanted + .85 * (wanted - car.steering)) / lock, -1, 1);
  }

  function follow(surface, f, car, command, choose, traffic, index = 0) {
    const s = f.station(car.s);
    if (s < f.from - 110 || s > f.to + 140) return command;
    const below = f.lower(car);
    // Keep normal passing and defence on the open hillside. If the entrance
    // was blocked, stay on the actual road, never steer through the divider.
    if (!below && s > f.from + 80 && s < f.to - 110) return command;
    const entry = s <= f.from && choose;
    const merge = s >= f.to - 110;
    const look = clamp(8 + car.speed * .25, 14, 35);
    const line = (index % 3 - 1) * 2;
    const lane = below ? f.lane(car, f.at(s)) : f.lane(car);
    let aim = below ? line : entry ? f.offset + line : -9 + line;
    // Leave room for parallel arrivals on the straight. Bring the two
    // targets together over the quarter-turn as traffic permits. Keep the
    // same curvature preview until both lanes have cleared the turn.
    if (s >= f.to) aim = (lane > f.split ? 8 : -8) * clamp((f.to + 120 - s) / 80, 0, 1);

    let limit = below || entry || merge ? cornerLimit(surface, f, s, below || entry) : Infinity;
    for (const other of traffic) {
      const gap = surface.gap(car.s, other.s) * (below ? f.scale : 1);
      if (gap < -18 || gap > 55 || (other.x === car.x && other.y === car.y)) continue;
      const underground = f.lower(other);
      // Different branches can be abreast for most of the descent. At the
      // merge give the car in front room to move back towards the apex.
      if (below !== underground) {
        if (merge && gap > 0 && gap < 27)
          limit = Math.min(limit, other.speed + (gap - 15) * 1.5);
        continue;
      }
      const l = below ? f.lane(other, f.at(f.station(other.s))) : other.lane;
      if (Math.abs(gap) < 14 && Math.abs(lane - l) > 4)
        aim = l < lane ? Math.max(aim, l + 7) : Math.min(aim, l - 7);
      if (gap > 0 && (Math.abs(l - aim) < 6.5 || Math.abs(l - lane) < 6.5))
        limit = Math.min(limit, other.speed + (gap - 15) * 2);
    }

    const target = below
      ? cellarPoint(surface, f, s + look / f.scale, clamp(aim, -6, 6))
      : surface.at(s + look, clamp(aim, -15, 17));
    const steer = steerTo(car, target);
    if (!below && !entry && !merge && car.speed <= limit) return { ...command, steer };
    limit = Math.max(10, limit);
    return { steer, throttle: Number(car.speed < limit), brake: Number(car.speed > limit + 1) };
  }
  A.FranceAI = Object.freeze({ follow });
})();
