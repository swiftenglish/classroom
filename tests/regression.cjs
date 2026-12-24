'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const html=fs.readFileSync('index.html','utf8');
const script=fs.readFileSync('assets/classroom-v10-5-polish1.js','utf8');
const css=fs.readFileSync('assets/classroom-v10-5-polish1.css','utf8');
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
 const refs=['./assets/classroom-v10-5-polish1.css','./assets/cloud-config-v10-rc1.js','./assets/classroom-v10-5-polish1.js'];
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
 for(const path of ['assets/classroom-v10-5-polish1.css','assets/cloud-config-v10-rc1.js','assets/classroom-v10-5-polish1.js'])assert(appAsset({method:'GET',url:'https://swiftenglish.github.io/classroom/'+path}));
 assert(!appAsset({method:'GET',url:'https://swiftenglish.github.io/classroom/assets/classroom-v10-5-polish1.js?private=1'}));
 assert(!appAsset({method:'POST',url:'https://swiftenglish.github.io/classroom/assets/classroom-v10-5-polish1.js'}));
 assert(!appAsset({method:'GET',url:'https://swiftenglish.github.io/other/assets/classroom-v10-5-polish1.js'}));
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
   if(fail&&url.endsWith('classroom-v10-5-polish1.js'))return new Response('missing',{status:404});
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
 saved.delete('https://swiftenglish.github.io/classroom/assets/classroom-v10-5-polish1.js');assert(!(await shellReady()));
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

