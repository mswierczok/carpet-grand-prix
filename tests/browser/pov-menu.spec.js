import { selectRunDriver } from "../helpers/run-selector.js";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { loadArcade } from "../helpers/arcade.js";
import { runProgressFixture } from "../helpers/run-progress-fixture.js";
import { createPOVMenuOffline, createRunOffline } from "../../scripts/build-arcade-offline.js";

const key = "carpet_gp_roguelite_run_v1";
const prefsKey = "carpet_gp_pov_preferences_v1";
const old = {
  carpet_gp_v072: "classic-sentinel",
  carpet_gp_backup_pre_v04: "backup-sentinel",
  carpet_gp_pov_game_v1: "pov-sentinel",
  carpet_gp_pov_selection_v1: '{"version":1,"teamId":"t05","trackId":"canada"}',
  carpet_gp_campaign_v1: "campaign-sentinel",
};
const wonSave = JSON.parse(readFileSync(new URL("../fixtures/vehicle-performance-legacy-won-run.json", import.meta.url))).save;
const stored = page => page.evaluate(slot => localStorage.getItem(slot), key);
const fixture = (active, archive = []) => JSON.stringify({ version: 1, kind: "roguelite-save", active, archive });

async function seed(page, raw = null) {
  await page.addInitScript(({ values, slot, raw }) => {
    for (const [k, v] of Object.entries(values))
      if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    if (raw !== null && localStorage.getItem(slot) === null) localStorage.setItem(slot, raw);
  }, { values: old, slot: key, raw });
}
async function unchangedLegacy(page) {
  expect(await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(old))).toEqual(old);
}
async function chooseDriver(page, id = "d012") {
  await page.locator("#runChooseDriver").click();
  await selectRunDriver(page, id);
}
function qualifyingRun() {
  const { api: A } = loadArcade({ race: true });
  const R = A.RogueliteRun;
  const draft = R.create({ id: "run-main-menu-qualifying", seed: 42, driverId: "d012" });
  const run = R.beginRace(R.chooseAbility(draft, draft.startOffers[0]));
  const weekend = A.RunWeekend.create(run);
  weekend.startQualifying();
  weekend.advance({ throttle: 1 }, .1);
  return R.capture(run, weekend.exportState(), 1000);
}
function continueRun(page) {
  return page.getByRole("button", { name: "Kampagne fortsetzen", exact: true }).click();
}

test("Hauptmenü: drei Aktionen, responsives Layout und Erststart über Team und Fahrer", async ({ page, isMobile }, info) => {
  await seed(page);
  await page.goto("./");
  await expect(page).toHaveURL(/play\.html$/);
  await expect(page.getByRole("heading", { name: "Carpet Grand Prix" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => [...document.fonts].some(font => font.family === "Saira" && font.status === "loaded"))).toBe(true);
  await expect(page.locator("#menuHome .menu-actions > *")).toHaveText(["Kampagne starten", "Kampagne fortsetzen", "Einstellungen"]);
  await expect(page.locator("#continueCampaign")).toBeDisabled();
  await expect(page.locator("#menuSaveInfo")).toContainText("Noch keine Kampagne");
  await expect(page.locator("#menuSetup, #newDrive, #newChampionship, #loadSelection, #continuePOV")).toHaveCount(0);
  expect(await stored(page)).toBeNull();
  const viewports = isMobile
    ? [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }]
    : [{ width: 1280, height: 720 }];
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const logo = await page.locator(".menu-brand svg").boundingBox();
    const panel = await page.locator("#menuHome").boundingBox();
    expect(logo.y + logo.height).toBeLessThanOrEqual(panel.y);
    expect(logo.x).toBeGreaterThanOrEqual(0);
    expect(logo.x + logo.width).toBeLessThanOrEqual(viewport.width);
    expect(panel.y + panel.height).toBeLessThanOrEqual(viewport.height);
    for (const action of await page.locator(".menu-action").all())
      expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.getByRole("button", { name: "Einstellungen", exact: true }).click();
    await expect(page.locator("#raceSettings")).toBeVisible();
    await expect.poll(
      () => page.locator("#raceSettings").evaluate(dialog => dialog.scrollWidth - dialog.clientWidth),
      { message: `Einstellungen passen horizontal in ${viewport.width} px` },
    ).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Schließen" }).click();
    await page.screenshot({ path: info.outputPath(`hauptmenue-${viewport.width}.png`) });
  }
  await page.getByRole("link", { name: "Kampagne starten", exact: true }).click();
  await expect(page).toHaveURL(/run\.html/);
  await expect(page.locator("#runSetup")).toBeVisible();
  await expect(page.locator("#runTeamCount")).toHaveText("1 / 13");
  await expect(page.locator("#runRestartDialog")).toBeHidden();
  await chooseDriver(page);
  expect(await stored(page)).toBeNull();
  await page.locator("#runCreate").click();
  await expect(page.locator("#runAbilityOffers button")).toHaveCount(3);
  await unchangedLegacy(page);
});

