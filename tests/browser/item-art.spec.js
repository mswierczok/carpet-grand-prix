import {test,expect} from "@playwright/test";
test("Katalog zeigt 20 unterschiedliche lokale Gegenstände",async({page},info)=>{
  await page.goto("run.html");
  const paths=await page.evaluate(async()=>{
    const sheet=document.createElement("section");
    sheet.id="contact";
    sheet.style.cssText="position:fixed;inset:0 auto auto 0;background:#141d2e;color:#ffeeca;display:grid;grid-template-columns:repeat(4,1fr);padding:10px;width:min(100vw,760px);z-index:500;gap:4px;box-sizing:border-box";
    document.body.append(sheet);
    const images=CGPArcade.RunRewards.catalog.map(item=>{
      const tile=document.createElement("div"),image=new Image();
      tile.style.cssText="text-align:center;min-width:0;background:#26344b;border-radius:8px;font:bold clamp(9px,2.4vw,16px) sans-serif;padding:4px;overflow-wrap:anywhere";
      image.style.cssText="width:60%;max-height:14vh;display:block;margin:auto";
      image.src=item.icon;
      tile.append(image,item.name);
      sheet.append(tile);
      return image;
    });
    await Promise.all(images.map(i=>i.decode()));
    return images.map(i=>i.src);
  });
  expect(new Set(paths).size).toBe(20);
  expect(paths.every(p=>p.startsWith(new URL("./assets/campaign/items/",page.url()).href))).toBe(true);
  await page.locator("#contact").screenshot({path:info.outputPath("catalog.png")});
});