const boardSource=fs.readFileSync('src/45-board-tools.js','utf8');
const boardAPI=evaluate('const defs={};\n'+boardSource.slice(0,boardSource.indexOf('function openWordTiles()')),'{boardAnnotationTools,boardFocusTools,fitTilePosition,wordTileLayout,tileCloneData,drawBoardAnnotation,drawBoardFocus}');
test('Word tile layouts stay within the board and do not overlap one another',()=>{
 const {wordTileLayout,fitTilePosition}=boardAPI;
 for(const [w,h] of [[1440,850],[1024,600],[768,1024],[390,740],[320,450]]){
  const items=wordTileLayout('have\nyou',w,h);assert.equal(items.length,2);
  for(const a of items)assert(a.x>=0&&a.y>=0&&a.x+a.width<=w&&a.y+a.height<=h);
  const [a,b]=items;assert(!(a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height));
 }
 assert.throws(()=>wordTileLayout('',1440,850));assert.throws(()=>wordTileLayout('x'.repeat(181),1440,850));assert.throws(()=>wordTileLayout(Array.from({length:41},(_,i)=>'word'+i).join('\n'),1920,1080));assert.throws(()=>wordTileLayout('one\ntwo',150,100));
 assert.deepEqual(fitTilePosition(-100,1000,200,100,600,500),{x:0,y:400});
});
test('Clones are independent non-master tiles and preserve visual data',()=>{
 const original={text:'have',tileColor:'blue',cloneSource:true,locked:true};const copy=boardAPI.tileCloneData(original);
 assert.deepEqual(copy,{text:'have',tileColor:'blue',cloneSource:false,locked:false});assert.equal(original.cloneSource,true);
});
test('Annotation rendering uses alpha, geometry, arrowheads and isolated drawing state',()=>{
 const calls=[];const ctx=new Proxy({}, {get(target,key){if(key in target)return target[key];return (...args)=>calls.push([key,...args])},set(target,key,value){calls.push([key,value]);target[key]=value;return true}});
 const shape={color:'#f2c94c',width:6,boardWidth:800,boardHeight:600,points:[[.1,.2],[.5,.4]]};
 for(const tool of boardAPI.boardAnnotationTools){calls.length=0;boardAPI.drawBoardAnnotation(ctx,{...shape,tool},800,600,1);assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');assert(calls.some(c=>c[0]==='globalAlpha'&&c[1]===(tool==='highlighter'?.28:1)));if(tool==='rectangle')assert(calls.some(c=>c[0]==='rect'));if(tool==='ellipse')assert(calls.some(c=>c[0]==='ellipse'));if(tool==='arrow')assert.equal(calls.filter(c=>c[0]==='lineTo').length,3);if(tool==='eraser')assert(calls.some(c=>c[0]==='globalCompositeOperation'&&c[1]==='destination-out'))}
 calls.length=0;boardAPI.drawBoardAnnotation(ctx,{...shape,erase:true},800,600,1);assert(calls.some(c=>c[0]==='globalCompositeOperation'&&c[1]==='destination-out'));
 calls.length=0;boardAPI.drawBoardFocus(ctx,{kind:'shade',y:.5},800,600);assert(calls.some(c=>c[0]==='fillRect'&&c[2]===300&&c[3]===800&&c[4]===300));
 calls.length=0;boardAPI.drawBoardFocus(ctx,{kind:'spotlight',x:.5,y:.5,radius:.2},800,600);assert(calls.some(c=>c[0]==='fill'&&c[1]==='evenodd'));
});
test('Portable lessons accept new tiles and annotations without serializing temporary focus masks',()=>{
 const defs=slice('const defs={',';let widgets=')+';';
 const board=boardSource.slice(0,boardSource.indexOf('function openWordTiles()'));
 const storage=slice('function assertLesson(','function referencedAssets(');
 const bankData=fs.readFileSync('src/15-bank-data.js','utf8');
 const validator=evaluate(defs+bankData+'const communicativeTypes=[],pronunciationTypes=[],examSuiteTypes=[];'+board+storage+'const mediaTypes={};','{validateDeck,validStrokes,validTileData}');
 const page={title:'Page 1',theme:'swift',widgets:[{type:'wordtile',x:0,y:0,width:200,height:100,data:{text:'hello',tileColor:'blue',cloneSource:true}},{type:'picturetile',x:220,y:0,width:200,height:170,data:{src:'',alt:'',tileColor:'white',cloneSource:false}}],strokes:[{color:'#000000',width:6,points:[[0,0],[.5,.5]]},{tool:'arrow',color:'#f2c94c',width:6,erase:false,points:[[.1,.2],[.5,.4]]}]};
 const deck={version:5,title:'Board',pages:[page],pageIndex:0};assert.equal(validator.validateDeck(deck).size,0);
 assert(!validator.validStrokes([{tool:'spotlight',points:[[0,0]]}]));assert(!validator.validTileData('wordtile',{text:'x'.repeat(181)}));assert(!validator.validTileData('picturetile',{src:'javascript:alert(1)'}));
 const snapshotCode=slice('function snapshot()','function deckSnapshot()');assert(!snapshotCode.includes('focusOverlay'));
});

const commSource=fs.readFileSync('src/17-communicative-data.js','utf8');
const commAPI=evaluate('const defs={},specialTypes=[];'+bankSource+commSource,'{communicativeTypes,commNormalize,commDecode,commDefault,commNewState,commReadState,commAdvanceTaboo,commMoveRank}');
test('Six communicative activities have valid original tasks and portable state',()=>{
 for(const type of commAPI.communicativeTypes){
  const config=commAPI.commDecode(type,commAPI.commDefault(type).commJSON);
  assert(config.title&&config.task&&config.language.length);assert(config.seconds>=15);
  for(let i=0;i<20;i++){const state=commAPI.commNewState(type,config);assert.deepEqual(commAPI.commReadState(type,config,JSON.stringify(state)),state)}
  assert.throws(()=>commAPI.commNormalize(type,{...config,seconds:0}));assert.throws(()=>commAPI.commNormalize(type,{...config,level:'A3'}));
  assert.throws(()=>commAPI.commDecode(type,'not JSON'));
 }
});
test('Taboo scoring uses the selected team and keeps target selection valid across rounds',()=>{
 const c=commAPI.commDecode('taboo',commAPI.commDefault('taboo').commJSON),s=commAPI.commNewState('taboo',c,()=>0);
 s.team=1;s.revealed=true;const first=s.order[s.cursor];commAPI.commAdvanceTaboo(s,c,true,()=>0);
 assert.deepEqual(s.scores,[0,1]);assert.equal(s.revealed,false);assert.notEqual(s.order[s.cursor],first);
 for(let i=0;i<30;i++){const last=s.order[s.cursor];commAPI.commAdvanceTaboo(s,c,false,()=>0);assert.notEqual(s.order[s.cursor],last)}
 assert.deepEqual(s.scores,[0,1]);
 assert.throws(()=>commAPI.commNormalize('taboo',{...c,cards:[{term:'x'},{term:' X '}]}));
});
test('Ranking and storytelling reject invalid state and preserve the chosen order and prompts',()=>{
 const c=commAPI.commDecode('ranking',commAPI.commDefault('ranking').commJSON),s=commAPI.commNewState('ranking',c);
 assert.deepEqual(commAPI.commMoveRank(s.order,0,-1),s.order);const moved=commAPI.commMoveRank(s.order,1,-1);assert.deepEqual(moved.slice(0,2),[1,0]);
 s.order=moved;assert.deepEqual(commAPI.commReadState('ranking',c,JSON.stringify(s)).order,moved);
 s.order=[999,999];assert.deepEqual(commAPI.commReadState('ranking',c,JSON.stringify(s)).order,c.options.map((_,i)=>i));
 const story=commAPI.commDecode('storytelling',commAPI.commDefault('storytelling').commJSON);assert.deepEqual(commAPI.commNewState('storytelling',story,()=>0).story,[0,0,0,0]);assert.throws(()=>commAPI.commNormalize('storytelling',{...story,pools:[[]]}));
});
test('Private A/B content and teacher notes are required or bounded, and portable widgets validate',()=>{
 const defs=slice('const defs={',';let widgets=')+';';
 const board=boardSource.slice(0,boardSource.indexOf('function openWordTiles()'));
 const storage=slice('function assertLesson(','function referencedAssets(');
 const validator=evaluate(defs+'const specialTypes=[];'+bankSource+commSource+'const pronunciationTypes=[],examSuiteTypes=[];'+board+storage+'const mediaTypes={};','{validateDeck}');
 for(const type of commAPI.communicativeTypes){
  const data=commAPI.commDefault(type),deck={version:5,title:'Speaking',pageIndex:0,pages:[{title:'Page 1',theme:'swift',widgets:[{type,x:0,y:0,width:650,height:480,data}]}]};
  assert.equal(validator.validateDeck(deck).size,0);assert(data.commState);
 }
 const role=commAPI.commDecode('infogap',commAPI.commDefault('infogap').commJSON);
 assert.throws(()=>commAPI.commNormalize('infogap',{...role,roleA:''}));assert.throws(()=>commAPI.commNormalize('infogap',{...role,key:'x'.repeat(4001)}));
});

const pronSource=fs.readFileSync('src/19-pronunciation-data.js','utf8');
const pronAPI=evaluate('const defs={},specialTypes=[];'+bankSource+pronSource,'{pronChart,pronModes,pronDefault,pronDecode,pronNormalize,pronReadState,pronExpected,pronParse}');
test('Pronunciation studio provides 44 unique conventional teaching symbols and 52 original exercises',()=>{
 assert.deepEqual(pronAPI.pronChart.map(g=>g[1].length),[12,8,24]);
 const symbols=pronAPI.pronChart.flatMap(g=>g[1].map(r=>r[0]));assert.equal(new Set(symbols).size,44);
 const config=pronAPI.pronDecode(pronAPI.pronDefault().pronJSON);assert.equal(Object.values(config.banks).reduce((n,r)=>n+r.length,0),52);
 for(const mode of pronAPI.pronModes.slice(1)){const rows=config.banks[mode];assert.deepEqual(pronAPI.pronParse(mode,rows.map(r=>r.join(' | ')).join('\n')),rows)}
});
test('Pronunciation answer keys validate stress, syllables and ending-sound classes',()=>{
 const c=pronAPI.pronDecode(pronAPI.pronDefault().pronJSON);
 assert.equal(pronAPI.pronExpected('stress',['ba','NA','na'],0),1);
 assert.equal(pronAPI.pronExpected('syllables',['ba','na','na'],0),2);
 assert.equal(pronAPI.pronExpected('pairs',c.banks.pairs[0],1),1);
 assert.equal(pronAPI.pronExpected('endings',['wanted','/ɪd/','Regular -ed'],0),2);
 assert.equal(pronAPI.pronExpected('endings',['dogs','/z/','Plural / third-person -s'],0),1);
 assert.throws(()=>pronAPI.pronNormalize('stress',[['BA','NA','na']]));assert.throws(()=>pronAPI.pronNormalize('stress',[['ba','na','na']]));
 assert.throws(()=>pronAPI.pronNormalize('pairs',[['same','SAME','/s/']]));
 assert.throws(()=>pronAPI.pronNormalize('endings',[['wanted','/z/','Regular -ed']]));
});
test('Pronunciation progress is portable and malformed state is bounded',()=>{
 const c=pronAPI.pronDecode(pronAPI.pronDefault().pronJSON);
 const s={mode:'stress',sound:'θ',index:2,reveal:true,selected:1,target:0,correct:1,attempted:1};
 assert.deepEqual(pronAPI.pronReadState(c,JSON.stringify(s)),s);
 const bad=pronAPI.pronReadState(c,JSON.stringify({mode:'x',index:9999,sound:'bad',correct:-5,attempted:99999}));assert.equal(bad.mode,'chart');assert.equal(bad.index,0);assert.equal(bad.sound,'iː');assert.equal(bad.correct,0);
 const defs=slice('const defs={',';let widgets=')+';';
 const board=boardSource.slice(0,boardSource.indexOf('function openWordTiles()'));
 const storage=slice('function assertLesson(','function referencedAssets(');
 const validator=evaluate(defs+'const specialTypes=[];'+bankSource+commSource+pronSource+'const examSuiteTypes=[];'+board+storage+'const mediaTypes={};','{validateDeck}');
 const data=pronAPI.pronDefault(),deck={version:5,title:'Pronunciation',pageIndex:0,pages:[{title:'Page 1',theme:'swift',widgets:[{type:'pronunciation',x:0,y:0,width:850,height:650,data}]}]};
 assert.equal(validator.validateDeck(deck).size,0);assert(data.pronState);
});

const suiteSource=fs.readFileSync('src/19-exam-suite-data.js','utf8');
const suiteAPI=evaluate('const defs={},specialTypes=[];'+bankSource+suiteSource,'{examSuiteSamples,suiteLevels,suiteSkills,suiteNormalize,suiteDecode,suiteDefault,suiteInitial,suiteReadState,suiteAnswerOK,suiteWordCount,suiteHasDecision}');
test('Original exam practice bank covers all five qualifications with validated questions and state',()=>{
 assert.equal(suiteAPI.examSuiteSamples.length,48);
 for(const level of suiteAPI.suiteLevels){const tasks=suiteAPI.examSuiteSamples.filter(x=>x.level===level);for(const skill of ['Reading','Listening','Writing','Speaking'])assert(tasks.some(x=>x.skill===skill));assert.equal(tasks.some(x=>x.skill==='Use of English'),!['A2 Key','B1 Preliminary'].includes(level))}
 for(const task of suiteAPI.examSuiteSamples){const c=suiteAPI.suiteNormalize(task);assert.deepEqual(suiteAPI.suiteReadState(c,JSON.stringify(suiteAPI.suiteInitial(c))),suiteAPI.suiteInitial(c));for(const q of c.questions)for(const answer of q.answers)assert(suiteAPI.suiteAnswerOK(q,answer))}
});
test('Exam practice answer checks enforce required key words and classroom word limits',()=>{
 const task=suiteAPI.examSuiteSamples.find(x=>x.level==='B2 First'&&x.part.endsWith('Part 4'));const q=task.questions[0];assert(suiteAPI.suiteAnswerOK(q,' HAVE NOT SEEN ANNA FOR '));assert(suiteAPI.suiteAnswerOK(q,"haven't seen Anna for"));assert(!suiteAPI.suiteAnswerOK(q,'seen'));assert(!suiteAPI.suiteAnswerOK(q,'have not met Anna for'));
 assert.equal(suiteAPI.suiteWordCount(' A short example. '),3);assert.throws(()=>suiteAPI.suiteNormalize({...task,questions:[{...q,answers:['met Anna']}]}));
 for(const [level,min,max] of [['A2 Key',25,0],['B1 Preliminary',100,0],['B2 First',140,190],['C1 Advanced',220,260],['C2 Proficiency',240,280]]){const c=suiteAPI.examSuiteSamples.find(x=>x.level===level&&x.skill==='Writing');assert.equal(c.wordMin,min);assert.equal(c.wordMax,max)}
});
test('Exam practice state sanitises invalid indices and stage timers; lesson import validates',()=>{
 const c=suiteAPI.examSuiteSamples.find(x=>x.level==='C1 Advanced'&&suiteAPI.suiteHasDecision(x));const d=suiteAPI.suiteReadState(c,JSON.stringify({decision:true,remaining:999,index:4}));assert.equal(d.remaining,60);assert.equal(d.index,0);assert(d.decision);
 const defs=slice('const defs={',';let widgets=')+';';
 const board=boardSource.slice(0,boardSource.indexOf('function openWordTiles()'));
 const storage=slice('function assertLesson(','function referencedAssets(');
 const validator=evaluate(defs+'const specialTypes=[];'+bankSource+commSource+pronSource+suiteSource+board+storage+'const mediaTypes={};','{validateDeck}');
 const data=suiteAPI.suiteDefault(),deck={version:5,title:'Exam practice',pageIndex:0,pages:[{title:'Page 1',theme:'swift',widgets:[{type:'examsuite',x:0,y:0,width:850,height:650,data}]}]};
 assert.equal(validator.validateDeck(deck).size,0);assert(data.suiteState);
});
