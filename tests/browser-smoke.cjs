'use strict';
const {chromium}=require('playwright');
const http=require('node:http');
const fs=require('node:fs');
const assert=require('node:assert/strict');
async function main(){
 const server=http.createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const files={'/classroom/':'index.html','/classroom/index.html':'index.html','/classroom/sw.js':'sw.js','/classroom/assets/classroom-v10-1-rc1.css':'assets/classroom-v10-1-rc1.css','/classroom/assets/cloud-config-v10-rc1.js':'assets/cloud-config-v10-rc1.js','/classroom/assets/classroom-v10-1-rc1.js':'assets/classroom-v10-1-rc1.js'};const file=files[path]||null;if(!file){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(file))});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:850}});
 // Keep browser tests independent of Google connectivity or credentials.
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 await context.route('https://fonts.gstatic.com/**',r=>r.abort());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const url='http://127.0.0.1:'+server.address().port+'/classroom/';
 await page.goto(url);await page.locator('#surface .workspace-start').waitFor();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.getByRole('button',{name:'Text',exact:true}).click();
 await page.locator('#surface .widget').waitFor();
 assert.equal(await page.locator('#surface .widget').first().evaluate(n=>getComputedStyle(n).position),'absolute');
 assert.equal(await page.locator('#surface .widget').count(),1);
 await page.locator('#objectInspector').waitFor();
 await page.locator('#objectDuplicate').click();
 assert.equal(await page.locator('#surface .widget').count(),2);
 await page.locator('#objectCopy').click();
 await page.locator('#newPage').click();
 await page.waitForFunction(()=>document.querySelectorAll('#surface .widget').length===0);
 await page.locator('#clipboardPaste').click();
 assert.equal(await page.locator('#surface .widget').count(),1);
 await page.locator('#tvStatus').click();await page.locator('#presenterOpen').click();
 await page.locator('#presenterPanel').waitFor();
 const popupPromise=page.waitForEvent('popup');await page.locator('#presenterConnect').click();const popup=await popupPromise;
 await page.waitForFunction(()=>document.querySelector('#presenterStatus').dataset.state==='live');
 await popup.locator('.widget').first().waitFor();
 assert.equal(await popup.locator('.widget').first().evaluate(n=>getComputedStyle(n).position),'absolute');
 await page.locator('#presenterTarget').selectOption('0');
 await page.locator('#presenterPrepare').click();
 await page.waitForFunction(()=>document.querySelector('#presenterStatus').dataset.state==='frozen');
 assert.match(await page.locator('#presenterLiveLabel').textContent(),/Page 2/);
 assert.match(await page.locator('#presenterEditorLabel').textContent(),/Page 1/);
 await page.locator('#presenterSend').click();
 await page.waitForFunction(()=>document.querySelector('#presenterStatus').dataset.state==='live'&&document.querySelector('#presenterLiveLabel').textContent.includes('Page 1'));
 await page.locator('#presenterDisconnect').click();await page.locator('#presenterClose').click();
 await page.evaluate(()=>localStorage.getItem('swift-classroom-v7'));
 const cacheFiles=await page.evaluate(async()=>{const cache=await caches.open('swift-classroom-shell-v2-v10-1-rc1');return (await cache.keys()).map(r=>new URL(r.url).pathname)});assert.equal(cacheFiles.length,4);
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#surface .widget').first().waitFor();
 assert.equal(await page.locator('#surface .widget').count(),2);
 assert.equal(await page.locator('#surface .widget').first().evaluate(n=>getComputedStyle(n).position),'absolute');
 assert.deepEqual(errors,[]);
 await context.close();console.log('Browser smoke: editor, copy/paste, TV private transitions and offline reload passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
