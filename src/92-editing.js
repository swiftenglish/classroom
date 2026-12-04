const objectInspector=$('objectInspector'),inspectorControls=$('inspectorControls'),objectMenu=$('objectMenu');
const geometryFields=['objectX','objectY','objectW','objectH'].map($);
let inspectorExpanded=true,snapEnabled=true,contextObject=null;const selectedObjects=new Set();let objectClipboard=[];const clipboardMarker='Swift Classroom objects · '+(crypto.randomUUID?.()||Math.random().toString(36).slice(2));let boardImportBusy=false;
try{inspectorExpanded=localStorage.getItem('swift-classroom-inspector')!=='closed';snapEnabled=localStorage.getItem('swift-classroom-snap')!=='off'}catch{}
$('snapEnabled').checked=snapEnabled;
const alignmentV=el('div','alignment-guide vertical'),alignmentH=el('div','alignment-guide horizontal');alignmentV.hidden=alignmentH.hidden=true;surface.append(alignmentV,alignmentH);
function restoreObjectHead(w){if(!w)return;if(w.head.parentNode!==w.el)w.el.insertBefore(w.head,w.body);w.el.classList.remove('inspector-docked')}
function updateInspectorGeometry(){if(!active||selectedObjects.size>1)return;const w=active.el,values=[w.offsetLeft,w.offsetTop,w.offsetWidth,w.offsetHeight];geometryFields.forEach((f,i)=>{if(document.activeElement!==f)f.value=String(Math.round(values[i]));f.disabled=active.data.locked===true});$('objectCenterX').disabled=$('objectCenterY').disabled=active.data.locked===true}
function setObjectSelection(items,primary=null){
 const next=[...new Set(items)].filter(w=>widgets.includes(w));
 for(const item of selectedObjects){restoreObjectHead(item);item.el.classList.remove('active','multi-selected')}
 selectedObjects.clear();for(const item of next)selectedObjects.add(item);active=next.includes(primary)?primary:(next[next.length-1]||null);
 for(const item of next){item.el.classList.toggle('multi-selected',next.length>1);item.el.classList.toggle('active',item===active);positionToolbar(item)}syncInspector()
}
function toggleObjectSelection(w){const next=[...selectedObjects];if(selectedObjects.has(w))setObjectSelection(next.filter(item=>item!==w));else setObjectSelection([...next,w],w)}
function syncInspector(){
 const many=selectedObjects.size>1,show=!!active&&inspectorExpanded&&!document.body.classList.contains('present');$('propertiesToggle').hidden=!active;$('propertiesToggle').setAttribute('aria-expanded',String(show));objectInspector.hidden=!show;objectInspector.classList.toggle('multi-inspector',many);
 $('clipboardPaste').hidden=!objectClipboard.length;
 if(!active){inspectorControls.replaceChildren();return}if(!show){restoreObjectHead(active);return}
 const group=[...selectedObjects],anyLocked=group.some(item=>item.data.locked===true),allLocked=group.every(item=>item.data.locked===true);
 $('objectLock').textContent=allLocked?'Unlock position':'Lock position';$('objectDuplicate').textContent=many?'Duplicate all':'Duplicate';$('objectCopy').textContent=many?'Copy all':'Copy';$('objectDelete').textContent=many?'Delete all':'Delete';
 if(many){
  $('inspectorType').textContent=group.length+' objects selected';$('objectCenterX').disabled=$('objectCenterY').disabled=anyLocked;
  if(!inspectorControls.querySelector('.group-finish')){restoreObjectHead(active);inspectorControls.replaceChildren(el('p','group-help','Move, copy or change the appearance of the selected objects together. Unlock positions to move them.'));let select=el('select','group-finish');select.setAttribute('aria-label','Selected widget appearance');for(const [v,label] of [['mixed','Choose appearance'],['','Default'],['light','Light'],['paper','Ivory'],['clear','Transparent'],['dark','Dark']]){let o=el('option','',label);o.value=v;select.append(o)}select.onchange=()=>{if(select.value!=='mixed')applyGroupFinish(select.value)};inspectorControls.append(select)}
  const finish=inspectorControls.querySelector('.group-finish'),first=group[0].data.finish||'';finish.value=group.every(item=>(item.data.finish||'')===first)?first:'mixed';return
 }
 if(active.head.parentNode!==inspectorControls){inspectorControls.replaceChildren(active.head);active.el.classList.add('inspector-docked')}
 $('inspectorType').textContent=defs[active.type][0]+(anyLocked?' · Position locked':'');const ordered=orderedObjects(),i=ordered.indexOf(active);$('objectForward').disabled=i===ordered.length-1;$('objectBackward').disabled=i===0;updateInspectorGeometry()
}
function applyGroupFinish(value){flushTyping();for(const w of selectedObjects){if(value){w.data.finish=value;w.el.dataset.finish=value}else{delete w.data.finish;delete w.el.dataset.finish}const control=w.head.querySelector('[aria-label="Widget appearance"]');if(control)control.value=value}changed()}

