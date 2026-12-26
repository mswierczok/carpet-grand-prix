(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  function attach(root, { getRun, setRun, getSession, onPause, onFinishResult }) {
    const el = id => root.querySelector("#" + id), S = A.RunStore;
    let lastSave = 0, lastSaveOK = false, departing = false, finishingResult = false, archiveAtBoot = [];
    try { archiveAtBoot = S.inspect(S.raw()).archive; } catch { /* Boot errors remain visible; no storage is written. */ }
    root.querySelector(".back-link").href = "./run.html";
    root.querySelector(".back-link").textContent = "← Run-Map";
    el("returnCampaign").hidden = false;
    root.querySelector("[data-track-link]").hidden = true;
    el("savePOV").textContent = "Run speichern";
    el("exportPOV").textContent = "Run und Archiv als Datei sichern";
    root.querySelector('label[for="importPOV"]').textContent = "Run-Sicherung laden";
    el("continueCampaignAfterRace").href = "./run.html";
    function capture() {
      const run = getRun();
      if (!run) return null;
      const next = A.RogueliteRun.capture(run, getSession().exportState());
      setRun(next); return next;
    }
    function save() {
      if (departing || !getRun()) return false;
      lastSave = performance.now();
      try {
        const next = capture(), now = Date.now();
        lastSaveOK = S.save(next, { now });
        if (lastSaveOK) setRun({ ...next, savedAt: now });
        el("povSaveStatus").textContent = lastSaveOK ? "Run und Ergebnisse gespeichert. Andere Spielstände bleiben erhalten." : "Run nicht gespeichert. " + S.lastError;
        if (lastSaveOK) el("resultSaveStatus").hidden = true;
        return lastSaveOK;
      } catch (error) { lastSaveOK = false; el("povSaveStatus").textContent = "Run nicht gespeichert: " + error.message; return false; }
      finally { el("runWriteWarning").hidden = lastSaveOK; }
    }
    function update() {
      const run = getRun(), done = run?.campaign.stage === "interim";
      el("povCareerPanel").hidden = true;
      el("team").disabled = el("track").disabled = true;
      const progression = run?.campaign.weekend?.config.progression;
      el("runProgressionInfo").hidden = !progression;
      el("runProgressionInfo").textContent = progression ? `Roguelite · Gegnerentwicklung Stufe ${progression.level}.` : "";
      el("selectionNote").textContent = progression
        ? `Run · Gegnerentwicklung Stufe ${progression.level}. Route und Fahrerzuordnung sind verbindlich.`
        : "Run · Die gewählte Route und die Fahrerzuordnung sind verbindlich.";
      el("restart").disabled = !run || !getSession().canRestart?.();
      el("restart").title = el("restart").disabled ? "Ab Beginn des gewerteten Rennens ist ein Neustart im Run gesperrt." : "Startet auch das Pflichtqualifying neu.";
      el("startQualifying").disabled = !!done;
      el("continueCampaignAfterRace").hidden = !done;
      el("continueCampaignAfterRace").textContent = run?.status === "failed" ? "Run-Auswertung ansehen" : run?.status === "won" ? "Phase-1-Erfolg ansehen" : "Zur Run-Map";
      el("continueCampaignAfterRace").onclick = returnAfterResult;
      if (done) {
        const own = run.campaign.result.order.find(r => r.teamId === run.campaign.teamId);
        el("resultState").textContent = run.status === "failed" ? `Run beendet · P${own.position}. Erforderlich: P${A.RogueliteRun.cutoff(run)} oder besser.` : run.status === "won" ? "Phase 1 erfolgreich abgeschlossen · spielbarer Prototyp beendet." : `Weitergekommen mit P${own.position} · wähle deinen nächsten Event-Knoten.`;
      }
    }
    function leave() {
      departing = true;
      location.href = new URL("./run.html", location.href).href;
    }
    function returnAfterResult(event) {
      event.preventDefault(); onPause();
      // Retry the actual result, rather than navigating to an older disk state
      // after an ignorable warning. Keep the result/export in this tab on failure.
      if (changed()) { if (!departing) leave(); return; }
      el("resultSaveStatus").hidden = false;
      el("resultSaveStatus").textContent = el("povSaveStatus").textContent + " Du bleibst beim aktuellen Ergebnis. Erneut versuchen oder über das Pausenmenü unter Spielstand exportieren.";
    }
    const changed = () => {
      const ok = save(); update();
      if (finishingResult && ok && getRun()?.campaign.stage === "interim") leave();
      return ok;
    };
    function finishResult() {
      const checkpoint = getSession().exportState();
      if (!A.CampaignNavigation.playerFinished(checkpoint) || checkpoint.session.state.phase === "finished") return false;
      // The player's time is final, but the remaining cars still need their
      // real finish times. Continue the same native session, never a new grid.
      if (!changed()) return false;
      finishingResult = true;
      onFinishResult();
      return true;
    }
    function returnToCampaign(event) {
      event.preventDefault(); onPause();
      if (!getRun()) { departing = true; location.href = new URL("./run.html", location.href).href; return; }
      const checkpoint = getSession().exportState();
      if (A.CampaignNavigation.playerFinished(checkpoint) && checkpoint.session.state.phase !== "finished") {
        if (!finishResult()) el("campaignReturnStatus").textContent = "Ergebnis noch nicht gesichert. Bitte den aktuellen Stand exportieren; das Rennen wird nicht zurückgesetzt.";
        return;
      }
      if (!A.CampaignNavigation.playerFinished(checkpoint) && !confirm("Zur Kampagnenübersicht zurückkehren? Das aktuelle Rennwochenende beginnt danach wieder mit dem Qualifying. Team, Fahrer, Route und abgeschlossene Ergebnisse bleiben erhalten.")) return;
      const next = S.returnToMenu(checkpoint);
      if (!next) {
        el("campaignReturnStatus").textContent = "Nicht zurückgesetzt: " + S.lastError + " Du bleibst pausiert; bitte den aktuellen Stand exportieren.";
        return;
      }
      setRun(next); leave();
    }
    el("returnCampaign").onclick = root.querySelector(".back-link").onclick = returnToCampaign;
    el("savePOV").onclick = () => { onPause(); changed(); };
    el("exportPOV").onclick = () => {
      onPause(); save();
      // Export the actual in-memory checkpoint even when storage is denied or
      // changed by another tab. Never reload the CAS token as an export side effect.
      const active = getRun();
      if (!active) return;
      const file = { version: 1, kind: "roguelite-save", active, archive: archiveAtBoot };
      const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "carpet-grand-prix-run.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    el("importPOV").onchange = async event => {
      const file = event.target.files[0]; if (!file) return;
      onPause(); const previous = S.raw();
      try {
        if (file.size > S.maxBytes) throw Error("Die Sicherung ist zu groß.");
        const imported = S.inspect(await file.text());
        if (previous !== null && !confirm("Diese Run-Sicherung laden? Bereits gesicherte Ergebnisse bleiben geschützt.")) return;
        if (!S.replace(imported, previous)) throw Error("Laden abgebrochen: Fortschritt würde zurückgesetzt oder der Speicher wurde inzwischen geändert.");
        departing = true; location.href = new URL("./run.html", location.href).href;
      } catch (error) { el("povSaveStatus").textContent = error.message; }
      finally { event.target.value = ""; }
    };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { onPause(); save(); } });
    return Object.freeze({ capture, save, changed, update, finishResult, autosave(now) { if (getRun() && now - lastSave >= 5000 && !getSession().snapshot().paused) save(); } });
  }
  A.RunRaceUI = Object.freeze({ attach });
})();
