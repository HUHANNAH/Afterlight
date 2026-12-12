const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require(process.argv[2] || process.env.AFTERLIGHT_PLAYWRIGHT || 'playwright');

async function check() {
  const browser = await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true,timeout:15000});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900}});
    await page.route('https://fonts.googleapis.com/**',route=>route.abort());
    await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
    const date=page.locator('input[name=baseline]');
    const next=page.locator('#next');
    const assets=name=>path.join(__dirname,'assets',name+'.png');
    assert.equal(await date.inputValue(),'');
    assert.equal(await page.getByRole('link',{name:/去官网测/}).getAttribute('href'),'https://www.footprintcalculator.org/');
    await date.fill('2026-10-16');
    await page.locator('#survey').screenshot({path:assets('afterlight-baseline')});
    await next.click();
    await page.locator('input[name=short]').fill('1440');
    await next.click();
    assert.match(await page.locator('#error').innerText(),/一天以内/);
    await page.locator('input[name=short]').fill('75');
    for(let i=0;i<4;i++) await next.click();
    assert.match(await page.locator('.date-card').innerText(),/你填的官网基准为 10月16日/);
    assert.equal(await page.locator('.scenario-list>div').count(),5);
    await page.locator('.date-card').screenshot({path:assets('afterlight-report')});
    await page.getByRole('button',{name:'冷却用水',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'冷却用水',exact:true}).getAttribute('aria-pressed'),'true');
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.reload();
    for(let i=0;i<5;i++) await next.click();
    assert.match(await page.locator('.date-card').innerText(),/待填基准/);
    console.log('PASS: official link, empty default, input date, invalid duration, reports with and without date, 5 scenarios, metric control, mobile width.');
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
