import { expect } from "@playwright/test";

export async function selectRunDriver(page, id) {
  const profile = page.locator("#runDrivers");
  await expect(profile).toBeVisible();
  for (let i = 0; i < 3; i++) {
    if (await profile.getAttribute("data-driver") === id) return;
    await page.locator("#runNextDriver").click();
  }
  await expect(profile).toHaveAttribute("data-driver", id);
}

export async function confirmFirstRunAbility(page) {
  await page.locator("#runAbilityOffers button").first().click();
  await page.locator("#runConfirmAbility").click();
}

export async function enterRunStation(page, id) {
  await page.locator(`[data-node="${id}"]`).click();
  await expect(page.locator("#runStationDialog")).toBeVisible();
  await page.locator("#runStationAction").click();
}
