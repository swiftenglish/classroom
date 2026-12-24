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
  async function boardTool(name){await page.getByRole('button',{name:'Board',exact:true}).click();await page.getByRole('button',{name,exact:true}).click()}
  const tiles=()=>page.locator('#surface .teaching-tile');
  async function drag(face,dx,dy){const q=await face.boundingBox();assert(q);await page.mouse.move(q.x+q.width/2,q.y+q.height/2);await page.mouse.down();await page.mouse.move(q.x+q.width/2+dx,q.y+q.height/2+dy,{steps:10});await page.mouse.up()}
  await boardTool('Word tiles');await page.locator('#wordTileText').fill('have\nyou\never\nbeen');await page.locator('#wordTileColor').selectOption('blue');await page.locator('#wordTileAdd').click();
  assert.equal(await tiles().count(),4);assert.deepEqual(await tiles().locator('.tile-word').allTextContents(),['have','you','ever','been']);
  const first=tiles().first(),initial=await first.boundingBox();await drag(first.locator('.tile-face'),50,180);
  const moved=await first.boundingBox();assert(Math.abs(moved.x-initial.x-50)<3&&Math.abs(moved.y-initial.y-180)<3);
  await page.getByRole('button',{name:'Infinite cloning',exact:true}).click();
  await drag(first.locator('.tile-face'),260,160);assert.equal(await tiles().count(),5);
  const masterAfter=await first.boundingBox(),copied=await tiles().nth(4).boundingBox();assert(Math.abs(masterAfter.x-moved.x)<2&&Math.abs(masterAfter.y-moved.y)<2);assert(Math.abs(copied.x-moved.x-260)<3&&Math.abs(copied.y-moved.y-160)<3);
  const copyData=await page.evaluate(()=>widgets[4].data);assert.equal(copyData.cloneSource,false);assert.equal(copyData.text,'have');assert.equal(copyData.tileColor,'blue');
  // Move a tile with the keyboard while presenting, without opening teacher-side controls.
  await page.evaluate(()=>{document.body.classList.add('present');deselect()});
  const face=tiles().nth(4).locator('.tile-face');await face.focus();await face.press('ArrowRight');const keyboardMoved=await tiles().nth(4).boundingBox();assert(Math.abs(keyboardMoved.x-copied.x-8)<2);
  await page.evaluate(()=>document.body.classList.remove('present'));
  await boardTool('Picture tile');assert.equal(await tiles().count(),6);
  const picture=page.locator('#surface .widget[aria-label="Picture tile"]');
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=50;c.height=40;const g=c.getContext('2d');g.fillStyle='#ffbb00';g.fillRect(0,0,50,40);return c.toDataURL('image/png').split(',')[1]});
  await picture.getByRole('button',{name:'Choose picture',exact:true}).click();await page.locator('#boardImageFile').setInputFiles({name:'picture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await picture.locator('img').waitFor();
  await page.getByRole('button',{name:'Infinite cloning',exact:true}).click();await picture.locator('.tile-face').focus();await picture.locator('.tile-face').press('Enter');assert.equal(await tiles().count(),7);assert.equal(await page.locator('#surface .widget[aria-label="Picture tile"] img').count(),2);
  await page.locator('#inkMode').click();
  async function inkStroke(tool,x,y,xx,yy){await page.locator('#inkTool').selectOption(tool);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(xx,yy,{steps:8});await page.mouse.up()}
  await inkStroke('highlighter',300,460,590,460);
  let alpha=await page.evaluate(()=>{const r=ink.getBoundingClientRect();return ink.getContext('2d').getImageData(Math.round((450-r.left)*ink.width/r.width),Math.round((460-r.top)*ink.height/r.height),1,1).data[3]});assert(alpha>50&&alpha<100);
  await inkStroke('line',300,500,500,530);await inkStroke('arrow',620,500,800,540);await inkStroke('rectangle',300,580,510,650);await inkStroke('ellipse',620,580,800,650);
  assert.deepEqual(await page.evaluate(()=>strokes.map(s=>s.tool)),['highlighter','line','arrow','rectangle','ellipse']);
  await page.locator('#undoInk').click();assert.equal(await page.evaluate(()=>strokes.length),4);await inkStroke('ellipse',620,580,800,650);
  await page.locator('#inkTool').selectOption('shade');
  await page.locator('#focusPosition').evaluate(e=>{e.value='40';e.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.equal(await page.evaluate(()=>focusOverlay.y),.4);
  const pixel=(p,x,y)=>p.evaluate(({x,y})=>{const c=document.querySelector('#tvInk')||document.querySelector('.inklayer');return c.getContext('2d').getImageData(Math.floor(x*c.width),Math.floor(y*c.height),1,1).data[3]},{x,y});
  assert.equal(await pixel(page,.04,.95),255);assert.equal(await pixel(page,.04,.04),0);
  await page.locator('#tvStatus').click();const popupPromise=page.waitForEvent('popup');await page.locator('#tvOpen').click();const popup=await popupPromise;
  await popup.locator('#tvInk').waitFor();await popup.waitForFunction(()=>{const c=document.querySelector('#tvInk');return c.width>300&&c.getContext('2d').getImageData(20,c.height-20,1,1).data[3]===255});
  assert.equal(await popup.locator('.teaching-tile').count(),7);assert.equal(await popup.locator('.tile-source-mark').count(),0);
  assert.equal(await popup.locator('.tile-face[tabindex]').count(),0);assert.equal(await popup.locator('.tile-face[title]').count(),0);
  await page.evaluate(()=>tvApplyMode('frozen'));await page.locator('#focusClear').click();assert.equal(await pixel(popup,.04,.95),255);
  await page.evaluate(()=>tvApplyMode('live'));await popup.waitForFunction(()=>{const c=document.querySelector('#tvInk');return c.getContext('2d').getImageData(20,c.height-20,1,1).data[3]===0});
  await page.locator('#inkMode').click();await page.locator('#inkTool').selectOption('spotlight');await page.mouse.click(1000,280);
  const spot=await page.evaluate(()=>({...focusOverlay}));assert.equal(spot.kind,'spotlight');assert((await pixel(page,.04,.04))>200);assert.equal(await pixel(page,spot.x,spot.y),0);
  await page.locator('#focusSize').evaluate(e=>{e.value='60';e.dispatchEvent(new Event('input',{bubbles:true}))});assert.equal(await page.evaluate(()=>focusOverlay.radius),.3);
  const exported=await page.evaluate(async()=>{const {blob}=await packPortable();return await blob.text()});const envelope=JSON.parse(exported);assert.equal(envelope.deck.pages[0].widgets.filter(w=>['wordtile','picturetile'].includes(w.type)).length,7);assert.equal(envelope.deck.pages[0].strokes.length,5);assert(!('focusOverlay'in envelope.deck.pages[0]));
  await popup.close();await page.locator('#focusClear').click();await page.locator('#newPage').click();assert.equal(await page.evaluate(()=>focusOverlay),null);assert.equal(await tiles().count(),0);
  await page.locator('#lessonFile').setInputFiles({name:'board-test.swiftlesson',mimeType:'application/json',buffer:Buffer.from(exported)});await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Imported lesson:'));assert.equal(await tiles().count(),7);assert.equal(await page.evaluate(()=>strokes.length),5);
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await tiles().first().waitFor();assert.equal(await tiles().count(),7);assert.equal(await page.evaluate(()=>strokes.length),5);assert.equal(await page.evaluate(()=>focusOverlay),null);
  assert.deepEqual(errors,[]);await context.close();console.log('Advanced board browser checks: tile drag/clone and keyboard movement, picture upload, annotation rendering, TV masks/freeze, portable export/import and offline reload passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
