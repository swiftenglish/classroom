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
  // Stub the operating-system speech interface; never claim an acoustic/voice quality test.
  await context.addInitScript(()=>{
   window.testSpoken=[];window.testVoices=[{lang:'en-GB',localService:false},{lang:'en-US',localService:true},{lang:'en-GB',localService:true}];
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>window.testVoices,cancel(){},speak(u){window.testSpoken.push({text:u.text,lang:u.lang,local:u.voice.localService,rate:u.rate})}}});
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  // Accept the existing lesson replacement confirmation, as in the other browser suites.
  page.on('dialog',dialog=>dialog.type()==='confirm'&&dialog.message().startsWith('Replace the current workspace')?dialog.accept():dialog.dismiss());
  const url='http://127.0.0.1:'+server.address().port+'/classroom/';
  await page.goto(url);await page.locator('#surface .workspace-start').waitFor();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Activities',exact:true}).click();await page.getByRole('button',{name:'Pronunciation studio',exact:true}).click();
  const body=page.locator('#surface .pron-studio');await body.waitFor();
  const mode=body.getByRole('combobox',{name:'Pronunciation activity'});
  const state=()=>page.evaluate(()=>JSON.parse(widgets[0].data.pronState));
  const choose=async i=>body.locator('.pron-options .pron-option').nth(i).click();
  assert.equal(await body.locator('.pron-sounds .pron-option').count(),44);
  await body.getByRole('button',{name:'Sound θ as in think',exact:true}).click();assert.equal(await body.locator('.pron-sound-detail span').textContent(),'think');
  await body.getByRole('button',{name:'Listen to example',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>testSpoken.at(-1)),{text:'think',lang:'en-GB',local:true,rate:1});
  await body.getByRole('button',{name:'Speed: normal',exact:true}).click();await body.getByRole('button',{name:'Listen to example',exact:true}).click();assert.equal(await page.evaluate(()=>testSpoken.at(-1).rate),.8);
  await page.evaluate(()=>{testVoices=[{lang:'en-GB',localService:false}]});await body.getByRole('button',{name:'Listen to example',exact:true}).click();assert.match(await body.locator('.pron-audio-status').textContent(),/No local English voice/);
  await page.evaluate(()=>{testVoices=[{lang:'en-GB',localService:true}]});
  await page.locator('#tvStatus').click();const popupPromise=page.waitForEvent('popup');await page.locator('#tvOpen').click();const popup=await popupPromise;
  await popup.locator('.pron-sounds .pron-option').first().waitFor();assert.equal(await popup.locator('.pron-sounds .pron-option').count(),44);assert.equal(await popup.locator('.pron-sounds .pron-option:disabled').count(),44);
  await mode.selectOption('pairs');await body.getByRole('button',{name:'Play hidden target',exact:true}).click();
  let s=await state();const words=await body.locator('.pron-options .pron-option').allTextContents();assert.equal(await page.evaluate(()=>testSpoken.at(-1).text),words[s.target]);
  await body.getByRole('button',{name:'Teacher: view target',exact:true}).click();assert.equal(await page.locator('#pronTargetText').textContent(),words[s.target]);
  assert.equal(await popup.locator('#pronTarget').count(),0);assert.equal(await popup.locator('.pron-explanation').count(),0);
  await page.locator('#pronTargetClose').click();await choose(s.target);assert.equal((await state()).correct,1);assert.equal((await state()).attempted,1);
  await popup.waitForFunction(()=>document.querySelector('.pron-option.correct')!==null);
  await body.getByRole('button',{name:'Next',exact:true}).click();assert.equal((await state()).selected,-1);
  await body.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.equal((await state()).attempted,1);
  await mode.selectOption('stress');await choose(0);assert.match(await body.locator('.pron-feedback').textContent(),/Correct!/);
  await mode.selectOption('syllables');await choose(0);assert.equal((await state()).correct,1);
  await mode.selectOption('sentence');assert.equal(await body.locator('.pron-explanation').count(),0);await body.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.match(await body.locator('.pron-explanation').textContent(),/BLUE/);
  await mode.selectOption('connected');await body.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.match(await body.locator('.pron-explanation').textContent(),/‿/);
  await mode.selectOption('endings');await choose(0);assert.equal((await state()).correct,1);
  await body.getByRole('button',{name:'Edit exercise',exact:true}).click();await page.locator('#pronRows').fill('wanted | /z/ | Regular -ed');await page.locator('#pronApply').click();assert.match(await page.locator('#pronEditorStatus').textContent(),/specified ending/);
  await page.locator('#pronRows').fill('needed | /ɪd/ | Regular -ed\ncats | /s/ | Plural / third-person -s');await page.locator('#pronApply').click();await page.locator('#pronEditor').waitFor({state:'hidden'});assert.equal(await body.locator('.pron-prompt').textContent(),'needed');await choose(2);assert.equal((await state()).correct,1);
  const exported=await page.evaluate(async()=>{const {blob}=await packPortable();return await blob.text()});const envelope=JSON.parse(exported);assert.equal(envelope.deck.pages[0].widgets[0].type,'pronunciation');assert.equal(JSON.parse(envelope.deck.pages[0].widgets[0].data.pronJSON).banks.endings.length,2);
  await popup.close();await page.locator('#lessonFile').setInputFiles({name:'pronunciation-test.swiftlesson',mimeType:'application/json',buffer:Buffer.from(exported)});await page.waitForFunction(()=>/Imported lesson:|Unable to import:/.test(document.querySelector('#status').textContent));assert.match(await page.locator('#status').textContent(),/^Imported lesson:/);assert.equal((await state()).correct,1);
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await body.waitFor();assert.equal((await state()).mode,'endings');assert.equal((await state()).correct,1);assert.equal(await body.locator('.pron-prompt').textContent(),'needed');
  assert.deepEqual(errors,[]);await context.close();console.log('Pronunciation browser checks: chart, seven modes, simulated local speech interface, private target, TV mirroring, editable banks and offline import/export passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