function setInspector(open){inspectorExpanded=open;try{localStorage.setItem('swift-classroom-inspector',open?'open':'closed')}catch{}syncInspector()}
$('propertiesToggle').onclick=()=>setInspector(!inspectorExpanded);$('inspectorClose').onclick=()=>setInspector(false);
$('snapEnabled').onchange=()=>{snapEnabled=$('snapEnabled').checked;try{localStorage.setItem('swift-classroom-snap',snapEnabled?'on':'off')}catch{}clearAlignment()};
function objectBounds(w){return {x:w.el.offsetLeft,y:w.el.offsetTop,width:w.el.offsetWidth,height:w.el.offsetHeight}}
function clampObject(v,min,max){return Math.max(min,Math.min(Math.max(min,max),Math.round(v)))}
function setObjectGeometry(w,patch){if(!w||!widgets.includes(w)||w.data.locked===true||selectedObjects.size>1)return;const old=objectBounds(w),q={...old,...patch},sw=surface.clientWidth,sh=surface.clientHeight;if(!Object.values(q).every(Number.isFinite))return;
 if('width'in patch)q.width=clampObject(q.width,150,Math.max(150,sw-old.x));if('height'in patch)q.height=clampObject(q.height,100,Math.max(100,sh-old.y));
 if('x'in patch)q.x=clampObject(q.x,0,Math.max(0,sw-q.width));if('y'in patch)q.y=clampObject(q.y,0,Math.max(0,sh-q.height));
 for(const k of Object.keys(patch)){const cssKey=k==='x'?'left':k==='y'?'top':k;w.el.style[cssKey]=q[k]+'px'}positionToolbar(w);changed();updateInspectorGeometry()
}
geometryFields.forEach((f,i)=>{f.addEventListener('change',()=>{if(active&&f.value.trim()!==''&&Number.isFinite(Number(f.value))){setObjectGeometry(active,{[['x','y','width','height'][i]]:Number(f.value)})}if(active)f.value=String(objectBounds(active)[['x','y','width','height'][i]])});f.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();f.blur()}})});
function orderedObjects(){return [...widgets].sort((a,b)=>Number(a.el.style.zIndex)-Number(b.el.style.zIndex))}
function shiftObjectLayer(w,delta){const ordered=orderedObjects(),i=ordered.indexOf(w),j=i+delta;if(i<0||j<0||j>=ordered.length)return;flushTyping();[ordered[i],ordered[j]]=[ordered[j],ordered[i]];ordered.forEach((item,index)=>item.el.style.zIndex=index+1);z=ordered.length+1;changed()}
function duplicateObject(w){if(!w||!widgets.includes(w))return;if(widgets.length>=100){note('Unable to duplicate: limit of 100 widgets per page.');return}flushTyping();const q=objectBounds(w),data=clone(w.data);delete data.locked;add(w.type,{...q,x:Math.min(q.x+22,Math.max(0,surface.clientWidth-q.width)),y:Math.min(q.y+22,Math.max(0,surface.clientHeight-q.height)),data})}
function lockObject(w){if(!w||!widgets.includes(w))return;w.data.locked=w.data.locked!==true;w.el.dataset.locked=String(w.data.locked);clearAlignment();changed()}
function centreObject(w,axis){if(!w)return;const q=objectBounds(w);setObjectGeometry(w,axis==='x'?{x:(surface.clientWidth-q.width)/2}:{y:(surface.clientHeight-q.height)/2})}
$('objectForward').onclick=()=>shiftObjectLayer(active,1);$('objectBackward').onclick=()=>shiftObjectLayer(active,-1);$('objectCenterX').onclick=()=>centreSelection('x');$('objectCenterY').onclick=()=>centreSelection('y');$('objectDuplicate').onclick=duplicateSelection;$('objectCopy').onclick=copySelection;$('objectLock').onclick=lockSelection;$('objectDelete').onclick=deleteSelection;$('clipboardPaste').onclick=pasteObjects;
function closeObjectMenu(restore=false){const w=contextObject;contextObject=null;objectMenu.hidden=true;if(restore&&w&&widgets.includes(w))$('propertiesToggle').focus({preventScroll:true})}
function openObjectMenu(w,x,y){closeToolMenu();closeObjectMenu();contextObject=w;objectMenu.replaceChildren(el('div','object-menu-label',defs[w.type][0]));const ordered=orderedObjects(),index=ordered.indexOf(w);
 const many=selectedObjects.size>1,locked=[...selectedObjects].every(item=>item.data.locked===true);const actions=[['Properties',()=>setInspector(true),false],['Copy',copySelection,false],['Duplicate',duplicateSelection,false],...(!many?[['Bring forward',()=>shiftObjectLayer(w,1),index>=ordered.length-1],['Send backward',()=>shiftObjectLayer(w,-1),index<=0]]:[]),[locked?'Unlock position':'Lock position',lockSelection,false],['Delete',deleteSelection,false]];
 for(const [label,action,disabled] of actions){const b=btn(label,()=>{closeObjectMenu();if(widgets.includes(w))action()},label==='Delete'?'danger':'');b.disabled=disabled;objectMenu.append(b)}
 objectMenu.hidden=false;const rect=objectMenu.getBoundingClientRect();objectMenu.style.left=Math.max(8,Math.min(x,innerWidth-rect.width-8))+'px';objectMenu.style.top=Math.max(8,Math.min(y,innerHeight-rect.height-8))+'px';objectMenu.querySelector('button')?.focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{if(contextObject&&!objectMenu.contains(e.target))closeObjectMenu()},true);
