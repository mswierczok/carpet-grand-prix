(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  function attach(root, { getGame, setGame, getSession, onPause, onFinishResult }) {
    const el = (id) => root.querySelector("#" + id),
      store = A.CampaignStore,
      V = A.CampaignView;
    let lastSave = 0,
      lastSaveOK = false,
      departing = false,
      finishingResult = false;
    root.querySelector(".back-link").href = "./campaign.html";
    root.querySelector(".back-link").textContent = "← Kampagne";
    el("returnCampaign").hidden = false;
    root.querySelector("[data-track-link]").hidden = true;
    el("savePOV").textContent = "Kampagne speichern";
    el("exportPOV").textContent = "Kampagne als Datei sichern";
    root.querySelector('label[for="importPOV"]').textContent =
      "Kampagnensicherung laden";
    const game = getGame();
    if (game) {
      const driver = A.CampaignConfig.getDriver(game.driverId),
        info = V.node("div");
      info.append(
        V.node(
          "p",
          "KAMPAGNE · " + CGPArcadeData.tracks[game.trackId].name.toUpperCase(),
          "eyebrow",
        ),
        V.node(
          "h2",
          driver.name + " · " + A.CampaignConfig.getTeam(game.teamId).name,
        ),
        V.node(
          "p",
          `${driver.age} Jahre · ${driver.profile?.archetype || driver.specialty}`,
        ),
      );
      el("campaignRaceIdentity").append(V.portrait(driver), info);
      el("campaignRacePanel").hidden = false;
    }
    function capture() {
      const game = getGame();
      if (!game) return null;
      const next = A.Campaign.capture(game, getSession().exportState());
      setGame(next);
      return next;
    }
    function save() {
      if (departing || !getGame()) return false;
      lastSave = performance.now();
      try {
        const next = capture(),
          stamp = Date.now(),
          ok = store.save(next, { now: stamp });
        lastSaveOK = ok;
        if (ok) setGame({ ...next, savedAt: stamp });
        if (ok) el("resultSaveStatus").hidden = true;
        el("povSaveStatus").textContent = ok
          ? "Kampagne gespeichert. Einzelrennen und Meisterschaft bleiben erhalten."
          : "Kampagne konnte nicht gespeichert werden. Bisheriger Stand bleibt erhalten; bitte den aktuellen Stand als Datei sichern.";
        return ok;
      } catch (error) {
        lastSaveOK = false;
        el("povSaveStatus").textContent =
          "Kampagne nicht gespeichert: " + error.message;
        return false;
      }
    }
    function update() {
      el("povCareerPanel").hidden = true;
      el("team").disabled = el("track").disabled = true;
      el("selectionNote").textContent =
        "Kampagne · Team und Strecke sind für dieses Rennwochenende festgelegt.";
      const interim = getGame()?.stage === "interim";
      el("restart").disabled = !!interim || !getSession().canRestart?.();
      el("startQualifying").disabled = !!interim;
      el("continueCampaignAfterRace").hidden = !interim;
      el("continueCampaignAfterRace").onclick = returnAfterResult;
    }
    function changed() {
      const ok = save();
      update();
      if (finishingResult && ok && getGame()?.stage === "interim") leave();
      return ok;
    }
    function leave() {
      departing = true;
      location.href = new URL("./campaign.html", location.href).href;
    }
    function returnAfterResult(event) {
      event.preventDefault(); onPause();
      if (changed()) { if (!departing) leave(); return; }
      el("resultSaveStatus").hidden = false;
      el("resultSaveStatus").textContent = el("povSaveStatus").textContent + " Du bleibst beim aktuellen Ergebnis. Erneut versuchen oder über das Pausenmenü unter Spielstand exportieren.";
    }
    function finishResult() {
      const checkpoint = getSession().exportState();
      if (!A.CampaignNavigation.playerFinished(checkpoint) || checkpoint.session.state.phase === "finished") return false;
      if (!changed()) return false;
      finishingResult = true;
      onFinishResult();
      return true;
    }
    function returnToCampaign(event) {
      event.preventDefault(); onPause();
      if (!getGame()) { departing = true; location.href = new URL("./campaign.html", location.href).href; return; }
      const checkpoint = getSession().exportState();
      if (A.CampaignNavigation.playerFinished(checkpoint) && checkpoint.session.state.phase !== "finished") {
        if (!finishResult()) el("campaignReturnStatus").textContent = "Ergebnis noch nicht gesichert. Bitte den aktuellen Stand exportieren; das Rennen wird nicht zurückgesetzt.";
        return;
      }
      if (!A.CampaignNavigation.playerFinished(checkpoint) && !confirm("Zur Kampagnenübersicht zurückkehren? Das aktuelle Rennwochenende beginnt danach wieder mit dem Qualifying. Team, Fahrer und abgeschlossene Ergebnisse bleiben erhalten.")) return;
      try {
        const next = A.CampaignNavigation.campaignReturn(getGame(), checkpoint);
        if (!store.save(next)) throw Error("Der Spielstand wurde inzwischen geändert oder konnte nicht gespeichert werden.");
        setGame(next); leave();
      } catch (error) { el("campaignReturnStatus").textContent = "Nicht zurückgesetzt: " + error.message + " Du bleibst pausiert; bitte den Stand exportieren."; }
    }
    el("returnCampaign").onclick = root.querySelector(".back-link").onclick = returnToCampaign;
    el("savePOV").onclick = () => {
      onPause();
      changed();
    };
    el("exportPOV").onclick = () => {
      onPause();
      try {
        const data = getGame()
          ? JSON.stringify(capture(), null, 2)
          : store.raw();
        if (data === null) return;
        const url = URL.createObjectURL(
            new Blob([data], { type: "application/json" }),
          ),
          link = V.node("a");
        link.href = url;
        link.download = "carpet-grand-prix-kampagne.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) {
        el("povSaveStatus").textContent =
          "Sicherung nicht möglich: " + error.message;
      }
    };
    el("importPOV").onchange = async (event) => {
      const file = event.target.files[0];
      if (!file) return;
      onPause();
      const previous = store.raw();
      try {
        if (file.size > store.maxBytes)
          throw Error("Die Sicherung ist zu groß.");
        const imported = store.parse(await file.text());
        if (imported.weekend) A.RaceWeekend.restore(imported.weekend);
        if (
          previous !== null &&
          !confirm(
            "Die Kampagne durch diese geprüfte Sicherung ersetzen? Andere Spielstände bleiben erhalten.",
          )
        )
          return;
        if (!store.replace(imported, previous))
          throw Error(
            "Speichern fehlgeschlagen oder der gespeicherte Stand wurde inzwischen geändert.",
          );
        departing = true;
        location.href = new URL(
          "./race.html?mode=campaign",
          location.href,
        ).href;
      } catch (error) {
        el("povSaveStatus").textContent =
          "Import abgebrochen: " + error.message;
      } finally {
        event.target.value = "";
      }
    };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        onPause();
        save();
      }
    });
    return Object.freeze({
      capture,
      save,
      changed,
      update,
      finishResult,
      autosave(now) {
        if (
          getGame() &&
          now - lastSave >= 5000 &&
          !getSession().snapshot().paused
        )
          save();
      },
    });
  }
  A.CampaignRaceUI = Object.freeze({ attach });
})();
