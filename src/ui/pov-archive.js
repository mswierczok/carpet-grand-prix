(() => {
  "use strict";
  const A = globalThis.CGPArcade, S = A.POVGameStore, el = id => document.getElementById(id);
  const resume = el("continuePOV");
  let stored = S.load();

  // Local files can have distinct storage areas. Open the previous race file
  // under its original name for its own resume and backup controls.
  if (location.protocol === "file:") {
    el("povFileLink").hidden = false;
    el("povArchiveControls").hidden = true;
    el("menuSaveInfo").textContent = "Fortsetzen und Sicherungen findest du in der POV-Renndatei.";
    return;
  }

  function render() {
    resume.disabled = stored.status !== "valid";
    el("menuWorkshop").hidden = stored.game?.mode !== "championship";
    el("exportMenuPOV").disabled = !["valid", "invalid"].includes(stored.status);
    el("menuSaveInfo").textContent = stored.message;
  }

  const workshop = A.POVWorkshopUI.attach(el("povArchive"), {
    getGame: () => stored.game,
    setGame: game => { stored.game = game; },
    save() {
      const ok = S.save(stored.game);
      if (ok) stored = S.load();
      render();
      return ok;
    },
  });
  el("menuWorkshop").onclick = () => workshop.open();
  resume.onclick = () => {
    stored = S.load();
    render();
    if (!resume.disabled) location.href = new URL(resume.dataset.href, location.href).href;
  };
  window.addEventListener("pageshow", () => { stored = S.load(); render(); });

  el("exportMenuPOV").onclick = () => {
    const raw = S.raw();
    if (raw === null) return;
    const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "carpet-grand-prix-pov.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el("importMenuPOV").onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > S.maxBytes) throw Error("Die Sicherung ist zu groß.");
      const raw = await file.text();
      S.parse(raw);
      stored = S.load();
      if (["valid", "invalid"].includes(stored.status) && !confirm("Den bisherigen POV-Spielstand durch diese geprüfte Sicherung ersetzen?")) return;
      S.importJSON(raw);
      stored = S.load();
      render();
      el("menuMessage").textContent = "POV-Spielstand importiert.";
    } catch (error) {
      el("menuMessage").textContent = "Import abgebrochen: " + error.message;
    } finally { event.target.value = ""; }
  };
  render();
})();