document.addEventListener('focusin',e=>{if(contextObject&&!objectMenu.contains(e.target))closeObjectMenu()});
document.addEventListener('keydown',e=>{if(!contextObject)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeObjectMenu(true)}else if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){const items=[...objectMenu.querySelectorAll('button:not(:disabled)')];if(!items.length)return;e.preventDefault();const i=items.indexOf(document.activeElement),j=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(i+1)%items.length:(i<=0?items.length-1:i-1);items[j].focus()}},true);
window.addEventListener('resize',()=>{closeObjectMenu();clearAlignment();updateInspectorGeometry()});
function clearAlignment(){alignmentV.hidden=true;alignmentH.hidden=true}
function nearestAlignment(position,size,targets,min,max,tolerance=7){let best=null;for(const target of targets){for(const offset of [0,size/2,size]){const next=target-offset,dist=Math.abs(next-position);if(dist<=tolerance&&next>=min&&next<=max&&(!best||dist<best.distance))best={position:next,line:target,distance:dist}}}return best}
function alignedPosition(w,x,y,bypass=false){const q=objectBounds(w),sw=surface.clientWidth,sh=surface.clientHeight,maxX=Math.max(0,sw-70),maxY=Math.max(0,sh-45);x=clampObject(x,0,maxX);y=clampObject(y,0,maxY);clearAlignment();if(!snapEnabled||bypass)return {x,y};
 const xs=[0,sw/2,sw],ys=[0,sh/2,sh];for(const other of widgets){if(other===w)continue;const p=objectBounds(other);xs.push(p.x,p.x+p.width/2,p.x+p.width);ys.push(p.y,p.y+p.height/2,p.y+p.height)}
 const ax=nearestAlignment(x,q.width,xs,0,maxX),ay=nearestAlignment(y,q.height,ys,0,maxY);if(ax){x=ax.position;alignmentV.style.left=ax.line+'px';alignmentV.hidden=false}if(ay){y=ay.position;alignmentH.style.top=ay.line+'px';alignmentH.hidden=false}return {x:Math.round(x),y:Math.round(y)}
}

