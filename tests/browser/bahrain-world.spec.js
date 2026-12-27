import { driveButton, selectRaceOption } from "../helpers/racing-menu.js";
import { pilotPit } from "../helpers/pitlane-browser.js";
import { test, expect } from "@playwright/test";
import { capture3D, selectDriveSetting, switchToTopDown } from "../helpers/arcade-browser.js";
import { pilotRace } from "../helpers/arcade-race-browser.js";
test("Bahrain-Welt: echter Renderer, unveränderliche Eingabe und sicherer Wechsel zu bisherigen Strecken", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /THREE.WebGLProgram|Shader Error|VALIDATE_STATUS/.test(message.text())
    )
      errors.push(message.text());
  });
  await capture3D(page);
  await page.goto("race.html?track=bahrain");
  await expect(page.locator("#arcadeApp")).toHaveAttribute(
    "data-rendering",
    "3d",
  );
  await selectDriveSetting(page, "quality", "low");
  await page.clock.runFor(32);
  const result = await page.evaluate(() => {
    const s = structuredClone(__driveSnapshot),
      before = JSON.stringify(s),
      freeze = (o) => {
        if (!o || typeof o !== "object" || Object.isFrozen(o)) return;
        Object.values(o).forEach(freeze);
        Object.freeze(o);
      };
    freeze(s);
    for (let i = 0; i < 12; i++)
      __inspect3D.draw(s, s.race.playerTeam, false, 1 / 60);
    return {
      same: before === JSON.stringify(s),
      diag: __inspect3D.diagnostics(),
      glError: document
        .getElementById("arcadeCanvas")
        .getContext("webgl2")
        .getError(),
    };
  });
  expect(result.same).toBe(true);
  expect(result.glError).toBe(0);
  expect(result.diag.world.assets).toBe(22);
  expect(result.diag.world.room.id).toBe("motorsport-bedroom");
  expect(result.diag.world.room.furniture).toBe(6);
  expect(result.diag.world.passage.clearHeight).toBe(26);
  expect(result.diag.world.tunnelClearHeight).toBe(22);
  expect(result.diag.world.tunnelHalfWidth).toBe(32);
  expect(result.diag.drawCalls).toBeLessThan(190);
  expect(result.diag.triangles).toBeLessThan(90000);
  await selectRaceOption(page, "track", "luxembourg");
  await page.clock.runFor(32);
  const luxembourg = await page.evaluate(() => __inspect3D.diagnostics().world);
  expect(luxembourg.theme).toBe("luxembourg");
  expect(luxembourg.area).toBe("wood");
  expect(luxembourg.passages.map((passage) => passage.type)).toContain(
    "woodBridge",
  );
  await selectRaceOption(page, "track", "bahrain");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __inspect3D.diagnostics().world.theme)).toBe(
    "carpet-desert",
  );
  expect(errors).toEqual([]);
});
test("Bahrain-Welt: vollständiges Standardrennen mit 13 echten Fahrzeugen und drei Runden", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await capture3D(page, { renderEvery: 90, observeFleet: true });
  await page.addInitScript(() =>
    localStorage.setItem("carpet_gp_v072", "bahrain-classic-sentinel"),
  );
  await page.goto("race.html?track=bahrain");
  await expect(page.locator("#arcadeApp")).toHaveAttribute(
    "data-rendering",
    "3d",
  );
  await selectDriveSetting(page, "quality", "low");
  await driveButton(page);
  await page.evaluate(pilotRace);
  for (let i = 0; i < 550; i++) {
    await page.clock.runFor(1000);
    if (await page.evaluate(() => __driveSnapshot.race.phase === "finished"))
      break;
  }
  const result = await page.evaluate(() => ({
    race: __driveSnapshot.race,
    timing: __driveSnapshot.timing,
    classic: localStorage.getItem("carpet_gp_v072"),
    pov: localStorage.getItem("carpet_gp_pov_game_v1"),
  }));
  expect(result.race.phase).toBe("finished");
  expect(result.race.finished).toBe(13);
  expect(result.race.standings).toHaveLength(13);
  expect(result.race.laps).toBe(3);
  expect(result.timing.completed).toBe(3);
  expect(result.timing.invalid).toBe(false);
  expect(result.classic).toBe("bahrain-classic-sentinel");
  expect(result.pov).toBeNull();
  expect(errors).toEqual([]);
});
test("Bahrain-Welt: vollständig offline mit 3D, mobilen Abmessungen und sicherem 2D-Rückfall", async ({
  page,
  context,
}) => {
  await capture3D(page);
  const requests = [];
  page.on("request", (r) => {
    if (r.url().startsWith("http")) requests.push(r.url());
  });
  await page.goto("__arcade_race_offline__/index.html?track=bahrain");
  await expect(page.locator("#arcadeApp")).toHaveAttribute(
    "data-rendering",
    "3d",
  );
  await context.setOffline(true);
  await selectDriveSetting(page, "quality", "low");
  await page.clock.runFor(32);
  expect(await page.evaluate(() => __inspect3D.diagnostics().world.theme)).toBe(
    "carpet-desert",
  );
  await driveButton(page);
  await page.keyboard.down("w");
  await page.clock.runFor(5000);
  await page.keyboard.up("w");
  expect(
    await page.evaluate(() => __driveSnapshot.race.elapsed),
  ).toBeGreaterThan(1);
  await switchToTopDown(page);
  await expect(page.locator("#arcadeApp")).toHaveAttribute(
    "data-rendering",
    "2d",
  );
  expect(requests).toHaveLength(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Bahrain-Welt: fährt per Tastatur durch Unterbett und offene Boxengasse mit gültiger Zielwertung", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await capture3D(page, { renderEvery: 90 });
  await page.goto("arcade3d.html?track=bahrain");
  await expect(page.locator("#arcadeApp")).toHaveAttribute(
    "data-rendering",
    "3d",
  );
  await selectDriveSetting(page, "quality", "low");
  await driveButton(page);
  await page.evaluate(pilotPit);
  for (let i = 0; i < 600; i++) {
    await page.clock.runFor(250);
    if (await page.evaluate(() => __pitDrive.done)) break;
  }
  const result = await page.evaluate(() => ({
    drive: __pitDrive,
    timing: __driveSnapshot.timing,
    contacts: __driveSnapshot.contacts,
    car: __driveSnapshot.car,
  }));
  expect(result.drive.done).toBe(true);
  expect(result.timing.completed).toBe(1);
  expect(result.timing.lastLap.valid).toBe(true);
  expect(result.contacts).toBe(0);
  expect(result.car.hitWall).toBe(false);
  expect(errors).toEqual([]);
});

test("Bahrain-Welt: Asphalt und rote Randsteine bleiben nach Grafikwechsel sichtbar", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {
    if (m.type() === "error") errors.push(m.text());
  });
  await capture3D(page);
  await page.goto("race.html?track=bahrain&team=t13");
  await page.clock.runFor(64);
  const frames = await page.evaluate(() => {
    const gl = document.querySelector("#arcadeCanvas").getContext("webgl2");
    const surface = CGPArcade.Surface.create(CGPArcadeData.tracks.bahrain);
    const p = surface.at(surface.g.len * 0.12);
    const snapshot = {
      ...__driveSnapshot, visibleEntries: [], paused: true,
      visual: { ...__driveSnapshot.visual, x: p.x, y: p.y, heading: p.ang },
    };
    return ["auto", "low", "auto"].map(quality => {
      __inspect3D.setQuality(quality);
      __inspect3D.draw(snapshot, "t13");
      // Read the actual framebuffer below the horizon, before composition of the HUD.
      const w = gl.drawingBufferWidth, h = Math.floor(gl.drawingBufferHeight * 0.62);
      const pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let road = 0, paint = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
        if (b >= r && g > 40 && g < 150 && b - r < 50) road++;
        if (r > 140 && r > 2 * g && r > 2 * b) paint++;
      }
      return { road: road / (w * h), paint: paint / (w * h), error: gl.getError() };
    });
  });
  for (const frame of frames) {
    expect(frame.error).toBe(0);
    expect(frame.road).toBeGreaterThan(0.1);
    expect(frame.paint).toBeGreaterThan(0.001);
  }
  expect(errors).toEqual([]);
});

