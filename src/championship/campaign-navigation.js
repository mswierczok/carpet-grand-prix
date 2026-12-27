(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  function playerFinished(weekend) {
    A.POVCheckpoint.weekend(weekend, false);
    return !weekend.qualifying && weekend.session.state.entries
      .some(e => e.id === weekend.config.playerTeam && e.finishTime !== null);
  }
  function campaignReturn(game, weekend, now = Date.now()) {
    // Capture first, so a finished result is never discarded or reinterpreted.
    const captured = A.Campaign.capture(game, weekend, now);
    if (captured.stage === "interim" || playerFinished(weekend)) return captured;
    const config = weekend.config;
    const fresh = A.RaceWeekend.create(A.TrackCatalog.get(weekend.trackId), {
       ...config, landscape:config.landscape ?? 0, contactModel:config.contactModel ?? 0, circuit:config.circuit||1, gridOrder: null, performance: config.performance || null,
      qualifyingFormat: config.qualifyingFormat || null, driving: config.driving || null,
    });
    return A.Campaign.capture(captured, fresh.exportState(), now);
  }
  function runReturn(run, weekend, now = Date.now()) {
    const captured = A.RogueliteRun.capture(run, weekend, now);
    if (captured.status !== "active" || captured.campaign.stage === "interim" || playerFinished(weekend)) return captured;
    const next = { ...captured, campaign: campaignReturn(captured.campaign, weekend, now), raceCommitted: false };
    return A.RogueliteRun.validate(next, false);
  }
  A.CampaignNavigation = Object.freeze({ playerFinished, campaignReturn, runReturn });
})();
