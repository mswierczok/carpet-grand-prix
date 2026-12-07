import {expect} from '@playwright/test';

// Explicit browser-player decision, never an automatic production reward.
// These lifecycle tests create new runs; old Format-1 saves have no reward.
export async function choosePendingWorkshop(page,stat='grip') {
 const run=await page.evaluate(()=>JSON.parse(localStorage.getItem('carpet_gp_roguelite_run_v1')).active);
 const pending=run.version===2&&run.teamAbility.id==='workshop-miracle'&&run.status==='active'&&
  run.campaign.completed.some(record=>!run.teamAbility.state.workshop.some(choice=>choice.trackId===record.trackId));
 if(!pending)return;
 await expect(page.locator('[data-workshop-stat]')).toHaveCount(3);
 await expect(page.locator('[data-node="event-a"]')).toHaveAttribute("data-playable", "false");
 await page.locator(`[data-workshop-stat="${stat}"]`).click();
 await expect(page.locator('[data-workshop-stat]')).toHaveCount(0);
 const updated=await page.evaluate(()=>JSON.parse(localStorage.getItem('carpet_gp_roguelite_run_v1')).active);
 expect(updated.teamAbility.state.workshop).toEqual([{trackId:'bahrain',stat}]);
 expect(updated.campaign.completed).toEqual(run.campaign.completed);
}
