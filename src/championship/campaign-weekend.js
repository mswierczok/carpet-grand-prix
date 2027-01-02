(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  // Campaign flow around the native weekend; no simulation, forces or clocks.
  function create(game, { diagnostics = false, driverSeed = null, progression = null, teamAbilities = null } = {}) {
    game = A.Campaign.validate(game, false);
    if(driverSeed!==null&&(!Number.isInteger(driverSeed)||driverSeed<0||driverSeed>4294967295))throw Error('Ungültiger Fahrer-Seed.');
    const track = A.TrackCatalog.get(game.trackId),
      linePlan = game.options.difficulty==="expert" && A.AIDifficulty.campaignPlan(track.id),
      options = { playerTeam: game.teamId, ...game.options, diagnostics, progression, teamAbilities, performance: A.VehiclePerformance.current.campaign,
        ...(linePlan?{linePlan}:{}),
        driving: A.DriverPersonalities.create(game.lineup,A.DriverPersonalities.hash(driverSeed===null
          ? game.teamId+':'+game.driverId+':'+game.trackId+':'+game.savedAt : driverSeed+':'+game.trackId),game.options.difficulty==='expert'?3:undefined) };
    const weekend = game.weekend
        ? A.RaceWeekend.restore(game.weekend)
        : A.RaceWeekend.create(track, options),
      legacy = game.legacyWeekend;
    let qualifyingActive = !!game.weekend?.qualifying,
      transitioned = false;
    function settle() {
      if (
        qualifyingActive &&
        ((weekend.snapshot().qualifying?.finished && weekend.acceptQualifying()) ||
          (!weekend.snapshot().qualifying && weekend.snapshot().qualifyingResult))
      ) {
        weekend.pause(true);
        qualifyingActive = false;
        transitioned = true;
      }
    }
    settle();
    function snapshot() {
      const s = weekend.snapshot();
      return {
        ...s,
        campaignPhase: s.qualifying
          ? "qualifying"
          : s.qualifyingResult || legacy
            ? "race"
            : "qualifying-ready",
      };
    }
    function canRestart() {
      if (game.stage === "interim") return false;
      const s = weekend.snapshot();
      return !!s.qualifying || s.entries.find(e => e.player).finishTime === null;
    }
    return Object.freeze({
      surface: weekend.surface,
      parameters: weekend.parameters,
      snapshot,
      exportState: () => weekend.exportState(),
      advance(input, delta) {
        weekend.advance(input, delta);
        settle();
      },
      pause(paused) {
        if (
          !paused &&
          !weekend.snapshot().qualifying &&
          !weekend.snapshot().qualifyingResult &&
          !legacy
        )
          return false;
        return weekend.pause(paused);
      },
      startQualifying() {
        if (
          legacy ||
          game.stage === "interim" ||
          weekend.snapshot().qualifyingResult
        )
          return false;
        const started = weekend.startQualifying();
        qualifyingActive ||= started;
        return started;
      },
      acceptQualifying: () => false,
      cancelQualifying: () => false,
      selectTeam: () => false,
      selectDifficulty(value) {
        return (
          !weekend.snapshot().qualifyingResult &&
          weekend.selectDifficulty(value)
        );
      },
      selectCatchup(value) {
        return (
          !weekend.snapshot().qualifyingResult && weekend.selectCatchup(value)
        );
      },
      recover: () => weekend.recover(),
      canRestart,
      restart() {
        if (!canRestart()) return false;
        // The native session owns its original grid, seeds, timers, equipment
        // and driver memories. Keep the enclosing weekend and qualifying table.
        weekend.restart();
        transitioned = false;
        // Qualifying has no separate start button once active. A migrated
        // direct race without a qualifying result also requires a countdown.
        if (qualifyingActive || legacy) weekend.pause(false);
        return true;
      },
      takeTransition() {
        const changed = transitioned;
        transitioned = false;
        return changed;
      },
    });
  }
  A.CampaignWeekend = Object.freeze({ create });
})();
