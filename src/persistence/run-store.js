(() => {
  "use strict";
  const A = globalThis.CGPArcade, key = "carpet_gp_roguelite_run_v1", maxBytes = 8 * 1024 * 1024;
  let knownRaw, knownValid = false, lastError = "";
  const failed = message => { lastError = message; return false; };
  const conflict = "Der Run wurde in einem anderen Tab geändert. Bitte den aktuellen Rennstand exportieren; der andere Stand wird nicht überschrieben.";
  const raw = storage => { try { return (storage || globalThis.localStorage).getItem(key); } catch { return null; } };
  function inspect(text) {
    if (typeof text !== "string" || text.length > maxBytes) throw Error("Run-Sicherung fehlt oder ist zu groß.");
    const value = JSON.parse(text);
    if (value?.version > 1) throw Error("Diese Run-Sicherung stammt aus einer neueren Version.");
    if (value?.version !== 1 || value.kind !== "roguelite-save" || Object.keys(value).length !== 4 || !Array.isArray(value.archive)) throw Error("Die Run-Sicherung ist beschädigt oder nicht kompatibel.");
    if (value.active?.version > A.RogueliteRun.version || value.active?.configVersion > A.RunMap.version) throw Error("Diese Run-Sicherung stammt aus einer neueren Version.");
    A.RogueliteRun.validate(value.active, false);
    for (const run of value.archive) A.RogueliteRun.validate(run, false);
    if (new Set([value.active.id, ...value.archive.map(r => r.id)]).size !== value.archive.length + 1) throw Error("Doppelte Run-Kennungen in der Sicherung.");
    return value;
  }
  const parse = text => inspect(text).active;
  function load(storage) {
    try {
      const text = (storage || globalThis.localStorage).getItem(key);
      knownRaw = text; knownValid = text === null;
      if (text === null) return { status: "empty", game: null, archive: [], message: "Dein erster Run wartet." };
      try { const value = inspect(text); knownValid = true; return { status: "valid", game: value.active, archive: value.archive, message: "Run bereit." }; }
      catch (error) { return { status: "invalid", game: null, archive: [], message: error.message + " Der gespeicherte Inhalt bleibt erhalten." }; }
    } catch { knownValid = false; return { status: "unavailable", game: null, archive: [], message: "Browserspeicher ist nicht verfügbar. Ein fortsetzbarer Run benötigt einen sicheren Speicherplatz." }; }
  }
  // Qualifying wraps its live race in session.race. It must never enter
  // result compaction, including when a backup contains mixed weekends.
  const stateOf = weekend => weekend?.qualifying ? weekend.session.race.state : weekend?.session.state;
  const finished = weekend => !weekend?.qualifying && stateOf(weekend)?.phase === "finished";
  function compactCompleted(file) {
    if (![file.active, ...file.archive].some(r => finished(r.campaign.weekend))) return null;
    const next = A.POVCheckpoint.copy(file);
    let changed = false;
    for (const run of [next.active, ...next.archive]) {
      const weekend = run.campaign.weekend;
      // Only closed races: their rolling catch-up samples can no longer affect
      // driving. Unfinished/qualifying checkpoints retain every sample exactly.
      if (!finished(weekend)) continue;
      for (const history of weekend.session.state.gaps || []) {
        if (history.points.length < 2) continue;
        history.expiredThrough = history.points.at(-2)[0];
        history.points = history.points.slice(-1);
        changed = true;
      }
    }
    if (!changed) return null;
    inspect(JSON.stringify(next));
    return next;
  }
  // Size diagnostics are opt-in. Components overlap, e.g. checkpoint includes gaps.
  function sizes(file) {
    const bytes = value => encodeURIComponent(JSON.stringify(value ?? null)).replace(/%[A-F0-9]{2}/g, "_").length;
    const run = file.active, weekend = run.campaign.weekend, state = stateOf(weekend);
    return { active: bytes(run), weekend: bytes(weekend), checkpoint: bytes(state),
      gaps: bytes(state?.gaps), contacts: bytes(state?.pairs), history: bytes(run.campaign.completed),
      archive: bytes(file.archive), total: bytes(file) };
  }
  function persist(file, target, previous) {
    const data = compactCompleted(file) || file;
    let text = JSON.stringify(data);
    if (text.length > maxBytes) return failed("Die Run-Sicherung ist zu groß. Bitte den aktuellen Stand exportieren.");
    if (globalThis.location?.search?.includes("saveDiagnostics=1")) console.info("RunStore UTF-8", sizes(data));
    if (target.getItem(key) !== previous) return failed(conflict);
    // Leave room for the result even if another key fills the origin after
    // lights out. Optional legal JSON whitespace, never a second storage key.
    const reserve = stateOf(data.active.campaign.weekend)?.phase === "countdown" ? 32768 : 0;
    try {
      if (reserve && text.length + reserve <= maxBytes) {
        const padded = text + " ".repeat(reserve);
        target.setItem(key, padded);
        text = padded;
      } else target.setItem(key, text);
    } catch (error) {
      if (target.getItem(key) !== previous) return failed(conflict);
      if (!reserve || error.name !== "QuotaExceededError") throw error;
      target.setItem(key, text);
    }
    knownRaw = text; knownValid = true; lastError = "";
    return data;
  }
  function storageError(error) {
    globalThis.console?.warn("RunStore", error?.name, error?.message);
    return failed(error?.name === "QuotaExceededError"
      ? "Der Browserspeicher ist voll. Das aktuelle Rennergebnis bleibt hier erhalten. Bitte den Run als Datei exportieren."
      : "Der Run konnte nicht gespeichert werden: " + (error?.message || "Browserspeicher nicht verfügbar."));
  }
  function write(gameOrFile, expectedRaw, { storage, now = Date.now() } = {}, replace = false) {
    try {
      const target = storage || globalThis.localStorage, previous = target.getItem(key);
      if (previous !== expectedRaw) return failed(conflict);
      const imported = gameOrFile?.kind === "roguelite-save" ? inspect(JSON.stringify(gameOrFile)) : null;
      const value = A.RogueliteRun.validate({ ...(imported?.active || gameOrFile), savedAt: now }, false);
      let before;
      if (previous !== null) { try { before = inspect(previous); } catch { /* Only explicit replacement may replace invalid raw data. */ } }
      if (replace && !imported && before && before.active.id !== value.id &&
          !before.archive.some(run => run.id === value.id)) {
        // Only a freshly validated campaign may replace the entire local slot.
        if (value.route.length || value.startAbility || value.campaign.weekend || value.campaign.completed.length)
          return failed("Nur eine neue Kampagne kann das Archiv ersetzen.");
        return !!persist({ version: 1, kind: "roguelite-save", active: value, archive: [] }, target, previous);
      }
      const runs = new Map();
      for (const r of [...(before?.archive || []), ...(before ? [before.active] : []), ...(imported?.archive || [])]) {
        const old = runs.get(r.id);
        if (old && !A.RogueliteRun.compatibleProgress(old, r) && !A.RogueliteRun.compatibleProgress(r, old)) return failed("Widersprüchliche Run-Ergebnisse dürfen nicht überschrieben werden.");
        if (!old || A.RogueliteRun.compatibleProgress(old, r)) runs.set(r.id, r);
      }
      const old = runs.get(value.id);
      if (old && !A.RogueliteRun.compatibleProgress(old, value)) return failed("Der Run-Fortschritt oder ein gesichertes Ergebnis würde zurückgesetzt. Bitte den aktuellen Stand exportieren.");
      runs.delete(value.id);
      return !!persist({ version: 1, kind: "roguelite-save", active: value, archive: [...runs.values()] }, target, previous);
    } catch (error) { return storageError(error); }
  }
  const save = (game, options) => knownValid ? write(game, knownRaw, options) : failed("Kein gültiger Run geladen. Der bisherige Speicher bleibt erhalten.");
  function updateWeekend(change, { storage, now = Date.now() } = {}) {
    // Deliberate UI action only. Ordinary saves/imports keep their monotonic
    // rules; derive all route/archive data from the known, unchanged slot.
    try {
      const target = storage || globalThis.localStorage, previous = target.getItem(key);
      if (!knownValid || previous === null || previous !== knownRaw) { failed(conflict); return null; }
      const file = inspect(previous), active = change(file.active, now);
      if (!active) { failed(conflict); return null; }
      const next = { ...file, active: { ...active, savedAt: now } };
      const saved = persist(next, target, previous);
      return saved ? saved.active : null;
    } catch (error) { storageError(error); return null; }
  }
  function returnToMenu(weekend, options) {
    return updateWeekend((run, now) => A.CampaignNavigation.runReturn(run, weekend, now), options);
  }
  function restartSession(id, live, options) {
    // No caller-supplied replacement game. Rebuild only the active session
    // of the saved weekend and publish it only after the guarded write.
    let session;
    const run = updateWeekend((saved, now) => {
      const w = saved.campaign.weekend;
      if (saved.id !== id || !w || !A.RogueliteRun.canRestart(saved) ||
          A.CampaignNavigation.playerFinished(live) || live.trackId !== w.trackId ||
          live.qualifying !== w.qualifying || JSON.stringify(live.config) !== JSON.stringify(w.config) ||
          JSON.stringify(live.result) !== JSON.stringify(w.result)) return null;
      session = A.RunWeekend.create(saved);
      if (!session.restart()) return null;
      return A.RogueliteRun.capture(saved, session.exportState(), now);
    }, options);
    return run && { run, session };
  }
  A.RunStore = Object.freeze({ restartSession, key, maxBytes, raw, parse, inspect, load, save, sizes, replace: (game, token, options) => write(game, token, options, true), returnToMenu, get lastError() { return lastError; } });
})();
