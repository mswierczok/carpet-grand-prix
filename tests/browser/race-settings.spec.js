import { selectRunDriver, confirmFirstRunAbility, enterRunStation } from "../helpers/run-selector.js";
import { openLegacySettings } from "../helpers/racing-menu.js";
import { driveButton, pauseControl, raceAction } from "../helpers/racing-menu.js";
import { test, expect } from "@playwright/test";
import { capture2D } from "../helpers/arcade-browser.js";

async function openRace(page, offline = false) {
  await capture2D(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : original.call(this, type, ...args);
    };
    let controls;
    Object.defineProperty(CGPArcade, "Controls", { configurable: true,
      get: () => controls, set(value) {
        controls = { ...value, attach(...args) {
          const real = value.attach(...args);
          return { ...real, read() { return globalThis.__input = real.read(); } };
        } };
      } });
    localStorage.setItem("carpet_gp_v072", "settings-classic-sentinel");
  });
  await page.goto(offline ? "__arcade_race_offline__/index.html" : "race.html");
  await page.clock.runFor(32);
}
const neutral = { throttle: 0, brake: 0, steer: 0 };

async function setSensitivity(page, value) {
  const slider = page.getByRole("slider", { name: /Lenkempfindlichkeit/ });
  await slider.focus();
  await page.keyboard.press("Home");
  for (let n = 40; n < value; n += 5) await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue(String(value));
  await expect(page.locator("#steeringSensitivityValue")).toHaveText(`${value} %`);
}

test("Lenkempfindlichkeit: sanfte Tastaturtipps, voller Einschlag, sofortige Freigabe und Richtungswechsel", async ({ page }) => {
  await openRace(page);
  async function sample(value) {
    await openLegacySettings(page, "settings");
    await setSensitivity(page, value);
    await page.locator("#closeSettings").click();
    await driveButton(page);
    await page.clock.runFor(3200);
    await page.keyboard.down("w");
    await page.clock.runFor(800);
    await page.keyboard.down("d");
    await page.clock.runFor(60);
    return page.evaluate(() => ({ input: __input, steering: __driveSnapshot.car.steering }));
  }
  const direct = await sample(100);
  expect(direct.input.steer).toBe(1);
  await page.keyboard.up("d"); await page.keyboard.up("w");
  await page.goto("race.html"); await page.clock.runFor(32);
  const gentle = await sample(40);
  expect(gentle.input.throttle).toBe(1);
  expect(gentle.input.steer).toBeGreaterThan(0);
  expect(gentle.input.steer).toBeLessThan(0.25);
  expect(gentle.steering).toBeGreaterThan(0);
  expect(gentle.steering).toBeLessThan(direct.steering * 0.5);
  await page.clock.runFor(300);
  expect(await page.evaluate(() => __input.steer)).toBe(1);
  // Release and press again between frames must start a fresh gentle tap.
  await page.keyboard.up("d"); await page.keyboard.down("d");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input.steer)).toBeLessThan(0.15);
  await page.keyboard.up("d"); await page.keyboard.down("a");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input.steer)).toBeLessThan(0);
  await page.keyboard.down("d"); await page.clock.runFor(32);
  expect(await page.evaluate(() => __input.steer)).toBe(0);
  await page.keyboard.up("a"); await page.keyboard.up("d"); await page.keyboard.up("w");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  await openLegacySettings(page, "settings");
  await expect(page.locator("#steeringSensitivity")).toBeEnabled();
  await setSensitivity(page, 70);
  await page.clock.runFor(200);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
});

async function enterFirstCampaignRace(page) {
  await page.locator("#openCampaign").click();
  await page.locator("#runChooseDriver").click();
  await selectRunDriver(page, "d012");
  await page.locator("#runCreate").click();
  await confirmFirstRunAbility(page);
  await enterRunStation(page, "bahrain");
  await expect(page.locator("#startQualifying")).toBeVisible();
  await page.clock.runFor(32);
}

