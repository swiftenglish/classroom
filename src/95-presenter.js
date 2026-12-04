// Presenter panel is entirely teacher-side. TV content is copied only from the actual
// presentation surface, and previews never instantiate independent media players.
const presenterPanel=$('presenterPanel'),presenterTarget=$('presenterTarget'),presenterLive=$('presenterLive'),presenterNextPreview=$('presenterNextPreview');
let presenterTimer=null,presenterTargetIndex=0,presenterOptionsKey='',presenterNextDirty=true;
// validPresenterPage is compiled from presenter-state.ts.
// nextPresenterPage is compiled from presenter-state.ts.
function tvConnected(){return !!tvWindow&&!tvWindow.closed&&!!tvDoc&&!!tvSurface}
function presenterPageLabel(index,title){return 'Page '+(index+1)+' · '+(title||'Untitled page')}
function showPresenter(open=true){
 presenterPanel.hidden=!open;$('presenterOpen').setAttribute('aria-expanded',String(open));$('tvMenu').open=false;
 if(presenterTimer){clearInterval(presenterTimer);presenterTimer=null}
 if(!open){presenterLive.replaceChildren();presenterNextPreview.replaceChildren();return}
 closeToolMenu();showDesignPages(false);presenterTargetIndex=nextPresenterPage(pageIndex,pages.length);presenterOptionsKey='';presenterNextDirty=true;refreshPresenterControls();refreshPresenterLive();refreshPresenterNext();presenterTimer=setInterval(()=>{if(presenterPanel.hidden)return;refreshPresenterControls();refreshPresenterLive();if(presenterNextDirty||presenterTargetIndex===pageIndex)refreshPresenterNext()},900)
}
function refreshPresenterControls(){
 if($('presenterPanel').hidden)return;
 const on=tvConnected(),state=on?tvMode:'off',label={off:'Not connected',live:'Live output',frozen:'Frozen — editing is private',blank:'Blank screen — editing is private',standby:'Standby — editing is private'}[state];
 const status=$('presenterStatus');status.dataset.state=state;if(status.textContent!==label)status.textContent=label;
 $('presenterConnect').textContent=on?'Focus TV':'Open TV';
 for(const id of ['presenterFullscreen','presenterFreeze','presenterBlank','presenterStandby','presenterResume','presenterDisconnect','presenterPrepare','presenterSend'])$(id).disabled=!on;
 $('presenterResume').disabled=!on||state==='live';for(const [id,mode] of [['presenterFreeze','frozen'],['presenterBlank','blank'],['presenterStandby','standby']])$(id).setAttribute('aria-pressed',String(state===mode));
 const info=tvPageInfo;const liveLabel=!on?'No TV window open':state==='blank'?'TV is displaying a blank screen':state==='standby'?'TV is displaying the Swift welcome screen':info?presenterPageLabel(info.index,info.title)+(state==='frozen'?' · Held':' · Live'):'Waiting for TV content';
 if($('presenterLiveLabel').textContent!==liveLabel)$('presenterLiveLabel').textContent=liveLabel;
 const editorLabel='Editing: '+presenterPageLabel(pageIndex,pages[pageIndex]?.title);if($('presenterEditorLabel').textContent!==editorLabel)$('presenterEditorLabel').textContent=editorLabel;
 if(!validPresenterPage(presenterTargetIndex,pages.length)){presenterTargetIndex=Math.max(0,Math.min(pages.length-1,pageIndex));presenterNextDirty=true}
 const key=JSON.stringify(pages.map(p=>p.title));if(key!==presenterOptionsKey){presenterOptionsKey=key;presenterTarget.replaceChildren();pages.forEach((p,i)=>{const option=el('option','',presenterPageLabel(i,p.title));option.value=String(i);presenterTarget.append(option)});presenterNextDirty=true}
 if(presenterTarget.value!==String(presenterTargetIndex))presenterTarget.value=String(presenterTargetIndex);
 $('presenterPrevious').disabled=presenterTargetIndex<=0;$('presenterNext').disabled=presenterTargetIndex>=pages.length-1;
 $('presenterPrepare').disabled=!on||!validPresenterPage(presenterTargetIndex,pages.length);$('presenterSend').disabled=!on||!validPresenterPage(presenterTargetIndex,pages.length)
}
function setPresenterTarget(index){if(!validPresenterPage(index,pages.length))return;presenterTargetIndex=index;presenterNextDirty=true;refreshPresenterControls();refreshPresenterNext()}
function previewPlaceholder(target,text,mode=''){target.className='presenter-preview'+(mode?' preview-'+mode:'');target.replaceChildren(el('div','preview-placeholder',text))}
function copyPresenterSurface(){
 if(!tvConnected()||!tvDimensions||!tvPageInfo)return false;
 const {width,height}=tvDimensions;if(width<=0||height<=0)return false;const pw=presenterLive.clientWidth,ph=presenterLive.clientHeight;if(!pw||!ph)return false;
 // The actual TV DOM is already stripped of teacher notes, editor controls and editable inputs.
 // Remove native PDF frames and all other active content before importing the detached clone.
 const source=tvSurface,detached=source.cloneNode(true),sourceCanvases=[...source.querySelectorAll('canvas')];
 for(const frame of detached.querySelectorAll('iframe')){const box=tvDoc.createElement('div');box.className='preview-pdf';box.textContent='PDF viewer · '+(frame.title||'document');frame.replaceWith(box)}
 detached.querySelectorAll('script,object,embed,style,link,meta,audio,video,input,textarea,select,details').forEach(n=>n.remove());
 for(const node of [detached,...detached.querySelectorAll('*')]){node.removeAttribute('id');node.removeAttribute('contenteditable');node.removeAttribute('autofocus');node.removeAttribute('tabindex');for(const attr of [...node.attributes])if(/^on/i.test(attr.name)||attr.name==='srcdoc')node.removeAttribute(attr.name)}
 const board=el('div','stage preview-board '+(tvStage.className||'').split(/\s+/).filter(c=>c&&c!=='stage').join(' '));
 const scale=Math.min(pw/width,ph/height);Object.assign(board.style,{width:width+'px',height:height+'px',left:(pw-width*scale)/2+'px',top:(ph-height*scale)/2+'px',transform:'scale('+scale+')',backgroundImage:tvStage.style.backgroundImage});
 const imported=document.importNode(detached,true);imported.className='surface';board.append(imported);
 const previewLogo=el('img','preview-logo');previewLogo.src=presentationLogo.src;previewLogo.alt='';board.append(previewLogo);
 presenterLive.className='presenter-preview';presenterLive.replaceChildren(board);
 const targets=[...imported.querySelectorAll('canvas')];for(let i=0;i<targets.length;i++){const src=sourceCanvases[i],dst=targets[i];if(!src||!src.width||!src.height)continue;try{const ratio=Math.min(1,960/Math.max(src.width,src.height));dst.width=Math.max(1,Math.round(src.width*ratio));dst.height=Math.max(1,Math.round(src.height*ratio));dst.getContext('2d').drawImage(src,0,0,dst.width,dst.height);if(src.id==='tvInk')Object.assign(dst.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'9999',pointerEvents:'none'})}catch{}}
 const scrollFrom=source.querySelectorAll('.wbody,.boardtext.rich,.activity-display'),scrollTo=imported.querySelectorAll('.wbody,.boardtext.rich,.activity-display');scrollTo.forEach((node,i)=>{if(scrollFrom[i]){node.scrollTop=scrollFrom[i].scrollTop;node.scrollLeft=scrollFrom[i].scrollLeft}});
 return true
}
function refreshPresenterLive(){
 if(presenterPanel.hidden)return;refreshPresenterControls();
 if(!tvConnected()){previewPlaceholder(presenterLive,'Open the separate TV window to preview its content.');return}
 if(tvMode==='blank'){presenterLive.className='presenter-preview preview-blank';presenterLive.replaceChildren();return}
 if(tvMode==='standby'){presenterLive.className='presenter-preview preview-standby';const logo=el('img','preview-logo');logo.src=presentationLogo.src;logo.alt='';presenterLive.replaceChildren(logo,el('div','preview-welcome',designWelcome),el('time','',new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})));return}
 try{if(!copyPresenterSurface())previewPlaceholder(presenterLive,'Waiting for the TV content…')}catch{previewPlaceholder(presenterLive,'Preview unavailable. Check the TV window.')}
}
function previewWidgetText(w){const d=w.data||{};if(w.type==='wordtile')return String(d.text||'Word').slice(0,150);if(w.type==='text')return String(d.text||'Text').slice(0,150);if(w.type==='timer'||w.type==='exam')return fmt(Number(d.remaining)||0);if(w.type==='stopwatch')return fmt(Number(d.elapsed)||0);if(w.type==='pdf'||w.type==='audio'||w.type==='video')return defs[w.type][0]+' · '+String(d.filename||'Add file').slice(0,55);return defs[w.type]?.[0]||w.type}
function refreshPresenterNext(){
 if(presenterPanel.hidden)return;presenterNextDirty=false;
 const p=presenterTargetIndex===pageIndex?snapshot():pages[presenterTargetIndex];if(!p){previewPlaceholder(presenterNextPreview,'No page selected');return}
 presenterNextPreview.className='presenter-preview';const board=el('div','presenter-schematic');board.style.background=designThumbColors[p.theme]||'#f2f5f8';if(p.bgImage&&safeImage(p.bgImage)){board.style.backgroundImage='url("'+p.bgImage+'")';board.style.backgroundSize='cover';board.style.backgroundPosition='center'}
 const sw=Math.max(1,surface.clientWidth),sh=Math.max(1,surface.clientHeight);
 for(const w of (p.widgets||[])){const box=el('div','schematic-widget');box.dataset.type=w.type;box.dataset.finish=w.data?.finish||'';Object.assign(box.style,{left:Math.max(0,w.x/sw*100)+'%',top:Math.max(0,w.y/sh*100)+'%',width:Math.max(0,w.width/sw*100)+'%',height:Math.max(0,w.height/sh*100)+'%',zIndex:String(w.z||1)});
 if(['image','picturetile','picturetalk'].includes(w.type)&&w.data?.src&&safeImage(w.data.src)){const img=el('img');img.src=w.data.src;img.alt='';box.append(img)}else box.textContent=previewWidgetText(w);
 board.append(box)}
 if(!(p.widgets||[]).length&&!p.bgImage)board.append(el('div','preview-placeholder','Empty lesson page'));
 presenterNextPreview.replaceChildren(board)
}
function preparePresenterPage(){
 if(!tvConnected()||!validPresenterPage(presenterTargetIndex,pages.length))return;
 if(tvMode==='live'&&!tvApplyMode('frozen'))return;
 if(!tvConnected()||tvMode==='live')return;
 switchPage(presenterTargetIndex);refreshPresenterControls();refreshPresenterNext();note('Preparing '+presenterPageLabel(pageIndex,pages[pageIndex]?.title)+' privately. TV output is held.')
}
function sendPresenterPage(){
 if(!tvConnected()||!validPresenterPage(presenterTargetIndex,pages.length))return;
 // Hold the existing output before switching, so no intermediate editor changes are shown.
 if(tvMode==='live'&&presenterTargetIndex!==pageIndex&&!tvApplyMode('frozen'))return;
 switchPage(presenterTargetIndex);if(!tvApplyMode('live'))return;
 setPresenterTarget(nextPresenterPage(pageIndex,pages.length));note('Showing '+presenterPageLabel(pageIndex,pages[pageIndex]?.title)+' on the TV.')
}
async function requestPresenterFullscreen(){if(!tvConnected())return;try{tvWindow.focus();if(!tvDoc.fullscreenElement)await tvDoc.documentElement.requestFullscreen();const help=tvDoc?.querySelector('.tv-help');if(help)help.hidden=true}catch{const help=tvDoc?.querySelector('.tv-help');if(help)help.hidden=false;note('Select Full screen in the TV window, or press F11 there.')}}
$('presenterOpen').setAttribute('aria-controls','presenterPanel');$('presenterOpen').setAttribute('aria-expanded','false');$('presenterOpen').onclick=()=>showPresenter(true);$('presenterClose').replaceChildren(chromeIcon('M6 6l12 12M18 6L6 18'));$('presenterClose').onclick=()=>showPresenter(false);
$('presenterPrevious').replaceChildren(chromeIcon(chromePaths.prev));$('presenterNext').replaceChildren(chromeIcon(chromePaths.next));
$('presenterPrevious').onclick=()=>setPresenterTarget(presenterTargetIndex-1);$('presenterNext').onclick=()=>setPresenterTarget(presenterTargetIndex+1);presenterTarget.onchange=()=>setPresenterTarget(Number(presenterTarget.value));
$('presenterConnect').onclick=openTV;$('presenterFullscreen').onclick=requestPresenterFullscreen;$('presenterDisconnect').onclick=()=>tvDisconnect();$('presenterFreeze').onclick=()=>tvSetMode('frozen');$('presenterBlank').onclick=()=>tvSetMode('blank');$('presenterStandby').onclick=()=>tvSetMode('standby');$('presenterResume').onclick=()=>tvApplyMode('live');$('presenterPrepare').onclick=preparePresenterPage;$('presenterSend').onclick=sendPresenterPage;$('presenterNotes').onclick=()=>$('tvNotes').click();
window.addEventListener('resize',()=>{if(!presenterPanel.hidden){refreshPresenterLive();refreshPresenterNext()}});
function updateDesignChrome(){$('designTitle').textContent=$('title').value||'Untitled lesson';updateEmpty();renderDesignPages();syncInspector();if(!presenterPanel.hidden){presenterNextDirty=true;refreshPresenterControls();refreshPresenterNext()}}



