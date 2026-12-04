'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const html=fs.readFileSync('index.html','utf8');
const script=fs.readFileSync('assets/classroom-v10-1-rc1.js','utf8');
const css=fs.readFileSync('assets/classroom-v10-1-rc1.css','utf8');
const config=fs.readFileSync('assets/cloud-config-v10-rc1.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
function slice(start,end){const a=script.indexOf(start),b=script.indexOf(end,a+start.length);assert(a>=0&&b>a,'Missing source anchors: '+start);return script.slice(a,b)}
function evaluate(source,expression){return new Function(source+';return '+expression)()}
test('Application and service worker parse',()=>{new vm.Script(script);new vm.Script(config);new vm.Script(sw)});
test('Existing local storage, lesson format, branding and teaching integration remain',()=>{for(const token of ["const key='swift-classroom-v7'","return {version:5,title:","setEnableDrives(true)","const templateCollection=[","function importBoardFiles(","function preparePresenterPage()"])assert(script.includes(token),token);assert(css.includes('font-family:Montserrat'))});
test('All literal DOM references are present',()=>{const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));for(const m of script.matchAll(/\$\('([^']+)'\)/g))assert(ids.has(m[1]),m[1]);for(const id of ['surface','tools','presenterPanel','offlineStatus','objectInspector','designGroup','teacherNotes'])assert(ids.has(id))});
test('Template collection fits all target screens without overlapping widgets',()=>{const source=slice('const templateCollection=[','function teachingTemplate(name)');const {templateCollection,templateDeck}=evaluate(source,'{templateCollection,templateDeck}');assert.equal(templateCollection.length,12);for(const spec of templateCollection)for(const [w,h] of [[1920,1080],[1536,795],[1366,650],[1024,500],[768,1024],[390,740],[320,450],[1366,300]]){const deck=templateDeck(spec.id,w,h);assert.equal(deck.version,5);assert.equal(deck.pages.flatMap(p=>p.widgets).length,spec.tools.length+1);for(const page of deck.pages){for(const a of page.widgets)assert(a.x>=0&&a.y>=0&&a.width>=150&&a.height>=100&&a.x+a.width<=w&&a.y+a.height<=h);for(let i=0;i<page.widgets.length;i++)for(let j=i+1;j<page.widgets.length;j++){const a=page.widgets[i],b=page.widgets[j];assert(!(a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height))}}}});
test('Alignment snapping and group boundaries',()=>{const align=evaluate(slice('function nearestAlignment(','\nfunction alignedPosition('),'nearestAlignment');assert.equal(align(98,40,[100],0,500).position,100);assert.equal(align(78,40,[100],0,500).position,80);assert.equal(align(52,40,[100],0,500),null);const {groupBounds,boundedGroupDelta}=evaluate(slice('function groupBounds(','function alignedGroupDelta('),'{groupBounds,boundedGroupDelta}');const b=groupBounds([{x:10,y:20,width:100,height:80},{x:160,y:40,width:120,height:100}]);assert.deepEqual(b,{x:10,y:20,width:270,height:120});assert.deepEqual(boundedGroupDelta(b,1000,1000,400,300),{x:120,y:160})});
test('Presenter mode and page navigation rules',()=>{const typed=script.slice(script.lastIndexOf('function nextTVMode('));const mode=evaluate(typed,'nextTVMode');assert.equal(mode('live','frozen',true),'frozen');assert.equal(mode('frozen','frozen',true),'live');assert.equal(mode('blank','live'),'live');assert.equal(mode('standby','standby',false),'standby');assert.equal(mode('frozen','bad'),'frozen');const {validPresenterPage,nextPresenterPage}=evaluate(typed,'{validPresenterPage,nextPresenterPage}');assert.equal(validPresenterPage(-1,4),false);assert.equal(validPresenterPage(4,4),false);assert.equal(nextPresenterPage(2,3),2)});
test('Offline cache scope excludes Drive, OAuth, private query strings and other sites',()=>{const context=vm.createContext({URL,Request,Response,self:{registration:{scope:'https://swiftenglish.github.io/classroom/'},addEventListener(){}}});vm.runInContext(sw+';this.check={shellNavigation,allowedFont};',context);const {shellNavigation,allowedFont}=context.check;const navigation=url=>({url,method:'GET',mode:'navigate'});assert(shellNavigation(navigation('https://swiftenglish.github.io/classroom/')));assert(shellNavigation(navigation('https://swiftenglish.github.io/classroom/index.html')));assert(!shellNavigation(navigation('https://swiftenglish.github.io/classroom/?token=example')));assert(!shellNavigation(navigation('https://swiftenglish.github.io/other/')));assert(!allowedFont(new URL('https://www.googleapis.com/drive/v3/files')));assert(!allowedFont(new URL('https://accounts.google.com/gsi/client')));assert(!allowedFont(new URL('https://fonts.gstatic.com/s/roboto/test.woff2')));assert(allowedFont(new URL('https://fonts.gstatic.com/s/montserrat/test.woff2')))});

test('HTML loads one public config, one stylesheet and one generated app in order',()=>{
 const refs=['./assets/classroom-v10-1-rc1.css','./assets/cloud-config-v10-rc1.js','./assets/classroom-v10-1-rc1.js'];
 for(const ref of refs)assert(html.includes(ref));
 assert(html.indexOf(refs[1])<html.indexOf(refs[2]));
 assert(!/<script>/.test(html));assert(!/<style>/.test(html));
 assert.equal((config.match(/const CLOUD_CONFIG=/g)||[]).length,1);
 assert(!script.includes('const CLOUD_CONFIG='));
 assert(!/AIza[A-Za-z0-9_-]{35}/.test(script));
 assert(!/AIza[A-Za-z0-9_-]{35}/.test(html));
});
test('Versioned offline assets are scoped to the exact classroom release',async()=>{
 const context=vm.createContext({URL,Request,Response,self:{registration:{scope:'https://swiftenglish.github.io/classroom/'},addEventListener(){}}});
 vm.runInContext(sw+';this.check={appAsset,validRelease,SHELL_URLS};',context);
 const {appAsset,validRelease,SHELL_URLS}=context.check;
 assert.equal(SHELL_URLS.length,4);
 for(const path of ['assets/classroom-v10-1-rc1.css','assets/cloud-config-v10-rc1.js','assets/classroom-v10-1-rc1.js'])assert(appAsset({method:'GET',url:'https://swiftenglish.github.io/classroom/'+path}));
 assert(!appAsset({method:'GET',url:'https://swiftenglish.github.io/classroom/assets/classroom-v10-1-rc1.js?private=1'}));
 assert(!appAsset({method:'POST',url:'https://swiftenglish.github.io/classroom/assets/classroom-v10-1-rc1.js'}));
 assert(!appAsset({method:'GET',url:'https://swiftenglish.github.io/other/assets/classroom-v10-1-rc1.js'}));
 assert(await validRelease(new Response(html,{headers:{'content-type':'text/html'}})));
 assert(!(await validRelease(new Response('<html>old release</html>',{headers:{'content-type':'text/html'}}))));
});
test('Offline installation caches all four files or rejects an incomplete release',async()=>{
 let fail=false,opened=0;
 const saved=new Map();
 const context=vm.createContext({
  URL,Request,Response,AbortController,setTimeout,clearTimeout,
  self:{registration:{scope:'https://swiftenglish.github.io/classroom/'},addEventListener(){}},
  fetch:async r=>{
   const url=r.url;
   if(fail&&url.endsWith('classroom-v10-1-rc1.js'))return new Response('missing',{status:404});
   if(url.endsWith('index.html'))return new Response(html,{headers:{'content-type':'text/html'}});
   return new Response('asset',{headers:{'content-type':url.endsWith('.css')?'text/css':'application/javascript'}});
  },
  caches:{
   open:async()=>{opened++;return{put:async(url,response)=>saved.set(url,response),match:async url=>saved.get(url)}},
   delete:async()=>saved.clear()
  }
 });
 vm.runInContext(sw+';this.check={cacheRelease,shellReady};',context);
 const {cacheRelease,shellReady}=context.check;
 fail=true;await assert.rejects(cacheRelease());assert.equal(opened,0);assert.equal(saved.size,0);
 fail=false;await cacheRelease();assert.equal(saved.size,4);assert(await shellReady());
 saved.delete('https://swiftenglish.github.io/classroom/assets/classroom-v10-1-rc1.js');assert(!(await shellReady()));
});

const bankSource=fs.readFileSync('src/15-bank-data.js','utf8');
const bankAPI=evaluate(bankSource,'{normalizeBank,decodeBank,bankTable,parseBankTable,bankFormatError,bankEligible,bankAnswerCorrect,bankAnswers,newBankRound,readBankRound,originalBankSamples}');
const bankTypes=['matching','sorting','gapfill','flashcards','wheel','memory'];
test('Activity bank CSV, TSV and pipe paste preserve quoted fields and alternatives',()=>{
 const {parseBankTable,normalizeBank,bankTable,originalBankSamples}=bankAPI;
 for(const bank of originalBankSamples)assert.deepEqual(normalizeBank({...bank,rows:parseBankTable(bankTable(bank))}),bank);
 const rows=parseBankTable('term,meaning,category,gap,answers\ntea,"A drink, often hot",Drink,"I like ___ in the morning.",tea;some tea\napple,"a ""crunchy"" fruit",Fruit,,');
 assert.equal(rows[0].meaning,'A drink, often hot');assert.equal(rows[1].meaning,'a "crunchy" fruit');
 assert.equal(parseBankTable('term\tmeaning\tcategory\nbook\ta reading item\tObject')[0].category,'Object');
 assert.equal(parseBankTable('book | a reading item | Object')[0].meaning,'a reading item');
 assert.equal(parseBankTable('term,meaning\nbook,"A text\nfor reading"')[0].meaning,'A text\nfor reading');
 assert.throws(()=>parseBankTable('book,"Unclosed'));assert.throws(()=>parseBankTable('a,b,c,d,e,f'));
});
test('Bank validation rejects invalid levels, empty terms, malformed gaps and oversized input',()=>{
 const {normalizeBank,decodeBank,parseBankTable,originalBankSamples}=bankAPI,b=originalBankSamples[0];
 for(const invalid of [{...b,level:'A3'},{...b,title:''},{...b,rows:[{term:''}]},{...b,rows:[{term:'x',gap:'no gap'}]},{...b,rows:[{term:'x',gap:'___ and ___'}]},{...b,rows:[{term:'x',answers:'x;'}]},{...b,rows:Array.from({length:101},()=>({term:'x'}))}])assert.throws(()=>normalizeBank(invalid));
 assert.throws(()=>decodeBank('not JSON'));assert.throws(()=>parseBankTable('x'.repeat(200001)));
});
test('Six activities create portable rounds across all sample banks',()=>{
 const {newBankRound,readBankRound,originalBankSamples,bankFormatError}=bankAPI;
 for(const bank of originalBankSamples)for(const type of bankTypes){
  assert.equal(bankFormatError(bank,type),'');
  for(let i=0;i<20;i++){const state=newBankRound(bank,type);assert.deepEqual(readBankRound(bank,type,JSON.stringify(state)),state);
   if(type==='matching')assert.deepEqual([...state.right].sort(),[...state.ids].sort());
   if(type==='memory')assert.equal(new Set(state.cards).size,state.ids.length*2);
   if(type==='sorting')assert(new Set(state.ids.map(i=>bank.rows[i].category)).size>=2);
  }
  assert(readBankRound(bank,type,'invalid').ids.length>0);
 }
});
test('Activity rounds enforce unambiguous pairs and categories, and accept case/space variants',()=>{
 const {normalizeBank,bankFormatError,bankAnswerCorrect,bankEligible,originalBankSamples,newBankRound,readBankRound}=bankAPI;
 const b=normalizeBank({...originalBankSamples[0],rows:[{term:'a',meaning:'same',category:'One'},{term:'b',meaning:'same',category:'Two'},{term:'c',meaning:'unique',category:'Two'}]});
 assert.deepEqual(bankEligible(b,'matching'),[2]);assert(bankFormatError(b,'matching'));assert(bankFormatError(b,'memory'));
 const ambiguous=normalizeBank({...b,rows:[{term:'a',category:'One'},{term:'A',category:'Two'}]});assert(bankFormatError(ambiguous,'sorting'));
 const row={term:'take a break',answers:'take a break;have a break'};
 assert(bankAnswerCorrect(row,' HAVE  A BREAK '));assert(!bankAnswerCorrect(row,'take break'));
 const bank=originalBankSamples[0],state=newBankRound(bank,'matching');state.ids=[999];assert(readBankRound(bank,'matching',JSON.stringify(state)).ids.every(i=>i<bank.rows.length));
});
test('New bank widgets remain JSON-compatible with portable lesson version 5',()=>{
 const {normalizeBank,originalBankSamples,newBankRound,readBankRound}=bankAPI;
 const bank=normalizeBank(originalBankSamples[0]),encoded=JSON.stringify(bank);
 for(const type of bankTypes){const stateJSON=JSON.stringify(newBankRound(bank,type));const deck={version:5,title:'Portable bank',pageIndex:0,pages:[{title:'Page 1',theme:'swift',widgets:[{type,x:0,y:0,width:600,height:400,data:{bankJSON:encoded,stateJSON}}]}]};const parsed=JSON.parse(JSON.stringify(deck));assert.deepEqual(bankAPI.decodeBank(parsed.pages[0].widgets[0].data.bankJSON),bank);assert.deepEqual(readBankRound(bank,type,parsed.pages[0].widgets[0].data.stateJSON),JSON.parse(stateJSON))}
});