test("Bahrain-Welt: die Unterlage scheint bei Kamerabewegung nicht durch den Asphalt", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 648 });
  await capture3D(page, { reviewCamera: true });
  await page.goto("race.html?new=single&team=t13&quality=auto");
  await page.clock.runFor(64);
  const frames = await page.evaluate(() => {
    const gl = document.querySelector("#arcadeCanvas").getContext("webgl2");
    const surface = CGPArcade.Surface.create(CGPArcadeData.tracks.bahrain);
    const underlay = __reviewScene.getObjectByName("carpet-edge-ink").material;
    const original = underlay.color.clone();
    // In this bend the central strip below the horizon is entirely inside
    // the road. Only the hidden outline changes colour between the renders.
    const width = Math.floor(gl.drawingBufferWidth * 0.2);
    const height = Math.floor(gl.drawingBufferHeight * 0.55);
    const x = Math.floor(gl.drawingBufferWidth * 0.4);
    try {
      return [185, 225, 255].map(distance => {
        const p = surface.at(distance);
        const snapshot = {
          ...__driveSnapshot, visibleEntries: [], paused: true,
          visual: { ...__driveSnapshot.visual, x: p.x, y: p.y, heading: p.ang,
            speed: 103, longitudinalSpeed: 103 },
        };
        function capture(color) {
          underlay.color.set(color);
          __inspect3D.draw(snapshot, "t13");
          const pixels = new Uint8Array(width * height * 4);
          gl.readPixels(x, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          return pixels;
        }
        const dark = capture(0x000000), bright = capture(0xffffff);
        let leaks = 0;
        for (let i = 0; i < dark.length; i += 4)
          if (bright[i] - dark[i] > 2) leaks++;
        return { distance, leaks, error: gl.getError() };
      });
    } finally {
      underlay.color.copy(original);
    }
  });
  for (const frame of frames) {
    expect(frame.error).toBe(0);
    expect(frame.leaks, "Streckenposition " + frame.distance).toBe(0);
  }
});

