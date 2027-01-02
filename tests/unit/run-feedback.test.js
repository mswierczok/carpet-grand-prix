import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { loadArcade } from "../helpers/arcade.js";

const { api } = loadArcade({ race: true });
runInNewContext(readFileSync("src/ui/campaign-view.js", "utf8"), { CGPArcade: api });
const { runFailure } = api.CampaignView;

it.each([
  ["bahrain", 11, "Top 10"],
  ["canada", 9, "Top 8"],
  ["england", 6, "Top 5"],
  ["italy", 2, "Sieg (P1)"],
])("zeigt nach dem Ausscheiden in %s den erreichten Platz und das Rennziel", (track, position, goal) => {
  const required = api.RunMap.get(track).cutoff;
  expect(runFailure({ status: "failed", outcome: { position, required } })).toMatchObject({
    title: "Ziel nicht erreicht",
    placing: `Ergebnis P${position} · Ziel ${goal}`,
    detail: "Dein aktueller Run ist beendet. Deine nächste Herausforderung beginnt wieder in Bahrain.",
    action: "Neuen Run in Bahrain starten",
  });
});

it("zeigt die Niederlage weder während eines Runs noch bei gewonnenem Finale", () => {
  expect(runFailure({ status: "active", outcome: null })).toBeNull();
  expect(runFailure({ status: "won", outcome: { position: 1, required: 1 } })).toBeNull();
});
