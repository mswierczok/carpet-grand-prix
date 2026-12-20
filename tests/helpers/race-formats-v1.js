import { execFileSync } from "node:child_process";
import { runInNewContext } from "node:vm";
import { ROOT } from "./project.js";

// PR #73 is the last release with the 210-second calibration. Historical
// measurements must always be checked against the distance they actually ran.
export const raceFormatsV1Source = execFileSync(
  "git", ["show", "464c2fd11828bb56fff9d70f22ef7ff16cf52cc0:src/data/race-formats.js"],
  { cwd: ROOT, encoding: "utf8" },
);
const scope = {};
runInNewContext(raceFormatsV1Source, scope);
export const raceFormatsV1 = scope.CGPArcade.RaceFormats;
