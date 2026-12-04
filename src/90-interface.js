// Group the existing tool buttons, retaining their original click handlers.
Object.assign(paths,{background:'M3 4h18v16H3zM3 15l5-5 5 5 3-3 5 5',drive:'M8 3h8l6 11-4 7H6l-4-7zM8 3l7 12M16 3L9 15M2 14h20',teaching:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',media:'M3 5h18v14H3zM8 9l5 4-5 4zM16 8h2M16 12h2',silent:'M4 10v4h4l5 5V5l-5 5zM17 9l5 6M22 9l-5 6',single:'M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-3a8 8 0 0 1 16 0v3',listen:'M3 13v-2a9 9 0 0 1 18 0v2M3 12h4v8H3zM17 12h4v8h-4z',exam:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',conversation:'M3 4h18v13H9l-6 4zM7 9h10M7 13h7',hangman:'M4 20h16M8 20V4h10v4M18 8v3',reveal:'M3 12q9-12 18 0-9 12-18 0M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',scramble:'M3 6h3l12 12h3M17 14l4 4-4 4M3 18h3l4-4M14 10l4-4h3M17 2l4 4-4 4',sentence:'M3 5h18M3 12h13M3 19h18',poll:'M4 3v18h17M8 17v-6h3v6M13 17V7h3v10M18 17v-8h3v8',qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4h-7z'});
const designTools=$('tools'),designGroupGrid=$('designGroupGrid'),designGroupDialog=$('designGroup');
const originalButtons=new Map([...designTools.querySelectorAll('button')].map(b=>[b.getAttribute('aria-label')||b.textContent.trim(),b]));
function restyleTool(button,type,label){button.replaceChildren(toolIcon(type,''),el('span','label',label));button.setAttribute('aria-label',label);button.title=label}
restyleTool(bg,'background','Background');restyleTool(teaching,'teaching','Activities');restyleTool(driveTool,'drive','Google Drive');
for(const item of $('teachingGrid').querySelectorAll('button')){let type=specialTypes.find(t=>defs[t][0]===item.getAttribute('aria-label'));if(type){item.querySelector('.teaching-glyph').replaceChildren(toolIcon(type,''))}}

const toolMenu=$('toolMenu'),toolMenuItems=$('toolMenuItems');let activeToolAnchor=null;
function closeToolMenu(restoreFocus=false){const previous=activeToolAnchor;if(previous)previous.setAttribute('aria-expanded','false');activeToolAnchor=null;toolMenu.hidden=true;if(restoreFocus&&previous?.isConnected)previous.focus({preventScroll:true})}
function positionToolMenu(){if(!activeToolAnchor||toolMenu.hidden)return;let a=activeToolAnchor.getBoundingClientRect();const w=window.innerWidth,h=window.innerHeight;if(a.right<=0||a.left>=w||a.top<40||document.body.classList.contains('present')){closeToolMenu();return}toolMenu.style.maxHeight=Math.max(32,Math.floor(a.top-18))+'px';toolMenu.style.bottom=Math.max(8,h-a.top+8)+'px';const width=toolMenu.getBoundingClientRect().width;toolMenu.style.left=Math.max(10,Math.min(w-width-10,a.left+(a.width-width)/2))+'px'}
function openToolMenu(anchor,label,items){if(activeToolAnchor===anchor){closeToolMenu(true);return}closeToolMenu();toolMenuItems.replaceChildren(...items);$('toolMenuTitle').textContent=label;activeToolAnchor=anchor;anchor.setAttribute('aria-expanded','true');toolMenu.hidden=false;positionToolMenu();if(!toolMenu.hidden)toolMenuItems.querySelector('button')?.focus({preventScroll:true})}
function designGroupButton(label,icon,keys){let b=btn('',()=>openToolMenu(b,label,keys.map(key=>originalButtons.get(key)).filter(Boolean)),'tool');restyleTool(b,icon,label);b.setAttribute('aria-controls','toolMenu');b.setAttribute('aria-expanded','false');return b}
Object.assign(paths,{matching:'M3 7h6l6 10h6M3 17h6l6-10h6',sorting:'M3 4h8v16H3zM13 4h8v16h-8zM5 8h4M15 12h4',gapfill:'M3 6h18M3 12h5m8 0h5M8 16h8M3 21h18',flashcards:'M4 5h16v13H4zM7 2h10M7 21h10M8 10h8',wheel:'M12 2a10 10 0 1 1-10 10A10 10 0 0 1 12 2zM12 2v20M2 12h20M12 12l7-7',memory:'M3 4h8v7H3zM13 4h8v7h-8zM3 13h8v7H3zM13 13h8v7h-8z',bank:'M4 4h16v16H4zM4 9h16M9 4v16M15 9v11'});
const bankLaunch=btn('',()=>openActivityBank(),'tool');restyleTool(bankLaunch,'bank','Activity bank');
Object.assign(paths,{taboo:'M4 4h16v16H4zM7 8h10M12 8v9M4 20L20 4',roleplay:'M3 4h14v10H8l-5 4zM10 17h6l5 4V8h-2',picturetalk:'M3 4h18v16H3zM6 16l5-6 4 4 3-3M16 8h.1',infogap:'M3 4h8v16H3zM13 4h8v16h-8zM5 8h4M15 8h4M5 12h4M15 16h4',storytelling:'M3 4h8v16H3zM13 4h8v16h-8zM5 8h4M5 12h4M15 8h4M15 12h4',ranking:'M8 5h13M8 12h10M8 19h7M3 5h1M3 12h1M3 19h1'});
paths.pronunciation='M3 9v6h4l5 4V5L7 9zM15 8q5 4 0 8M18 5q8 7 0 14';
paths.examsuite='M4 3h16v18H4zM7 7h10M7 11h10M7 15l2 2 4-4M15 17h2';
const activityMenuButtons=[bankLaunch,...specialTypes.map(type=>{const b=btn('',()=>add(type),'tool');restyleTool(b,type,defs[type][0]);return b})];
const activitiesAnchor=btn('',()=>openToolMenu(activitiesAnchor,'Activities',activityMenuButtons),'tool');
restyleTool(activitiesAnchor,'teaching','Activities');activitiesAnchor.setAttribute('aria-controls','toolMenu');activitiesAnchor.setAttribute('aria-expanded','false');
$('toolMenuClose').onclick=()=>closeToolMenu(true);
toolMenuItems.addEventListener('click',e=>{if(e.target.closest('button'))closeToolMenu(true)},true);
document.addEventListener('pointerdown',e=>{if(activeToolAnchor&&!toolMenu.contains(e.target)&&!activeToolAnchor.contains(e.target))closeToolMenu()},true);
document.addEventListener('focusin',e=>{if(activeToolAnchor&&!toolMenu.contains(e.target)&&!activeToolAnchor.contains(e.target))closeToolMenu()});
document.addEventListener('keydown',e=>{if(!activeToolAnchor)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeToolMenu(true);return}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
 if(!toolMenu.contains(document.activeElement)&&document.activeElement!==activeToolAnchor)return;
 const items=[...toolMenuItems.querySelectorAll('button:not(:disabled)')];if(!items.length)return;e.preventDefault();
 const i=items.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(i+1)%items.length:(i<0?items.length-1:(i+items.length-1)%items.length);items[next].focus()
},true);
window.addEventListener('resize',positionToolMenu);designTools.addEventListener('scroll',positionToolMenu,{passive:true});document.addEventListener('fullscreenchange',()=>closeToolMenu());

designGroupGrid.addEventListener('click',e=>{if(e.target.closest('button')&&designGroupDialog.open)designGroupDialog.close()},true);
$('designGroupClose').onclick=()=>designGroupDialog.close();
const designText=originalButtons.get('Text'),designDraw=originalButtons.get('Whiteboard');
designTools.replaceChildren(designText,designGroupButton('Media','media',['PDF','Audio','Video','Image','Resources']),designGroupButton('Time','timer',['Timer','Clock','Stopwatch']),designGroupButton('Board','draw',['Whiteboard','Word tiles','Picture tile']),activitiesAnchor,driveTool,bg,designGroupButton('Classroom','mode',['Work mode','Traffic light','Random name','Groups','Scoreboard','Dice','Noise meter']));
restyleTool(designDraw,'draw','Draw');
let designAppearance='light';try{designAppearance=localStorage.getItem('swift-classroom-appearance')==='dark'?'dark':'light'}catch{}$('designTheme').value=designAppearance;document.body.classList.toggle('design-dark',designAppearance==='dark');
$('designTheme').onchange=()=>{let value=$('designTheme').value;document.body.classList.toggle('design-dark',value==='dark');try{localStorage.setItem('swift-classroom-appearance',value)}catch{}};
let designWelcome='Let’s speak English.';try{designWelcome=localStorage.getItem('swift-classroom-welcome')||designWelcome}catch{}
function refreshStandby(){if(!tvStandbyScreen)return;const h=tvStandbyScreen.querySelector('h1'),t=tvStandbyScreen.querySelector('time');if(h.textContent!==designWelcome)h.textContent=designWelcome;const time=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});if(t.textContent!==time)t.textContent=time}
const designThumbColors={swift:'#eaf0f6',sky:'#dce9f1',paper:'#f7f5ef',plain:'#fff',dark:'#162b40',grid:'#f2f5f8',calm:'#e8efeb',young:'#fff9ed','':'#f2f5f8'};
function renderDesignPages(){if($('designPages').hidden)return;let list=$('designPageList'),scroll=list.scrollTop;list.replaceChildren();let sw=Math.max(1,surface.clientWidth),sh=Math.max(1,surface.clientHeight);pages.forEach((p,i)=>{const b=btn('',()=>switchPage(i),'design-page');b.setAttribute('aria-current',String(i===pageIndex));let thumb=el('span','design-thumb');thumb.style.background=designThumbColors[p.theme]||'#f2f5f8';for(const w of (i===pageIndex?snapshot().widgets:p.widgets||[])){let mark=el('i');mark.style.left=Math.max(0,Math.min(100,w.x/sw*100))+'%';mark.style.top=Math.max(0,Math.min(100,w.y/sh*100))+'%';mark.style.width=Math.max(0,Math.min(100,w.width/sw*100))+'%';mark.style.height=Math.max(0,Math.min(100,w.height/sh*100))+'%';thumb.append(mark)}b.append(thumb,el('span','design-page-name',(i+1)+'. '+(p.title||'Page')));list.append(b)});list.scrollTop=scroll}
function showDesignPages(open){$('designPages').hidden=!open;$('designPagesToggle').setAttribute('aria-expanded',String(open));if(open)renderDesignPages()}
$('designPagesToggle').onclick=()=>showDesignPages($('designPages').hidden);$('designPagesClose').onclick=()=>showDesignPages(false);$('designPagesAdd').onclick=()=>$('newPage').click();$('designPagesManage').onclick=()=>$('pageCount').click();
const chromePaths={templates:'M3 4h18v16H3zM3 9h18M10 9v11',folder:'M3 6h7l2 2h9v12H3z',drive:paths.drive,arrow:'M9 5l7 7-7 7',present:'M3 3h7v2H5v5H3zM14 3h7v7h-2V5h-5zM3 14h2v5h5v2H3zM19 14h2v7h-7v-2h5z',menu:'M4 6h16M4 12h16M4 18h16',pages:'M3 4h18v16H3zM8 4v16M5 8h1M5 12h1M5 16h1',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',plus:'M12 5v14M5 12h14',undo:'M9 4L3 10l6 6M3 10h11a6 6 0 0 1 0 12',redo:'M15 4l6 6-6 6M21 10H10a6 6 0 0 0 0 12',pen:paths.draw};
function chromeIcon(path,extra=''){let svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','chrome-icon '+extra);p.setAttribute('d',path);svg.append(p);return svg}
function chromeButton(id,path,label){const b=$(id);if(!b)return;b.replaceChildren(chromeIcon(path));if(label)b.append(document.createTextNode(label));if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',label||b.title||id)}
chromeButton('present',chromePaths.present,'Present');chromeButton('designPagesToggle',chromePaths.pages);chromeButton('prevPage',chromePaths.prev);chromeButton('nextPage',chromePaths.next);chromeButton('newPage',chromePaths.plus);chromeButton('undoBoard',chromePaths.undo);chromeButton('redoBoard',chromePaths.redo);chromeButton('inkMode',chromePaths.pen,'Board tools');$('toolMenuClose').replaceChildren(chromeIcon('M6 6l12 12M18 6L6 18'));
const screenSummary=$('settings').querySelector('summary');screenSummary.replaceChildren(chromeIcon(chromePaths.menu),document.createTextNode('Screen'));
function openStartTemplates(){
 closeToolMenu();$('settings').open=false;designGroupGrid.replaceChildren();designGroupDialog.classList.add('template-gallery');$('templateGalleryIntro').hidden=false;$('designGroupTitle').textContent='Lesson templates';
 for(const spec of templateCollection){
  const b=btn('',()=>{$('preset').value=spec.id;$('preset').dispatchEvent(new Event('change'))},'template-tile');
  const sample=el('div','template-sample');sample.dataset.theme=spec.theme;sample.setAttribute('aria-hidden','true');
  const copy=el('div','sample-copy');copy.append(el('div','sample-kicker',spec.kicker),el('div','sample-title',spec.title),el('div','sample-rule'),el('div','sample-prompt',spec.prompt));
  const tools=el('div','sample-tools');for(const t of spec.tools){const tile=el('div','sample-widget');tile.dataset.type=t.type;tile.append(el('strong','',t.preview),el('small','',defs[t.type][0]));tools.append(tile)}
  sample.append(copy,tools);b.append(sample,el('span','template-category',spec.category),el('span','template-name',spec.name),el('span','template-description',spec.tools.map(t=>defs[t.type][0]).join(' · ')));designGroupGrid.append(b)
 }
 designGroupDialog.showModal()
}
$('templateBrowse').onclick=openStartTemplates;
designGroupDialog.addEventListener('close',()=>{designGroupDialog.classList.remove('template-gallery');$('templateGalleryIntro').hidden=true});

