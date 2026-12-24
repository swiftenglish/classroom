'use strict';
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict');
async function main(){
 const files={'/classroom/':'index.html','/classroom/index.html':'index.html','/classroom/sw.js':'sw.js','/classroom/assets/classroom-v10-5-polish1.css':'assets/classroom-v10-5-polish1.css','/classroom/assets/cloud-config-v10-rc1.js':'assets/cloud-config-v10-rc1.js','/classroom/assets/classroom-v10-5-polish1.js':'assets/classroom-v10-5-polish1.js'};
 const server=http.createServer((req,res)=>{const file=files[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(file))});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:850}});
  await context.route('https://fonts.googleapis.com/**',r=>r.abort());await context.route('https://fonts.gstatic.com/**',r=>r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
  const url='http://127.0.0.1:'+server.address().port+'/classroom/';
  await page.goto(url);await page.locator('#surface .workspace-start').waitFor();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const widget=()=>page.locator('#surface .widget').first(),body=()=>widget().locator('.comm-activity');
  const state=()=>page.evaluate(()=>JSON.parse(widgets[0].data.commState));
  const config=()=>page.evaluate(()=>JSON.parse(widgets[0].data.commJSON));
  async function addTask(name,first=false){if(!first){await page.locator('#newPage').click();await page.waitForFunction(()=>widgets.length===0)}await page.getByRole('button',{name:'Activities',exact:true}).click();await page.getByRole('button',{name,exact:true}).click();await body().waitFor()}
  async function openPrivate(name){await body().getByRole('button',{name,exact:true}).click();await page.locator('#commPrivate').waitFor()}
  async function closePrivate(){await page.locator('#commPrivateClose').click();await page.locator('#commPrivate').waitFor({state:'hidden'})}
  await addTask('Taboo',true);
  let c=await config(),s=await state(),target=c.cards[s.order[s.cursor]].term;
  assert.equal(await body().locator('.comm-public-prompt').textContent(),'Guess the secret word');
  await body().getByRole('button',{name:'Start',exact:true}).click();await page.waitForFunction(()=>JSON.parse(widgets[0].data.commState).remaining<60);
  await body().getByRole('button',{name:'Pause',exact:true}).click();
  await page.locator('#tvStatus').click();const popupPromise=page.waitForEvent('popup');await page.locator('#tvOpen').click();const popup=await popupPromise;
  await popup.locator('.comm-public-prompt').waitFor();
  await openPrivate('Open private clue card');assert.equal(await page.locator('#commPrivate .comm-secret').textContent(),target);
  assert(!(await popup.locator('body').textContent()).includes(target));assert.equal(await popup.locator('#commPrivate').count(),0);
  await page.locator('#commPrivate').getByRole('button',{name:'Correct +1',exact:true}).click();assert.deepEqual((await state()).scores,[1,0]);
  await page.locator('#commPrivate').getByRole('button',{name:'Pass',exact:true}).click();assert.deepEqual((await state()).scores,[1,0]);await closePrivate();
  await body().getByRole('button',{name:'Switch team',exact:true}).click();assert.equal((await state()).team,1);
  await openPrivate('Open private clue card');await page.locator('#commPrivate').getByRole('button',{name:'Correct +1',exact:true}).click();assert.deepEqual((await state()).scores,[1,1]);
  await closePrivate();
  await body().getByRole('button',{name:'Edit speaking task',exact:true}).click();await page.locator('#commEditor').waitFor();
  await page.locator('#commEditor').getByRole('combobox',{name:'Use saved vocabulary bank'}).selectOption('sample-0');await page.locator('#commEditor').getByRole('button',{name:'Import target words',exact:true}).click();await page.locator('#commEditorApply').click();await page.locator('#commEditor').waitFor({state:'hidden'});assert.equal((await config()).cards.length,6);assert((await config()).cards.every(x=>x.forbidden===''));
  await addTask('Role-play');
  c=await config();await openPrivate('Private card A');assert.equal(await page.locator('#commPrivate .comm-private-body').textContent(),c.roleA);
  const printPromise=page.waitForEvent('popup');await page.locator('#commPrivate').getByRole('button',{name:'Open printable card',exact:true}).click();const print=await printPromise;await print.getByRole('button',{name:'Print card'}).waitFor();let printText=await print.locator('body').textContent();assert(printText.includes(c.roleA));assert(!printText.includes(c.roleB));assert(!printText.includes(c.key));await print.close();await closePrivate();
  await openPrivate('Private card B');assert.equal(await page.locator('#commPrivate .comm-private-body').textContent(),c.roleB);await closePrivate();
  await popup.waitForFunction(()=>document.querySelector('.comm-title')?.textContent==='A weekend in the city');
  assert(!(await popup.locator('body').textContent()).includes(c.roleA));assert(!(await popup.locator('body').textContent()).includes(c.roleB));
  await addTask('Picture description');assert.equal(await body().locator('.comm-park').count(),1);assert.equal(await body().locator('.comm-questions li').count(),4);
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=50;c.height=40;const g=c.getContext('2d');g.fillStyle='#ffbb00';g.fillRect(0,0,50,40);return c.toDataURL('image/png').split(',')[1]});
  await body().getByRole('button',{name:'Choose / replace picture',exact:true}).click();await page.locator('#boardImageFile').setInputFiles({name:'speaking.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await body().locator('.comm-picture img').waitFor();assert.equal(await body().locator('.comm-park').count(),0);
  await addTask('Information gap');c=await config();await openPrivate('Teacher notes / answer key');assert.equal(await page.locator('#commPrivate .comm-private-body').textContent(),c.key);await popup.waitForFunction(()=>document.querySelector('.comm-title')?.textContent==='Find the right train');assert(!(await popup.locator('body').textContent()).includes(c.key));await closePrivate();
  await addTask('Storytelling');assert.equal(await body().locator('.comm-story-card').count(),4);
  await body().getByRole('button',{name:'New story',exact:true}).click();s=await state();c=await config();assert.deepEqual(await body().locator('.comm-story-card strong').allTextContents(),s.story.map((id,i)=>c.pools[i][id]));
  await addTask('Ranking task');c=await config();await body().getByRole('button',{name:'Move '+c.options[1]+' up',exact:true}).click();assert.deepEqual((await state()).order.slice(0,2),[1,0]);assert.equal(await body().locator('.comm-rank-label').first().textContent(),c.options[1]);
  const exported=await page.evaluate(async()=>{const {blob}=await packPortable();return await blob.text()});const envelope=JSON.parse(exported);assert.equal(envelope.deck.pages.length,6);assert.deepEqual(envelope.deck.pages.map(p=>p.widgets[0].type),['taboo','roleplay','picturetalk','infogap','storytelling','ranking']);assert(envelope.deck.pages[2].widgets[0].data.src.startsWith('data:image/'));assert(envelope.deck.pages[3].widgets[0].data.commJSON.includes('Train 1'));
  await popup.close();await page.locator('#lessonFile').setInputFiles({name:'speaking-test.swiftlesson',mimeType:'application/json',buffer:Buffer.from(exported)});await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Imported lesson:'));assert.deepEqual((await state()).order.slice(0,2),[1,0]);
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await body().waitFor();assert.equal(await page.evaluate(()=>widgets[0].type),'ranking');assert.deepEqual((await state()).order.slice(0,2),[1,0]);assert.deepEqual(errors,[]);
  await context.close();console.log('Communicative ELT browser checks: six tasks, timer, Taboo scoring and bank import, private A/B and answer key, printable card, picture upload, story prompts, ranking and offline portability passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
