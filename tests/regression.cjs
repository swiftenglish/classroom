'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const html=fs.readFileSync('index.html','utf8');
const script=fs.readFileSync('assets/classroom-v10-rc1.js','utf8');
const css=fs.readFileSync('assets/classroom-v10-rc1.css','utf8');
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
 const refs=['./assets/classroom-v10-rc1.css','./assets/cloud-config-v10-rc1.js','./assets/classroom-v10-rc1.js'];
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
 for(const path of ['assets/classroom-v10-rc1.css','assets/cloud-config-v10-rc1.js','assets/classroom-v10-rc1.js'])assert(appAsset({method:'GET',url:'https://swiftenglish.github.io/classroom/'+path}));
 assert(!appAsset({method:'GET',url:'https://swiftenglish.github.io/classroom/assets/classroom-v10-rc1.js?private=1'}));
 assert(!appAsset({method:'POST',url:'https://swiftenglish.github.io/classroom/assets/classroom-v10-rc1.js'}));
 assert(!appAsset({method:'GET',url:'https://swiftenglish.github.io/other/assets/classroom-v10-rc1.js'}));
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
   if(fail&&url.endsWith('classroom-v10-rc1.js'))return new Response('missing',{status:404});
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
 saved.delete('https://swiftenglish.github.io/classroom/assets/classroom-v10-rc1.js');assert(!(await shellReady()));
});
