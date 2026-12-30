import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const key = "carpet_gp_roguelite_run_v1";
const historical = JSON.parse(readFileSync(new URL("../fixtures/vehicle-performance-legacy-won-run.json", import.meta.url))).save;
const viewports = [
  [320, 568], [375, 667], [390, 844], [393, 852], [430, 932], [768, 1024],
  [1366, 768], [1920, 1080], [568, 320], [568, 270],
  [667, 375], [740, 360], [812, 375], [844, 390], [852, 393], [932, 430],
];

async function documentFits(page, screen) {
  await expect(page.locator(".run-header")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".run-tabs")).toBeInViewport({ ratio: 1 });
  const [back, title] = await page.locator(".run-header :is(a, h1)").evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right };
  }));
  expect(back.right).toBeLessThanOrEqual(title.left + 1);
  if (screen) await expect(page.locator(screen)).toBeInViewport({ ratio: .99 });
  await expect.poll(() => page.evaluate(() => {
    const doc = document.documentElement, body = document.body;
    return {
      vertical: Math.max(doc.scrollHeight, body.scrollHeight) - innerHeight,
      horizontal: Math.max(doc.scrollWidth, body.scrollWidth) - innerWidth,
      atOrigin: scrollX === 0 && scrollY === 0,
    };
  })).toEqual({ vertical: 0, horizontal: 0, atOrigin: true });
}

async function visibleControls(page, selectors) {
  for (const selector of selectors) {
    const control = page.locator(selector);
    await expect(control).toBeInViewport({ ratio: .99 });
    const dimensions = await control.evaluate(e => ({
      width: e.getBoundingClientRect().width, height: e.getBoundingClientRect().height,
      overflow: Math.max(e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight),
    }));
    expect(dimensions.width, selector).toBeGreaterThanOrEqual(44);
    expect(dimensions.height, selector).toBeGreaterThanOrEqual(44);
    expect(dimensions.overflow, selector).toBeLessThanOrEqual(1);
  }
}

async function checkMap(page) {
  await expect(page.locator("#runMapBoard [data-node]")).toHaveCount(15);
  await expect(page.locator("#runMapBoard path")).toHaveCount(17);
  for (const layer of ["shadow", "curb", "grain", "center"])
    await expect(page.locator(`#runMapBoard .run-road-${layer} use`)).toHaveCount(17);
  await expect(page.locator('[data-node="bahrain"]')).toHaveAttribute("aria-current", "step");
  const map = await page.locator("#runMapBoard").evaluate(board => {
    const frame = board.getBoundingClientRect(), buttons = [...board.querySelectorAll("[data-node]")];
    const rects = new Map(buttons.map(b => [b.dataset.node, b.getBoundingClientRect()]));
    const hits = [...rects.values()];
    return {
      columns: new Set(buttons.map(b => b.style.left)).size,
      horizontalOnly: board.parentElement.scrollWidth >= board.parentElement.clientWidth * 2 &&
        board.parentElement.scrollHeight <= board.parentElement.clientHeight + 1,
      clipped: buttons.filter(b => {
        const r = rects.get(b.dataset.node);
        return r.left < frame.left - 1 || r.right > frame.right + 1 || r.top < frame.top - 1 || r.bottom > frame.bottom + 1 ||
          r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1;
      }).map(b => b.dataset.node),
      overlaps: hits.some((a, i) => hits.slice(i + 1).some(b =>
        a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1,
      )),
      misaligned: [...board.querySelectorAll("path")].flatMap(path => {
        const { from, to } = path.dataset;
        return [from, to].filter((id, i) => {
          const r = rects.get(id);
          const point = path.getPointAtLength(i ? path.getTotalLength() : 0).matrixTransform(path.getScreenCTM());
          return Math.hypot(point.x - (r.left + r.width / 2), point.y - (r.top + r.height / 2)) > 2;
        });
      }),
    };
  });
  expect(map).toEqual({ columns: 7, horizontalOnly: true, clipped: [], overlaps: false, misaligned: [] });
}

