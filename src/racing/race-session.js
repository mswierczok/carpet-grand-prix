(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    fixedStep = 1 / 120,
    neutral = Object.freeze({ throttle: 0, brake: 0, steer: 0 });
  const winter = Object.freeze({ onset: 32, full: 82, steer: .20, turn: .72, lag: .58 });
  function ramp(t,lo,hi) {
    const x=Math.max(0, Math.min(1,(t-lo)/(hi-lo)));
    return x*x*(3-2*x);
  }
  // Leave the collision-tested footprint intact. Carry the rotated velocity
  // into vehicle contacts and the next step without adding kinetic energy.
  function snowResponse(previous,car,p,profile=winter) {
    if (car.longitudinalSpeed <= profile.onset || car.hitWall || (car.offroad && profile===winter)) return car;
    const limit=p.maxSteer/(1+p.steerSpeedReduction*
      (previous.longitudinalSpeed/p.steerSpeedReference)**2);
    const lag=profile.lag*ramp(car.longitudinalSpeed,profile.onset,profile.full)
      *ramp(Math.abs(car.steering)/limit,profile.steer,profile.turn);
    if (!lag) return car;
    const angle=(car.heading-previous.heading)*lag;
    const c=Math.cos(angle),s=Math.sin(angle);
    const vx=car.vx*c+car.vy*s,vy=car.vy*c-car.vx*s;
    return {...car,vx,vy,longitudinalSpeed:vx*Math.cos(car.heading)+vy*Math.sin(car.heading)};
  }
  const powder = Object.freeze({onset:25, full:76, steer:.20, turn:.63, lag:.87});
  const ice = Object.freeze({onset:10, full:42, steer:.08, turn:.47, lag:.98});
  function winterResponse(previous,car,p) {
    return snowResponse(previous,car,p,car.offroad?ice:powder);
  }
  function create(track, options = {}) {
    const variant=CGPArcadeData.course?.(track.id,options.circuit);
    const circuit=variant?options.circuit:undefined;
    const baseSurface=A.Surface.create(variant||track);
    // Keep old weekends on their original surface, including unmarked saves.
    // Older checkpoints have neither drift nor a terrain override.
    const current=options.landscape===2;
    const sand=current && track.id==="bahrain";
    const looseShoulder=track.id==="bahrain" && options.landscape===3;
    const deposits=[[625,40],[1520,195],[2180,30],[2970,50]];
    const snow = !!options.landscape && track.id === "russia";
    const landscape = !!options.landscape && A.RoadTerrain.hasRelief(track.id);
    const surface = track.id==="france" && circuit===3 ? A.FranceRoad.create(baseSurface,variant.pov)
      : snow ? Object.freeze({...baseSurface, snow: options.landscape, ...(options.landscape===4?{snowDrive:A.SnowDrive.create(baseSurface)}:{snowResponse:current?winterResponse:snowResponse})}) : landscape ? A.RoadTerrain.landscape(baseSurface,options.landscape,variant?.pov) : variant?.pov.terrain ? A.RoadTerrain.create(baseSurface,variant.pov.terrain,variant.pov.south) : variant?.pov.tunnel ? A.JapanRoad.create(baseSurface,variant.pov.tunnel,options.landscape) : baseSurface,
      parameters = A.Physics.parameters,
      teams = options.teams || CGPArcadeData.roster.teams,
      laps = options.laps ?? A.RaceFormats.get(track.id).laps;
    const linePlan=options.linePlan;
    const performance = options.performance === null ? null : A.VehiclePerformance.validate(options.performance ?? A.VehiclePerformance.current.historical),
      driving = options.driving ? A.DriverPersonalities.validate(options.driving) : null,
      progression = options.progression == null ? null : A.RunProgression.validate(options.progression);
    if (progression && (performance?.context !== 'campaign' || performance.version !== 2 || driving?.version !== 5))
      throw Error('Run-Progression benötigt das gespeicherte Kampagnen-Fahrzeug-/Fahrermodell.');
    const teamAbilities = options.teamAbilities == null ? null : A.TeamAbilities.validateDescriptor(options.teamAbilities);
    if(teamAbilities)A.TeamAbilityRacing.validateForSession(teamAbilities,options.playerTeam||teams[0].id,track.id);
    if (teamAbilities && (performance?.version!==2||performance.context!=='campaign'||driving?.version!==5))throw Error('Teamfähigkeiten benötigen das gespeicherte Kampagnenmodell.');
    const profilesByTeam = Object.freeze(Object.fromEntries(teams.map(t => {
        const base = A.VehiclePerformance.get(t.id, performance);
        let profile=progression && t.id !== (options.playerTeam || teams[0].id)
          ? A.VehiclePerformance.develop(base,A.RunProgression.get(progression).development) : base;
        if(teamAbilities&&t.id===(options.playerTeam||teams[0].id)){
          const u=teamAbilities.playerUpgrades;
          const items=teamAbilities.version>=3
            ? A.RunRewards.withStart(teamAbilities.itemUpgrades,teamAbilities.startAbility)
            : teamAbilities.itemUpgrades;
          profile=A.VehiclePerformance.develop(profile,{
            acceleration:1+u.acceleration+(items?.acceleration??0),topSpeed:1+(items?.topSpeed??0),
            braking:1+u.braking+(items?.braking??0),handling:1+(items?.handling??0),
            grip:1+u.grip+(items?.grip??0)-(teamAbilities.gear?.steel ? .02 : 0),highSpeedGrip:0,
          });
        }
        return [t.id,profile];
      }))),
      parametersByTeam = Object.freeze(Object.fromEntries(teams.map(t => [t.id, profilesByTeam[t.id].parameters])));
    // Checkpoints without a contact model replay the original verge physics.
    const contactModel = performance?.version === 2
      ? (options.restore ? options.restore.config.contactModel : options.contactModel ?? 1)
      : undefined;
    const qualifyingFormat = options.qualifyingFormat || null,
      qualifyingStartS = options.qualifyingDrivers && qualifyingFormat === "flying-one-v1"
        ? options.qualifyingStartS ?? A.QualifyingApproach.select(surface, parametersByTeam).s : null;
    const isolated = options.isolated === true,
      slipstreamEnabled = !isolated && options.slipstream !== false;
    let catchupEnabled = !isolated && options.catchup !== false, gapHistory;
    let difficulty = A.AIDifficulty.get(options.difficulty), controller;
    if (!Number.isInteger(laps) || laps < 1)
      throw Error("Ungültige Rundenzahl.");
    if (teams.length !== 13 || new Set(teams.map((t) => t.id)).size !== 13)
      throw Error(
        "Das volle Startfeld benötigt genau 13 unterschiedliche Teams.",
      );
    const gridOrder = options.gridOrder === undefined ? null : options.gridOrder;
    if (gridOrder !== null && (!Array.isArray(gridOrder) || gridOrder.length !== 13 ||
      new Set(gridOrder).size !== 13 || gridOrder.some((id) => !teams.some((t) => t.id === id))))
      throw Error("Die Startaufstellung muss alle 13 Teams genau einmal enthalten.");
    const grid = gridOrder ? [...gridOrder] : null;
    if (options.restore) {
      const saved = A.POVCheckpoint.race(options.restore, false), c = saved.config;
      if (saved.trackId !== track.id || c.linePlan!==linePlan || c.circuit!==circuit || c.playerTeam !== (options.playerTeam || teams[0].id) ||
        c.laps !== laps || c.isolated !== isolated || c.catchup !== catchupEnabled ||
        c.slipstream !== slipstreamEnabled || c.difficulty !== difficulty.id ||
        (c.performance?.version || null) !== (performance?.version || null) ||
        (c.performance?.context || null) !== (performance?.context || null) ||
        (c.qualifyingFormat || null) !== qualifyingFormat ||
        (c.qualifyingStartS ?? null) !== qualifyingStartS || JSON.stringify(c.gridOrder) !== JSON.stringify(grid))
        throw Error("Die Wiederherstellung darf das gespeicherte Renn- oder Fahrzeugmodell nicht ändern.");
      if(JSON.stringify(c.driving || null)!==JSON.stringify(driving))throw Error('Die Wiederherstellung darf das gespeicherte Fahrermodell nicht ändern.');
      if(JSON.stringify(c.teamAbilities || null)!==JSON.stringify(teamAbilities))throw Error('Das gespeicherte Teamfähigkeitsmodell darf sich nicht ändern.');
      if(JSON.stringify(c.progression || null)!==JSON.stringify(progression))throw Error('Die Wiederherstellung darf die gespeicherte Run-Progression nicht ändern.');
    }
    let playerTeam = options.playerTeam || teams[0].id,
      driverSeeds,
      entries,
      phase,
      countdown,
      elapsed,
      accumulator,
      paused,
      tick,
      pairs,
      playerContacts;
    if (!teams.some((t) => t.id === playerTeam))
      throw Error("Unbekanntes Spielerteam.");
    controller = A.Opponents.create(surface, parameters, { difficulty: difficulty.id, diagnostics: !!options.diagnostics, parametersByTeam,linePlan,drivingVersion:driving?.version, racecraft:options.qualifyingDrivers?undefined:driving?.racecraft, progression });
    function pose(s, lane) {
      const car = A.Physics.spawn(surface, s),
        at = surface.at(s, lane);
      const placed={ ...car, x: at.x, y: at.y, heading: at.ang };
      return surface.bank?.place(placed)??placed;
    }
    function driverMemory(team, lane) {
      const memory = controller.memory(driverSeeds.get(team.id), lane),
        variation = options.qualifyingDrivers?.[team.id];
      if (driving) memory.personality = {id:driving.lineup[team.id],seed:driving.seed,mode:options.qualifyingDrivers?'qualifying':'race',...(driving.version>=2?{model:driving.version}:{})};
      else if (variation) memory.qualifying = variation;
      return memory;
    }
    const gear=teamAbilities?.gear, special=A.SpecialRacing;
    const contactSeed=gear?.ripper ? driving.seed+":"+track.id : null;
    let equipment,lastImpact=-Infinity;
    // One-shot impact origins are local to playback. A restored car keeps only its status.
    const impacts=new Map();
    function visibleHit(e){
      const slow=equipment.targets[e.id]?.slow;
      if(!slow)return {};
      const origin=impacts.get(e.id);
      return {slow,...(origin&&tick-origin.tick<60?{impact:{...origin,age:tick-origin.tick}}:{})};
    }
    function restart() {
      impacts.clear();lastImpact=-Infinity;
      if(gear)equipment=special.fresh();
      phase = "grid";
      countdown = 3;
      elapsed = accumulator = tick = playerContacts = 0;
      paused = true;
      pairs = new Set();
      gapHistory = catchupEnabled ? A.RaceGaps.create() : null;
      const defaultOrder = [
        ...teams.filter((t) => t.id !== playerTeam),
        teams.find((t) => t.id === playerTeam),
      ];
      driverSeeds = new Map(defaultOrder.map((team, i) => [team.id, i]));
      const order = grid ? grid.map((id) => teams.find((t) => t.id === id)) : defaultOrder;
      entries = order.map((team, i) => {
        const lane = isolated ? 0 : i % 2 ? 6 : -6,
          car = pose(isolated ? qualifyingStartS ?? -22 : -22 - Math.floor(i / 2) * 16 - (i % 2) * 3, lane);
        return {
          id: team.id,
          team,
          player: team.id === playerTeam,
          car,
          previous: car,
          timing: A.Timing.create(),
          finishTime: null,
          lastSafe: car.s,
          driver: driverMemory(team, lane),
          command: neutral,
          ...(teamAbilities ? {ability:A.TeamAbilityRacing.fresh(team.id===playerTeam&&teamAbilities.challenge!==null)} : {}),
          ...(slipstreamEnabled ? { slipstream: A.Slipstream.empty() } : {}),
          ...(catchupEnabled ? { catchup: A.Catchup.empty() } : {}),
        };
      });
    }
    function pause(value = true) {
      if (phase === "finished") return;
      paused = !!value;
      accumulator = 0;
      if (!paused && phase === "grid") phase = "countdown";
      for (const entry of entries) {
        entry.car = { ...entry.car, reverseHold: 0 };
        entry.previous = entry.car;
      }
    }
    function selectTeam(id) {
      if (teamAbilities || progression || phase !== "grid" || !teams.some((t) => t.id === id)) return false;
      playerTeam = id;
      restart();
      return true;
    }
    function selectDifficulty(id) {
      if (phase !== "grid" || !A.AIDifficulty.profiles.some((p) => p.id === id)) return false;
      difficulty = A.AIDifficulty.get(id);
      controller = A.Opponents.create(surface, parameters, { difficulty: id, diagnostics: !!options.diagnostics, parametersByTeam,linePlan,drivingVersion:driving?.version, racecraft:options.qualifyingDrivers?undefined:driving?.racecraft, progression });
      restart();
      return true;
    }
    function selectCatchup(enabled) {
      if (phase !== "grid" || typeof enabled !== "boolean" || (isolated && enabled)) return false;
      catchupEnabled = enabled;
      restart();
      return true;
    }
    function step(input) {
      if (phase === "countdown") {
        countdown = Math.max(0, countdown - fixedStep);
        if (countdown < 1e-9) {
          countdown = 0;
          phase = "racing";
        }
        return;
      }
      if (catchupEnabled) {
        const support = A.Catchup.update(entries, surface, parameters, elapsed, fixedStep, gapHistory, progress);
        entries.forEach((e, i) => { e.catchup = support[i]; });
      }
      if (tick % 4 === 0) {
        const traffic = controller.prepare(
          entries.map((e) => ({
            ...e.car,
            id: e.id,
            inRace: e.finishTime === null,
            ...(slipstreamEnabled ? { slipstream: e.slipstream } : {}),
            ...(catchupEnabled ? { catchup: e.catchup } : {}),
          })),
        );
        entries.forEach((e, i) => {
          if (!e.player || e.finishTime !== null) {
            e.command = controller.input(traffic[i], isolated ? [traffic[i]] : traffic, e.driver);
            if(surface.snowDrive)e.command=surface.snowDrive.plan(e.car,e.command);
            if(surface.fork)e.command=surface.fork.follow(e.car,e.command,e.driver.index%4===1,isolated?[]:traffic,e.driver.index);
          }
        });
      }
      // elapsed starts at green and advances only in live simulation steps.
      // Gate the shared state so both physics and visible wakes stay off.
      const wakes = slipstreamEnabled
        ? (elapsed + 1e-9 < A.Slipstream.settings.startSeconds
          ? entries.map(() => A.Slipstream.empty())
          : A.Slipstream.update(entries, surface, parameters, fixedStep, e => parametersByTeam[e.id]))
        : null;
      if (wakes) entries.forEach((entry, i) => { entry.slipstream = wakes[i]; });
      const abilitySteps=teamAbilities?entries.map(e=>A.TeamAbilityRacing.prepare(e,entries,e.player&&e.finishTime===null?input:e.command,surface,parametersByTeam[e.id],elapsed,fixedStep,{isolated})):null,
        abilityWakes=teamAbilities?entries.map((e,i)=>{const context=catchupEnabled?{...(wakes?.[i]||{strength:0}),catchup:e.catchup.pace}:wakes?.[i]||null;return abilitySteps[i].wakeGain!==1?{...context,abilityGain:abilitySteps[i].wakeGain}:context;}):null;
      if(gear)special.begin(equipment,gear,phase==="racing"&&input.rocket);
      const previous = entries.map((e) => e.car),
        proposed = entries.map((e, i) => {
          const command=e.player&&e.finishTime===null ? input : e.command;
          const base=abilitySteps?.[i].parameters || parametersByTeam[e.id];
          // Only ease the verge resistance under power after an actual impact.
          // Keep some drag to discourage riding the rail instead of rejoining.
          let p = e.contactRecovery &&
            command.throttle > 0 && !command.brake && e.car.longitudinalSpeed >= 0
            ? { ...base, offroadDrag: base.offroadDrag * (1 - 0.75 * Math.min(1, command.throttle)) }
            : base;
          if(current && snow && e.car.offroad)
            p={...p,offroadGrip:.32,lateralDamping:p.lateralDamping*.31};
          if(looseShoulder && e.car.offroad){
            // V3: V2 only softened the inner lip of four sand deposits. On
            // the rest of the shoulder, 1.7 * speed consumed all drive force
            // at ~30 km/h. Blend the same mild resistance over one car width
            // on every verge. Use the same road arm as BridgePhysics.
            const gap=surface.project(e.car,e.car.s).distance-surface.roadRadius;
            const coverage=ramp(gap,0,2*base.halfWidth);
            // During a slide the rope already removes the normal component.
            // Strong lateral tyre damping would scrub the remaining tangent
            // every tick while the nose still points into the rail.
            p={...base,offroadDrag:base.offroadDrag*.25*coverage,
              lateralDamping:e.car.hitWall?base.lateralDamping*.12:base.lateralDamping};
          }else if(sand && e.car.offroad && deposits.some(([s,w])=>Math.abs(surface.gap(s,e.car.s))<w)){
            // Blend loose shoulder drag back to zero as the inner tyres
            // regain the road. No persistent flag or speed override.
            const gap=surface.project(e.car).distance-surface.roadRadius;
            const weight=ramp(gap,0,2*p.halfWidth);
            if(weight<1)p={...p,offroadDrag:p.offroadDrag*weight};
          }
          const wake=teamAbilities ? abilityWakes[i] : catchupEnabled
            ? { ...(wakes?.[i] || { strength: 0 }), catchup: e.catchup.pace }
            : wakes?.[i] || null;
          const car = gear && (e.player && gear.rocket || equipment.targets[e.id]?.slow)
            ? special.drive(equipment,gear,e,command,surface,p,fixedStep,wake)
            : A.Physics.step(e.car,command,surface,p,fixedStep,wake);
          if(surface.bank)return surface.bank.place(car);
          if(surface.snowDrive)return surface.snowDrive.vertical(e.car,car,fixedStep);
          if(surface.fork)return surface.fork.constrain(e.car,car,p);
          return snow ? surface.snowResponse(e.car,car,p) : car;
        }),
        // Each isolated run has its own track: cars may occupy identical world
        // coordinates but never share traffic or physical contacts. Rope/road
        // collisions still belong to the unchanged per-car Physics.step.
        resolved = isolated ? { cars: proposed, contacts: [] } : A.VehicleContacts.resolve(
          proposed,
          previous,
          surface,
          parameters,
          tick,
          teamAbilities ? {
            shares:(a,b,n,i,j)=>A.TeamAbilityRacing.collisionShares(a,b,n,entries[i].finishTime===null?entries[i].id:null,entries[j].finishTime===null?entries[j].id:null),
            side:gear&&(gear.steel||gear.ripper)?(a,b,n,i,j)=>entries[i].player!==entries[j].player&&
              entries[i].finishTime===null&&entries[j].finishTime===null&&special.side(a,b,n,surface):null,
            steel:(base,i)=>special.shares(base,gear,entries[i].player,playerTeam)
          } : null,
        ),
        currentPairs = new Set(resolved.contacts.map((c) => c.key));
      if(gear)special.end(equipment,gear,contactSeed,resolved.contacts,entries,playerTeam,(id,[i,j])=>{
        const a=resolved.cars[i],b=resolved.cars[j];
        lastImpact=tick;
        impacts.set(id,{tick,x:(a.x+b.x)/2,y:(a.y+b.y)/2,height:(a.elevation||0)+1.2});
      });
      for (const contact of resolved.contacts) {
        if(teamAbilities&&contact.ability)for(const i of contact.pair)if(A.TeamAbilities.get(entries[i].id).id==='red-wall'){
          entries[i].ability.activeUntil=elapsed+.15;
          if(!pairs.has(contact.key)){entries[i].ability.activations++;entries[i].ability.wallContacts++;}
        }
        if (
          !pairs.has(contact.key) &&
          contact.pair.some((i) => entries[i].player)
        )
          playerContacts++;
      }
      pairs = currentPairs;
      elapsed += fixedStep;
      entries.forEach((e, i) => {
        e.previous = previous[i];
        e.car = resolved.cars[i];
        if(surface.bank&&e.car.hitCar)surface.bank.place(e.car);
        if(surface.snowDrive&&e.car.hitCar)surface.snowDrive.vertical(e.previous,e.car,fixedStep);
        if(surface.fork && e.car.hitCar)surface.fork.constrain(e.previous,e.car,parameters);
        if (!e.car.offroad && !e.car.hitWall && !e.car.hitCar)
          e.lastSafe = e.car.s;
        if (e.finishTime !== null) return;
        if (e.player && contactModel === 1 && !looseShoulder) {
          if (!e.car.offroad) delete e.contactRecovery;
          else if (e.car.hitWall || e.car.hitCar) e.contactRecovery = true;
        }
        const previousTiming=e.timing;
        e.timing = A.Timing.step(
          e.timing,
          e.previous,
          e.car,
          surface.fork?.timing && surface.fork.lower(e.previous) ? surface.fork.timing : surface,
          fixedStep,
        );
        if(teamAbilities)A.TeamAbilityRacing.observe(e,previousTiming,!!options.qualifyingDrivers);
        if (e.timing.completed >= laps) {
          e.finishTime = e.timing.lapStart;
          delete e.contactRecovery;
          e.driver = driverMemory(e.team, 0);
          if (slipstreamEnabled) e.slipstream = A.Slipstream.empty();
          if (catchupEnabled) e.catchup = A.Catchup.empty();
        }
      });
      if (entries.every((e) => e.finishTime !== null)) {
        phase = "finished";
        paused = true;
      } else if (entries.find((e) => e.player).finishTime !== null)
        phase = "finishing";
      tick++;
    }
    function advance(input, realSeconds) {
      if (paused) return;
      accumulator += Math.min(
        0.1,
        Math.max(0, Number.isFinite(realSeconds) ? realSeconds : 0),
      );
      while (!paused && accumulator + 1e-12 >= fixedStep) {
        step(input || neutral);
        accumulator = Math.max(0, accumulator - fixedStep);
      }
    }
    function recover() {
      if (phase !== "racing") return false;
      const entry = entries.find((e) => e.player);
      for (let back = 0; back <= 140; back += 14)
        for (const lane of [0, -6, 6]) {
          const car = pose(entry.lastSafe - back, lane);
          const f=surface.fork;
          const below=f?.at&&f.lower(entry.car)&&f.station(car.s)>f.from;
          if(below){
            const u=f.station(car.s),p=f.at(u,lane);
            Object.assign(car,{x:p.x,y:p.y,heading:p.ang,elevation:f.height(u),pitch:f.pitch(u)});
          }
          if (
            !below && surface.boundary.blocksFootprint(
              A.VehicleContacts.footprint(car, parameters),
              car.s,
            ) ||
            (!isolated && entries.some(
              (other) =>
                other !== entry &&
                A.VehicleContacts.overlap(car, other.car, parameters),
            ))
          )
            continue;
          entry.car = entry.previous = car;
          delete entry.contactRecovery;
          if(teamAbilities)A.TeamAbilityRacing.recover(entry.ability);
          if (slipstreamEnabled) entries.forEach((e) => { e.slipstream = A.Slipstream.empty(); });
          accumulator = 0;
          return true;
        }
      return false;
    }
    function progress(e) {
      const ceiling = !e.timing.started
        ? 0
        : e.timing.completed * surface.g.len +
          (e.timing.nextGate === 0
            ? surface.g.len
            : surface.checkpoints[e.timing.nextGate].s);
      return Math.min(e.car.s, ceiling);
    }
    function snapshot() {
      const alpha = paused ? 1 : accumulator / fixedStep,
        visible = entries.map((e) => {
          const turn = Math.atan2(
            Math.sin(e.car.heading - e.previous.heading),
            Math.cos(e.car.heading - e.previous.heading),
          );
          return {
            id: e.id,
            teamId: e.id,
            name: e.team.name,
            player: e.player,
            ...(performance ? { performance: profilesByTeam[e.id] } : {}),
            ...(driving ? {driverId:driving.lineup[e.id],driverAttributes:A.DriverPersonalities.get(driving.lineup[e.id])} : {}),
            car: { ...e.car },
            ...(teamAbilities ? {teamAbility:{id:A.TeamAbilities.get(e.id).id,...(teamAbilities.version>=2?{challenge:e.ability.challenge}:{}),active:e.ability.active,activations:e.ability.activations,activeSeconds:e.ability.activeSeconds,cooldown:Math.max(0,e.ability.cooldownUntil-elapsed)}} : {}),
            visual: {
              ...(gear&&e.player?{equipment:{gear,active:e.finishTime===null?equipment.active:0,cool:equipment.cool,flash:Math.max(0,156-(tick-lastImpact))}}:{}),
              ...(gear?.ripper&&!e.player?visibleHit(e):{}),
              ...e.car,
              ...(surface.bank?{roll:surface.bank.roll(e.car)}:{}),
              x: e.previous.x + (e.car.x - e.previous.x) * alpha,
              y: e.previous.y + (e.car.y - e.previous.y) * alpha,
              heading: e.previous.heading + turn * alpha,
              ...(surface.bridge
                ? {
                    elevation:
                      e.previous.elevation +
                      (e.car.elevation - e.previous.elevation) * alpha,
                    pitch:
                      e.previous.pitch +
                      (e.car.pitch - e.previous.pitch) * alpha,
                  }
                : {}),
            },
            timing: {
              ...e.timing,
              lastLap: e.timing.lastLap ? { ...e.timing.lastLap } : null,
            },
            finishTime: e.finishTime,
            progress: progress(e),
            ...(slipstreamEnabled ? { slipstream: { ...e.slipstream } } : {}),
            ...(catchupEnabled ? { catchup: A.Catchup.visible(e.catchup) } : {}),
            ...(options.diagnostics ? { telemetry: controller.diagnostics(e.driver) } : {}),
          };
        }),
        order = [...visible].sort((a, b) => {
          if (a.finishTime !== null || b.finishTime !== null) {
            if (a.finishTime === null) return 1;
            if (b.finishTime === null) return -1;
            return a.finishTime - b.finishTime || a.id.localeCompare(b.id);
          }
          return b.progress - a.progress || a.id.localeCompare(b.id);
        });
      order.forEach((e, i) => {
        e.position = i + 1;
      });
      const player = visible.find((e) => e.player);
      return {
        ...(teamAbilities ? {teamAbilityHint:isolated?null:A.TeamAbilityRacing.hint(entries.find(e=>e.player),entries,surface,parametersByTeam[playerTeam])} : {}),
        car: player.car,
        visual: player.visual,
        timing: player.timing,
        paused,
        contacts: playerContacts,
        lapSeconds: player.timing.started
          ? player.timing.elapsed - player.timing.lapStart
          : 0,
        entries: visible,
        race: {
          ...(circuit?{circuit}:{}),
          difficulty: difficulty.id,
          ...(catchupEnabled ? { catchup: true } : {}),
          phase,
          countdown: Math.max(0, Math.ceil(countdown - 1e-9)),
          startLights: { red: phase === "countdown" ? Math.min(5, 1 + Math.floor((3 - countdown + 1e-9) / 0.6)) : 0,
            green: phase === "racing" && elapsed < 2 },
          elapsed,
          laps,
          playerTeam,
          position: player.position,
          finished: visible.filter((e) => e.finishTime !== null).length,
          standings: order.map((e) => ({
            id: e.id,
            name: e.name,
            player: e.player,
            position: e.position,
            completed: e.timing.completed,
            progress: e.progress,
            finishTime: e.finishTime,
          })),
        },
      };
    }
    function exportState() {
      return A.POVCheckpoint.copy({ kind: "race", version: 1, trackId: track.id,
        signature: A.POVCheckpoint.signature(track.id,circuit),
        config: { ...(landscape || snow || surface.fork ? { landscape: options.landscape } : {}), ...(contactModel ? { contactModel } : {}), ...(circuit?{circuit}:{}), ...(linePlan?{linePlan}:{}), playerTeam, difficulty: difficulty.id, catchup: catchupEnabled, slipstream: slipstreamEnabled,
          isolated, qualifying: !!options.qualifyingDrivers, laps, gridOrder: grid, diagnostics: !!options.diagnostics,
          ...(performance ? { performance } : {}),
          ...(driving ? { driving } : {}),
          ...(progression ? { progression } : {}),
          ...(teamAbilities ? { teamAbilities } : {}),
          ...(qualifyingFormat ? { qualifyingFormat } : {}),
          ...(qualifyingStartS !== null ? { qualifyingStartS } : {}) },
        state: { ...(gear?{equipment}:{}), phase, countdown, elapsed, accumulator, paused, tick, pairs: [...pairs], playerContacts,
          gaps: gapHistory ? gapHistory.exportState() : null,
          entries: entries.map(e => ({ id: e.id, car: e.car, previous: e.previous, timing: e.timing,
            ...(e.contactRecovery ? { contactRecovery: true } : {}),
            finishTime: e.finishTime, lastSafe: e.lastSafe, driver: e.driver, command: e.command,
            ...(teamAbilities ? {ability:e.ability} : {}),
            ...(slipstreamEnabled ? { slipstream: e.slipstream } : {}),
            ...(catchupEnabled ? { catchup: { ...e.catchup,
              recoveryUntil: e.catchup.recoveryUntil === -Infinity ? "~negative-infinity" : e.catchup.recoveryUntil,
              contactUntil: e.catchup.contactUntil === -Infinity ? "~negative-infinity" : e.catchup.contactUntil } } : {}) })) } });
    }
    restart();
    if (options.restore) {
      const saved = A.POVCheckpoint.decode(A.POVCheckpoint.race(options.restore)), state = saved.state;
      if (saved.trackId !== track.id) throw Error("Falsche Strecke im POV-Spielstand.");
      phase = state.phase; countdown = state.countdown; elapsed = state.elapsed;
      accumulator = state.accumulator; paused = true; tick = state.tick; playerContacts = state.playerContacts;
      if(gear)equipment=state.equipment;
      pairs = new Set(state.pairs);
      gapHistory = catchupEnabled ? A.RaceGaps.create(state.gaps) : null;
      entries = state.entries.map(e => ({ ...e, team: teams.find(t => t.id === e.id), player: e.id === playerTeam }));
    }
    return Object.freeze({
      exportState,
      surface,
      get parameters() { return parametersByTeam[playerTeam]; },
      parametersFor: id => parametersByTeam[id],
      advance,
      pause,
      recover,
      restart,
      snapshot,
      selectTeam,
      selectDifficulty,
      selectCatchup,
    });
  }
  function restore(value) {
    const saved = A.POVCheckpoint.race(value), config = saved.config;
    return create(A.TrackCatalog.get(saved.trackId), { ...config,
      performance: config.performance || null,
      gridOrder: config.gridOrder === null ? undefined : config.gridOrder,
      ...(config.qualifying ? { qualifyingDrivers: A.QualifyingDrivers.create(CGPArcadeData.roster.teams, { technical: !!config.performance }) } : {}),
      restore: saved });
  }
  A.RaceSession = Object.freeze({ create, restore, fixedStep });
})();
