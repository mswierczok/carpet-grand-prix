import { test, expect } from "@playwright/test";
import { capture3D } from "../helpers/arcade-browser.js";

test("Kanada · eine gemeinsame Spiegelung an der Furt mit Qualitätswechsel und Cache", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({width: 480, height: 270});
  await capture3D(page, {reviewCamera: true});
  await page.goto("race.html?new=single&team=t13&track=canada&quality=medium");
  await page.clock.runFor(64);
  const samples = await page.evaluate(() => {
    const scene = __reviewScene, water = scene.getObjectByName("shallow-water");
    const road = CGPArcade.RaceWeekend.create(CGPArcadeData.tracks.canada).surface;
    const review = structuredClone(__driveSnapshot);
    const gl = document.querySelector("#arcadeCanvas").getContext("webgl2");
    let passes;
    scene.onBeforeRender = (renderer, scene, camera) => {
      if (camera.position.y < road.ford.level) {
        const target = renderer.getRenderTarget();
        passes.push([target.width, target.height, water.visible]);
      }
    };
    function frame(s, quality) {
      if (quality) __inspect3D.setQuality(quality);
      const p = road.at(s);
      Object.assign(review.visual, {s, x:p.x, y:p.y, heading:p.ang, elevation:road.bridge.heightAt(s)});
      __inspect3D.resetCamera();
      passes = [];
      __inspect3D.draw(review, review.race.playerTeam, false, 1/30);
      if (gl.getError()) throw Error("WebGL-Fehler");
      return passes;
    }
    return [frame(1600), frame(1600), frame(1600,"high"), frame(1600,"low"), frame(0,"medium")];
  });
  expect(samples).toEqual([[[256,256,false]], [], [[512,512,false]], [], []]);
});
