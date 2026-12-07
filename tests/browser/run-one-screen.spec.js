import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const key = "carpet_gp_roguelite_run_v1";
const historical = JSON.parse(readFileSync(new URL("../fixtures/vehicle-performance-legacy-won-run.json", import.meta.url))).save;
const viewports = [
  [320, 568], [375, 667], [390, 844], [393, 852], [430, 932], [768, 1024],
  [1366, 768], [1920, 1080], [568, 320], [844, 390], [568, 270],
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
  await expect(page.locator('[data-node="bahrain"]')).toHaveAttribute("aria-current", "step");
  const map = await page.locator("#runMapBoard").evaluate(board => {
    const frame = board.getBoundingClientRect(), buttons = [...board.querySelectorAll("[data-node]")];
    const rects = new Map(buttons.map(b => [b.dataset.node, b.getBoundingClientRect()]));
    const hits = [...rects.values()];
    return {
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
  expect(map).toEqual({ clipped: [], overlaps: false, misaligned: [] });
}

for (const [width, height] of viewports) {
  test(`One-Screen: Auswahl, Kartenübersicht und Tabs passen bei ${width} × ${height}`, async ({ page }, info) => {
    const mobileShot = info.project.name === "mobile-chromium" && width === 390 && height === 844;
    const desktopShot = info.project.name === "chromium" && width === 1366 && height === 768;
    async function shot(name, capture = mobileShot) {
      if (capture) await page.screenshot({ path: info.outputPath(name + ".png"), scale: "css" });
    }
    await page.setViewportSize({ width, height });
    await page.goto("play.html");
    await page.locator("#openCampaign").click();
    await documentFits(page, "#runSetup");
    await expect(page.locator("#runTeams img")).toHaveCount(1);
    await visibleControls(page, ["#runPrevTeam", "#runNextTeam", "#runChooseDriver", "#runTeamInfo"]);
    await shot("01-team-mobil");
    await page.locator("#runNextTeam").press("ArrowRight");
    await expect(page.locator("#runChooseDriver")).toBeDisabled();
    await page.locator("#runTeamInfo").click();
    await expect(page.locator("#runInfoDialog")).toBeInViewport({ ratio: .99 });
    await page.keyboard.press("Escape");
    await expect(page.locator("#runTeamInfo")).toBeFocused();
    await page.locator("#runPrevTeam").click();
    await page.locator("#runChooseDriver").click();

    await documentFits(page, "#runDriverStep");
    await expect(page.locator("#runSetup")).toBeHidden();
    await expect(page.locator("#runDrivers .run-profile-copy li")).toHaveCount(3);
    await visibleControls(page, ["#runPrevDriver", "#runNextDriver", "#runDriverInfo", "#runCreate"]);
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
    await expect(page.locator('[data-node="bahrain"]')).toBeFocused();
    await expect(page.locator('[data-node="japan"]')).toHaveAttribute("data-playable", "false");
    await page.locator('[data-node="japan"]').click();
    await expect(page.locator("#runInfoDialog")).toContainText("Nur Platz 1");
    await page.keyboard.press("Escape");
    await expect(page.locator('[data-node="japan"]')).toBeFocused();
    await documentFits(page, "#runJourney");
    await shot("04-karte-mobil");
    await shot("07-karte-desktop", desktopShot);
    if (mobileShot) {
      await page.setViewportSize({ width: 844, height: 390 });
      await expect(page.locator("#runMapBoard")).toHaveAttribute("data-direction", "across");
      await checkMap(page);
      await documentFits(page, "#runJourney");
      await page.setViewportSize({ width, height });
      await expect(page.locator("#runMapBoard")).toHaveAttribute("data-direction", "up");
    }

    await page.evaluate(({ key, historical }) => localStorage.setItem(key, JSON.stringify(historical)), { key, historical });
    const raw = await page.evaluate(key => localStorage.getItem(key), key);
    await page.reload();
    await expect(page.locator("#runOutcomeTitle")).toBeVisible();
    await documentFits(page, "#runJourney");
    await page.locator('[data-run-tab="results"]').click();
    await documentFits(page, "#runResultsView");
    await expect(page.locator("#runArchive .run-result-card")).toHaveCount(4);
    await shot("05-ergebnisse-mobil");
    await page.locator("#runArchive .run-result-card button").first().click();
    await expect(page.locator("#campaignResultDialog")).toBeInViewport({ ratio: .99 });
    await expect(page.locator('[data-archive-rows="race"] tr')).toHaveCount(13);
    await shot("08-dialog-mobil");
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
