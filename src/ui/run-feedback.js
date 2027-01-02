(() => {
  "use strict";
  // Use the validated outcome so a missed optional challenge or an interim
  // position while the field is still racing cannot end the run.
  function runFailure(run) {
    if (run?.status !== "failed") return null;
    const { position, required } = run.outcome;
    const goal = required === 1 ? "Sieg (P1)" : "Top " + required;
    return {
      title: "Ziel nicht erreicht",
      placing: `Ergebnis P${position} · Ziel ${goal}`,
      detail: "Dein aktueller Run ist beendet. Deine nächste Herausforderung beginnt wieder in Bahrain.",
      action: "Neuen Run in Bahrain starten",
    };
  }
  globalThis.CGPArcade.RunFeedback = Object.freeze({ runFailure });
})();