test("Bahrain-Welt: doppelte Bodenwelle mit geschlossener Böschung", async ({ page },info) => {
  await capture3D(page,{reviewCamera:true});
  await page.goto("race.html?track=bahrain");
  await page.clock.runFor(64);
  const height=await page.evaluate(()=>{
    globalThis.__reviewDetail={position:[525,18,699],target:[450,3,565]};
    __inspect3D.draw(__driveSnapshot,__driveSnapshot.race.playerTeam,false,1/60);
    const banks=__reviewScene.getObjectByName("sand-banks");
    banks.geometry.computeBoundingBox();
    const track=CGPArcade.TrackCatalog.get("bahrain");
    const legacy=CGPArcade.RaceWeekend.create(track,{circuit:3,landscape:0});
    const restored=CGPArcade.RaceWeekend.restore(legacy.exportState());
    const current=CGPArcade.RaceWeekend.create(track);
    return {
      banks:banks.geometry.boundingBox.max.y,
      legacy:restored.surface.bridge.heightAt(1595),
      road:current.surface.bridge.heightAt(1595),
    };
  });
  expect(height.legacy).toBeCloseTo(5.3);
  expect(height.road).toBeCloseTo(6.1);
  expect(height.banks).toBeCloseTo(height.road);
  await page.locator("#arcadeCanvas").screenshot({
    path:info.outputPath("dunes.png"),
    style:"body *:not(#arcadeCanvas) { visibility: hidden } #arcadeCanvas { visibility: visible }",
  });
});
