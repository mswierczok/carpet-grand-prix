import { driveButton, raceAction, selectRaceOption, openRaceMenu, closeRaceMenu } from "../helpers/racing-menu.js";
import { test, expect } from "@playwright/test";
import { selectDriveSetting, capture2D, capture3D } from "../helpers/arcade-browser.js";
import { pilotRace } from "../helpers/arcade-race-browser.js";

test("Rennlänge: zeigt alle 22 echten Standardformate auch offline und erhält Team, Grafik und Spielstand", async ({ page, context }) => {
  test.setTimeout(240000);
  await capture3D(page);
  await page.goto("__arcade_race_offline__/index.html");
  await page.clock.runFor(64);
  await page.evaluate(() => localStorage.setItem("carpet_gp_v072", "duration-sentinel"));
  await selectRaceOption(page, "team", "t05");
  await selectDriveSetting(page, "quality", "low");
  await context.setOffline(true);
  const formats = await page.evaluate(() => CGPArcade.RaceFormats.settings.tracks);
  expect(Object.keys(formats)).toHaveLength(22);
  for (const [id, format] of Object.entries(formats)) {
    expect(format.laps).toBe(3);
    await selectRaceOption(page, "track", id);
    await page.clock.runFor(32);
    await expect(page.locator("#raceLap")).toHaveText(`1 / ${format.laps}`);
    await expect(page.locator("#raceLength")).toHaveText(`${format.laps} Runden`);
    await openRaceMenu(page);
    await expect(page.locator("#raceLength")).toBeVisible();
    await expect(page.locator("#raceLength")).toHaveText(`${format.laps} Runden`);
    await closeRaceMenu(page);
    await expect(page.locator("#team")).toHaveValue("t05");
    await expect(page.locator("#quality")).toHaveValue("low");
    expect(await page.evaluate(() => localStorage.getItem("carpet_gp_v072"))).toBe("duration-sentinel");
  }
});

for (const id of ["bahrain", "france", "russia"])
  test(`Rennlänge: vollständiges Standardrennen auf ${id} mit Tastatur und 13 Zieleinläufen`, async ({ page }) => {
    test.setTimeout(360000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (id === "bahrain") await capture3D(page, { renderEvery: 40 });
    else {
      await capture2D(page);
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === "webgl2" ? null : original.call(this, type, ...args);
        };
      });
    }
    await page.goto(`race.html?track=${id}`);
    await page.clock.runFor(64);
    const { laps, estimatedSeconds, lengthScale } = await page.evaluate(() => {
      const track = CGPArcade.TrackCatalog.get(document.getElementById("track").value),
        course = CGPArcadeData.course(track.id, __driveSnapshot.race.circuit) || track,
        surface = CGPArcade.Surface.create(course),
        // The published time estimate refers to the original POV route.
        referenceLength = track.id === "france" && course !== track ? CGPArcade.Surface.create(track).g.len : track.pov?.originalLength;
      return {
        laps: __driveSnapshot.race.laps,
        estimatedSeconds: CGPArcade.RaceFormats.get(track.id).estimatedSeconds,
        lengthScale: referenceLength
          ? surface.g.len / referenceLength : 1,
      };
    });
    expect(laps).toBe(3);
    if (id === "bahrain") {
      await expect(page.locator("#arcadeApp")).toHaveAttribute("data-rendering", "3d");
      await selectDriveSetting(page, "quality", "low");
    }
    const storage = await page.evaluate(() => ({ ...localStorage }));
    await driveButton(page);
    await page.evaluate(pilotRace);
    for (let step = 0; step < 400; step++) {
      await page.clock.runFor(1000);
      if (await page.evaluate(() => __driveSnapshot.race.phase === "finished")) break;
    }
    const s = await page.evaluate(() => __driveSnapshot),
      player = s.race.standings.find((e) => e.player);
    expect(s.race.phase).toBe("finished");
    expect(s.race.finished).toBe(13);
    expect(s.entries.every((e) => e.timing.completed === laps && e.timing.lastLap.valid)).toBe(true);
    expect(player.finishTime).toBeGreaterThanOrEqual(estimatedSeconds * lengthScale * 0.85);
    expect(player.finishTime).toBeLessThanOrEqual(estimatedSeconds * lengthScale * 1.15);
    await page.clock.runFor(250); // Allow the existing result UI update after pausing.
    await expect(page.locator("#raceLap")).toHaveText(`${laps} / ${laps}`);
    await expect(page.locator("#resultRows tr")).toHaveCount(13);
    await raceAction(page, "restart");
    await page.clock.runFor(32);
    await expect(page.locator("#raceLap")).toHaveText(`1 / ${laps}`);
    expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(storage);
    expect(errors).toEqual([]);
  });
