(() => {
  "use strict";
  const A = globalThis.CGPArcade, S = A.RunStore, P = A.POVPreferences, el = id => document.getElementById(id);
  const start = el("openCampaign"), resume = el("continueCampaign");
  const startURL = new URL(start.href);
  const resumeURL = new URL(startURL);
  resumeURL.searchParams.delete("new");
  const pending = new URLSearchParams();

  function refreshRun() {
    const { status, game, message } = S.load();
    resume.disabled = status !== "valid";
    const progress = resume.disabled ? null : A.RunProgress.describe(game);
    const note = status === "empty" ? "Noch keine Kampagne gespeichert."
      : status !== "valid" ? "Kampagne kann nicht geladen werden. " + message
      : game.status !== "active" ? "Kampagne beendet · " + progress.detail
      : progress.driver + " · " + progress.title + " · " + progress.detail;
    el("menuSaveInfo").textContent = note;
    el("menuSaveInfo").hidden = !note;
  }

  function destination(url) {
    const next = new URL(url);
    for (const [key, value] of pending) next.searchParams.set(key, value);
    return next.href;
  }

  resume.onclick = () => {
    refreshRun();
    if (!resume.disabled) location.href = destination(resumeURL);
  };
  window.addEventListener("pageshow", event => {
    if (event.persisted) refreshRun();
  });
  window.addEventListener("storage", event => {
    if (event.key === null || event.key === S.key) refreshRun();
  });
  refreshRun();

  // An older offline menu file can have its own preferences storage.
  // Import checked settings into an empty slot on the shared offline Run page.
  if (location.protocol === "file:") {
    const legacy = new URLSearchParams(location.hash.slice(1)).get("menuPreferences");
    if (legacy !== null) {
      try {
        if (JSON.parse(legacy)?.version === 1 && localStorage.getItem(P.key) === null)
          P.update(P.load({ getItem: () => legacy }));
      } catch { /* Leave existing or inaccessible settings alone. */ }
      const url = new URL(location.href);
      url.hash = "";
      try { history.replaceState(null, "", url.href); } catch { /* Standalone browser policy. */ }
    }
  }

  const prefs = P.load();
  A.RaceSettings.attach(el("povMenu"));
  el("quality").value = prefs.quality;
  el("difficulty").value = prefs.difficulty;
  el("catchup").value = prefs.catchup ? "on" : "off";
  el("steeringSensitivity").value = prefs.steeringSensitivity;
  el("steeringSensitivityValue").value = `${prefs.steeringSensitivity} %`;

  function update(key, value) {
    const saved = P.update({ [key]: value });
    if (saved) pending.delete(key);
    else pending.set(key, key === "catchup" ? (value ? "on" : "off") : String(value));
    start.href = destination(startURL);
    el("menuPreferenceNote").textContent = pending.size
      ? "Einige Einstellungen wurden auf diesem Gerät nicht gespeichert. Sie gelten für diesen Start."
      : "Einstellungen gespeichert.";
  }

  el("steeringSensitivity").oninput = event => {
    const value = Number(event.target.value);
    if (!P.isSteeringSensitivity(value)) return;
    el("steeringSensitivityValue").value = `${value} %`;
    update("steeringSensitivity", value);
  };
  for (const key of ["quality", "difficulty", "catchup"]) el(key).onchange = event => {
    update(key, key === "catchup" ? event.target.value === "on" : event.target.value);
  };
})();