for (const [width, height] of viewports) {
  test(`One-Screen: Teamgalerie, horizontale Karte und Tabs passen bei ${width} × ${height}`, async ({ page }, info) => {
    const mobileShot = info.project.name === "mobile-chromium" && width === 393 && height === 852;
    const desktopShot = info.project.name === "chromium" && width === 1920 && height === 1080;
    const landscapeShot = width === 740 && info.project.name === "mobile-chromium";
    async function shot(name, capture = mobileShot || landscapeShot) {
      if (capture) await page.screenshot({ path: info.outputPath(name + ".png"), scale: "css" });
    }
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("play.html");
    if (width > height && height <= 430) {
      await shot("menu");
      await page.locator("#openSettings").click();
      await page.locator("#quality").selectOption("medium");
      await page.locator("#steeringSensitivity").press("ArrowLeft");
      await expect(page.locator("#steeringSensitivity")).toHaveValue("95");
      await expect(page.locator("#raceSettings")).toBeInViewport({ ratio: .99 });
      await shot("settings");
      await page.locator("#closeSettings").click();
      await expect(page.locator("#raceSettings")).toBeHidden();
    }
    await page.locator("#openCampaign").click();
    await documentFits(page, "#runSetup");
    for (const tab of ["journey", "results", "save"])
      await visibleControls(page, ['[data-run-tab="' + tab + '"]']);
    if (width === 393 || width === 568) {
      await page.locator("#runHelp").press("Enter");
      await expect(page.locator("#runInfoDialog")).toContainText("P10 → P8 → P5 → P1");
      await page.keyboard.press("Escape");
      await expect(page.locator("#runHelp")).toBeFocused();
    }
    await expect(page.locator("#runTeamGallery button")).toHaveCount(13);
    await expect(page.locator("#runTeamGallery [data-locked=true]")).toHaveCount(12);
    await expect(page.locator("#runTeamStage")).toBeInViewport({ ratio: 1 });
    await expect.poll(() => page.locator("#runTeamStage .campaign-car").evaluate(image => {
      const art = image.getBoundingClientRect(), stage = image.parentElement.getBoundingClientRect();
      return image.complete && image.naturalWidth > 0 && art.left >= stage.left && art.right <= stage.right &&
        art.top >= stage.top && art.bottom <= stage.bottom;
    })).toBe(true);
    const gallery = await page.locator("#runTeamGallery button").evaluateAll(buttons => {
      const top = document.getElementById("runTeamTitle").getBoundingClientRect().bottom;
      const bottom = document.getElementById("runTeamInfo").getBoundingClientRect().top;
      return buttons.every(button => {
        const hit = button.getBoundingClientRect();
        return hit.width >= 44 && hit.height >= 44 && hit.top >= top - 1 && hit.bottom <= bottom + 1;
      });
    });
    expect(gallery).toBe(true);
    await visibleControls(page, ["#runChooseDriver", "#runTeamInfo"]);
    await shot("overworld-team-mobil");
    await shot("overworld-team-desktop", desktopShot);
    await page.locator("#runTeamGallery button").nth(1).press("Enter");
    await expect(page.locator("#runChooseDriver")).toBeDisabled();
    await expect(page.locator("#runTeams")).toHaveAttribute("data-locked", "true");
    await shot("overworld-team-gesperrt-mobil");
    await page.locator("#runTeamInfo").click();
    await expect(page.locator("#runInfoDialog")).toBeInViewport({ ratio: .99 });
    await page.keyboard.press("Escape");
    await expect(page.locator("#runTeamInfo")).toBeFocused();
    await page.locator("#runTeamGallery button").first().click();
    await page.locator("#runChooseDriver").click();

    await documentFits(page, "#runDriverStep");
    await expect(page.locator("#runSetup")).toBeHidden();
    await expect(page.locator("#runDrivers .run-profile-copy li")).toHaveCount(3);
    await visibleControls(page, ["#runPrevDriver", "#runNextDriver", "#runDriverInfo", "#runCreate"]);
    if (height >= 568) {
      await page.locator('#runDriverChoices [data-driver="campaign-veteran-001"]').click();
      await expect(page.locator("#runDrivers")).toContainText("Mika Hartmann");
      await expect.poll(() => page.locator("#runDrivers img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      await page.locator("#runDriverChoices button").first().click();
    }
    await page.locator("#runNextDriver").click();
    await page.locator("#runPrevDriver").click();
    await shot("02-fahrer-mobil");
    await page.locator("#runBackTeam").click();
    await documentFits(page, "#runSetup");
    await page.locator("#runChooseDriver").click();
    await page.locator("#runCreate").click();

    await documentFits(page, "#runAbilities");
    await expect(page.locator("#runAbilityOffers button")).toHaveCount(3);
    await visibleControls(page, ["#runConfirmAbility", "#runAbilityOffers button:nth-child(3)"]);
    await page.locator("#runAbilityOffers button").first().click();
    await expect(page.locator("#runAbilityOffers [aria-pressed=true]")).toHaveCount(1);
    const before = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).active, key);
    expect(before.startAbility).toBeNull();
    await shot("03-startfaehigkeit-mobil");
    await page.locator("#runConfirmAbility").click();

    await documentFits(page, "#runJourney");
    await checkMap(page);
    const background = await page.locator(".run-map-land").evaluate(el => getComputedStyle(el).backgroundImage);
    expect(background).toContain(new URL("./assets/campaign/overworld.svg", page.url()).href);
    const first = page.locator('[data-node="bahrain"]'), last = page.locator('[data-node="japan"]');
    const viewport = page.locator("#runMapViewport");
    const scroll = () => viewport.evaluate(e => e.scrollLeft);
    await expect(first).toBeFocused();
    await expect(first).toBeInViewport({ ratio: 1 });
    await visibleControls(page, ["#runMapPrevious", "#runMapNext"]);
    await shot("overworld-start-mobil");
    await shot("overworld-start-desktop", desktopShot);
    if (mobileShot || desktopShot) {
      await viewport.evaluate(area => {
        const station = area.querySelector('[data-node="england"]');
        area.scrollLeft = parseFloat(station.style.left) - area.clientWidth * .66;
      });
      await shot(mobileShot ? "overworld-mitte-mobil" : "overworld-mitte-desktop", true);
      await viewport.press("Home");
    }
    const beforeInspect = await page.evaluate(key => localStorage.getItem(key), key);
    if (height >= 568) {
      await visibleControls(page, ["#runMapLocate", "#runStages button:first-child", "#runStages button:last-child"]);
      await page.locator("#runStages button").last().click();
      await expect(last).toBeInViewport({ ratio: 1 });
      await expect(page.locator("#runStationDialog")).toBeHidden();
      await page.locator("#runMapLocate").click();
      await expect(first).toBeFocused();
      await expect.poll(scroll).toBe(0);
    }
    await first.click();
    await expect(page.locator("#runStationDialog")).toContainText("Bahrain Grand Prix");
    await expect(page.locator("#runStationAction")).toHaveText("Rennwochenende öffnen");
    await expect(page.locator("#runStationArt .circuit-map")).toBeVisible();
    await expect(page.locator("#runStationArt")).toContainText("3 Runden");
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(beforeInspect);
    await shot("overworld-station-mobil");
    await page.keyboard.press("Escape");
    await expect(first).toBeFocused();
    await page.locator("#runMapNext").click();
    await expect.poll(scroll).toBeGreaterThan(0);
    await viewport.press("End");
    await expect(last).toBeInViewport({ ratio: 1 });
    await shot("overworld-finale-mobil");
    await shot("overworld-finale-desktop", desktopShot);
    await expect(page.locator('[data-node="japan"]')).toHaveAttribute("data-playable", "false");
    await last.click();
    await expect(page.locator("#runStationDialog")).toContainText("Nur Platz 1");
    await expect(page.locator("#runStationAction")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(last).toBeFocused();
    await documentFits(page, "#runJourney");
    if (mobileShot) {
      await page.setViewportSize({ width: 844, height: 390 });
      await checkMap(page);
      await documentFits(page, "#runJourney");
      await page.setViewportSize({ width, height });
    }
    await page.reload();
    await expect(first).toBeInViewport({ ratio: 1 });
    await expect.poll(scroll).toBe(0);

    await page.evaluate(({ key, historical }) => localStorage.setItem(key, JSON.stringify(historical)), { key, historical });
    const raw = await page.evaluate(key => localStorage.getItem(key), key);
    await page.reload();
    await expect(page.locator("#runOutcomeTitle")).toBeVisible();
    await expect(page.locator('#runMapBoard [aria-current="step"]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#runMapBoard .run-road-curb .is-chosen")).toHaveCount(historical.active.route.length - 1);
    await documentFits(page, "#runJourney");
    await page.locator('[data-run-tab="results"]').click();
    await documentFits(page, "#runResultsView");
    await expect(page.locator("#runArchive .run-result-card")).toHaveCount(4);
    await expect(page.locator(".run-finish").last()).toHaveText("P1");
    await shot("05-ergebnisse-mobil");
    await page.locator("#runArchive .run-result-card button").first().click();
    await expect(page.locator("#campaignResultDialog")).toBeInViewport({ ratio: .99 });
    await expect(page.locator('[data-archive-rows="race"] tr')).toHaveCount(13);
    await shot("08-dialog-mobil");
    if (width > height && height <= 430) {
      await page.locator("#archive-tab-qualifying").click();
      await expect(page.locator("#archive-tab-qualifying")).toHaveAttribute("aria-selected", "true");
      await shot("qualifying");
      await page.locator("#archive-tab-race").click();
      const lastRow = page.locator('[data-archive-rows="race"] tr').last();
      await lastRow.scrollIntoViewIfNeeded();
      await expect(lastRow).toBeInViewport();
    }
    await page.keyboard.press("Escape");
    await expect(page.locator("#campaignResultDialog")).toBeHidden();

    await page.locator('[data-run-tab="save"]').click();
    await documentFits(page, "#runSaveView");
    await visibleControls(page, ["#runSave", "#runImportOpen", "#runExport", "#runReset", "#openPreviousCampaign"]);
    await shot("06-spielstand-mobil");
    await page.locator("#runReset").click();
    await expect(page.locator("#runRestartDialog")).toBeInViewport({ ratio: .99 });
    await page.keyboard.press("Escape");
    await page.locator('[data-run-tab="journey"]').click();
    await documentFits(page, "#runJourney");
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(raw);
  });
}

test("One-Screen: Ziehen und Wischen bewegen die Karte ohne eine Station zu öffnen", async ({ page, browserName }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("run.html");
  await page.locator("#runChooseDriver").click();
  await page.locator("#runCreate").click();
  await page.locator("#runAbilityOffers button").first().click();
  await page.locator("#runConfirmAbility").click();
  const state = () => page.evaluate(key => localStorage.getItem(key), key);
  const before = await state();
  const first = page.locator('[data-node="bahrain"]');
  const bounds = await first.boundingBox();
  const x = Math.round(bounds.x + bounds.width * .7), y = Math.round(bounds.y + bounds.height / 2);
  const viewport = page.locator("#runMapViewport");
  const scroll = () => viewport.evaluate(e => e.scrollLeft);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 70, y, { steps: 7 });
  await page.mouse.up();
  await expect.poll(scroll).toBeGreaterThan(30);
  await expect(page.locator("#runStationDialog")).toBeHidden();
  expect(await state()).toBe(before);

  if (browserName === "chromium" && info.project.use.hasTouch) {
    await viewport.press("Home");
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y, id: 1 }] });
    await touch("touchStart", x);
    for (let i = 1; i <= 8; i++) await touch("touchMove", x - i * 10);
    await touch("touchEnd");
    await expect.poll(scroll).toBeGreaterThan(10);
    await expect(page.locator("#runStationDialog")).toBeHidden();
    expect(await state()).toBe(before);
  }
  await documentFits(page, "#runJourney");
});

