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
  function compactCompleted(file) {
    const next = A.POVCheckpoint.copy(file);
    let changed = false;
    for (const run of [next.active, ...next.archive]) {
      const weekend = run.campaign.weekend;
      // Only closed races: their rolling catch-up samples can no longer affect
      // driving. Unfinished/qualifying checkpoints retain every sample exactly.
      if (!weekend || weekend.qualifying || weekend.session.state.phase !== "finished") continue;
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
  function persist(file, target, previous) {
    let data = file, text = JSON.stringify(data), compacted = false;
    function compact() {
      if (compacted) return false;
      compacted = true;
      const next = compactCompleted(data);
      if (!next) return false;
      data = next; text = JSON.stringify(data); return true;
    }
    if (text.length > maxBytes && (!compact() || text.length > maxBytes))
      return failed("Die Run-Sicherung ist zu groß. Bitte den aktuellen Stand exportieren.");
    function put() {
      if (target.getItem(key) !== previous) return failed(conflict);
      target.setItem(key, text); return true;
    }
    try {
      if (!put()) return false;
    } catch (error) {
      if (error.name !== "QuotaExceededError" || !compact()) throw error;
      // LocalStorage writes are atomic. Retry the smaller, validated file only
      // if the slot still contains the exact previous value. Delete no keys.
      if (text.length > maxBytes) return failed("Die Run-Sicherung ist zu groß. Bitte den aktuellen Stand exportieren.");
      if (!put()) return false;
    }
    knownRaw = text; knownValid = true; lastError = "";
    return data;
  }
  function storageError(error) {
    return failed(error?.name === "QuotaExceededError"
      ? "Der Browserspeicher ist voll. Das aktuelle Rennergebnis bleibt hier erhalten. Bitte den Run als Datei exportieren."
      : "Der Run konnte nicht gespeichert werden: " + (error?.message || "Browserspeicher nicht verfügbar."));
  }
  function write(gameOrFile, expectedRaw, { storage, now = Date.now() } = {}) {
    try {
      const target = storage || globalThis.localStorage, previous = target.getItem(key);
      if (previous !== expectedRaw) return failed(conflict);
      const imported = gameOrFile?.kind === "roguelite-save" ? inspect(JSON.stringify(gameOrFile)) : null;
      const value = A.RogueliteRun.validate({ ...(imported?.active || gameOrFile), savedAt: now }, false);
      let before;
      if (previous !== null) { try { before = inspect(previous); } catch { /* Only explicit replacement may replace invalid raw data. */ } }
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
  function returnToMenu(weekend, { storage, now = Date.now() } = {}) {
    // Deliberate UI action only. Ordinary saves/imports keep their monotonic
    // rules; derive all route/archive data from the known, unchanged slot.
    try {
      const target = storage || globalThis.localStorage, previous = target.getItem(key);
      if (!knownValid || previous === null || previous !== knownRaw) { failed(conflict); return null; }
      const file = inspect(previous), active = A.CampaignNavigation.runReturn(file.active, weekend, now);
      const next = { ...file, active: { ...active, savedAt: now } };
      const saved = persist(next, target, previous);
      return saved ? saved.active : null;
    } catch (error) { storageError(error); return null; }
  }
  A.RunStore = Object.freeze({ key, maxBytes, raw, parse, inspect, load, save, replace: write, returnToMenu, get lastError() { return lastError; } });
})();