test("Hauptmenü: Fortsetzen liest den validierten Run und belässt das aktive Qualifying bytegleich", async ({ page }) => {
  const active = qualifyingRun(), raw = fixture(active, [wonSave.active]);
  await seed(page, raw);
  await page.goto("play.html");
  await expect(page.locator("#continueCampaign")).toBeEnabled();
  await expect(page.locator("#menuSaveInfo")).toContainText("Bahrain · Rennen 1/4 · Qualifying fortsetzen");
  await continueRun(page);
  await expect(page.locator("#runMapNote")).toContainText("Qualifying fortsetzen");
  await expect(page).toHaveURL(/run\.html$/);
  await expect(page.locator("#runJourney")).toBeVisible();
  await expect(page.locator("#runIdentity")).toContainText("Werkstattwunder");
  await expect(page.locator("#arcadeApp, #runRestartDialog[open]")).toHaveCount(0);
  expect(await stored(page)).toBe(raw);
  expect(active.campaign.weekend.qualifying).toBe(true);
  await unchangedLegacy(page);
});

test("Hauptmenü: Fortsetzen erhält Ergebnis, Evententscheidung und gewähltes Upgrade", async ({ page }) => {
  test.setTimeout(60_000);
  const { api: A } = loadArcade({ race: true }), R = A.RogueliteRun;
  const finished = runProgressFixture().finished;
  const upgraded = R.chooseWorkshop(finished, "braking");
  const event = R.enterEvent(upgraded, "event-a");
  const active = R.completeEvent(event, event.eventContents["event-a"].offers[0].id);
  const raw = fixture(active, [wonSave.active]);
  await seed(page, raw);
  await page.goto("play.html");
  await continueRun(page);
  await page.locator("#runIdentityDetails").click();
  await expect(page.locator("#runInfoDialog")).toContainText("Bremsleistung +0,75 %");
  await page.locator("#runInfoDialog button").click();
  await expect(page.locator('[data-node="canada"]')).toHaveAttribute("data-playable", "true");
  await expect(page.locator('[data-node="bahrain"]')).toHaveAttribute("data-playable", "false");
  await page.getByRole("button", { name: "Ergebnisse", exact: true }).click();
  await expect(page.locator("#runArchive .run-result-card")).toHaveCount(5);
  expect(await stored(page)).toBe(raw);
});