function groupBounds(items){const left=Math.min(...items.map(q=>q.x)),top=Math.min(...items.map(q=>q.y)),right=Math.max(...items.map(q=>q.x+q.width)),bottom=Math.max(...items.map(q=>q.y+q.height));return {x:left,y:top,width:right-left,height:bottom-top}}
function boundedGroupDelta(bounds,dx,dy,w,h){const minX=Math.min(0,-bounds.x),maxX=Math.max(0,w-bounds.x-bounds.width),minY=Math.min(0,-bounds.y),maxY=Math.max(0,h-bounds.y-bounds.height);return {x:Math.round(Math.max(minX,Math.min(maxX,dx))),y:Math.round(Math.max(minY,Math.min(maxY,dy)))}}
function alignedGroupDelta(initial,dx,dy,bypass){const b=groupBounds(initial),sw=surface.clientWidth,sh=surface.clientHeight,delta=boundedGroupDelta(b,dx,dy,sw,sh);clearAlignment();if(!snapEnabled||bypass)return delta;
 const xs=[0,sw/2,sw],ys=[0,sh/2,sh];for(const w of widgets){if(initial.some(q=>q.item===w))continue;const q=objectBounds(w);xs.push(q.x,q.x+q.width/2,q.x+q.width);ys.push(q.y,q.y+q.height/2,q.y+q.height)}
 const ax=nearestAlignment(b.x+delta.x,b.width,xs,Math.min(0,b.x),Math.max(b.x,sw-b.width)),ay=nearestAlignment(b.y+delta.y,b.height,ys,Math.min(0,b.y),Math.max(b.y,sh-b.height));
 if(ax){delta.x=Math.round(ax.position-b.x);alignmentV.style.left=ax.line+'px';alignmentV.hidden=false}if(ay){delta.y=Math.round(ay.position-b.y);alignmentH.style.top=ay.line+'px';alignmentH.hidden=false}return delta
}
function centreSelection(axis){if(!active)return;if(selectedObjects.size===1){centreObject(active,axis);return}const items=[...selectedObjects];if(items.some(w=>w.data.locked===true))return;flushTyping();const bounds=groupBounds(items.map(objectBounds)),delta=boundedGroupDelta(bounds,axis==='x'?(surface.clientWidth-bounds.width)/2-bounds.x:0,axis==='y'?(surface.clientHeight-bounds.height)/2-bounds.y:0,surface.clientWidth,surface.clientHeight);for(const w of items){const q=objectBounds(w);w.el.style.left=q.x+delta.x+'px';w.el.style.top=q.y+delta.y+'px';positionToolbar(w)}changed()}
function lockSelection(){if(!active)return;flushTyping();const items=[...selectedObjects],lock=!items.every(w=>w.data.locked===true);for(const w of items){w.data.locked=lock;w.el.dataset.locked=String(lock)}clearAlignment();changed()}
function deleteSelection(){const items=[...selectedObjects];if(!items.length)return;if(items.length>1&&!confirm('Delete '+items.length+' selected objects?'))return;flushTyping();const previous=loading;loading=true;try{for(const w of items)remove(w)}finally{loading=previous}deselect();changed()}
function selectionSnapshot(){return orderedObjects().filter(w=>selectedObjects.has(w)).map(w=>({type:w.type,...objectBounds(w),data:clone(w.data)}))}
function copySelection(){if(!active)return false;flushTyping();objectClipboard=selectionSnapshot();syncInspector();note('Copied '+objectClipboard.length+' object'+(objectClipboard.length===1?'':'s')+' — paste on this or another lesson page.');return true}
function fitCopiedObjects(items,w,h,offset=22){const b=groupBounds(items),scale=Math.min(1,w/Math.max(1,b.width),h/Math.max(1,b.height)),scaled=items.map(q=>({...q,x:(q.x-b.x)*scale,y:(q.y-b.y)*scale,width:Math.max(150,Math.round(q.width*scale)),height:Math.max(100,Math.round(q.height*scale))})),sb=groupBounds(scaled),ox=Math.max(0,Math.min(w-sb.width,b.x+offset)),oy=Math.max(0,Math.min(h-sb.height,b.y+offset));return scaled.map(q=>{const width=Math.min(w,q.width),height=Math.min(h,q.height);return {...q,width,height,x:Math.max(0,Math.min(w-width,Math.round(q.x+ox))),y:Math.max(0,Math.min(h-height,Math.round(q.y+oy))),data:clone(q.data)}})}
function addObjectBatch(items){if(!items.length)return false;if(widgets.length+items.length>100){note('Unable to paste: maximum 100 widgets per page.');return false}flushTyping();deselect();const added=[],previous=loading;loading=true;try{for(const q of items){const w=add(q.type,q);if(w)added.push(w)}}finally{loading=previous}setObjectSelection(added);changed();return added.length===items.length}
function duplicateSelection(){if(!active)return;const items=selectionSnapshot();for(const q of items)delete q.data.locked;if(addObjectBatch(fitCopiedObjects(items,surface.clientWidth,surface.clientHeight))&&!$('status').textContent.startsWith('Local storage full'))note('Duplicated '+items.length+' object'+(items.length===1?'':'s'))}
function pasteObjects(){if(!objectClipboard.length||!canEditBoard())return;const items=objectClipboard.map(q=>({...q,data:clone(q.data)}));if(addObjectBatch(fitCopiedObjects(items,surface.clientWidth,surface.clientHeight))&&!$('status').textContent.startsWith('Local storage full'))note('Pasted '+items.length+' object'+(items.length===1?'':'s'))}
function canEditBoard(){return !document.body.classList.contains('present')&&!inkOn&&!document.querySelector('dialog[open]')&&!fileBusy&&!boardImportBusy}
function isTextTarget(target){return !!target?.closest?.('input,textarea,select,[contenteditable=true]')}
function clipboardFiles(data){if(!data)return [];const files=[...data.files||[]];if(files.length)return files;return [...data.items||[]].filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean)}
function classifyBoardFile(file){
 const mime=(file.type||'').toLowerCase(),ext=(file.name||'').split('.').pop().toLowerCase();
 if(/^image\/(png|jpeg|webp|gif|bmp)$/.test(mime)||(!mime&&['png','jpg','jpeg','webp','gif','bmp'].includes(ext)))return {type:'image',mime};
 for(const t of ['pdf','audio','video'])if(mediaTypes[t].includes(mime))return {type:t,mime};
 if(!mime||mime==='application/octet-stream')for(const t of ['pdf','audio','video'])if(fileExtensions[t][ext])return {type:t,mime:fileExtensions[t][ext]};
 return null
}
async function prepareBoardFile(file){const kind=classifyBoardFile(file);if(!kind)throw Error('Unsupported file type');if(!file.size)throw Error('Empty file');
 const name=(file.name||'Clipboard image').slice(0,500);
 if(kind.type==='image'){
  if(file.size>15*1024*1024)throw Error('Image exceeds 15 MB');const bitmap=await createImageBitmap(file);let canvas=el('canvas');try{const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)}finally{bitmap.close()}
  let src=canvas.toDataURL('image/webp',.84);if(!safeImage(src))throw Error('Image exceeds lesson storage limit');const width=Math.min(550,surface.clientWidth*.65),height=Math.max(100,Math.min(surface.clientHeight*.65,width*canvas.height/canvas.width));return {type:'image',width,height,data:{src,alt:name}}
 }
 if(file.size>MEDIA_LIMIT)throw Error('File exceeds 60 MB');if(kind.type==='pdf'&&!(await file.slice(0,5).text()).startsWith('%PDF-'))throw Error('Invalid PDF');
 const assetId=await storeAsset(new Blob([file],{type:kind.mime}));return {type:kind.type,width:Math.min(defs[kind.type][2],surface.clientWidth),height:Math.min(defs[kind.type][3],surface.clientHeight),data:{assetId,filename:name,mime:kind.mime,position:0,rate:1,volume:1}}
}
async function importBoardFiles(files,point=null){if(!files.length||!canEditBoard())return;const generation=pageGeneration,capacity=Math.min(20,100-widgets.length);if(capacity<=0){note('Unable to add files: page already contains 100 widgets.');return}boardImportBusy=true;const prepared=[],failed=[];let total=0;try{
 for(const file of files.slice(0,capacity)){
  if(total+file.size>100*1024*1024){failed.push((file.name||'File')+': batch exceeds 100 MB');continue}total+=file.size;
  try{const item=await prepareBoardFile(file);if(generation!==pageGeneration||document.body.classList.contains('present')||inkOn||document.querySelector('dialog[open]'))throw Error('Workspace changed during import');prepared.push(item)}catch(e){failed.push((file.name||'Clipboard image')+': '+e.message)}
  if(generation!==pageGeneration||document.body.classList.contains('present')||inkOn||document.querySelector('dialog[open]'))break
 }
 if(generation!==pageGeneration||document.body.classList.contains('present')||inkOn||document.querySelector('dialog[open]')){note('Unable to add files: workspace changed. Try again on the current page.');return}
 if(files.length>capacity)failed.push((files.length-capacity)+' additional file(s) skipped');
 const base=point||{x:100,y:110};for(const [i,q] of prepared.entries()){q.x=Math.max(0,Math.min(surface.clientWidth-q.width,base.x+i*24));q.y=Math.max(0,Math.min(surface.clientHeight-q.height,base.y+i*24))}
 const added=prepared.length&&addObjectBatch(prepared)?prepared.length:0;if(prepared.length&&!added){note('Unable to add prepared files: not enough space for more widgets.');return}if($('status').textContent.startsWith('Local storage full'))return;const warning=prepared.some(q=>memoryAssets.has(q.data.assetId))?' Some media are session only; export before closing.':'';if(failed.length)note('Added '+added+' file(s). Unable to import: '+failed.slice(0,3).join('; ')+warning);else if(added)note('Added '+added+' file(s) to the board.'+warning)
 }finally{boardImportBusy=false}
}
document.addEventListener('copy',e=>{if(!canEditBoard()||isTextTarget(e.target)||!active||!e.clipboardData||!window.getSelection()?.isCollapsed)return;if(copySelection()){e.clipboardData.setData('text/plain',clipboardMarker);e.preventDefault()}});
document.addEventListener('paste',e=>{if(!canEditBoard())return;const files=clipboardFiles(e.clipboardData);if(files.length&&!e.target.closest?.('input,textarea,select')){e.preventDefault();e.stopImmediatePropagation();void importBoardFiles(files);return}if(isTextTarget(e.target))return;if(e.clipboardData?.getData('text/plain')===clipboardMarker&&objectClipboard.length){e.preventDefault();pasteObjects()}},true);
document.addEventListener('keydown',e=>{if(!canEditBoard()||isTextTarget(e.target)||contextObject||activeToolAnchor)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){if(widgets.length){e.preventDefault();setObjectSelection(widgets)}return}if(e.key==='Delete'&&active){e.preventDefault();deleteSelection()}},true);
const boardDropHint=$('boardDropHint');let fileDragDepth=0;
function containsFiles(e){return Array.from(e.dataTransfer?.types||[]).includes('Files')}
function hideBoardDrop(){fileDragDepth=0;boardDropHint.hidden=true}
window.addEventListener('dragenter',e=>{if(!containsFiles(e))return;if(!canEditBoard())return;fileDragDepth++;boardDropHint.hidden=false});
window.addEventListener('dragover',e=>{if(!containsFiles(e))return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect=canEditBoard()?'copy':'none';if(canEditBoard())boardDropHint.hidden=false});
window.addEventListener('dragleave',e=>{if(!containsFiles(e))return;fileDragDepth=Math.max(0,fileDragDepth-1);if(!fileDragDepth)hideBoardDrop()});
window.addEventListener('drop',e=>{if(!containsFiles(e)&&!clipboardFiles(e.dataTransfer).length)return;e.preventDefault();hideBoardDrop();if(!canEditBoard())return;const rect=surface.getBoundingClientRect();void importBoardFiles(clipboardFiles(e.dataTransfer),{x:e.clientX-rect.left,y:e.clientY-rect.top})},true);
window.addEventListener('blur',hideBoardDrop);document.addEventListener('fullscreenchange',hideBoardDrop);