test("Lenkempfindlichkeit: Hauptmenü, Rennen, Neuladen und alte Speicher bleiben kompatibel", async ({ page }, info) => {
  await openRace(page);
  await page.goto("play.html");
  await openLegacySettings(page, "settings");
  await setSensitivity(page, 60);
  await page.screenshot({ path: info.outputPath("steering-settings.png") });
  await page.locator("#closeSettings").click();
  await page.reload();
  await openLegacySettings(page, "settings");
  await expect(page.locator("#steeringSensitivity")).toHaveValue("60");
  await page.locator("#closeSettings").click();
  await enterFirstCampaignRace(page);
  await expect(page.locator("#steeringSensitivity")).toHaveValue("60");
  await openLegacySettings(page, "settings"); await setSensitivity(page, 75);
  await page.locator("#closeSettings").click(); await page.reload(); await page.clock.runFor(32);
  await expect(page.locator("#steeringSensitivity")).toHaveValue("75");
  await page.goto("play.html");
  await openLegacySettings(page, "settings");
  await expect(page.locator("#steeringSensitivity")).toHaveValue("75");
  expect(await page.evaluate(() => localStorage.getItem("carpet_gp_v072"))).toBe("settings-classic-sentinel");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("Lenkempfindlichkeit: verweigerter Speicher erhält die Auswahl beim Start und für die laufende Fahrt", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "carpet_gp_pov_preferences_v1") throw new DOMException("Quota", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await openRace(page);
  await page.goto("play.html"); await openLegacySettings(page, "settings");
  await setSensitivity(page, 65);
  await expect(page.locator("#menuPreferenceNote")).toContainText("nicht gespeichert");
  await page.locator("#closeSettings").click();
  await enterFirstCampaignRace(page);
  await expect(page.locator("#steeringSensitivity")).toHaveValue("65");
  await openLegacySettings(page, "settings"); await setSensitivity(page, 40);
  await expect(page.locator("#preferencesNote")).toContainText("nicht gespeichert");
  await page.locator("#closeSettings").click();
  await page.locator("#startQualifying").click();
  await page.keyboard.down("d"); await page.clock.runFor(60);
  const steer = await page.evaluate(() => __input.steer);
  expect(steer).toBeGreaterThan(0); expect(steer).toBeLessThan(0.25);
  await page.keyboard.up("d");
});

test("Lenkempfindlichkeit: ein spätes Dialog-Schließereignis verwirft keine neue Lenktaste", async ({ page }) => {
  await page.addInitScript(() => {
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (type === "close" && this.id === "raceSettings")
        return add.call(this, type, event => setTimeout(() => listener.call(this, event), 80), options);
      return add.call(this, type, listener, options);
    };
  });
  await openRace(page);
  await openLegacySettings(page, "settings"); await setSensitivity(page, 40);
  await page.locator("#closeSettings").click();
  await page.keyboard.down("d"); await page.clock.runFor(120);
  const steer = await page.evaluate(() => __input.steer);
  expect(steer).toBeGreaterThan(0.25); expect(steer).toBeLessThan(0.5);
  await page.keyboard.up("d"); await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
});

test("Einstellungen: kompakter Dialog, Tastaturfokus, Pause und unveränderte Speicherung", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await openRace(page);
  const saved = await page.evaluate(() => ({ ...localStorage }));
  await expect(page.locator("#raceSettings")).not.toBeVisible();
  await expect(page.locator("#difficulty")).not.toBeVisible();
  await expect(page.locator(".bottom-panel #recover")).toHaveCount(0);
  await expect(page.locator("#raceSettings #recover")).toHaveCount(1);
  await expect(page.locator("#recover")).toBeHidden();
  await openLegacySettings(page, "settings");
  await expect(page.getByRole("dialog", { name: "Einstellungen" })).toBeVisible();
  await expect(page.locator("#closeSettings")).toBeFocused();
  await page.locator("#difficulty").selectOption("expert");
  await page.locator("#catchup").selectOption("off");
  await setSensitivity(page, 55);
  await page.keyboard.press("Escape");
  await expect(page.locator("#raceSettings")).not.toBeVisible();
  await expect(page.locator("#openSettings")).toBeFocused();
  await driveButton(page);
  await page.keyboard.down("w");
  await page.clock.runFor(3500);
  expect(await page.evaluate(() => __driveSnapshot.car.speed)).toBeGreaterThan(0);
  await openLegacySettings(page, "settings");
  await page.clock.runFor(32);
  const stopped = await page.evaluate(() => __driveSnapshot);
  expect(stopped.paused).toBe(true);
  await expect(page.locator("#difficulty")).toBeDisabled();
  await expect(page.locator("#catchup")).toBeDisabled();
  await page.keyboard.press("p");
  await page.keyboard.press("r");
  await page.keyboard.down("d");
  await page.clock.runFor(400);
  expect(await page.evaluate(() => __driveSnapshot.entries)).toEqual(stopped.entries);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  await page.keyboard.up("w"); await page.keyboard.up("d");
  await page.locator("#closeSettings").click();
  await expect(pauseControl(page)).toHaveText("Fortsetzen");
  await raceAction(page, "recover");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __driveSnapshot.car.speed)).toBe(0);
  await driveButton(page);
  await page.clock.runFor(400);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  expect(await page.evaluate(() => localStorage.getItem("carpet_gp_v072"))).toBe(saved.carpet_gp_v072);
  expect(errors).toEqual([]);
});

