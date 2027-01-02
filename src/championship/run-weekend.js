(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  function create(run, options = {}) {
    A.RogueliteRun.validate(run, false);
    if (!A.RogueliteRun.canOpenWeekend(run)) throw Error("Dieses Run-Wochenende ist nicht verfügbar. Bitte zur Run-Map zurückkehren.");
    // Only actually new weekends receive progression. Restores/restarts keep
    // the native descriptor (or its absence), including old higher-level runs.
    const node = A.RunMap.get(run.phase.currentNode),
      progression = run.campaign.weekend ? run.campaign.weekend.config.progression || null
        : A.RunProgression.validate({ version: 1, level: node.level }),
      native = A.CampaignWeekend.create(run.campaign, {...options, driverSeed:run.seed, progression, teamAbilities:run.version>=2?A.TeamAbilityStrategy.descriptor(run):null});
    return native;
  }
  A.RunWeekend = Object.freeze({ create });
})();