test("Hauptmenü: neuer Start bestätigt zuerst, Abbruch erhält den Run, neuer Start archiviert ihn", async ({ page }) => {
  const active = qualifyingRun(), raw = fixture(active, [wonSave.active]);
  await seed(page, raw);
  const start = () => page.getByRole("link", { name: "Kampagne starten", exact: true }).click();
  await page.goto("play.html");
  await start();
  const dialog = page.getByRole("dialog", { name: "Neue Kampagne vorbereiten?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.locator("#runJourney")).toBeVisible();
  expect(await stored(page)).toBe(raw);

  await page.goto("play.html");
  await start();
  await dialog.getByRole("button", { name: "Neu vorbereiten" }).click();
  await chooseDriver(page);
  await page.locator("#runCancelNew").click();
  await expect(page.locator("#runJourney")).toBeVisible();
  expect(await stored(page)).toBe(raw);

  await page.goto("play.html");
  await start();
  await dialog.getByRole("button", { name: "Neu vorbereiten" }).click();
  await chooseDriver(page, "d035");
  expect(await stored(page)).toBe(raw);
  await page.locator("#runCreate").click();
  await expect(page.locator("#runAbilities")).toBeVisible();
  const after = JSON.parse(await stored(page));
  expect(after.active.id).not.toBe(active.id);
  expect(after.active.campaign.driverId).toBe("d035");
  expect(after.archive).toEqual([wonSave.active, active]);
  await unchangedLegacy(page);
});

test("Hauptmenü: beendeter Run zeigt das Ergebnis ohne Neustart", async ({ page }) => {
  const raw = JSON.stringify(wonSave);
  await seed(page, raw);
  await page.goto("play.html");
  await expect(page.locator("#menuSaveInfo")).toContainText("beendet");
  await continueRun(page);
  await expect(page.locator("#runOutcomeTitle")).toHaveText("Ganz nach oben gefahren.");
  await expect(page.locator("#runSetup, #runRestartDialog[open]")).toBeHidden();
  expect(await stored(page)).toBe(raw);
});

test("Hauptmenü: ein nach der Neustartbestätigung aktualisierter Run bleibt erhalten", async ({ page }) => {
  const active = qualifyingRun(), raw = fixture(active);
  await seed(page, raw);
  await page.goto("play.html");
  await page.locator("#openCampaign").click();
  await page.getByRole("button", { name: "Neu vorbereiten" }).click();
  await chooseDriver(page);
  const newer = fixture({ ...active, savedAt: active.savedAt + 1 });
  await page.evaluate(({ key, newer }) => localStorage.setItem(key, newer), { key, newer });
  await page.locator("#runCreate").click();
  await expect(page.locator("#runMessage")).toContainText("inzwischen geändert");
  expect(await stored(page)).toBe(newer);
  await page.locator("#runCancelNew").click();
  await expect(page.locator("#runJourney")).toBeVisible();
});

test("Hauptmenü: beschädigter Speicher bleibt erhalten und ist exportierbar", async ({ page }) => {
  const raw = "{beschädigte-sicherung";
  await seed(page, raw);
  await page.goto("play.html");
  await expect(page.locator("#continueCampaign")).toBeDisabled();
  await expect(page.locator("#menuSaveInfo")).toContainText("Kampagne kann nicht geladen werden");
  await page.locator("#openCampaign").click();
  await expect(page.locator("#runMessage")).toContainText("Der gespeicherte Inhalt bleibt erhalten");
  await expect(page.locator("#runCreate")).toBeHidden();
  const event = page.waitForEvent("download");
  await page.locator("#runExport").click();
  expect(readFileSync(await (await event).path(), "utf8")).toBe(raw);
  expect(await stored(page)).toBe(raw);
  await unchangedLegacy(page);
});

test("Hauptmenü: gespeicherte Einstellungen bleiben auch offline verfügbar", async ({ page, context }) => {
  await seed(page, fixture(qualifyingRun()));
  await page.addInitScript(prefsKey => {
    if (localStorage.getItem(prefsKey) === null)
      localStorage.setItem(prefsKey, JSON.stringify({ version: 1, quality: "low", difficulty: "hard", catchup: false, steeringSensitivity: 65, future: "keep" }));
  }, prefsKey);
  const menu = createPOVMenuOffline(), run = createRunOffline(), failed = [];
  await page.route("**/carpet-grand-prix-menu-offline.html", route => route.fulfill({ contentType: "text/html", body: menu }));
  await page.route("**/carpet-grand-prix-run-offline.html*", route => route.fulfill({ contentType: "text/html", body: run }));
  page.on("requestfailed", request => failed.push(request.url()));
  await context.setOffline(true);
  await page.goto("carpet-grand-prix-menu-offline.html");
  await expect.poll(() => page.locator(".menu-scene").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await page.locator("#openSettings").click();
  await expect(page.locator("#quality")).toHaveValue("low");
  await expect(page.locator("#difficulty")).toHaveValue("hard");
  await expect(page.locator("#catchup")).toHaveValue("off");
  await expect(page.locator("#steeringSensitivity")).toHaveValue("65");
  await page.locator("#difficulty").selectOption("beginner");
  await page.locator("#closeSettings").click();
  await page.reload();
  await page.locator("#openSettings").click();
  await expect(page.locator("#difficulty")).toHaveValue("beginner");
  await page.locator("#closeSettings").click();
  const before = await stored(page);
  await continueRun(page);
  await expect(page).toHaveURL(/carpet-grand-prix-run-offline\.html$/);
  await expect(page.locator("#runJourney")).toBeVisible();
  expect(await stored(page)).toBe(before);
  await page.getByRole("link", { name: "Zum Hauptmenü" }).click();
  await page.locator("#openCampaign").click();
  await expect(page.locator("#runRestartDialog")).toBeVisible();
  await page.locator('#runRestartDialog button[value="cancel"]').click();
  expect(await stored(page)).toBe(before);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).future, prefsKey)).toBe("keep");
  expect(failed).toEqual([]);
});
