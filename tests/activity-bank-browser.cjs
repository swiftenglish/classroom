'use strict';
const {chromium}=require('playwright');
const http=require('node:http');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
async function main(){
 const files={'/classroom/':'index.html','/classroom/index.html':'index.html','/classroom/sw.js':'sw.js','/classroom/assets/classroom-v10-5-polish1.css':'assets/classroom-v10-5-polish1.css','/classroom/assets/cloud-config-v10-rc1.js':'assets/cloud-config-v10-rc1.js','/classroom/assets/classroom-v10-5-polish1.js':'assets/classroom-v10-5-polish1.js'};
 const server=http.createServer((req,res)=>{const file=files[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(file))});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:850}});
  await context.route('https://fonts.googleapis.com/**',r=>r.abort());await context.route('https://fonts.gstatic.com/**',r=>r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
  const url='http://127.0.0.1:'+server.address().port+'/classroom/';
  await page.goto(url);await page.locator('#surface .workspace-start').waitFor();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const csv='term,meaning,category,gap,answers\ntea,"a hot drink, often with milk",Drink,"I like ___ in the morning.",tea;some tea\ncoffee,a caffeinated drink,Drink,She drank ___.,coffee\napple,a round fruit,Fruit,He ate an ___.,apple\nbanana,a yellow fruit,Fruit,We bought a ___.,banana\n';
  async function openBank(){await page.getByRole('button',{name:'Activities',exact:true}).click();await page.getByRole('button',{name:'Activity bank',exact:true}).click();await page.locator('#activityBankDialog').waitFor()}
  await openBank();
  await page.locator('#bankFile').setInputFiles({name:'class vocabulary.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await page.waitForFunction(()=>document.querySelector('#bankStatus').textContent.includes('Imported 4 entries'));
  await page.locator('#bankName').fill('Class vocabulary');await page.locator('#bankLevel').selectOption('A2');await page.locator('#bankTopic').fill('Food and drink');
  await page.locator('#bankSave').click();await page.waitForFunction(()=>document.querySelector('#bankStatus').textContent.includes('Saved on this browser'));
  const bankId=await page.locator('#bankSource').inputValue();assert(!bankId.startsWith('sample-'));
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('swift-classroom-activity-banks-v1')));assert.equal(stored.length,1);assert.equal(stored[0].bank.rows[0].meaning,'a hot drink, often with milk');
  const widget=()=>page.locator('#surface .widget').first(),body=()=>widget().locator('.bank-activity');
  async function addFromBank(type,initial=false){if(!initial){await page.locator('#newPage').click();await page.waitForFunction(()=>document.querySelectorAll('#surface .widget').length===0);await openBank();await page.locator('#bankSource').selectOption(bankId)}await page.locator('#bankFormat').selectOption(type);await page.locator('#bankAdd').click();await body().waitFor();await page.waitForFunction(()=>document.querySelectorAll('#surface .widget').length===1);assert.equal(await page.evaluate(()=>widgets[0].type),type);assert.equal(await page.evaluate(()=>JSON.parse(widgets[0].data.bankJSON).title),'Class vocabulary')}
  const state=()=>page.evaluate(()=>JSON.parse(widgets[0].data.stateJSON));
  const bank=()=>page.evaluate(()=>JSON.parse(widgets[0].data.bankJSON));
  await addFromBank('matching',true);
  let s=await state(),id=s.ids[0];await body().locator('[data-bank-key="left-'+id+'"]').click();await body().locator('[data-bank-key="right-'+id+'"]').click();assert((await state()).done.includes(id));
  assert.match(await body().locator('.bank-feedback').textContent(),/Correct match/);
  await addFromBank('sorting');
  s=await state();let b=await bank();
  for(const item of s.ids){await body().locator('[data-bank-key="sort-'+item+'"]').click();await body().locator('[data-bank-key="category-'+b.rows[item].category+'"]').click()}
  await body().getByRole('button',{name:'Check categories',exact:true}).click();assert.match(await body().locator('.bank-feedback').textContent(),/4 \/ 4 correctly sorted/);
  await addFromBank('gapfill');
  s=await state();b=await bank();let row=b.rows[s.ids[s.cursor]],answer=(row.answers||row.term).split(';')[0];
  await body().getByRole('textbox',{name:'Gap answer'}).fill(answer.toUpperCase());await body().getByRole('button',{name:'Check answer',exact:true}).click();
  assert.match(await body().locator('.bank-feedback').textContent(),/^Correct!/);assert.equal(await body().locator('.bank-answer').count(),0);
  await body().getByRole('button',{name:'Reveal / hide answer',exact:true}).click();assert.match(await body().locator('.bank-answer').textContent(),/Accepted:/);
  await addFromBank('flashcards');
  s=await state();b=await bank();row=b.rows[s.ids[s.cursor]];
  assert.equal(await body().locator('.bank-flash-front').textContent(),row.term);assert.equal(await body().locator('.bank-answer').count(),0);
  // Real separate TV popup: neither the teacher's controls nor the unrevealed meaning is copied.
  await page.locator('#tvStatus').click();const popupPromise=page.waitForEvent('popup');await page.locator('#tvOpen').click();const popup=await popupPromise;
  await popup.locator('.bank-flash-front').waitFor();assert.equal(await popup.locator('.bank-flash-front').textContent(),row.term);assert.equal(await popup.locator('.bank-answer').count(),0);assert.equal(await popup.locator('.bank-activity button').count(),0);
  await body().getByRole('button',{name:'Reveal / hide',exact:true}).click();await popup.locator('.bank-answer').waitFor();assert.equal(await popup.locator('.bank-answer').textContent(),row.meaning);
  await popup.close();
  await body().getByRole('button',{name:'Flip direction',exact:true}).click();assert.equal(await body().locator('.bank-flash-front').textContent(),row.meaning);assert.equal(await body().locator('.bank-answer').count(),0);
  await addFromBank('wheel');
  await body().getByRole('button',{name:'Spin',exact:true}).click();s=await state();assert(s.ids.includes(s.winner));const winner=s.winner;await body().getByRole('button',{name:'Remove selected',exact:true}).click();assert((await state()).removed.includes(winner));await body().getByRole('button',{name:'Spin',exact:true}).click();assert.notEqual((await state()).winner,winner);
  await addFromBank('memory');
  s=await state();assert.equal(await body().locator('.bank-memory .covered').count(),8);id=s.ids[0];await body().locator('[data-bank-key="memory-'+id*2+'"]').click();await body().locator('[data-bank-key="memory-'+(id*2+1)+'"]').click();assert((await state()).done.includes(id));assert.equal(await body().locator('.bank-memory .paired').count(),2);
  // Export and reimport an actual portable lesson without relying on the local activity library.
  const exported=await page.evaluate(async()=>{const {blob}=await packPortable();return await blob.text()});let envelope=JSON.parse(exported);assert.equal(envelope.deck.pages.length,6);assert.deepEqual(envelope.deck.pages.map(p=>p.widgets[0].type),['matching','sorting','gapfill','flashcards','wheel','memory']);assert(envelope.deck.pages.every(p=>JSON.parse(p.widgets[0].data.bankJSON).title==='Class vocabulary'));
  await page.evaluate(()=>localStorage.removeItem('swift-classroom-activity-banks-v1'));
  await page.locator('#lessonFile').setInputFiles({name:'activity-test.swiftlesson',mimeType:'application/json',buffer:Buffer.from(exported)});await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Imported lesson:'));
  assert((await state()).done.includes(id));
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await body().waitFor();assert.equal(await page.evaluate(()=>widgets[0].type),'memory');assert((await state()).done.includes(id));assert.equal(await body().locator('.bank-memory .paired').count(),2);
  assert.deepEqual(errors,[]);await context.close();console.log('Activity bank browser checks: CSV import, local saving, six activity types, TV answer privacy, portable lesson export/import and offline progress passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
