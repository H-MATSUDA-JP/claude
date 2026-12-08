const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const server = http.createServer((req,res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname+'index.html' : pathname));
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {res.writeHead(404).end();return;}
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html; charset=utf-8');
  fs.createReadStream(file).pipe(res);
});
(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({headless:true});
    const url = 'http://127.0.0.1:'+server.address().port;
    for(const game of ['tetris','mc','invader','headon','twinbee']) {
      const page=await browser.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url+'/'+game+'/',{waitUntil:'domcontentloaded'});
      assert.equal(await page.evaluate(()=>typeof GameCommon),'object',game);
      const playing=game==='headon'?'gameState === "playing"':game==='mc'||game==='tetris'?'started && !gameOver':'state === "playing"';
      if(game==='tetris'||game==='mc'){
        await page.locator('#start-btn').click();
        await page.locator('#start-btn').click();
        if(game==='tetris'){await page.keyboard.press('ArrowLeft');await page.keyboard.press('p');await page.keyboard.press('p');}
        else {await page.locator('#pause-btn').click();await page.locator('#pause-btn').click();}
      }else{
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowLeft');
      }
      assert.equal(await page.evaluate(playing),true,game);
      await page.waitForTimeout(200);
      assert.deepEqual(errors,[],game+' desktop errors');
      await page.close();
      const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      mobile.on('pageerror',e=>errors.push(e.message));
      await mobile.goto(url+'/'+game+'/',{waitUntil:'domcontentloaded'});
      const selector=game==='tetris'||game==='mc'?'#start-btn':game==='headon'?'#start-screen':'#startScreen';
      await mobile.locator(selector).tap();
      assert.equal(await mobile.evaluate(playing),true,game+' mobile start');
      await mobile.waitForTimeout(150);
      assert.deepEqual(errors,[],game+' mobile errors');
      await mobile.close();
      console.log('PASS '+game+' desktop + touch');
    }
    console.log('Known source gaps: block/ and bosconian/ (not removed from production navigation).');
  } finally {if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
