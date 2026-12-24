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
  await context.addInitScript(()=>{window.examSpoken=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'en-GB',localService:true}],cancel(){},speak(u){examSpoken.push(u.text)}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.type()==='confirm'?d.accept():d.dismiss());
  const url='http://127.0.0.1:'+server.address().port+'/classroom/';await page.goto(url);await page.locator('#surface .workspace-start').waitFor();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Activities',exact:true}).click();await page.getByRole('button',{name:'Cambridge practice',exact:true}).click();
  const body=page.locator('#surface .suite-body');await body.waitFor();
  const state=()=>page.evaluate(()=>JSON.parse(widgets[0].data.suiteState));
  const config=()=>page.evaluate(()=>JSON.parse(widgets[0].data.suiteJSON));
  const level=body.getByRole('combobox',{name:'Exam qualification'}),task=body.getByRole('combobox',{name:'Practice task'});
  async function pick(qualification,title){await level.selectOption(qualification);const index=await page.evaluate(title=>examSuiteSamples.findIndex(x=>x.title===title),title);assert(index>=0);await task.selectOption(String(index));assert.equal((await config()).title,title)}
  await body.locator('.suite-choice').nth(1).click();await body.getByRole('button',{name:'Check answer',exact:true}).click();assert.match(await body.locator('.suite-feedback').textContent(),/Accepted/);assert.equal(await body.locator('.suite-answer').count(),0);
  await body.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.match(await body.locator('.suite-answer').textContent(),/Go to the park/);
  await pick('B2 First','Equivalent meaning');await body.getByRole('textbox',{name:'Practice answer'}).fill('have not seen Anna for');await body.getByRole('button',{name:'Check answer',exact:true}).click();assert.match(await body.locator('.suite-feedback').textContent(),/Accepted/);
  await body.getByRole('button',{name:'Next',exact:true}).click();await body.getByRole('textbox',{name:'Practice answer'}).fill('due to the');await body.getByRole('button',{name:'Check answer',exact:true}).click();assert.match(await body.locator('.suite-feedback').textContent(),/2 \/ 2/);
  await pick('A2 Key','A swimming lesson');const listening=await config();
  await page.locator('#tvStatus').click();const popupPromise=page.waitForEvent('popup');await page.locator('#tvOpen').click();const popup=await popupPromise;await popup.locator('.suite-body').waitFor();
  await body.getByRole('button',{name:'Private listening script',exact:true}).click();assert.equal(await page.locator('#suitePrivateText').textContent(),listening.teacher);assert.equal(await popup.locator('#suitePrivate').count(),0);assert(!(await popup.locator('body').textContent()).includes(listening.teacher));await page.locator('#suitePrivateClose').click();
  await body.getByRole('button',{name:'Play device reading',exact:true}).click();assert.equal(await page.evaluate(()=>examSpoken.at(-1)),listening.teacher);
  await pick('C1 Advanced','Preparing for an uncertain future');await body.getByRole('button',{name:'Start',exact:true}).click();await page.waitForFunction(()=>JSON.parse(widgets[0].data.suiteState).remaining<120);await body.getByRole('button',{name:'Pause',exact:true}).click();
  await body.getByRole('button',{name:'Begin 1-minute decision',exact:true}).click();assert.equal((await state()).remaining,60);assert((await state()).decision);await popup.waitForFunction(()=>document.querySelector('.suite-stage')?.textContent.includes('Stage 2'));
  await pick('C2 Proficiency','The future of public libraries');await body.getByRole('textbox',{name:'Planning notes (teacher screen)'}).fill('PRIVATE PLAN');await body.getByRole('textbox',{name:'Writing draft (teacher screen)'}).fill('Libraries provide access to reliable information.');assert.match(await body.locator('.suite-wordcount').textContent(),/6 words · target: 240–280/);
  await popup.waitForFunction(()=>document.querySelector('.suite-wordcount')?.textContent.includes('6 words'));assert(!(await popup.locator('body').textContent()).includes('PRIVATE PLAN'));assert.equal(await popup.locator('.suite-private-draft').count(),0);
  await pick('B1 Preliminary','A new hobby');await body.getByRole('button',{name:'Edit practice task',exact:true}).click();await page.locator('#suiteEditor').getByRole('textbox',{name:'Task title',exact:true}).fill('Custom cloze');
  await page.locator('#suiteEditorApply').click();await page.locator('#suiteEditor').waitFor({state:'hidden'});assert.equal((await config()).title,'Custom cloze');
  await body.getByRole('textbox',{name:'Practice answer'}).fill('in');await body.getByRole('button',{name:'Check answer',exact:true}).click();assert.match(await body.locator('.suite-feedback').textContent(),/Accepted/);
  const exported=await page.evaluate(async()=>{const {blob}=await packPortable();return await blob.text()});const envelope=JSON.parse(exported);assert.equal(envelope.deck.pages[0].widgets[0].type,'examsuite');assert.equal(JSON.parse(envelope.deck.pages[0].widgets[0].data.suiteJSON).title,'Custom cloze');
  await popup.close();await page.locator('#lessonFile').setInputFiles({name:'exam-test.swiftlesson',mimeType:'application/json',buffer:Buffer.from(exported)});await page.waitForFunction(()=>/Imported lesson:|Unable to import:/.test(document.querySelector('#status').textContent));assert.match(await page.locator('#status').textContent(),/^Imported lesson:/);assert.equal((await state()).responses[0],'in');
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await body.waitFor();assert.equal((await config()).title,'Custom cloze');assert.equal((await state()).responses[0],'in');assert.equal((await state()).checked[0],true);
  assert.deepEqual(errors,[]);await context.close();console.log('Exam practice browser checks: all five qualifications, typed and choice answers, private listening, synthetic audio interface, speaking stages, writing draft privacy, custom editor and offline portability passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