test("Einstellungen: offline bedienbar, mobil ohne Überbreite und Reset im Pausenmenü", async ({ page, context }, info) => {
  await openRace(page, true);
  await context.setOffline(true);
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await openLegacySettings(page, "settings");
  await page.locator("#difficulty").selectOption("hard");
  await page.locator("#catchup").selectOption("off");
  await setSensitivity(page, 55);
  await page.screenshot({ path: info.outputPath("settings.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#closeSettings").click();
  await driveButton(page);
  await page.clock.runFor(3200);
  await page.locator(".drive-view").scrollIntoViewIfNeeded();
  await openLegacySettings(page, "home");
  const bounds = await page.locator("#recover").boundingBox();
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(await page.evaluate(() => innerHeight));
  await raceAction(page, "recover");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __driveSnapshot.car.speed)).toBe(0);
  expect(requests).toEqual([]);
});

test("Touch: Gas und Lenken gleichzeitig, Loslassen außerhalb, Abbruch und erneutes Anfahren", async ({ page, context, isMobile }) => {
  test.skip(!isMobile, "Echte Mehrfingereingabe im Mobilprojekt");
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await openRace(page);
  await driveButton(page);
  await page.clock.runFor(3200);
  await page.locator(".touch-controls").scrollIntoViewIfNeeded();
  const point = async (selector, id) => {
    const b = await page.locator(selector).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const gas = await point('[data-drive="throttle"]', 1),
    left = await point('[data-drive="left"]', 2),
    cdp = await context.newCDPSession(page),
    send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [gas]);
  await send("touchStart", [gas, left]);
  await page.clock.runFor(700);
  expect(await page.evaluate(() => __input)).toEqual({ throttle: 1, brake: 0, steer: -1 });
  expect(await page.evaluate(() => __driveSnapshot.car.speed)).toBeGreaterThan(0);
  await send("touchEnd", [left]);
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual({ throttle: 1, brake: 0, steer: 0 });
  await send("touchMove", [{ ...gas, y: gas.y - 110 }]);
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input.throttle)).toBe(1);
  await send("touchEnd", []);
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  await send("touchStart", [gas, left]);
  await send("touchCancel", []);
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  await expect(page.locator(".is-held")).toHaveCount(0);
  await send("touchStart", [gas]);
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input.throttle)).toBe(1);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await send("touchEnd", []);
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  await expect(pauseControl(page)).toHaveText("Fortsetzen");
  await driveButton(page);
  await page.locator(".touch-controls").scrollIntoViewIfNeeded();
  const again = await point('[data-drive="throttle"]', 3);
  await send("touchStart", [again]);
  await page.clock.runFor(100);
  expect(await page.evaluate(() => __input.throttle)).toBe(1);
  await send("touchEnd", []);
  await openLegacySettings(page, "settings");
  await setSensitivity(page, 40);
  await page.locator("#closeSettings").click();
  await page.locator(".touch-controls").scrollIntoViewIfNeeded();
  const softGas = await point('[data-drive="throttle"]', 4),
    softLeft = await point('[data-drive="left"]', 5);
  await send("touchStart", [softGas, softLeft]);
  await page.clock.runFor(60);
  const soft = await page.evaluate(() => __input);
  expect(soft.throttle).toBe(1);
  expect(soft.steer).toBeLessThan(0);
  expect(soft.steer).toBeGreaterThan(-0.25);
  await page.clock.runFor(300);
  expect(await page.evaluate(() => __input.steer)).toBe(-1);
  await send("touchCancel", []); await page.clock.runFor(32);
  expect(await page.evaluate(() => __input)).toEqual(neutral);
  expect(await page.locator(".drive-view").evaluate(node => ({
    selection: getComputedStyle(node).userSelect,
    gesture: getComputedStyle(node).touchAction,
    contextBlocked: !node.dispatchEvent(new Event("contextmenu", { bubbles: true, cancelable: true })),
    selectionBlocked: !node.dispatchEvent(new Event("selectstart", { bubbles: true, cancelable: true })),
    selected: String(getSelection()),
  }))).toEqual({ selection: "none", gesture: "none", contextBlocked: true, selectionBlocked: true, selected: "" });
  expect(errors).toEqual([]);
});