test("One-Screen: Kampagne wird nach einem Browserneustart unverändert fortgesetzt", async ({ browser, baseURL }, info) => {
  // WebKit's Linux launcher can reject arguments with localized path names.
  const profile = await mkdtemp(join(tmpdir(), "cgp-run-profile-"));
  const options = { ...info.project.use.launchOptions, viewport: { width: 390, height: 844 } };
  const start = () => browser.browserType().launchPersistentContext(profile, options);
  let context;
  try {
    context = await start();
    let [page] = context.pages();
    await page.goto(new URL("play.html", baseURL).href);
    await page.locator("#openCampaign").click();
    await page.locator("#runChooseDriver").click();
    await page.locator("#runCreate").click();
    await page.locator("#runAbilityOffers button").first().click();
    await page.locator("#runConfirmAbility").click();
    const raw = await page.evaluate(key => localStorage.getItem(key), key);
    await context.close();
    context = await start();
    [page] = context.pages();
    await page.goto(new URL("play.html", baseURL).href);
    await page.getByRole("button", { name: "Kampagne fortsetzen" }).click();
    await documentFits(page, "#runJourney");
    await checkMap(page);
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(raw);
  } finally {
    try { await context?.close(); }
    finally { await rm(profile, { recursive: true, force: true }); }
  }
});
