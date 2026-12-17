(() => {
  "use strict";
  const A = globalThis.CGPArcade;

  // Read only a validated Run. A weekend can exist before qualifying starts,
  // and a completed race still owns the map cursor until the next event.
  function describe(run) {
    const c = run.campaign, w = c.weekend, node = A.RunMap.get(run.phase.currentNode);
    const driver = A.CampaignConfig.getDriver(c.driverId).name;
    if (!node) return { driver, title: "Startfähigkeit wählen", detail: "Vor dem ersten Rennen" };
    const event = node.kind === "event";
    const race = event ? A.RunMap.get(A.RunMap.outgoing(node.id)[0]) : node;
    const track = CGPArcadeData.tracks[race.trackId].name;
    const title = track + " · Rennen " + race.level + "/4";
    if (event) return { driver, title, detail: "Event " + node.letter + " abschließen" };
    let detail = "Pflichtqualifying";
    if (c.stage === "interim") {
      const own = c.completed.at(-1).order.find(e => e.teamId === c.teamId);
      const next = run.status === "won" ? "Sieg" : run.status === "failed" ? "Ausgeschieden"
        : A.TeamAbilityStrategy.pendingWorkshop(run) ? "Verbesserung wählen" : "Route wählen";
      detail = "P" + own.position + " · " + next;
    } else if (w?.qualifying) detail = "Qualifying fortsetzen";
    else if (w && w.session.state.phase !== "grid") {
      detail = w.session.state.entries.some(e => e.id === c.teamId && e.finishTime !== null)
        ? "Zieleinlauf ist gespeichert" : "Rennen fortsetzen";
    } else if (w?.result || c.legacyWeekend) detail = "Startaufstellung";
    return { driver, title, detail };
  }
  A.RunProgress = Object.freeze({ describe });
})();
