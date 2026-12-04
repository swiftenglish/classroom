// Advanced board tools: pure geometry and rendering, plus portable word/picture tiles.
const boardAnnotationTools=['pen','highlighter','line','arrow','rectangle','ellipse','eraser'];
const boardFocusTools=['shade','spotlight'];
const boardTileTypes=['wordtile','picturetile'];
const boardTileColors={white:'#ffffff',blue:'#deebf7',green:'#deeee3',yellow:'#fff0c4',rose:'#f5dce2',dark:'#203d58'};
Object.assign(defs,{wordtile:['Word tiles','Aa',210,104],picturetile:['Picture tile','▧',220,170]});
function boardClamp(n,min,max){return Math.max(min,Math.min(max,n))}
function fitTilePosition(x,y,w,h,sw,sh){return {x:Math.round(boardClamp(x,0,Math.max(0,sw-w))),y:Math.round(boardClamp(y,0,Math.max(0,sh-h)))}}
function wordTileLayout(text,sw,sh){
 const words=String(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!words.length)throw Error('Enter at least one word or phrase.');
 if(words.length>40||words.some(w=>w.length>180))throw Error('Use up to 40 lines of 180 characters each.');
 const margin=Math.min(24,Math.max(0,(Math.min(sw,sh)-150)/2)),gap=10,top=sh>=340?84:margin,bottom=sh>=340?100:margin;
 const width=Math.min(220,Math.max(150,Math.floor((sw-2*margin-gap)/2))),height=100;
 const columns=Math.max(1,Math.floor((sw-2*margin+gap)/(width+gap))),rows=Math.max(1,Math.floor((sh-top-bottom+gap)/(height+gap)));
 if(sw<150||sh<100||words.length>columns*rows)throw Error('These tiles do not fit on this board. Use fewer lines or another page.');
 return words.map((word,i)=>({type:'wordtile',x:margin+(i%columns)*(width+gap),y:top+Math.floor(i/columns)*(height+gap),width,height,data:{text:word}}));
}
function tileCloneData(data){return {...data,cloneSource:false,locked:false}}
function validTileData(t,d){return d&&typeof d==='object'&&(!('cloneSource'in d)||typeof d.cloneSource==='boolean')&&(!('tileColor'in d)||Object.hasOwn(boardTileColors,d.tileColor))&&(t==='wordtile'?(typeof d.text==='string'&&d.text.length<=180):(safeImage(d.src||'')&&(!('alt'in d)||typeof d.alt==='string'&&d.alt.length<=500)))}
function drawBoardAnnotation(ctx,s,width,height,ratio){
 if(!s.points?.length)return;
 const tool=boardAnnotationTools.includes(s.tool)?s.tool:'pen';
 const sw=s.boardWidth?s.boardWidth*ratio:width,sh=s.boardHeight?s.boardHeight*ratio:height;
 const point=p=>[p[0]*sw,p[1]*sh],start=point(s.points[0]),end=point(s.points[s.points.length-1]);
 const [x,y]=start,[ex,ey]=end;
 ctx.save();ctx.globalCompositeOperation=s.erase||tool==='eraser'?'destination-out':'source-over';
 ctx.globalAlpha=tool==='highlighter'&&!s.erase?0.28:1;
 ctx.strokeStyle=s.color||'#172b36';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=(s.width||6)*ratio;ctx.lineCap='round';ctx.lineJoin='round';
 if(tool==='rectangle'||tool==='ellipse'){
  ctx.beginPath();
  const left=Math.min(x,ex),top=Math.min(y,ey),w=Math.abs(ex-x),h=Math.abs(ey-y);
  if(w>0&&h>0){if(tool==='rectangle')ctx.rect(left,top,w,h);else ctx.ellipse(left+w/2,top+h/2,w/2,h/2,0,0,Math.PI*2);ctx.stroke()}
 }else if(tool==='line'||tool==='arrow'){
  const distance=Math.hypot(ex-x,ey-y);
  if(distance>0){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);
   if(tool==='arrow'){const angle=Math.atan2(ey-y,ex-x),length=Math.min(distance*.45,Math.max(14*ratio,ctx.lineWidth*3.2));for(const delta of [-Math.PI/6,Math.PI/6]){ctx.moveTo(ex,ey);ctx.lineTo(ex-length*Math.cos(angle+delta),ey-length*Math.sin(angle+delta))}}
   ctx.stroke()}
 }else{
  ctx.beginPath();ctx.moveTo(x,y);
  for(const p of s.points.slice(1)){const [px,py]=point(p);ctx.lineTo(px,py)}
  if(s.points.length===1){ctx.beginPath();ctx.arc(x,y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else ctx.stroke();
 }
 ctx.restore();
}
function drawBoardFocus(ctx,focus,width,height){
 if(!focus)return;ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 if(focus.kind==='shade'){
  const y=boardClamp(focus.y,0,1)*height;ctx.fillStyle='#162b40';ctx.fillRect(0,y,width,height-y);
  if(y<height){ctx.fillStyle='#9cb1c6';ctx.fillRect(0,y,width,Math.min(3,height-y));const w=Math.min(66,width*.2);ctx.fillStyle='#dce6ef';ctx.fillRect((width-w)/2,y+7,w,4)}
 }else if(focus.kind==='spotlight'){
  const x=boardClamp(focus.x,0,1)*width,y=boardClamp(focus.y,0,1)*height,r=boardClamp(focus.radius,.06,.65)*Math.min(width,height);
  ctx.fillStyle='rgba(12,24,39,.86)';ctx.beginPath();ctx.rect(0,0,width,height);ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);ctx.fill('evenodd');ctx.strokeStyle='#e2e8ef';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
}
function openWordTiles(){const dialog=$('wordTilesDialog');$('wordTileText').value='';$('wordTileError').textContent='';$('wordTileColor').value='white';dialog.showModal();$('wordTileText').focus()}
$('wordTileClose').onclick=()=>$('wordTilesDialog').close();
$('wordTileAdd').onclick=()=>{
 try{
  const items=wordTileLayout($('wordTileText').value,surface.clientWidth,surface.clientHeight),tileColor=$('wordTileColor').value;
  if(widgets.length+items.length>100)throw Error('The board can contain up to 100 widgets.');
  for(const item of items)item.data.tileColor=tileColor;
  if(addObjectBatch(items)){$('wordTilesDialog').close();note('Added '+items.length+' word tile'+(items.length===1?'':'s'))}
 }catch(error){$('wordTileError').textContent=error.message}
};
function renderBoardTile(w){
 const b=w.body,d=w.data,word=w.type==='wordtile';
 if(word)d.text=typeof d.text==='string'?d.text.slice(0,180):'Word';
 else{d.src=safeImage(d.src||'')?d.src||'':'';d.alt=typeof d.alt==='string'?d.alt.slice(0,500):''}
 d.tileColor=Object.hasOwn(boardTileColors,d.tileColor)?d.tileColor:'white';d.cloneSource=d.cloneSource===true;
 w.el.classList.add('teaching-tile');b.classList.add('teaching-tile-body');
 const face=el('div','tile-face');face.tabIndex=0;face.setAttribute('role','group');face.setAttribute('aria-label',word?'Movable word tile':'Movable picture tile');b.append(face);
 const hint=el('span','tile-source-mark editonly','Clone source');hint.hidden=!d.cloneSource;b.append(hint);
 function draw(){
  face.replaceChildren();face.style.backgroundColor=boardTileColors[d.tileColor];face.style.color=d.tileColor==='dark'?'#ffffff':'#162b40';
  face.title=d.cloneSource?'Drag to create a copy; Enter also clones.':'Drag to move; arrow keys also move.';
  if(word)face.append(el('span','tile-word',d.text||'Word'));
  else if(d.src){const img=el('img');img.src=d.src;img.alt=d.alt||'Teaching picture';img.draggable=false;face.append(img)}
  else face.append(btn('Choose picture',()=>pickImage(w),'editonly tile-picture-choice'),el('span','tile-empty-picture','Picture'));
  hint.hidden=!d.cloneSource;
 }
 function makeCopy(){
  if(widgets.length>=100){note('Unable to clone: maximum 100 widgets per page.');return null}
  const q=objectBounds(w),before=loading;loading=true;try{return add(w.type,{...q,data:tileCloneData(clone(d))})}finally{loading=before}
 }
 function moveTile(target,x,y){
  const q=objectBounds(target),p=fitTilePosition(x,y,q.width,q.height,surface.clientWidth,surface.clientHeight);
  target.el.style.left=p.x+'px';target.el.style.top=p.y+'px';positionToolbar(target);if(active===target)updateInspectorGeometry();
 }
 let drag=null;
 face.addEventListener('pointerdown',e=>{
  if(e.button!==0||inkOn||e.target.closest('button,input,textarea,select')||drag||(!d.cloneSource&&d.locked===true)||document.querySelector('dialog[open]'))return;
  e.preventDefault();e.stopPropagation();flushTyping();face.focus({preventScroll:true});
  if(!document.body.classList.contains('present'))setObjectSelection([w],w);
  const q=objectBounds(w);drag={id:e.pointerId,x:e.clientX,y:e.clientY,q,target:null};face.setPointerCapture(e.pointerId);
 });
 face.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.target){if(Math.hypot(dx,dy)<5)return;drag.target=d.cloneSource?makeCopy():w;if(!drag.target){drag=null;return}}
  moveTile(drag.target,drag.q.x+dx,drag.q.y+dy);
 });
 function endDrag(e){if(!drag||drag.id!==e.pointerId)return;const target=drag.target;drag=null;if(target){if(!document.body.classList.contains('present')&&target!==w)setObjectSelection([target],target);changed()}}
 face.addEventListener('pointerup',endDrag);face.addEventListener('pointercancel',endDrag);face.addEventListener('lostpointercapture',endDrag);
 face.addEventListener('keydown',e=>{
  if(inkOn||e.altKey||e.ctrlKey||e.metaKey||e.target!==face)return;
  if(e.key==='Enter'&&d.cloneSource){e.preventDefault();e.stopPropagation();flushTyping();const target=makeCopy();if(target){const q=objectBounds(w);moveTile(target,q.x+22,q.y+22);if(!document.body.classList.contains('present'))setObjectSelection([target],target);changed();target.body.querySelector('.tile-face')?.focus()}return}
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(!Object.hasOwn(dirs,e.key)||d.locked===true)return;e.preventDefault();e.stopPropagation();flushTyping();const q=objectBounds(w),[dx,dy]=dirs[e.key],step=e.shiftKey?30:8;moveTile(w,q.x+dx*step,q.y+dy*step);changed();
 });
 if(word){const input=area(d.text,'tile-text-edit');input.maxLength=180;input.rows=2;input.setAttribute('aria-label','Tile word or phrase');input.oninput=()=>{d.text=input.value;draw();typingChanged()};w.head.insertBefore(input,w.head.lastChild)}
 else{w.refreshImage=draw;w.head.insertBefore(btn('Replace picture',()=>pickImage(w)),w.head.lastChild)}
 const colors=el('select');colors.setAttribute('aria-label','Tile colour');for(const color of Object.keys(boardTileColors)){const opt=el('option','',color[0].toUpperCase()+color.slice(1));opt.value=color;colors.append(opt)}colors.value=d.tileColor;colors.onchange=()=>{d.tileColor=colors.value;draw();changed()};w.head.insertBefore(colors,w.head.lastChild);
 const toggle=btn(d.cloneSource?'Disable cloning':'Enable infinite cloning',()=>{d.cloneSource=!d.cloneSource;toggle.textContent=d.cloneSource?'Disable cloning':'Enable infinite cloning';toggle.setAttribute('aria-pressed',String(d.cloneSource));draw();changed()});toggle.setAttribute('aria-label','Infinite cloning');toggle.setAttribute('aria-pressed',String(d.cloneSource));w.head.insertBefore(toggle,w.head.lastChild);draw();
}
